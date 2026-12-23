import { Rpc } from "@opencode/plugin/rpc"

const skillItemSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    total: { type: "integer" },
    daily: {
      type: "array",
      items: {
        type: "object",
        properties: {
          date: { type: "string" },
          count: { type: "integer" },
        },
        required: ["date", "count"],
        additionalProperties: false,
      },
    },
    installed: {
      type: "object",
      properties: {
        npx: { type: "boolean" },
        opencode: { type: "boolean" },
        claude: { type: "boolean" },
      },
      required: ["npx", "opencode", "claude"],
      additionalProperties: false,
    },
    builtin: { type: "boolean" },
    author: { type: "string" },
    repo: { anyOf: [{ type: "string" }, { type: "null" }] },
    stars: { anyOf: [{ type: "integer" }, { type: "null" }] },
  },
  required: ["id", "total", "daily", "installed", "builtin", "author", "repo", "stars"],
  additionalProperties: false,
} as const

const catalogSkillSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    total: { type: "integer" },
    lastUsed: { anyOf: [{ type: "string" }, { type: "null" }] },
    installed: {
      type: "object",
      properties: {
        npx: { type: "boolean" },
        opencode: { type: "boolean" },
        claude: { type: "boolean" },
      },
      required: ["npx", "opencode", "claude"],
      additionalProperties: false,
    },
    builtin: { type: "boolean" },
    author: { type: "string" },
    repo: { anyOf: [{ type: "string" }, { type: "null" }] },
    stars: { anyOf: [{ type: "integer" }, { type: "null" }] },
  },
  required: ["id", "total", "lastUsed", "installed", "builtin", "author", "repo", "stars"],
  additionalProperties: false,
} as const

/**
 * RPC contract between the server half (database + uninstall logic) and the
 * GUI half (window panel).
 */
export const SkillUsageRpc = Rpc.define({
  id: "skill-usage",
  methods: {
    stats: {
      input: {
        type: "object",
        properties: {
          /** Calendar days to include (including today). `null` means all time. */
          days: {
            anyOf: [{ type: "integer", minimum: 1, maximum: 3650 }, { type: "null" }],
          },
          /** Include OpenCode built-in skills (browser, opencode, report). Defaults to false. */
          includeBuiltins: { type: "boolean" },
          /** Deprecated: kept for compatibility with older GUI builds; ignored. */
          unusedSeed: { type: "string" },
        },
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          generatedAt: { type: "number" },
          days: { anyOf: [{ type: "integer" }, { type: "null" }] },
          totalCalls: { type: "integer" },
          totalSkills: { type: "integer" },
          activeDays: { type: "integer" },
          firstDate: { anyOf: [{ type: "string" }, { type: "null" }] },
          lastDate: { anyOf: [{ type: "string" }, { type: "null" }] },
          daily: {
            type: "array",
            items: {
              type: "object",
              properties: {
                date: { type: "string" },
                calls: { type: "integer" },
              },
              required: ["date", "calls"],
              additionalProperties: false,
            },
          },
          skills: { type: "array", items: skillItemSchema },
          /** Total number of installed (non-built-in) skills that have never been called. */
          unusedTotal: { type: "integer" },
          /** All installed (non-built-in) skills that have never been called; the GUI paginates them. */
          unused: { type: "array", items: skillItemSchema },
          /** Every installed / registered skill with all-time totals, for live search. */
          catalog: { type: "array", items: catalogSkillSchema },
          /** Absolute install folders for the three skill locations on this machine. */
          skillDirs: {
            type: "object",
            properties: {
              npx: { type: "string" },
              opencode: { type: "string" },
              claude: { type: "string" },
            },
            required: ["npx", "opencode", "claude"],
            additionalProperties: false,
          },
        },
        required: [
          "generatedAt",
          "days",
          "totalCalls",
          "totalSkills",
          "activeDays",
          "firstDate",
          "lastDate",
          "daily",
          "skills",
          "unusedTotal",
          "unused",
          "catalog",
          "skillDirs",
        ],
        additionalProperties: false,
      },
    },
    uninstall: {
      input: {
        type: "object",
        properties: {
          skill: { type: "string", minLength: 1 },
        },
        required: ["skill"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          method: { type: "string", enum: ["npx", "rm", "none"] },
          message: { type: "string" },
          removed: { type: "array", items: { type: "string" } },
        },
        required: ["ok", "method", "message", "removed"],
        additionalProperties: false,
      },
    },
  },
  events: {},
})
