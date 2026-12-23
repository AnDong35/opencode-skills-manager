# OpenCode Skills Manager

**English** | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [한국어](README.ko.md) | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![npm downloads](https://img.shields.io/npm/dm/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![GitHub release](https://img.shields.io/github/v/release/AnDong35/opencode-skills-manager)](https://github.com/AnDong35/opencode-skills-manager/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An OpenCode Desktop GUI plugin for managing locally installed skills: call statistics across every local OpenCode session, live search, favorites, GitHub star counts, author filters, outdated-skill detection with one-click updates, network/proxy settings, pagination, five languages, and one-click uninstall.

## Features

- **Skill usage statistics**: aggregates every `skill` tool call from the local OpenCode database (`opencode.db`) across all local sessions, subagent sessions and projects, grouped by day.
- **Four tabs**:
  - **Skill Usage**: summary cards (**Skills called**, **Total calls**), a daily calls chart with an inline hover detail card, and the list of skills called in the selected range.
  - **Favorites**: skills you pinned with the star button.
  - **Never called**: every installed skill with zero calls across all local history, paginated at 20 per page.
  - **Updates**: outdated GitHub-locked skills with author update dates, relative update times, days behind, author filter, pagination and a per-tab upgrade button.
- **Shared controls across tabs**:
  - Sort rule: calls high-to-low / low-to-high, GitHub stars high-to-low, name A→Z / Z→A. Switching tabs keeps the selected sort.
  - Author filter: multi-select checkbox panel, default **All authors**. **Unknown** is treated as an author and always listed first; **All** / **None** select or clear everything. Each tab remembers its own filter.
  - **Include built-in skills** toggle: global switch that applies to all skill list tabs (Skill Usage, Favorites, Never called), search results, favorites and counts. Built-in skills (`browser`, `opencode`, `report`) are excluded by default and cannot be uninstalled.
- **Updates tab** (far right): detects GitHub-locked skills whose local folder hash differs from the upstream default branch, shows current/latest author update dates, relative update times and days behind; includes author filter, pagination, and a **Days behind: high to low** sort option only in this tab. The upgrade button tries `npx skills update -g -y <skill>` first and falls back to downloading the latest skill files from GitHub when npx fails or is unavailable. The same upgrade button also appears on any outdated skill card in Skill Usage, Favorites, Never called and search results.
- **Day-range filter**: last 7 / 14 / 30 / 90 / 180 / 365 days or all time (default: last 30 days).
- **Live search**: filters all installed skills by name or author on every keystroke; no Enter needed.
- **GitHub repo label and stars**: cards with a GitHub source show a separate repo row `owner/repo (35.2k)`; clicking it opens the repository on GitHub. Only skills in the `npx skills` global lock file (`~/.agents/.skill-lock.json`) with a GitHub source show a repo and stars. Cards without a repo omit the row; cards with a repo omit the redundant `by <author>` line.
- **Install-location tags**: show where a skill is installed and are clickable — clicking opens that skill's folder in the system file manager (Windows Explorer, macOS Finder, Linux file manager). `~/.claude` uses Claude orange (`#D97757`), `~/.config/opencode` uses OpenCode blue (`#007AFF`), `~/.agents` uses a neutral tag, and `builtin` marks bundled skills.
- **Favorites and uninstall**: every card has a favorite star button and a trash button. Uninstall asks for confirmation, then tries `npx skills remove -g <skill> -y` first and falls back to deleting the skill directory from `~/.agents/skills`, `~/.config/opencode/skills` or `~/.claude/skills`. Disabled trash buttons (built-ins / not installed) show a `not-allowed` cursor.
- **Double-click to mention**: double-click any skill card (including search results) to insert ` @<skill>` into the active composer input and focus it.
- **Pagination**: Never called and Favorites use 20 items per page with Previous / Next, page info, and a **Jump to page** input + **Go** button.
- **Font size**: top-right dropdown (Small / Default / Large / Extra large) scales all content text and is remembered.
- **Languages**: top-right dropdown with **Auto** (default, follows the local/app locale: `zh-TW`/`zh-HK`/`zh-Hant` → 繁體中文, other `zh` → 简体中文, `ko` → 한국어, `ja` → 日本語, otherwise English), English, 简体中文, 繁體中文, 한국어, 日本語. Language changes apply immediately and are remembered.
- **Responsive card grid**: card lists switch from one column to two columns when the panel is wide enough (760 points at Default font size; the threshold scales with the selected font size).

## Requirements

- OpenCode Desktop with plugin contract `1.22` (tested with OpenCode Desktop / `@opencode/plugin` 2.6.7).
- Windows, macOS or Linux.
- Optional: `npx skills` for official uninstall (`npx skills remove`); if unavailable the plugin falls back to deleting directories.
- Optional: a local `gh` login (`gh auth token`) for a higher GitHub API rate limit when fetching stars.

## Installation

### From npm (recommended)

```sh
opencode plugin add opencode-skills-manager@latest
```

Restart or reload OpenCode Desktop after installing. The first time, approve **Skills Manager** and its `server-rpc` capability in **Settings → Extensions → Plugins**.

### From GitHub Releases (manual / offline)

1. Download the latest `opencode-skills-manager-v0.3.0.zip` from [Releases](https://github.com/AnDong35/opencode-skills-manager/releases).
2. Extract it to a permanent folder, for example:
   - Windows: `D:/Tools/opencode-skills-manager`
   - macOS / Linux: `~/tools/opencode-skills-manager`
3. Add that folder path to the `plugins` array in `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "plugins": ["D:/Tools/opencode-skills-manager"]
}
```

4. Restart or reload OpenCode Desktop.
5. The first time, approve **Skills Manager** and its `server-rpc` capability in **Settings → Extensions → Plugins**.

No build step is needed for normal use: OpenCode Desktop loads `gui/init.js` directly and the server loads `src/index.ts` through Bun.

### From a local checkout (development)

```bash
git clone https://github.com/AnDong35/opencode-skills-manager.git
cd opencode-skills-manager
bun install
```

Point `plugins` in `~/.config/opencode/opencode.jsonc` at the checkout folder, then restart / reload OpenCode Desktop.

## Usage

- Open the **Skills Manager** panel from a session's side panel launcher, or run **Skills Manager: Open panel** (`Ctrl/Cmd+Shift+U`, slash command `/skills-manager`).
- Switch between **Skill Usage**, **Favorites**, **Never called** and **Updates**. The day range, sort rule, author filter and built-in toggle control what is shown.
- In **Updates**, click the upgrade icon to update a skill (npx first, GitHub download fallback).
- Click the star on a card to add/remove it from Favorites.
- Click an install-location tag to open the skill folder; click the repo label (or star count in it) to open GitHub.
- Double-click a card to insert ` @<skill>` into the composer.
- Click the trash button to uninstall a skill (confirmation required).
- Use the top-right **Font** and **Language** dropdowns to adjust text size and interface language.

## Settings

Open **Settings → Skills Manager** to configure network and cache behavior:

- **GitHub access**: GitHub direct (default), `gh-proxy.com` mirror, or a custom mirror prefix (for example `https://gh-proxy.com/`; the original GitHub URL is appended after the prefix).
- **Use local gh token**: read `gh auth token` when available (default on).
- **Request timeout**: 5 / 10 / 20 / 30 seconds.
- **Proxy**: enable it, then choose HTTP / HTTPS / SOCKS5, host and port (default `127.0.0.1:7890`); the detail rows are hidden while disabled. It works with direct GitHub or a mirror and is also passed to `npx skills update`.
- **Update check cache TTL**: 12 hours / 1 day (default) / 2 / 3 / 7 / 15 / 30 days.
- **Test connection**, **Save settings**, and **Clear caches** buttons.
- Settings are stored in `~/.local/share/opencode/skill-usage/config.json`; changing network settings clears the old star/update caches automatically.

## How it works

The plugin has two halves:

- **Server part** (`src/index.ts`, `src/stats.ts`, `src/github-stars.ts`): a Bun server plugin that registers an RPC contract (`src/rpc.ts`).
  - `stats` reads `opencode.db` read-only and merges skill tool calls from both storage layouts used by OpenCode v2:
    - `session_part` (recent tool parts)
    - `session_message.data` content arrays (older / compacted assistant messages)
  - Calls are deduplicated by tool call id so each `skill` invocation is counted once.
  - GitHub stars are resolved from `~/.agents/.skill-lock.json` (`sourceType: "github"`), fetched from the GitHub REST API and cached in `~/.local/share/opencode/skill-usage/stars-cache.json` (24h TTL). When the anonymous quota is exhausted it retries with the local `gh auth token`.
  - The stats response includes the absolute install folders (`skillDirs`) so the GUI can reveal them with the host's cross-platform file-manager service, and returns the full never-called list for GUI pagination.
  - `uninstall` validates the skill id, tries `npx skills remove -g <id> -y`, then falls back to direct directory removal.
- **GUI part** (`gui/plugin.toml`, `gui/init.js`): an OpenCode Desktop window plugin using contract `1.22`, rendering a side panel with the `ui.*` node API. Custom `star` / `star-filled` icons live in `gui/icons/`.

### Environment variables

- `OPENCODE_SKILL_USAGE_DB`: override the `opencode.db` path (default: `~/.local/share/opencode/opencode.db`, plus platform/XDG variants).
- `OPENCODE_SKILL_USAGE_HOME`: override the home directory used for `~/.agents` and `~/.config` lookups.
- `OPENCODE_SKILL_USAGE_STARS_CACHE`: override the stars cache file path.
- `OPENCODE_DATA_DIR` / `XDG_DATA_HOME`: standard OpenCode data directory overrides.

## Privacy

- Session data stays local: the plugin only reads `opencode.db` on this machine.
- The only network requests are GitHub REST API calls for repository star counts (`GET https://api.github.com/repos/<owner>/<repo>`).
- No telemetry, no accounts, no data uploads.

## Limitations

- Statistics only cover the local server database on this machine; sessions stored on a remote server are not counted.
- A skill that was never called in the selected range does not appear in the Skill Usage list (it is still available in Search, Favorites and Never called).
- Uninstall covers global skill folders; project-local `.opencode/skills` copies are not touched.
- After uninstalling, the server may need `/reload` or a new session before the removed skill disappears from the skill catalog.
- GitHub stars are repository-level, so multiple skills from the same repo share the same star count.

## Development

```bash
bun install
bun x tsc -p gui/tsconfig.json --noEmit   # type-check GUI JSDoc
bun build src/index.ts --target=bun --outdir /tmp/skills-manager-build
```

No build step is required for runtime; OpenCode Desktop loads the source files directly.

## License

[MIT](LICENSE)
