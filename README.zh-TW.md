# OpenCode Skills Manager

[English](README.md) | [简体中文](README.zh-CN.md) | **繁體中文** | [한국어](README.ko.md) | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![npm downloads](https://img.shields.io/npm/dm/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![GitHub release](https://img.shields.io/github/v/release/AnDong35/opencode-skills-manager)](https://github.com/AnDong35/opencode-skills-manager/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

一個用於管理本機已安裝 skill 的 OpenCode Desktop GUI 外掛：統計本機所有 OpenCode 工作階段中的 skill 呼叫、即時搜尋、收藏、GitHub star、作者篩選、待更新偵測與一鍵升級、網路/代理設定、分頁、五種語言以及一鍵解除安裝。

## 功能特色

- **Skill 呼叫統計**：從本機 OpenCode 資料庫（`opencode.db`）彙整所有工作階段、子代理工作階段與專案中的每一次 `skill` 工具呼叫，並依日期統計。
- **四個 Tab**：
  - **Skill 使用情況**：摘要卡片（**呼叫過的 skill**、**總呼叫次數**）、每日呼叫長條圖（滑鼠移到長條時在下方顯示當天呼叫詳情），以及所選範圍內的 skill 列表。
  - **收藏**：透過星標按鈕收藏的 skill。
  - **從未呼叫**：本機歷史中零呼叫的所有已安裝 skill，每頁 20 筆分頁顯示。
  - **待更新**：可更新的 GitHub 鎖定 skill，顯示作者更新時間、相對更新時間與落後天數，支援作者篩選、分頁與獨立的升級按鈕。
- **跨 Tab 共用控制項**：
  - 排序規則：呼叫次數由高到低 / 由低到高、GitHub star 由高到低、名稱 A→Z / Z→A；切換 Tab 時排序規則保持不變。
  - 作者篩選：多選核取方塊面板，預設 **所有作者**。**未知** 也視為一種作者並永遠排在最前面；提供 **全選** / **無** 快捷按鈕；每個 Tab 各自記住篩選狀態。
  - **包含內建 skill** 開關：全域開關，對所有 skill 列表 Tab（Skill 使用情況、收藏、從未呼叫）、搜尋結果、收藏與計數全部生效。內建 skill（`browser`、`opencode`、`report`）預設排除且不可解除安裝。
- **待更新 Tab**（最右側）：偵測 `npx skills` 鎖定的 GitHub skill 本機目錄 hash 是否與上游預設分支不一致，顯示目前/最新版本的作者更新時間、相對更新時間與落後天數；支援作者篩選、分頁以及僅在此 Tab 出現的 **更新落後天數：從高到低** 排序。升級按鈕優先執行 `npx skills update -g -y <skill>`，npx 無法使用或失敗時改為從 GitHub 下載最新檔案並更新本機目錄與 lock 檔。同一升級按鈕也會出現在 Skill 使用情況、收藏、從未呼叫與搜尋結果中所有需要更新的 skill 卡片上。
- **時間範圍篩選**：最近 7 / 14 / 30 / 90 / 180 / 365 天或全部時間（預設最近 30 天）。
- **即時搜尋**：每次按鍵即依名稱或作者篩選所有已安裝 skill，不需按 Enter。
- **GitHub 倉庫標籤與 star**：具有 GitHub 來源的卡片會顯示獨立的倉庫列 `owner/repo (35.2k)`，點擊可在 GitHub 開啟倉庫。只有 `npx skills` 全域 lock 檔（`~/.agents/.skill-lock.json`）中帶 GitHub 來源的 skill 才顯示倉庫與 star；沒有倉庫的卡片不顯示該列；有倉庫的卡片不再重複顯示 `by <作者>`。
- **安裝位置標籤**：顯示 skill 的安裝目錄且可點擊——點擊會在系統檔案管理員中開啟該 skill 資料夾（Windows 檔案總管、macOS Finder、Linux 檔案管理員）。`~/.claude` 使用 Claude 官方橘（`#D97757`），`~/.config/opencode` 使用 OpenCode 官方藍（`#007AFF`），`~/.agents` 使用中性色，`builtin` 標記內建 skill。
- **收藏與解除安裝**：每張卡片都有收藏星標按鈕與垃圾桶按鈕。解除安裝會再次確認，優先執行 `npx skills remove -g <skill> -y`，失敗時直接刪除 `~/.agents/skills`、`~/.config/opencode/skills` 或 `~/.claude/skills` 下的 skill 目錄。停用狀態的垃圾桶按鈕（內建 / 未安裝）懸停時顯示禁止游標。
- **雙擊卡片引用**：雙擊任意 skill 卡片（包含搜尋結果）會在目前輸入欄插入 ` @<skill>` 並聚焦輸入欄。
- **分頁**：從未呼叫與收藏列表每頁 20 筆，提供上一頁 / 下一頁、頁碼資訊以及 **跳轉到頁** 輸入框 + **跳轉** 按鈕。
- **字型大小**：右上角下拉選單（小 / 預設 / 大 / 特大）會縮放所有內容文字，並記住選擇。
- **多語言**：右上角語言下拉選單支援 **自動**（預設，跟隨本機 / 應用程式 locale：`zh-TW`/`zh-HK`/`zh-Hant` → 繁體中文，其他 `zh` → 简体中文，`ko` → 한국어，`ja` → 日本語，其餘 → English）以及 English、简体中文、繁體中文、한국어、日本語。切換立即生效並保存。
- **響應式卡片網格**：當面板足夠寬時（預設字型下 760 點，閾值隨所選字型縮放），卡片列表自動由單欄變為兩欄。

## 環境需求

- OpenCode Desktop（外掛 contract `1.22`，已以 OpenCode Desktop / `@opencode/plugin` 2.6.7 測試）。
- Windows、macOS 或 Linux。
- 選用：`npx skills`（用於官方解除安裝 `npx skills remove`）；無法使用時自動退回直接刪除目錄。
- 選用：本機已登入 `gh`（`gh auth token`），在匿名 GitHub API 額度不足時提高 star 查詢限額。

## 安裝

### 從 npm 安裝（推薦）

```sh
opencode plugin add opencode-skills-manager@latest
```

安裝後重新啟動或重新載入 OpenCode Desktop，首次使用需在 **設定 → 擴充功能 → 外掛** 中核准 **Skills Manager** 及其 `server-rpc` 能力。

### 從 GitHub Release 安裝（手動 / 離線）

1. 從 [Releases](https://github.com/AnDong35/opencode-skills-manager/releases) 下載最新的 `opencode-skills-manager-v0.3.0.zip`。
2. 解壓縮到固定目錄，例如：
   - Windows：`D:/Tools/opencode-skills-manager`
   - macOS / Linux：`~/tools/opencode-skills-manager`
3. 在 `~/.config/opencode/opencode.jsonc` 的 `plugins` 陣列加入該目錄路徑：

```jsonc
{
  "plugins": ["D:/Tools/opencode-skills-manager"]
}
```

4. 重新啟動或重新載入 OpenCode Desktop。
5. 首次使用需在 **設定 → 擴充功能 → 外掛** 中核准 **Skills Manager** 及其 `server-rpc` 能力。

日常使用無需建置：OpenCode Desktop 直接載入 `gui/init.js`，伺服器端透過 Bun 直接載入 `src/index.ts`。

### 從本機倉庫安裝（開發）

```bash
git clone https://github.com/AnDong35/opencode-skills-manager.git
cd opencode-skills-manager
bun install
```

將 `~/.config/opencode/opencode.jsonc` 的 `plugins` 指向該倉庫目錄，然後重新啟動 / 重新載入 OpenCode Desktop。

## 使用方式

- 從工作階段側邊面板啟動器開啟 **Skills Manager** 面板，或執行命令 **Skills Manager: Open panel**（`Ctrl/Cmd+Shift+U`，斜線命令 `/skills-manager`）。
- 在 **Skill 使用情況**、**收藏**、**從未呼叫** 與 **待更新** 之間切換；時間範圍、排序、作者篩選與內建 skill 開關控制顯示內容。
- 在 **待更新** 中點擊升級圖示即可更新 skill（優先 npx，失敗時從 GitHub 下載）。
- 點擊卡片上的星標可加入 / 移出收藏。
- 點擊安裝位置標籤開啟 skill 目錄；點擊倉庫標籤（含括號內 star）開啟 GitHub。
- 雙擊卡片會在輸入欄插入 ` @<skill>`。
- 點擊垃圾桶按鈕解除安裝 skill（需要確認）。
- 透過右上角的 **字型** 與 **語言** 下拉選單調整字級與介面語言。

## 設定

開啟 **設定 → Skills Manager** 可設定網路與快取行為：

- **GitHub 存取方式**：GitHub 直連（預設）、`gh-proxy.com` 鏡像，或自訂鏡像前綴（例如 `https://gh-proxy.com/`，原始 GitHub URL 會拼接在前綴後）。
- **使用本機 gh token**：可用時讀取 `gh auth token`（預設開啟）。
- **請求逾時**：5 / 10 / 20 / 30 秒。
- **代理**：開啟後選擇 HTTP / HTTPS / SOCKS5、代理位址與連接埠（預設 `127.0.0.1:7890`）；關閉時隱藏詳細項目。可與 GitHub 直連或鏡像搭配使用，也會傳遞給 `npx skills update`。
- **更新檢查快取時間**：12 小時 / 1 天（預設）/ 2 / 3 / 7 / 15 / 30 天。
- 支援 **測試連線**、**儲存設定**、**清除快取**。
- 設定儲存在 `~/.local/share/opencode/skill-usage/config.json`；網路設定變更後會自動清除舊的 star / 更新快取。

## 運作原理

外掛分為兩部分：

- **伺服器端**（`src/index.ts`、`src/stats.ts`、`src/github-stars.ts`）：Bun 伺服器外掛，註冊 RPC 契約（`src/rpc.ts`）。
  - `stats` 唯讀存取 `opencode.db`，合併 OpenCode v2 的兩種儲存結構：
    - `session_part`（近期工具片段）
    - `session_message.data` 內容陣列（較早 / 被壓縮的助理訊息）
  - 依 tool call id 去重，確保每次 `skill` 呼叫只統計一次。
  - GitHub star 從 `~/.agents/.skill-lock.json`（`sourceType: "github"`）解析，呼叫 GitHub REST API 取得並快取至 `~/.local/share/opencode/skill-usage/stars-cache.json`（24 小時 TTL）；匿名額度用完時讀取本機 `gh auth token` 重試。
  - `stats` 回應同時包含三個安裝目錄的絕對路徑（`skillDirs`），供 GUI 呼叫宿主跨平台檔案管理員開啟，並回傳完整的從未呼叫列表供 GUI 分頁。
  - `uninstall` 驗證 skill id，優先執行 `npx skills remove -g <id> -y`，失敗時直接刪除目錄。
- **GUI 端**（`gui/plugin.toml`、`gui/init.js`）：使用 contract `1.22` 的 OpenCode Desktop 視窗外掛，透過 `ui.*` 節點 API 繪製側邊面板；自訂 `star` / `star-filled` 圖示位於 `gui/icons/`。

### 環境變數

- `OPENCODE_SKILL_USAGE_DB`：覆寫 `opencode.db` 路徑（預設 `~/.local/share/opencode/opencode.db`，同時相容平台 / XDG 路徑）。
- `OPENCODE_SKILL_USAGE_HOME`：覆寫用於查找 `~/.agents`、`~/.config` 的主目錄。
- `OPENCODE_SKILL_USAGE_STARS_CACHE`：覆寫 star 快取檔案路徑。
- `OPENCODE_DATA_DIR` / `XDG_DATA_HOME`：標準 OpenCode 資料目錄覆寫項。

## 隱私

- 工作階段資料完全留在本機：外掛只讀取本機 `opencode.db`。
- 唯一的網路請求是取得倉庫 star 數的 GitHub REST API（`GET https://api.github.com/repos/<owner>/<repo>`）。
- 無遙測、無帳號、不上傳資料。

## 已知限制

- 統計只涵蓋本機伺服器資料庫；遠端伺服器上的工作階段不計入。
- 在所選範圍內未被呼叫的 skill 不會出現在 Skill 使用情況列表（但仍可在搜尋、收藏與從未呼叫中找到）。
- 解除安裝只處理全域 skill 目錄；專案內 `.opencode/skills` 副本不會被修改。
- 解除安裝後伺服器可能需要 `/reload` 或新開工作階段，已移除的 skill 才會從目錄中消失。
- GitHub star 是倉庫層級的，同一倉庫的多個 skill 會顯示相同的 star 數。

## 開發

```bash
bun install
bun x tsc -p gui/tsconfig.json --noEmit   # 檢查 GUI JSDoc 型別
bun build src/index.ts --target=bun --outdir /tmp/skills-manager-build
```

執行時不需建置；OpenCode Desktop 直接載入原始碼檔案。

## 授權

[MIT](LICENSE)
