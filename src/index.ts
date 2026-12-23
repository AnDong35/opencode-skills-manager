import { Plugin } from "@opencode/plugin"
import { loadConfig, saveConfig } from "./config.js"
import { attachGithubStars, clearStarsCache, testGithubConnection } from "./github-stars.js"
import { SkillUsageRpc } from "./rpc.js"
import { clearUpdatesCache, collectOutdatedSkills, upgradeSkill } from "./skill-updates.js"
import { collectStats, uninstallSkill } from "./stats.js"

const FALLBACK_BUILTIN_IDS = ["browser", "opencode", "report"]

interface SkillCatalog {
  builtinIds: Set<string>
  registered: { id: string }[]
}

export default Plugin.define({
  id: "skill-usage",
  async setup(ctx) {
    async function skillCatalog(): Promise<SkillCatalog> {
      try {
        const result = await ctx.skill.list()
        const builtinIds = new Set<string>()
        const registered: { id: string }[] = []
        for (const skill of result?.data ?? []) {
          if (typeof skill?.path === "string" && skill.path.startsWith("skill://")) {
            builtinIds.add(skill.id)
            continue
          }
          registered.push({ id: skill.id })
        }
        return { builtinIds, registered }
      } catch {
        return { builtinIds: new Set(FALLBACK_BUILTIN_IDS), registered: [] }
      }
    }

    await ctx.rpc.register(SkillUsageRpc, {
      stats: async (input) => {
        const catalog = await skillCatalog()
        const result = collectStats((input ?? {}) as { days?: number | null; includeBuiltins?: boolean }, {
          builtinIds: catalog.builtinIds,
          registered: catalog.registered,
        })
        await attachGithubStars([result.skills, result.unused, result.catalog])
        result.updates = await collectOutdatedSkills(result.catalog)
        return result
      },
      uninstall: async (input) => uninstallSkill(input as { skill: string }),
      upgrade: async (input) => upgradeSkill(input as { skill: string }),
      getSettings: async () => loadConfig(),
      saveSettings: async (input) => {
        const before = loadConfig()
        const result = saveConfig(input)
        if (result.ok) {
          const networkKeys = [
            "githubMode",
            "githubMirrorUrl",
            "proxyEnabled",
            "proxyProtocol",
            "proxyHost",
            "proxyPort",
            "useGhToken",
          ] as const
          const networkChanged = networkKeys.some((key) => before[key] !== result.config[key])
          if (networkChanged) {
            clearStarsCache()
            clearUpdatesCache()
          }
        }
        return result
      },
      testConnection: async (input) => testGithubConnection(input),
      clearCache: async () => {
        const removed: string[] = []
        const stars = clearStarsCache()
        if (stars) removed.push(stars)
        const updates = clearUpdatesCache()
        if (updates) removed.push(updates)
        return { ok: true, removed }
      },
    })

    // Warm the update-check cache in the background so the first panel open is fast.
    void collectOutdatedSkills([]).catch(() => {})
  },
})
