import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"

export type GithubMode = "direct" | "ghproxy" | "custom"
export type ProxyProtocol = "http" | "https" | "socks5"

export interface PluginConfig {
  githubMode: GithubMode
  githubMirrorUrl: string
  proxyEnabled: boolean
  proxyProtocol: ProxyProtocol
  proxyHost: string
  proxyPort: number
  timeoutMs: number
  useGhToken: boolean
  updatesCacheTtlHours: number
}

export const DEFAULT_CONFIG: PluginConfig = {
  githubMode: "direct",
  githubMirrorUrl: "https://gh-proxy.com/",
  proxyEnabled: false,
  proxyProtocol: "http",
  proxyHost: "127.0.0.1",
  proxyPort: 7890,
  timeoutMs: 5000,
  useGhToken: true,
  updatesCacheTtlHours: 24,
}

const GITHUB_MODES: GithubMode[] = ["direct", "ghproxy", "custom"]
const PROXY_PROTOCOLS: ProxyProtocol[] = ["http", "https", "socks5"]
const TIMEOUT_VALUES = [5000, 10000, 20000, 30000]
const TTL_VALUES = [12, 24, 48, 72, 168, 360, 720]
export const GH_PROXY_PREFIX = "https://gh-proxy.com/"

export function homeDir(): string {
  return process.env.OPENCODE_SKILL_USAGE_HOME || homedir()
}

export function opencodeDataDir(): string {
  if (process.env.OPENCODE_DATA_DIR) return process.env.OPENCODE_DATA_DIR
  if (process.env.XDG_DATA_HOME) return join(process.env.XDG_DATA_HOME, "opencode")
  return join(homeDir(), ".local", "share", "opencode")
}

export function skillDataDir(): string {
  return join(opencodeDataDir(), "skill-usage")
}

export function configPath(): string {
  return process.env.OPENCODE_SKILL_USAGE_CONFIG || join(skillDataDir(), "config.json")
}

export function normalizeConfig(value: unknown): PluginConfig {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {}
  const githubMode = GITHUB_MODES.includes(source.githubMode as GithubMode)
    ? (source.githubMode as GithubMode)
    : DEFAULT_CONFIG.githubMode
  const mirrorUrl =
    typeof source.githubMirrorUrl === "string" && source.githubMirrorUrl.trim()
      ? source.githubMirrorUrl.trim()
      : DEFAULT_CONFIG.githubMirrorUrl
  const proxyProtocol = PROXY_PROTOCOLS.includes(source.proxyProtocol as ProxyProtocol)
    ? (source.proxyProtocol as ProxyProtocol)
    : DEFAULT_CONFIG.proxyProtocol
  const proxyHost =
    typeof source.proxyHost === "string" && source.proxyHost.trim() ? source.proxyHost.trim() : DEFAULT_CONFIG.proxyHost
  const parsedPort = Number(source.proxyPort)
  const proxyPort =
    Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535 ? parsedPort : DEFAULT_CONFIG.proxyPort
  const parsedTimeout = Number(source.timeoutMs)
  const timeoutMs = TIMEOUT_VALUES.includes(parsedTimeout) ? parsedTimeout : DEFAULT_CONFIG.timeoutMs
  const parsedTtl = Number(source.updatesCacheTtlHours)
  const updatesCacheTtlHours = TTL_VALUES.includes(parsedTtl) ? parsedTtl : DEFAULT_CONFIG.updatesCacheTtlHours
  return {
    githubMode,
    githubMirrorUrl: mirrorUrl,
    proxyEnabled: source.proxyEnabled === true,
    proxyProtocol,
    proxyHost,
    proxyPort,
    timeoutMs,
    useGhToken: source.useGhToken !== false,
    updatesCacheTtlHours,
  }
}

export function loadConfig(): PluginConfig {
  try {
    const raw = JSON.parse(readFileSync(configPath(), "utf8"))
    return normalizeConfig(raw)
  } catch {
    return { ...DEFAULT_CONFIG }
  }
}

export function validateConfig(value: unknown): { ok: boolean; config: PluginConfig; message: string } {
  const config = normalizeConfig(value)
  if (config.githubMode === "custom" && !/^https?:\/\/[^\s]+$/i.test(config.githubMirrorUrl)) {
    return { ok: false, config, message: "Custom mirror URL must start with http:// or https://" }
  }
  if (config.proxyEnabled && !config.proxyHost.trim()) {
    return { ok: false, config, message: "Proxy host is required when the proxy is enabled" }
  }
  return { ok: true, config, message: "" }
}

export interface SaveConfigResult {
  ok: boolean
  config: PluginConfig
  message: string
}

export function saveConfig(value: unknown): SaveConfigResult {
  const validated = validateConfig(value)
  if (!validated.ok) return validated
  try {
    const file = configPath()
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(validated.config, null, 2))
    return { ok: true, config: validated.config, message: "Settings saved." }
  } catch (error) {
    return { ok: false, config: validated.config, message: `Failed to save settings: ${String(error).slice(0, 200)}` }
  }
}

export function rewriteGithubUrl(url: string, config: PluginConfig): string {
  if (config.githubMode === "direct") return url
  const prefix = (config.githubMode === "ghproxy" ? GH_PROXY_PREFIX : config.githubMirrorUrl).trim()
  if (!prefix) return url
  return `${prefix.replace(/\/+$/, "")}/${url}`
}

export function proxyUrlFor(config: PluginConfig): string | null {
  if (!config.proxyEnabled) return null
  const host = config.proxyHost.trim()
  if (!host) return null
  const wrappedHost = host.includes(":") && !host.startsWith("[") ? `[${host}]` : host
  return `${config.proxyProtocol}://${wrappedHost}:${config.proxyPort}`
}

export interface GithubFetchOptions {
  headers?: Record<string, string>
  timeoutMs?: number
}

export function fetchGithub(
  url: string,
  config: PluginConfig,
  token: string | null,
  options: GithubFetchOptions = {},
): Promise<Response> {
  const headers: Record<string, string> = {
    "User-Agent": "OpenCode-Skills-Manager",
    ...(options.headers || {}),
  }
  if (!("Accept" in headers)) headers.Accept = "application/vnd.github+json"
  if (!("X-GitHub-Api-Version" in headers)) headers["X-GitHub-Api-Version"] = "2022-11-28"
  if (token && !("Authorization" in headers)) headers.Authorization = `Bearer ${token}`
  const init: Record<string, unknown> = {
    headers,
    signal: AbortSignal.timeout(options.timeoutMs ?? config.timeoutMs),
  }
  const proxy = proxyUrlFor(config)
  if (proxy) init.proxy = proxy
  return fetch(rewriteGithubUrl(url, config), init as RequestInit)
}
