# OpenCode Skills Manager

[English](README.md) | **简体中文** | [繁體中文](README.zh-TW.md) | [한국어](README.ko.md) | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![npm downloads](https://img.shields.io/npm/dm/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![GitHub release](https://img.shields.io/github/v/release/AnDong35/opencode-skills-manager)](https://github.com/AnDong35/opencode-skills-manager/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

一个用于管理本机已安装 skill 的 OpenCode Desktop GUI 插件：统计本地所有 OpenCode 会话中的 skill 调用、实时搜索、收藏、GitHub star、作者筛选、待更新检测与一键升级、网络/代理设置、分页、五种语言以及一键卸载。

## 功能特性

- **Skill 调用统计**：从本地 OpenCode 数据库（`opencode.db`）汇总所有会话、子代理会话和项目中的每一次 `skill` 工具调用，并按天统计。
- **四个 Tab**：
  - **Skill 使用情况**：概览卡片（**调用过的 skill**、**总调用次数**）、每日调用柱状图（悬停柱条下方显示当天调用详情），以及所选范围内的 skill 列表。
  - **收藏**：点击星标按钮收藏的 skill。
  - **从未调用**：本地历史中零调用的所有已安装 skill，每页 20 条分页展示。
  - **待更新**：可更新的 GitHub 锁定 skill，展示作者更新时间、相对更新时间和落后天数，支持作者筛选、分页和独立的升级按钮。
- **跨 Tab 共享控件**：
  - 排序规则：调用次数从高到低 / 从低到高、GitHub star 从高到低、名称 A→Z / Z→A；切换 Tab 时排序规则保持不变。
  - 作者筛选：多选复选框面板，默认 **所有作者**。**未知** 也视为一种作者并始终排在最前面；提供 **全选** / **无** 快捷按钮；每个 Tab 独立记住筛选状态。
  - **包含内置 skill** 开关：全局开关，对所有 skill 列表 Tab（Skill 使用情况、收藏、从未调用）、搜索结果、收藏和计数全部生效。内置 skill（`browser`、`opencode`、`report`）默认排除且不可卸载。
- **待更新 Tab**（最右侧）：检测 `npx skills` 锁定的 GitHub skill 本地目录 hash 是否与上游默认分支不一致，展示当前/最新版本的作者更新时间、相对更新时间和落后天数；支持作者筛选、分页以及仅在该 Tab 出现的 **更新落后天数：从高到低** 排序。升级按钮优先执行 `npx skills update -g -y <skill>`，npx 不可用或失败时回退为从 GitHub 下载最新文件并更新本地目录与 lock 文件。同一升级按钮也会出现在 Skill 使用情况、收藏、从未调用和搜索结果中所有需要更新的 skill 卡片上。
- **时间范围筛选**：最近 7 / 14 / 30 / 90 / 180 / 365 天或全部时间（默认最近 30 天）。
- **实时搜索**：每次按键即按名称或作者过滤所有已安装 skill，无需按回车。
- **GitHub 仓库标签与 star**：有 GitHub 来源的卡片会显示独立的仓库行 `owner/repo (35.2k)`，点击可在 GitHub 打开仓库。只有 `npx skills` 全局 lock 文件（`~/.agents/.skill-lock.json`）中带 GitHub 来源的 skill 才显示仓库与 star；没有仓库的卡片不显示该行；有仓库的卡片不再重复显示 `by <作者>`。
- **安装位置标签**：显示 skill 的安装目录且可点击——点击会在系统文件管理器中打开该 skill 文件夹（Windows 资源管理器、macOS Finder、Linux 文件管理器）。`~/.claude` 使用 Claude 官方橙（`#D97757`），`~/.config/opencode` 使用 OpenCode 官方蓝（`#007AFF`），`~/.agents` 使用中性色，`builtin` 标记内置 skill。
- **收藏与卸载**：每张卡片都有收藏星标按钮和垃圾桶按钮。卸载会二次确认，优先执行 `npx skills remove -g <skill> -y`，失败时直接删除 `~/.agents/skills`、`~/.config/opencode/skills` 或 `~/.claude/skills` 下的 skill 目录。禁用状态的垃圾桶按钮（内置/未安装）悬停显示禁止光标。
- **双击卡片引用**：双击任意 skill 卡片（包括搜索结果）会在当前输入栏插入 ` @<skill>` 并聚焦输入栏。
- **分页**：从未调用与收藏列表每页 20 条，带上一页 / 下一页、页码信息以及 **跳转到页** 输入框 + **跳转** 按钮。
- **字体大小**：右上角下拉框（小 / 默认 / 大 / 特大）会缩放所有内容文字，并记住选择。
- **多语言**：右上角语言下拉框支持 **自动**（默认，跟随本地/应用 locale：`zh-TW`/`zh-HK`/`zh-Hant` → 繁體中文，其他 `zh` → 简体中文，`ko` → 한국어，`ja` → 日本語，其余 → English）以及 English、简体中文、繁體中文、한국어、日本語。切换立即生效并持久化。
- **响应式卡片网格**：当面板足够宽时（默认字号下 760 点，阈值随所选字号缩放），卡片列表自动从单列变为两列。

## 环境要求

- OpenCode Desktop（插件 contract `1.22`，已用 OpenCode Desktop / `@opencode/plugin` 2.6.7 测试）。
- Windows、macOS 或 Linux。
- 可选：`npx skills`（用于官方卸载 `npx skills remove`）；不可用时自动退回直接删除目录。
- 可选：本机已登录 `gh`（`gh auth token`），在匿名 GitHub API 额度不足时提高 star 查询限额。

## 安装

### 从 npm 安装（推荐）

```sh
opencode plugin add opencode-skills-manager@latest
```

安装后重启或重载 OpenCode Desktop，首次使用需在 **设置 → 扩展 → 插件** 中批准 **Skills Manager** 及其 `server-rpc` 能力。

### 从 GitHub Release 安装（手动 / 离线）

1. 从 [Releases](https://github.com/AnDong35/opencode-skills-manager/releases) 下载最新的 `opencode-skills-manager-v0.3.0.zip`。
2. 解压到一个固定目录，例如：
   - Windows：`D:/Tools/opencode-skills-manager`
   - macOS / Linux：`~/tools/opencode-skills-manager`
3. 在 `~/.config/opencode/opencode.jsonc` 的 `plugins` 数组中添加该目录路径：

```jsonc
{
  "plugins": ["D:/Tools/opencode-skills-manager"]
}
```

4. 重启或重载 OpenCode Desktop。
5. 首次使用需在 **设置 → 扩展 → 插件** 中批准 **Skills Manager** 及其 `server-rpc` 能力。

日常使用无需构建：OpenCode Desktop 直接加载 `gui/init.js`，服务端通过 Bun 直接加载 `src/index.ts`。

### 从本地仓库安装（开发）

```bash
git clone https://github.com/AnDong35/opencode-skills-manager.git
cd opencode-skills-manager
bun install
```

将 `~/.config/opencode/opencode.jsonc` 的 `plugins` 指向该仓库目录，然后重启 / 重载 OpenCode Desktop。

## 使用说明

- 从会话侧边面板启动器打开 **Skills Manager** 面板，或运行命令 **Skills Manager: Open panel**（`Ctrl/Cmd+Shift+U`，斜杠命令 `/skills-manager`）。
- 在 **Skill 使用情况**、**收藏**、**从未调用** 和 **待更新** 之间切换；时间范围、排序、作者筛选和内置 skill 开关控制展示内容。
- 在 **待更新** 中点击升级图标即可更新 skill（优先 npx，失败时从 GitHub 下载）。
- 点击卡片上的星标可加入/移出收藏。
- 点击安装位置标签打开 skill 目录；点击仓库标签（含括号内 star）打开 GitHub。
- 双击卡片会在输入栏插入 ` @<skill>`。
- 点击垃圾桶按钮卸载 skill（需要确认）。
- 通过右上角的 **字体** 和 **语言** 下拉框调整字号和界面语言。

## 设置

打开 **设置 → Skills Manager** 可配置网络与缓存行为：

- **GitHub 访问方式**：GitHub 直连（默认）、`gh-proxy.com` 镜像，或自定义镜像前缀（例如 `https://gh-proxy.com/`，原始 GitHub URL 会拼接在前缀后）。
- **使用本机 gh token**：可用时读取 `gh auth token`（默认开启）。
- **请求超时**：5 / 10 / 20 / 30 秒。
- **代理**：开启后选择 HTTP / HTTPS / SOCKS5、代理地址和端口（默认 `127.0.0.1:7890`）；关闭时隐藏详细项。可与 GitHub 直连或镜像搭配使用，也会传递给 `npx skills update`。
- **更新检查缓存时间**：12 小时 / 1 天（默认）/ 2 / 3 / 7 / 15 / 30 天。
- 支持 **测试连接**、**保存设置**、**清除缓存**。
- 配置保存在 `~/.local/share/opencode/skill-usage/config.json`；网络设置变更后会自动清除旧的 star / 更新缓存。

## 工作原理

插件分为两部分：

- **服务端**（`src/index.ts`、`src/stats.ts`、`src/github-stars.ts`）：Bun 服务端插件，注册 RPC 契约（`src/rpc.ts`）。
  - `stats` 只读访问 `opencode.db`，合并 OpenCode v2 的两种存储结构：
    - `session_part`（近期工具片段）
    - `session_message.data` 内容数组（较早 / 被压缩的助手消息）
  - 按 tool call id 去重，保证每次 `skill` 调用只统计一次。
  - GitHub star 从 `~/.agents/.skill-lock.json`（`sourceType: "github"`）解析，调用 GitHub REST API 获取并缓存到 `~/.local/share/opencode/skill-usage/stars-cache.json`（24 小时 TTL）；匿名额度耗尽时读取本机 `gh auth token` 重试。
  - `stats` 响应同时包含三个安装目录的绝对路径（`skillDirs`），供 GUI 调用宿主跨平台文件管理器打开，并返回完整的从未调用列表供 GUI 分页。
  - `uninstall` 校验 skill id，优先执行 `npx skills remove -g <id> -y`，失败时直接删除目录。
- **GUI 端**（`gui/plugin.toml`、`gui/init.js`）：使用 contract `1.22` 的 OpenCode Desktop 窗口插件，通过 `ui.*` 节点 API 渲染侧边面板；自定义 `star` / `star-filled` 图标位于 `gui/icons/`。

### 环境变量

- `OPENCODE_SKILL_USAGE_DB`：覆盖 `opencode.db` 路径（默认 `~/.local/share/opencode/opencode.db`，同时兼容平台/XDG 路径）。
- `OPENCODE_SKILL_USAGE_HOME`：覆盖用于查找 `~/.agents`、`~/.config` 的主目录。
- `OPENCODE_SKILL_USAGE_STARS_CACHE`：覆盖 star 缓存文件路径。
- `OPENCODE_DATA_DIR` / `XDG_DATA_HOME`：标准 OpenCode 数据目录覆盖项。

## 隐私

- 会话数据完全留在本机：插件只读取本机 `opencode.db`。
- 唯一的网络请求是获取仓库 star 数的 GitHub REST API（`GET https://api.github.com/repos/<owner>/<repo>`）。
- 无遥测、无账号、不上传数据。

## 已知限制

- 统计只覆盖本机服务端数据库；远程服务器上的会话不计入。
- 在所选范围内未被调用的 skill 不会出现在 Skill 使用情况列表（但仍可在搜索、收藏和从未调用中找到）。
- 卸载只处理全局 skill 目录；项目内 `.opencode/skills` 副本不会被修改。
- 卸载后服务端可能需要 `/reload` 或新开会话，已移除的 skill 才会从目录中消失。
- GitHub star 是仓库维度的，同一仓库的多个 skill 会显示相同的 star 数。

## 开发

```bash
bun install
bun x tsc -p gui/tsconfig.json --noEmit   # 检查 GUI JSDoc 类型
bun build src/index.ts --target=bun --outdir /tmp/skills-manager-build
```

运行时不需构建；OpenCode Desktop 直接加载源码文件。

## 许可证

[MIT](LICENSE)
