import { Plugin } from "@opencode/plugin"
import { attachGithubStars } from "./github-stars.js"
import { SkillUsageRpc } from "./rpc.js"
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
        return result
      },
      uninstall: async (input) => uninstallSkill(input as { skill: string }),
    })
  },
})
