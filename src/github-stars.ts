import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { fetchGithub, loadConfig, validateConfig, type PluginConfig } from "./config.js"

export interface StarTarget {
  id: string
  repo: string | null
  stars: number | null
}

interface StarsCacheEntry {
  repo: string
  stars: number | null
  fetchedAt: number
  failedAt?: number
}

interface StarsCache {
  version: number
  repos: Record<string, StarsCacheEntry>
}

interface FetchResult {
  ok: boolean
  stars: number | null
  rateLimited: boolean
}

const STARS_TTL_MS = 24 * 60 * 60 * 1000
const FAILURE_RETRY_MS = 10 * 60 * 1000
const FETCH_CONCURRENCY = 4
const GH_TOKEN_TIMEOUT_MS = 4000

let ghTokenLoaded = false
let ghTokenValue: string | null = null

function homeDir(): string {
  return process.env.OPENCODE_SKILL_USAGE_HOME || homedir()
}

function lockPath(): string {
  return join(homeDir(), ".agents", ".skill-lock.json")
}

function cachePath(): string {
  if (process.env.OPENCODE_SKILL_USAGE_STARS_CACHE) return process.env.OPENCODE_SKILL_USAGE_STARS_CACHE
  const home = homeDir()
  if (process.env.OPENCODE_DATA_DIR) return join(process.env.OPENCODE_DATA_DIR, "skill-usage", "stars-cache.json")
  if (process.env.XDG_DATA_HOME) return join(process.env.XDG_DATA_HOME, "opencode", "skill-usage", "stars-cache.json")
  return join(home, ".local", "share", "opencode", "skill-usage", "stars-cache.json")
}

function normalizeRepo(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim().replace(/\.git$/i, "")
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)) return null
  return trimmed
}

function parseGithubUrl(value: unknown): string | null {
  if (typeof value !== "string") return null
  const match = value.trim().match(/^https?:\/\/github\.com\/([^/\s]+\/[^/\s#?]+)/i)
  if (!match) return null
  return normalizeRepo(match[1])
}

/** Skill id -> GitHub `owner/repo`, read from the `npx skills` global lock file. */
function readLockRepos(): Map<string, string> {
  const repos = new Map<string, string>()
  try {
    if (!existsSync(lockPath())) return repos
    const lock = JSON.parse(readFileSync(lockPath(), "utf8"))
    const skills = lock?.skills
    if (!skills || typeof skills !== "object") return repos
    for (const [id, entry] of Object.entries(skills)) {
      if (!entry || typeof entry !== "object") continue
      const sourceType = String((entry as { sourceType?: unknown }).sourceType ?? "")
      if (sourceType !== "github") continue
      const source = entry as { source?: unknown; sourceUrl?: unknown }
      const repo = normalizeRepo(source.source) ?? parseGithubUrl(source.sourceUrl)
      if (repo) repos.set(id, repo)
    }
  } catch {
    // Lock file is optional; without it no skill shows GitHub stars.
  }
  return repos
}

export function readGhToken(): string | null {
  if (ghTokenLoaded) return ghTokenValue
  ghTokenLoaded = true
  try {
    const output = execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      timeout: GH_TOKEN_TIMEOUT_MS,
      windowsHide: true,
      stdio: ["ignore", "pipe", "ignore"],
    })
    const token = output.trim()
    ghTokenValue = token.length > 0 ? token : null
  } catch {
    ghTokenValue = null
  }
  return ghTokenValue
}

async function fetchRepoStars(repo: string, token: string | null, config: PluginConfig): Promise<FetchResult> {
  let response: Response
  try {
    response = await fetchGithub(`https://api.github.com/repos/${repo}`, config, token)
  } catch {
    return { ok: false, stars: null, rateLimited: false }
  }

  if (response.ok) {
    try {
      const body = (await response.json()) as { stargazers_count?: unknown }
      const stars = Number(body?.stargazers_count)
      if (Number.isFinite(stars)) {
        return { ok: true, stars: Math.max(0, Math.floor(stars)), rateLimited: false }
      }
    } catch {
      // Fall through to a failed result.
    }
    return { ok: false, stars: null, rateLimited: false }
  }

  const remaining = response.headers.get("x-ratelimit-remaining")
  let bodyText = ""
  try {
    bodyText = await response.text()
  } catch {}
  const rateLimited =
    response.status === 429 || (response.status === 403 && (remaining === "0" || /rate limit/i.test(bodyText)))
  return { ok: false, stars: null, rateLimited }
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

function readCache(): StarsCache {
  try {
    const raw = JSON.parse(readFileSync(cachePath(), "utf8"))
    if (raw && typeof raw === "object" && raw.repos && typeof raw.repos === "object") {
      return { version: 1, repos: { ...raw.repos } }
    }
  } catch {}
  return { version: 1, repos: {} }
}

function writeCache(cache: StarsCache): void {
  try {
    const file = cachePath()
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(cache, null, 2))
  } catch {
    // A read-only data folder should not break the stats panel.
  }
}

function isStale(entry: StarsCacheEntry | undefined, now: number): boolean {
  if (!entry) return true
  if (now - entry.fetchedAt <= STARS_TTL_MS) return false
  if (entry.failedAt && now - entry.failedAt < FAILURE_RETRY_MS) return false
  return true
}

async function refreshCache(repos: string[]): Promise<StarsCache> {
  const cache = readCache()
  const now = Date.now()
  const needed = repos.filter((repo) => isStale(cache.repos[repo.toLowerCase()], now))
  if (needed.length === 0) return cache
  const config = loadConfig()

  let token: string | null = null
  const applyResult = (repo: string, result: FetchResult) => {
    const key = repo.toLowerCase()
    const previous = cache.repos[key]
    if (result.ok && result.stars !== null) {
      cache.repos[key] = { repo, stars: result.stars, fetchedAt: Date.now() }
    } else {
      cache.repos[key] = {
        repo,
        stars: previous?.stars ?? null,
        fetchedAt: previous?.fetchedAt ?? 0,
        failedAt: Date.now(),
      }
    }
  }

  const firstPass = await mapLimit(needed, FETCH_CONCURRENCY, async (repo) => ({
    repo,
    result: await fetchRepoStars(repo, null, config),
  }))
  const rateLimited = firstPass.filter((entry) => entry.result.rateLimited).map((entry) => entry.repo)
  for (const entry of firstPass) {
    if (!entry.result.rateLimited) applyResult(entry.repo, entry.result)
  }

  // Anonymous quota exhausted: read the local `gh` CLI token if enabled and retry those repos.
  if (rateLimited.length > 0 && config.useGhToken) {
    token = readGhToken()
  }
  if (rateLimited.length > 0 && token) {
    const retried = await mapLimit(rateLimited, FETCH_CONCURRENCY, async (repo) => ({
      repo,
      result: await fetchRepoStars(repo, token, config),
    }))
    for (const entry of retried) applyResult(entry.repo, entry.result)
  } else {
    for (const repo of rateLimited) applyResult(repo, { ok: false, stars: null, rateLimited: true })
  }

  writeCache(cache)
  return cache
}

export function clearStarsCache(): string | null {
  const file = cachePath()
  try {
    if (existsSync(file)) {
      rmSync(file, { force: true })
      return file
    }
  } catch {}
  return null
}

export interface ConnectionTestResult {
  ok: boolean
  latencyMs: number
  message: string
}

export async function testGithubConnection(input?: unknown): Promise<ConnectionTestResult> {
  const validated = input === undefined ? { ok: true, config: loadConfig(), message: "" } : validateConfig(input)
  if (!validated.ok) return { ok: false, latencyMs: 0, message: validated.message }
  const config = validated.config
  const token = config.useGhToken ? readGhToken() : null
  const started = Date.now()
  try {
    const response = await fetchGithub("https://api.github.com/rate_limit", config, token)
    const latencyMs = Date.now() - started
    if (response.ok) return { ok: true, latencyMs, message: `HTTP ${response.status}` }
    let text = ""
    try {
      text = await response.text()
    } catch {}
    return {
      ok: false,
      latencyMs,
      message: `HTTP ${response.status}${text ? `: ${text.slice(0, 160)}` : ""}`,
    }
  } catch (error) {
    return { ok: false, latencyMs: Date.now() - started, message: String(error).slice(0, 200) }
  }
}

/**
 * Resolve GitHub star counts for the stats/catalog items.
 *
 * Only skills recorded in the `npx skills` global lock file with a GitHub source
 * (`sourceType: "github"`) get a repo and star count; everything else gets `null`.
 */
export async function attachGithubStars(groups: StarTarget[][]): Promise<void> {
  const lockRepos = readLockRepos()
  const items = groups.flat()
  if (lockRepos.size === 0) {
    for (const item of items) {
      item.repo = null
      item.stars = null
    }
    return
  }

  const cache = await refreshCache([...new Set(lockRepos.values())])
  for (const item of items) {
    const repo = lockRepos.get(item.id) ?? null
    item.repo = repo
    if (!repo) {
      item.stars = null
      continue
    }
    const entry = cache.repos[repo.toLowerCase()]
    item.stars = entry && typeof entry.stars === "number" ? entry.stars : null
  }
}
