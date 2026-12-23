import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join, resolve, sep } from "node:path"
import { fetchGithub, loadConfig, proxyUrlFor, type PluginConfig } from "./config.js"
import { readGhToken } from "./github-stars.js"
import { skillsDirs, type CatalogSkill, type UpdateSkill } from "./stats.js"

interface LockEntry {
  source?: string
  sourceType?: string
  sourceUrl?: string
  skillPath?: string
  skillFolderHash?: string
  updatedAt?: string
  installedAt?: string
}

interface CachedUpdate {
  id: string
  repo: string
  currentUpdatedAt: string | null
  latestUpdatedAt: string | null
  daysBehind: number | null
  latestHash?: string
}

interface UpdatesCache {
  version: number
  checkedAt: number
  skills: Record<string, CachedUpdate>
}

export interface UpgradeResult {
  ok: boolean
  method: "npx" | "download" | "none"
  message: string
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 10000
const CONCURRENCY = 6
const DAY_MS = 86_400_000
const SKILL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._@-]*$/

let refreshPromise: Promise<UpdatesCache> | null = null

function homeDir(): string {
  return process.env.OPENCODE_SKILL_USAGE_HOME || homedir()
}

function cachePath(): string {
  if (process.env.OPENCODE_SKILL_USAGE_UPDATES_CACHE) return process.env.OPENCODE_SKILL_USAGE_UPDATES_CACHE
  const home = homeDir()
  if (process.env.OPENCODE_DATA_DIR) return join(process.env.OPENCODE_DATA_DIR, "skill-usage", "updates-cache.json")
  if (process.env.XDG_DATA_HOME) return join(process.env.XDG_DATA_HOME, "opencode", "skill-usage", "updates-cache.json")
  return join(home, ".local", "share", "opencode", "skill-usage", "updates-cache.json")
}

function normalizeRepo(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim().replace(/\.git$/i, "")
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)) return null
  return trimmed
}

function folderOf(skillPath: string): string {
  let path = skillPath.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")
  if (path.toLowerCase().endsWith("/skill.md")) path = path.slice(0, -9)
  else if (path.toLowerCase() === "skill.md") path = ""
  else if (path.toLowerCase().endsWith("skill.md")) path = path.slice(0, -8)
  return path.replace(/^\/+|\/+$/g, "")
}

function readLockEntries(): Map<string, LockEntry> {
  const entries = new Map<string, LockEntry>()
  try {
    const lock = JSON.parse(readFileSync(skillsDirs().lock, "utf8"))
    const skills = lock?.skills
    if (!skills || typeof skills !== "object") return entries
    for (const [id, raw] of Object.entries(skills)) {
      if (!raw || typeof raw !== "object") continue
      entries.set(id, raw as LockEntry)
    }
  } catch {}
  return entries
}

function updateLockEntry(id: string, patch: Partial<LockEntry>): void {
  try {
    const lockFile = skillsDirs().lock
    const lock = JSON.parse(readFileSync(lockFile, "utf8"))
    if (!lock?.skills || !lock.skills[id]) return
    lock.skills[id] = { ...lock.skills[id], ...patch }
    writeFileSync(lockFile, JSON.stringify(lock, null, 2))
  } catch {}
}

function readCache(): UpdatesCache | null {
  try {
    const raw = JSON.parse(readFileSync(cachePath(), "utf8"))
    if (!raw || typeof raw !== "object" || typeof raw.skills !== "object") return null
    return {
      version: 1,
      checkedAt: typeof raw.checkedAt === "number" ? raw.checkedAt : 0,
      skills: { ...raw.skills },
    }
  } catch {
    return null
  }
}

function writeCache(cache: UpdatesCache): void {
  try {
    const file = cachePath()
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(cache, null, 2))
  } catch {}
}

function invalidateCachedUpdate(id: string): void {
  const cache = readCache()
  if (!cache || !cache.skills[id]) return
  delete cache.skills[id]
  writeCache(cache)
}

async function mapLimit<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let cursor = 0
  async function run() {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await worker(items[index]!)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()))
  return results
}

async function ghFetch(path: string, token: string | null, config: PluginConfig): Promise<any | null> {
  try {
    const response = await fetchGithub(`https://api.github.com/${path}`, config, token)
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}

function folderHashFromTree(tree: any, folderPath: string): string | null {
  if (!tree) return null
  if (!folderPath) return typeof tree.sha === "string" ? tree.sha : null
  if (!Array.isArray(tree.tree)) return null
  const entry = tree.tree.find((item: any) => item?.type === "tree" && item?.path === folderPath)
  return entry && typeof entry.sha === "string" ? entry.sha : null
}

async function getTree(
  repo: string,
  sha: string,
  token: string | null,
  treeCache: Map<string, any>,
  config: PluginConfig,
): Promise<any | null> {
  if (!sha) return null
  const key = `${repo}@${sha}`
  if (treeCache.has(key)) return treeCache.get(key)
  const tree = await ghFetch(`repos/${repo}/git/trees/${sha}`, token, config)
  treeCache.set(key, tree)
  return tree
}

async function folderShaAtCommit(
  repo: string,
  rootTreeSha: string,
  folderPath: string,
  token: string | null,
  treeCache: Map<string, any>,
  config: PluginConfig,
): Promise<string | null> {
  if (!rootTreeSha) return null
  if (!folderPath) return rootTreeSha
  let sha = rootTreeSha
  for (const segment of folderPath.split("/")) {
    const tree = await getTree(repo, sha, token, treeCache, config)
    if (!tree || !Array.isArray(tree.tree)) return null
    const entry = tree.tree.find((item: any) => item?.path === segment)
    if (!entry || typeof entry.sha !== "string") return null
    sha = entry.sha
  }
  return sha
}

async function fetchCommits(
  repo: string,
  folderPath: string,
  token: string | null,
  options: { perPage: number; until?: string },
  config: PluginConfig,
): Promise<any[]> {
  const params = [`per_page=${options.perPage}`]
  if (folderPath) params.push(`path=${encodeURIComponent(folderPath)}`)
  if (options.until) params.push(`until=${encodeURIComponent(options.until)}`)
  const data = await ghFetch(`repos/${repo}/commits?${params.join("&")}`, token, config)
  return Array.isArray(data) ? data : []
}

function commitDate(commit: any): string | null {
  const value = commit?.commit?.author?.date ?? commit?.commit?.committer?.date
  return typeof value === "string" ? value : null
}

async function resolveSkillDates(
  repo: string,
  folderPath: string,
  entry: LockEntry,
  token: string | null,
  treeCache: Map<string, any>,
  config: PluginConfig,
): Promise<{ currentUpdatedAt: string | null; latestUpdatedAt: string | null; daysBehind: number | null }> {
  const latestCommit = (await fetchCommits(repo, folderPath, token, { perPage: 1 }, config))[0]
  const latestDate = commitDate(latestCommit)
  const localHash = String(entry.skillFolderHash || "").toLowerCase()

  let currentDate: string | null = null
  const updatedAt = entry.updatedAt || entry.installedAt || ""
  if (updatedAt) {
    const untilCommit = (await fetchCommits(repo, folderPath, token, { perPage: 1, until: updatedAt }, config))[0]
    if (untilCommit) {
      if (!folderPath || token) {
        const sha = await folderShaAtCommit(repo, untilCommit?.commit?.tree?.sha, folderPath, token, treeCache, config)
        if (sha && sha.toLowerCase() === localHash) currentDate = commitDate(untilCommit)
      } else {
        // Without a token, avoid extra tree API calls and trust the install-time heuristic.
        currentDate = commitDate(untilCommit)
      }
    }
  }

  if (!currentDate) {
    const scan = await fetchCommits(repo, folderPath, token, { perPage: 30 }, config)
    for (const commit of scan) {
      const rootTreeSha = commit?.commit?.tree?.sha
      if (!rootTreeSha) continue
      if (!folderPath) {
        if (rootTreeSha.toLowerCase() === localHash) {
          currentDate = commitDate(commit)
          break
        }
      } else if (token) {
        const sha = await folderShaAtCommit(repo, rootTreeSha, folderPath, token, treeCache, config)
        if (sha && sha.toLowerCase() === localHash) {
          currentDate = commitDate(commit)
          break
        }
      }
    }
  }

  if (!currentDate) currentDate = entry.updatedAt || entry.installedAt || null
  const daysBehind =
    latestDate && currentDate
      ? Math.max(0, Math.round((Date.parse(latestDate) - Date.parse(currentDate)) / DAY_MS))
      : null
  return { currentUpdatedAt: currentDate, latestUpdatedAt: latestDate, daysBehind }
}

async function refreshUpdatesCache(previous: UpdatesCache | null): Promise<UpdatesCache> {
  const lockEntries = readLockEntries()
  const config = loadConfig()
  const token = config.useGhToken ? readGhToken() : null
  const byRepo = new Map<string, [string, LockEntry][]>()
  for (const [id, entry] of lockEntries) {
    if (entry.sourceType !== "github") continue
    if (!entry.skillPath || !entry.skillFolderHash) continue
    const repo = normalizeRepo(entry.source)
    if (!repo) continue
    const list = byRepo.get(repo) ?? []
    list.push([id, entry])
    byRepo.set(repo, list)
  }

  const failedRepos = new Set<string>()
  const outdated: { id: string; entry: LockEntry; repo: string; latestHash: string }[] = []

  await mapLimit([...byRepo.entries()], CONCURRENCY, async ([repo, entries]) => {
    const tree = await ghFetch(`repos/${repo}/git/trees/HEAD?recursive=1`, token, config)
    if (!tree || !Array.isArray(tree.tree)) {
      failedRepos.add(repo)
      return
    }
    const hasRootSkill = entries.some(([, entry]) => folderOf(entry.skillPath || "") === "")
    let rootTreeSha = ""
    if (hasRootSkill) {
      const commit = await ghFetch(`repos/${repo}/commits/HEAD`, token, config)
      rootTreeSha = typeof commit?.commit?.tree?.sha === "string" ? commit.commit.tree.sha : ""
    }
    for (const [id, entry] of entries) {
      const folder = folderOf(entry.skillPath || "")
      const latestHash = folder ? folderHashFromTree(tree, folder) : rootTreeSha || null
      if (!latestHash) continue
      if (latestHash.toLowerCase() !== String(entry.skillFolderHash).toLowerCase()) {
        outdated.push({ id, entry, repo, latestHash })
      }
    }
  })

  const treeCache = new Map<string, any>()
  const resolved = await mapLimit(outdated, CONCURRENCY, async (item) => {
    const folder = folderOf(item.entry.skillPath || "")
    const dates = await resolveSkillDates(item.repo, folder, item.entry, token, treeCache, config)
    return {
      id: item.id,
      repo: item.repo,
      latestHash: item.latestHash,
      ...dates,
    }
  })

  const nextSkills: Record<string, CachedUpdate> = {}
  if (previous) {
    for (const [id, cached] of Object.entries(previous.skills)) {
      if (failedRepos.has(cached.repo)) nextSkills[id] = cached
    }
  }
  for (const item of resolved) {
    nextSkills[item.id] = {
      id: item.id,
      repo: item.repo,
      currentUpdatedAt: item.currentUpdatedAt,
      latestUpdatedAt: item.latestUpdatedAt,
      daysBehind: item.daysBehind,
      latestHash: item.latestHash,
    }
  }

  const cache: UpdatesCache = { version: 1, checkedAt: Date.now(), skills: nextSkills }
  writeCache(cache)
  return cache
}

async function ensureCache(): Promise<UpdatesCache | null> {
  const cached = readCache()
  const now = Date.now()
  const ttlMs = loadConfig().updatesCacheTtlHours * 60 * 60 * 1000
  if (cached && now - cached.checkedAt <= ttlMs) return cached
  if (!refreshPromise) {
    refreshPromise = refreshUpdatesCache(cached).finally(() => {
      refreshPromise = null
    })
  }
  try {
    return await refreshPromise
  } catch {
    return cached
  }
}

export function clearUpdatesCache(): string | null {
  const file = cachePath()
  try {
    if (existsSync(file)) {
      rmSync(file, { force: true })
      return file
    }
  } catch {}
  return null
}

/**
 * Returns all outdated GitHub-locked skills enriched with author update dates.
 * Uses a 6h disk cache; stale entries are refreshed from GitHub on demand.
 */
export async function collectOutdatedSkills(catalog: CatalogSkill[]): Promise<UpdateSkill[]> {
  const cache = await ensureCache()
  if (!cache) return []
  const byId = new Map(catalog.map((item) => [item.id, item]))
  const result: UpdateSkill[] = []
  for (const cached of Object.values(cache.skills)) {
    const item = byId.get(cached.id)
    if (!item || item.builtin) continue
    result.push({
      ...item,
      currentUpdatedAt: cached.currentUpdatedAt,
      latestUpdatedAt: cached.latestUpdatedAt,
      daysBehind: cached.daysBehind,
    })
  }
  return result.sort((a, b) => a.id.localeCompare(b.id))
}

async function runNpxUpdate(id: string, config: PluginConfig): Promise<{ ok: boolean; error: string }> {
  const args = ["-y", "skills", "update", "-g", "-y", id]
  const env: Record<string, string | undefined> = { ...process.env }
  const proxy = proxyUrlFor(config)
  if (proxy) {
    env.HTTP_PROXY = proxy
    env.HTTPS_PROXY = proxy
    env.http_proxy = proxy
    env.https_proxy = proxy
  }
  let proc: ReturnType<typeof Bun.spawn>
  try {
    if (process.platform === "win32") {
      proc = Bun.spawn(["cmd.exe", "/d", "/s", "/c", `npx ${args.join(" ")}`], {
        stdin: "ignore",
        stdout: "pipe",
        stderr: "pipe",
        cwd: homeDir(),
        env,
      })
    } else {
      proc = Bun.spawn(["npx", ...args], {
        stdin: "ignore",
        stdout: "pipe",
        stderr: "pipe",
        cwd: homeDir(),
        env,
      })
    }
  } catch (error) {
    return { ok: false, error: String(error) }
  }

  const timer = setTimeout(() => {
    try {
      proc.kill()
    } catch {}
  }, 120_000)

  try {
    const code = await proc.exited
    clearTimeout(timer)
    if (code !== 0) {
      let stderr = ""
      try {
        stderr = await new Response(proc.stderr).text()
      } catch {}
      return { ok: false, error: (stderr.trim() || `npx exited with code ${code}`).slice(0, 300) }
    }
    return { ok: true, error: "" }
  } catch (error) {
    clearTimeout(timer)
    try {
      proc.kill()
    } catch {}
    return { ok: false, error: String(error) }
  }
}

function safeRelativePath(value: string): boolean {
  if (!value || value.startsWith("/") || value.startsWith("\\")) return false
  const parts = value.split(/[\\/]+/)
  return parts.every((part) => part !== "" && part !== "." && part !== "..")
}

async function fetchRawFile(
  repo: string,
  ref: string,
  filePath: string,
  token: string | null,
  config: PluginConfig,
): Promise<Buffer | null> {
  const encodedPath = filePath.split("/").map(encodeURIComponent).join("/")
  try {
    const response = await fetchGithub(`https://raw.githubusercontent.com/${repo}/${ref}/${encodedPath}`, config, token, {
      headers: { Accept: "*/*" },
      timeoutMs: Math.max(config.timeoutMs, FETCH_TIMEOUT_MS),
    })
    if (response.ok) return Buffer.from(await response.arrayBuffer())
  } catch {}
  return null
}

async function downloadSkillFiles(
  entry: LockEntry,
  token: string | null,
  config: PluginConfig,
): Promise<{ files: Map<string, Buffer>; folderHash: string } | null> {
  const repo = normalizeRepo(entry.source)
  if (!repo || !entry.skillPath) return null
  const tree = await ghFetch(`repos/${repo}/git/trees/HEAD?recursive=1`, token, config)
  if (!tree || !Array.isArray(tree.tree)) return null
  const folderPath = folderOf(entry.skillPath)
  const folderHash = folderHashFromTree(tree, folderPath)
  if (!folderHash) return null
  const prefix = folderPath ? `${folderPath}/` : ""
  const blobs = tree.tree.filter(
    (item: any) => item?.type === "blob" && typeof item?.path === "string" && (!prefix || item.path.startsWith(prefix)),
  ) as { path: string; sha?: string }[]
  if (blobs.length === 0 || blobs.length > 500) return null

  const commits = await ghFetch(`repos/${repo}/commits?per_page=1`, token, config)
  const ref = Array.isArray(commits) && typeof commits[0]?.sha === "string" ? commits[0].sha : ""
  if (!ref) return null

  const filePaths: { relative: string; sha?: string }[] = []
  for (const blob of blobs) {
    const relative = prefix ? blob.path.slice(prefix.length) : blob.path
    if (!safeRelativePath(relative)) return null
    filePaths.push({ relative, sha: blob.sha })
  }

  const downloaded = await mapLimit(filePaths, CONCURRENCY, async (file) => {
    const data = await fetchRawFile(repo, ref, prefix ? `${prefix}${file.relative}` : file.relative, token, config)
    if (data) return { relative: file.relative, data }
    if (file.sha) {
      const blob = await ghFetch(`repos/${repo}/git/blobs/${file.sha}`, token, config)
      if (blob && blob.encoding === "base64" && typeof blob.content === "string") {
        return { relative: file.relative, data: Buffer.from(blob.content.replace(/\n/g, ""), "base64") }
      }
    }
    return null
  })
  const files = new Map<string, Buffer>()
  for (const item of downloaded) {
    if (!item) return null
    files.set(item.relative, item.data)
  }
  return { files, folderHash }
}

function skillTargetDirs(id: string): string[] {
  const dirs = skillsDirs()
  const bases = [dirs.npx, dirs.opencode, dirs.claude]
  const targets: string[] = []
  for (const base of bases) {
    const target = join(base, id)
    if (!existsSync(target)) continue
    try {
      const stat = lstatSync(target)
      if (stat.isSymbolicLink()) continue
      if (stat.isDirectory()) targets.push(target)
    } catch {}
  }
  if (targets.length === 0) targets.push(join(dirs.npx, id))
  return targets
}

function applyDownloadedFiles(id: string, files: Map<string, Buffer>): void {
  for (const target of skillTargetDirs(id)) {
    const parent = dirname(target)
    mkdirSync(parent, { recursive: true })
    const temp = join(parent, `.upgrade-${id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
    try {
      mkdirSync(temp, { recursive: true })
      for (const [relative, data] of files) {
        if (!safeRelativePath(relative)) continue
        const dest = resolve(temp, relative)
        if (!dest.startsWith(resolve(temp) + sep)) continue
        mkdirSync(dirname(dest), { recursive: true })
        writeFileSync(dest, data)
      }
      if (existsSync(target)) rmSync(target, { recursive: true, force: true })
      renameSync(temp, target)
    } catch (error) {
      try {
        rmSync(temp, { recursive: true, force: true })
      } catch {}
      throw error
    }
  }
}

export async function upgradeSkill(input: { skill: string }): Promise<UpgradeResult> {
  const id = String(input?.skill ?? "").trim()
  if (!id || !SKILL_ID_RE.test(id)) {
    return { ok: false, method: "none", message: "Invalid skill id." }
  }
  const config = loadConfig()
  const before = readLockEntries().get(id)
  const npxResult = await runNpxUpdate(id, config)
  const after = readLockEntries().get(id)
  const changed =
    Boolean(after) &&
    (after?.updatedAt !== before?.updatedAt || after?.skillFolderHash !== before?.skillFolderHash)
  if (npxResult.ok && changed) {
    invalidateCachedUpdate(id)
    return { ok: true, method: "npx", message: "Updated using npx skills." }
  }

  const entry = after ?? before
  if (!entry || entry.sourceType !== "github" || !entry.skillPath || !entry.skillFolderHash) {
    const detail = npxResult.error ? ` npx: ${npxResult.error}` : ""
    return { ok: false, method: "none", message: `Could not update "${id}".${detail}`.slice(0, 400) }
  }

  try {
    const token = config.useGhToken ? readGhToken() : null
    const downloaded = await downloadSkillFiles(entry, token, config)
    if (!downloaded) {
      return { ok: false, method: "none", message: `Could not download the latest files for "${id}" from GitHub.` }
    }
    applyDownloadedFiles(id, downloaded.files)
    updateLockEntry(id, {
      skillFolderHash: downloaded.folderHash,
      updatedAt: new Date().toISOString(),
    })
    invalidateCachedUpdate(id)
    return { ok: true, method: "download", message: `Updated "${id}" from GitHub.` }
  } catch (error) {
    return { ok: false, method: "none", message: `Failed to update "${id}": ${String(error).slice(0, 200)}` }
  }
}
