import { Database } from "bun:sqlite"
import {
  existsSync,
  lstatSync,
  readFileSync,
  rmdirSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

export interface StatsInput {
  days?: number | null
  includeBuiltins?: boolean
}

export interface StatsOptions {
  /** Skill ids provided by OpenCode itself (path starts with `skill://`). */
  builtinIds?: Set<string>
  /** Installed / registered non-built-in skills, used to build the never-called sample. */
  registered?: { id: string }[]
}

export interface UninstallInput {
  skill: string
}

interface RawCall {
  sessionId: string
  callId: string | null
  time: number
  skill: string
}

interface InstalledState {
  npx: boolean
  opencode: boolean
  claude: boolean
}

interface SkillStats {
  id: string
  total: number
  daily: { date: string; count: number }[]
  installed: InstalledState
  builtin: boolean
  author: string
  repo: string | null
  stars: number | null
}

interface StatsResult {
  generatedAt: number
  days: number | null
  totalCalls: number
  totalSkills: number
  activeDays: number
  firstDate: string | null
  lastDate: string | null
  daily: { date: string; calls: number }[]
  skills: SkillStats[]
  unusedTotal: number
  unused: SkillStats[]
  catalog: CatalogSkill[]
  updates: UpdateSkill[]
  skillDirs: { npx: string; opencode: string; claude: string }
}

export interface CatalogSkill {
  id: string
  total: number
  lastUsed: string | null
  installed: InstalledState
  builtin: boolean
  author: string
  repo: string | null
  stars: number | null
}

export interface UpdateSkill extends CatalogSkill {
  currentUpdatedAt: string | null
  latestUpdatedAt: string | null
  daysBehind: number | null
}

interface UninstallResult {
  ok: boolean
  method: "npx" | "rm" | "none"
  message: string
  removed: string[]
}

const DAY_MS = 86_400_000
const SKILL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._@-]*$/

function homeDir(): string {
  return process.env.OPENCODE_SKILL_USAGE_HOME || homedir()
}

export function skillsDirs() {
  const home = homeDir()
  const xdgConfig = process.env.XDG_CONFIG_HOME
  return {
    npx: join(home, ".agents", "skills"),
    opencode: join(xdgConfig || join(home, ".config"), "opencode", "skills"),
    claude: join(home, ".claude", "skills"),
    lock: join(home, ".agents", ".skill-lock.json"),
  }
}

function candidateDbPaths(): string[] {
  const home = homeDir()
  const dirs: string[] = []
  if (process.env.OPENCODE_SKILL_USAGE_DB) return [process.env.OPENCODE_SKILL_USAGE_DB]
  if (process.env.OPENCODE_DATA_DIR) dirs.push(process.env.OPENCODE_DATA_DIR)
  if (process.env.XDG_DATA_HOME) dirs.push(join(process.env.XDG_DATA_HOME, "opencode"))
  dirs.push(join(home, ".local", "share", "opencode"))
  dirs.push(join(home, "Library", "Application Support", "opencode"))
  if (process.platform === "win32") {
    if (process.env.LOCALAPPDATA) dirs.push(join(process.env.LOCALAPPDATA, "opencode"))
    if (process.env.APPDATA) dirs.push(join(process.env.APPDATA, "opencode"))
  }
  return dirs.map((dir) => join(dir, "opencode.db"))
}

function resolveDatabasePath(): string {
  for (const candidate of candidateDbPaths()) {
    if (existsSync(candidate)) return candidate
  }
  throw new Error(
    "Could not find the local OpenCode database (opencode.db). " +
      "Set OPENCODE_SKILL_USAGE_DB to the database path if your setup stores it elsewhere.",
  )
}

function readCalls(dbPath: string): RawCall[] {
  const db = new Database(dbPath, { readonly: true })
  try {
    const tables = new Set(
      (db.query("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map(
        (row) => row.name,
      ),
    )
    if (!tables.has("session_message")) {
      throw new Error("Unsupported OpenCode database schema: session_message table is missing.")
    }

    const calls: RawCall[] = []
    const seen = new Set<string>()
    const push = (row: any) => {
      const skill = typeof row?.skill === "string" ? row.skill.trim() : ""
      const time = Number(row?.time)
      if (!skill || !Number.isFinite(time)) return
      const sessionId = String(row?.sessionId ?? "")
      const callId = row?.callId ? String(row.callId) : null
      const dedupeKey = callId ? `${sessionId}:${callId}` : `${sessionId}:${time}:${skill}`
      if (seen.has(dedupeKey)) return
      seen.add(dedupeKey)
      calls.push({ sessionId, callId, time, skill })
    }

    // Recent tool parts are stored normalized in session_part.
    if (tables.has("session_part")) {
      const partRows = db
        .query(
          `SELECT p.session_id AS sessionId,
                  p.time_created AS time,
                  COALESCE(json_extract(p.data, '$.id'), p.call_id) AS callId,
                  COALESCE(json_extract(p.data, '$.state.input.id'),
                           json_extract(p.data, '$.state.input.name')) AS skill
           FROM session_part p
           WHERE p.type = 'tool'
             AND json_extract(p.data, '$.name') = 'skill'`,
        )
        .all()
      for (const row of partRows as any[]) push(row)
    }

    // Older / compacted assistant messages keep their content inline in session_message.data.
    const messageRows = db
      .query(
        `SELECT m.session_id AS sessionId,
                COALESCE(json_extract(je.value, '$.time.created'), m.time_created) AS time,
                json_extract(je.value, '$.id') AS callId,
                COALESCE(json_extract(je.value, '$.state.input.id'),
                         json_extract(je.value, '$.state.input.name')) AS skill
         FROM session_message m, json_each(m.data, '$.content') je
         WHERE m.type = 'assistant'
           AND json_extract(je.value, '$.type') = 'tool'
           AND json_extract(je.value, '$.name') = 'skill'`,
      )
      .all()
    for (const row of messageRows as any[]) push(row)

    return calls
  } finally {
    db.close()
  }
}

function pad2(value: number): string {
  return String(value).padStart(2, "0")
}

function dayKey(ms: number): string {
  const date = new Date(ms)
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function startOfToday(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function listDays(first: string, last: string): string[] {
  const [fy, fm, fd] = first.split("-").map(Number)
  const [ly, lm, ld] = last.split("-").map(Number)
  const start = new Date(fy, fm - 1, fd)
  const end = new Date(ly, lm - 1, ld)
  const days: string[] = []
  for (let cursor = start; cursor.getTime() <= end.getTime() && days.length < 3650; ) {
    days.push(dayKey(cursor.getTime()))
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)
  }
  return days
}

function pathExists(target: string): boolean {
  try {
    lstatSync(target)
    return true
  } catch {
    return false
  }
}

function installedState(id: string): InstalledState {
  const dirs = skillsDirs()
  return {
    npx: pathExists(join(dirs.npx, id)),
    opencode: pathExists(join(dirs.opencode, id)),
    claude: pathExists(join(dirs.claude, id)),
  }
}

interface AuthorDeps {
  dirs: ReturnType<typeof skillsDirs>
  lockSources: Record<string, string>
}

function loadAuthorDeps(): AuthorDeps {
  const dirs = skillsDirs()
  const lockSources: Record<string, string> = {}
  try {
    const lock = JSON.parse(readFileSync(dirs.lock, "utf8"))
    for (const [id, entry] of Object.entries(lock?.skills ?? {})) {
      const source = (entry as { source?: unknown })?.source
      if (typeof source === "string" && source.trim()) lockSources[id] = source.trim()
    }
  } catch {
    // Lock file is optional (e.g. skills installed only into the OpenCode config folder).
  }
  return { dirs, lockSources }
}

function unquoteYaml(value: string): string {
  const trimmed = value.trim()
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed)
    } catch {
      return trimmed.slice(1, -1)
    }
  }
  if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replace(/''/g, "'")
  }
  return trimmed
}

function readFrontmatterAuthor(skillFile: string): string {
  try {
    const content = readFileSync(skillFile, "utf8").slice(0, 12_000)
    const match = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/)
    if (!match) return ""
    const frontmatter = match[1]
    const topLevel = frontmatter.match(/^author\s*:\s*(.+)$/im)
    if (topLevel) return unquoteYaml(topLevel[1])
    const metadata = frontmatter.match(/^metadata\s*:\s*\r?\n((?:[ \t]+.*\r?\n?)*)/m)
    if (metadata) {
      const nested = metadata[1].match(/^\s+author\s*:\s*(.+)$/im)
      if (nested) return unquoteYaml(nested[1])
    }
    return ""
  } catch {
    return ""
  }
}

function normalizeSourceAuthor(source: string): string {
  const value = source.trim()
  if (!value) return ""
  // Local folder source (e.g. C:\Users\me\.volcengine\agent-toolkit) -> parent folder name, else base name.
  if (/^[A-Za-z]:[\\/]/.test(value) || value.startsWith("/") || value.startsWith(".") || value.includes("\\")) {
    const parts = value.replace(/[\\/]+$/, "").split(/[\\/]/)
    const base = parts[parts.length - 1] || ""
    const parent = (parts[parts.length - 2] || "").replace(/^\.+/, "")
    return parent || base.replace(/^\.+/, "") || value
  }
  // GitHub-style owner/repo -> owner name.
  if (/^[^/\s]+\/[^/\s]+$/.test(value)) return value.split("/")[0]
  // Domain source (e.g. open.feishu.cn) -> second-level label (feishu).
  if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(value)) {
    const labels = value.split(".").filter(Boolean)
    return labels.length >= 2 ? labels[labels.length - 2] : value
  }
  return value
}

const authorCache = new Map<string, string>()

function resolveAuthor(id: string, installed: InstalledState, builtin: boolean, deps: AuthorDeps): string {
  if (builtin) return "OpenCode"
  const cacheKey = `${id}|${installed.npx ? 1 : 0}${installed.opencode ? 1 : 0}${installed.claude ? 1 : 0}`
  const cached = authorCache.get(cacheKey)
  if (cached !== undefined) return cached
  const files: string[] = []
  if (installed.npx) files.push(join(deps.dirs.npx, id, "SKILL.md"))
  if (installed.opencode) files.push(join(deps.dirs.opencode, id, "SKILL.md"))
  if (installed.claude) files.push(join(deps.dirs.claude, id, "SKILL.md"))
  let author = ""
  for (const file of files) {
    author = readFrontmatterAuthor(file)
    if (author) break
  }
  if (!author) {
    const source = deps.lockSources[id]
    if (source) author = normalizeSourceAuthor(source)
  }
  if (!author) author = "unknown"
  authorCache.set(cacheKey, author)
  return author
}

export function collectStats(input: StatsInput, options: StatsOptions = {}): StatsResult {
  const days = input?.days === undefined ? 30 : input.days
  const includeBuiltins = input?.includeBuiltins === true
  const builtinIds = options.builtinIds ?? new Set<string>()
  const dbPath = resolveDatabasePath()
  const allCalls = readCalls(dbPath)

  let startMs: number | null = null
  let firstDate: string | null = null
  let lastDate: string | null = null
  if (days !== null) {
    const end = startOfToday()
    const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (days - 1))
    startMs = start.getTime()
    firstDate = dayKey(start.getTime())
    lastDate = dayKey(end.getTime())
  }

  const filtered = allCalls.filter((call) => {
    if (startMs !== null && call.time < startMs) return false
    if (!includeBuiltins && builtinIds.has(call.skill)) return false
    return true
  })
  const allTime = new Map<string, { total: number; last: string }>()
  for (const call of allCalls) {
    const date = dayKey(call.time)
    const bucket = allTime.get(call.skill)
    if (!bucket) allTime.set(call.skill, { total: 1, last: date })
    else {
      bucket.total += 1
      if (date > bucket.last) bucket.last = date
    }
  }
  const dayTotals = new Map<string, number>()
  const skillMap = new Map<string, { total: number; daily: Map<string, number> }>()

  for (const call of filtered) {
    const date = dayKey(call.time)
    dayTotals.set(date, (dayTotals.get(date) ?? 0) + 1)
    let bucket = skillMap.get(call.skill)
    if (!bucket) {
      bucket = { total: 0, daily: new Map() }
      skillMap.set(call.skill, bucket)
    }
    bucket.total += 1
    bucket.daily.set(date, (bucket.daily.get(date) ?? 0) + 1)
  }

  if (days === null && dayTotals.size > 0) {
    const dates = [...dayTotals.keys()].sort()
    firstDate = dates[0]
    lastDate = dates[dates.length - 1]
  }

  const daily = firstDate && lastDate ? listDays(firstDate, lastDate).map((date) => ({ date, calls: dayTotals.get(date) ?? 0 })) : []

  const skills: SkillStats[] = [...skillMap.entries()]
    .map(([id, bucket]) => ({
      id,
      total: bucket.total,
      daily: [...bucket.daily.entries()]
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      installed: installedState(id),
      builtin: builtinIds.has(id),
      author: "",
      repo: null,
      stars: null,
    }))
    .sort((a, b) => b.total - a.total || a.id.localeCompare(b.id))

  const authorDeps = loadAuthorDeps()
  for (const skill of skills) {
    skill.author = resolveAuthor(skill.id, skill.installed, skill.builtin, authorDeps)
  }

  // Never-called skills: registered, non-built-in skills with zero calls across all time.
  const calledIds = new Set(allCalls.map((call) => call.skill))
  const unusedPool: SkillStats[] = []
  const seenUnused = new Set<string>()
  for (const entry of options.registered ?? []) {
    const id = String(entry?.id ?? "").trim()
    if (!id || seenUnused.has(id) || builtinIds.has(id) || calledIds.has(id)) continue
    seenUnused.add(id)
    unusedPool.push({
      id,
      total: 0,
      daily: [],
      installed: installedState(id),
      builtin: false,
      author: "",
      repo: null,
      stars: null,
    })
  }
  if (includeBuiltins) {
    for (const id of builtinIds) {
      if (!id || seenUnused.has(id) || calledIds.has(id)) continue
      seenUnused.add(id)
      unusedPool.push({
        id,
        total: 0,
        daily: [],
        installed: { npx: false, opencode: false, claude: false },
        builtin: true,
        author: "OpenCode",
        repo: null,
        stars: null,
      })
    }
  }
  const unused = unusedPool.sort((a, b) => a.id.localeCompare(b.id))
  for (const skill of unused) {
    skill.author = resolveAuthor(skill.id, skill.installed, skill.builtin, authorDeps)
  }

  const catalogMap = new Map<string, CatalogSkill>()
  for (const entry of options.registered ?? []) {
    const id = String(entry?.id ?? "").trim()
    if (!id || catalogMap.has(id) || builtinIds.has(id)) continue
    const installed = installedState(id)
    const stats = allTime.get(id)
    catalogMap.set(id, {
      id,
      total: stats?.total ?? 0,
      lastUsed: stats?.last ?? null,
      installed,
      builtin: false,
      author: resolveAuthor(id, installed, false, authorDeps),
      repo: null,
      stars: null,
    })
  }
  if (includeBuiltins) {
    for (const id of builtinIds) {
      if (catalogMap.has(id)) continue
      const stats = allTime.get(id)
      catalogMap.set(id, {
        id,
        total: stats?.total ?? 0,
        lastUsed: stats?.last ?? null,
        installed: { npx: false, opencode: false, claude: false },
        builtin: true,
        author: "OpenCode",
        repo: null,
        stars: null,
      })
    }
  }
  const catalog = [...catalogMap.values()].sort((a, b) => a.id.localeCompare(b.id))
  const dirs = skillsDirs()

  return {
    generatedAt: Date.now(),
    days,
    totalCalls: filtered.length,
    totalSkills: skills.length,
    activeDays: dayTotals.size,
    firstDate,
    lastDate,
    daily,
    skills,
    unusedTotal: unusedPool.length,
    unused,
    catalog,
    updates: [],
    skillDirs: {
      npx: dirs.npx,
      opencode: dirs.opencode,
      claude: dirs.claude,
    },
  }
}

function lockHasSkill(id: string): boolean {
  try {
    const raw = readFileSync(skillsDirs().lock, "utf8")
    const lock = JSON.parse(raw)
    return Boolean(lock?.skills && Object.prototype.hasOwnProperty.call(lock.skills, id))
  } catch {
    return false
  }
}

function removeLockEntry(id: string): void {
  const lockPath = skillsDirs().lock
  try {
    if (!existsSync(lockPath)) return
    const raw = readFileSync(lockPath, "utf8")
    const lock = JSON.parse(raw)
    if (!lock?.skills || !Object.prototype.hasOwnProperty.call(lock.skills, id)) return
    delete lock.skills[id]
    writeFileSync(lockPath, JSON.stringify(lock, null, 2))
  } catch {
    // Best-effort cleanup only; the skill directory is already gone.
  }
}

function removePath(target: string): void {
  const stat = lstatSync(target)
  if (stat.isSymbolicLink()) {
    try {
      unlinkSync(target)
      return
    } catch {}
    try {
      rmdirSync(target)
      return
    } catch {}
    rmSync(target, { recursive: false, force: true })
    return
  }
  if (stat.isDirectory()) {
    rmSync(target, { recursive: true, force: true })
    return
  }
  unlinkSync(target)
}

async function runNpxRemove(id: string): Promise<{ ok: boolean; error: string }> {
  const args = ["-y", "skills", "remove", "-g", id, "-y"]
  let proc: ReturnType<typeof Bun.spawn>
  try {
    if (process.platform === "win32") {
      proc = Bun.spawn(["cmd.exe", "/d", "/s", "/c", `npx ${args.join(" ")}`], {
        stdin: "ignore",
        stdout: "pipe",
        stderr: "pipe",
        cwd: homeDir(),
        env: process.env,
      })
    } else {
      proc = Bun.spawn(["npx", ...args], {
        stdin: "ignore",
        stdout: "pipe",
        stderr: "pipe",
        cwd: homeDir(),
        env: process.env,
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

export async function uninstallSkill(input: UninstallInput): Promise<UninstallResult> {
  const id = String(input?.skill ?? "").trim()
  if (!id || !SKILL_ID_RE.test(id)) {
    return { ok: false, method: "none", message: "Invalid skill id.", removed: [] }
  }

  const dirs = skillsDirs()
  const targets = [
    { path: join(dirs.npx, id), key: "npx" as const },
    { path: join(dirs.opencode, id), key: "opencode" as const },
    { path: join(dirs.claude, id), key: "claude" as const },
  ].filter((target) => pathExists(target.path))

  if (targets.length === 0) {
    return {
      ok: false,
      method: "none",
      message: `Skill "${id}" is not installed in any global skill directory.`,
      removed: [],
    }
  }

  const npxPath = join(dirs.npx, id)
  const npxManaged = pathExists(npxPath) || lockHasSkill(id)
  let npxError = ""
  let npxSucceeded = false
  const removed = new Set<string>()

  // 1) Prefer the official CLI when the skill is npx-managed.
  if (npxManaged) {
    const result = await runNpxRemove(id)
    if (result.ok && !pathExists(npxPath)) {
      npxSucceeded = true
      removed.add(npxPath)
    } else {
      npxError = result.error || "npx did not remove the skill directory"
    }
  }

  // 2) Fallback (or cleanup of remaining copies): delete the skill directories directly.
  for (const target of targets) {
    if (!pathExists(target.path)) continue
    try {
      removePath(target.path)
      removed.add(target.path)
    } catch (error) {
      if (npxSucceeded) continue
      return {
        ok: false,
        method: "none",
        message: `Failed to remove ${target.path}: ${String(error).slice(0, 200)}`,
        removed: [...removed],
      }
    }
  }
  if (npxSucceeded || removed.size > 0) {
    authorCache.clear()
    removeLockEntry(id)
  }

  if (removed.size === 0) {
    return {
      ok: false,
      method: "none",
      message: `Failed to uninstall "${id}".${npxError ? ` npx: ${npxError}` : ""}`,
      removed: [],
    }
  }

  if (npxSucceeded) {
    return {
      ok: true,
      method: "npx",
      message: `Removed "${id}" using npx skills.`,
      removed: [...removed],
    }
  }
  return {
    ok: true,
    method: "rm",
    message: `Removed "${id}" by deleting its directory.${npxError ? ` (npx failed: ${npxError})` : ""}`.slice(0, 400),
    removed: [...removed],
  }
}
