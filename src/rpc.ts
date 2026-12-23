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

const updateSkillSchema = {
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
    currentUpdatedAt: { anyOf: [{ type: "string" }, { type: "null" }] },
    latestUpdatedAt: { anyOf: [{ type: "string" }, { type: "null" }] },
    daysBehind: { anyOf: [{ type: "integer" }, { type: "null" }] },
  },
  required: [
    "id",
    "total",
    "lastUsed",
    "installed",
    "builtin",
    "author",
    "repo",
    "stars",
    "currentUpdatedAt",
    "latestUpdatedAt",
    "daysBehind",
  ],
  additionalProperties: false,
} as const

const configSchema = {
  type: "object",
  properties: {
    githubMode: { type: "string", enum: ["direct", "ghproxy", "custom"] },
    githubMirrorUrl: { type: "string" },
    proxyEnabled: { type: "boolean" },
    proxyProtocol: { type: "string", enum: ["http", "https", "socks5"] },
    proxyHost: { type: "string" },
    proxyPort: { type: "integer", minimum: 1, maximum: 65535 },
    timeoutMs: { type: "integer", minimum: 1000, maximum: 60000 },
    useGhToken: { type: "boolean" },
    updatesCacheTtlHours: { type: "integer", minimum: 1, maximum: 168 },
  },
  required: [
    "githubMode",
    "githubMirrorUrl",
    "proxyEnabled",
    "proxyProtocol",
    "proxyHost",
    "proxyPort",
    "timeoutMs",
    "useGhToken",
    "updatesCacheTtlHours",
  ],
  additionalProperties: false,
} as const

const emptyInputSchema = {
  type: "object",
  properties: {},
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
          /** GitHub-locked skills whose local folder hash differs from the upstream default branch. */
          updates: { type: "array", items: updateSkillSchema },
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
          "updates",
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
    upgrade: {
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
          method: { type: "string", enum: ["npx", "download", "none"] },
          message: { type: "string" },
        },
        required: ["ok", "method", "message"],
        additionalProperties: false,
      },
    },
    getSettings: {
      input: emptyInputSchema,
      output: configSchema,
    },
    saveSettings: {
      input: configSchema,
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          message: { type: "string" },
          config: configSchema,
        },
        required: ["ok", "message", "config"],
        additionalProperties: false,
      },
    },
    testConnection: {
      input: configSchema,
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          latencyMs: { type: "integer" },
          message: { type: "string" },
        },
        required: ["ok", "latencyMs", "message"],
        additionalProperties: false,
      },
    },
    clearCache: {
      input: emptyInputSchema,
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          removed: { type: "array", items: { type: "string" } },
        },
        required: ["ok", "removed"],
        additionalProperties: false,
      },
    },
  },
  events: {},
})
