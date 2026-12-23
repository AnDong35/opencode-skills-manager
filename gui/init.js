const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")

/**
 * @typedef {"usage" | "unused" | "favorites"} TabId
 * @typedef {{ days: string, sort: string, includeBuiltins: boolean, tab: TabId, fontSize: string, language: string }} Prefs
 * @typedef {{ date: string, calls: number }} DayTotal
 * @typedef {{ date: string, count: number }} SkillDay
 * @typedef {{ npx: boolean, opencode: boolean, claude: boolean }} InstalledState
 * @typedef {{ id: string, total: number, daily: SkillDay[], installed: InstalledState, builtin: boolean, author: string, repo: string | null, stars: number | null }} SkillStat
 * @typedef {{ id: string, total: number, lastUsed: string | null, installed: InstalledState, builtin: boolean, author: string, repo: string | null, stars: number | null }} CatalogSkill
 * @typedef {{
 *   generatedAt: number,
 *   days: number | null,
 *   totalCalls: number,
 *   totalSkills: number,
 *   activeDays: number,
 *   firstDate: string | null,
 *   lastDate: string | null,
 *   daily: DayTotal[],
 *   skills: SkillStat[],
 *   unusedTotal: number,
 *   unused: SkillStat[],
 *   catalog: CatalogSkill[],
 *   skillDirs: { npx: string, opencode: string, claude: string },
 * }} StatsData
 * @typedef {{
 *   prefs: Prefs,
 *   loading: boolean,
 *   loaded: boolean,
 *   error: string,
 *   data: StatsData | null,
 *   uninstalling: string,
 *   unusedPage: number,
 *   favoritesPage: number,
 *   authorFilters: { usage: string[] | null, favorites: string[] | null, unused: string[] | null },
 *   authorFilterOpen: { usage: boolean, favorites: boolean, unused: boolean },
 * }} PanelState
 */

const RPC_ID = "skill-usage"
const PANEL_ID = "usage"
const PAGE_SIZE = 20
/** @type {Prefs} */
const DEFAULT_PREFS = {
  days: "30",
  sort: "calls_desc",
  includeBuiltins: false,
  tab: "usage",
  fontSize: "default",
  language: "auto",
}
const TAB_IDS = ["usage", "favorites", "unused"]
const LANGUAGE_OPTIONS = [
  { value: "auto", labelKey: "language.auto" },
  { value: "en", label: "English" },
  { value: "zh-CN", label: "简体中文" },
  { value: "zh-TW", label: "繁體中文" },
  { value: "ko", label: "한국어" },
  { value: "ja", label: "日本語" },
]
const FONT_SIZE_OPTIONS = [
  { value: "small", labelKey: "font.small" },
  { value: "default", labelKey: "font.default" },
  { value: "large", labelKey: "font.large" },
  { value: "xlarge", labelKey: "font.xlarge" },
]
/** @type {Record<string, number>} */
const FONT_SCALES = {
  small: 0.9,
  default: 1,
  large: 1.15,
  xlarge: 1.3,
}
const TWO_COLUMN_MIN_WIDTH = 760
const DAY_OPTIONS = [
  { value: "7", labelKey: "range.7" },
  { value: "14", labelKey: "range.14" },
  { value: "30", labelKey: "range.30" },
  { value: "90", labelKey: "range.90" },
  { value: "180", labelKey: "range.180" },
  { value: "365", labelKey: "range.365" },
  { value: "all", labelKey: "range.all" },
]
const SORT_OPTIONS = [
  { value: "calls_desc", labelKey: "sort.callsDesc" },
  { value: "calls_asc", labelKey: "sort.callsAsc" },
  { value: "stars_desc", labelKey: "sort.starsDesc" },
  { value: "name_asc", labelKey: "sort.nameAsc" },
  { value: "name_desc", labelKey: "sort.nameDesc" },
]

/** @type {Record<string, Record<string, string>>} */
const I18N = {
  en: {
    "common.unknown": "Unknown",
    "common.author": "Author",
    "common.sort": "Sort",
    "common.font": "Font",
    "common.language": "Language",
    "language.auto": "Auto",
    "common.allAuthors": "All authors",
    "common.none": "None",
    "common.all": "All",
    "common.selectAuthors": "Select authors",
    "common.previous": "Previous",
    "common.next": "Next",
    "common.go": "Go",
    "common.jumpToPage": "Jump to page",
    "common.pagePlaceholder": "Page",
    "common.retry": "Retry",
    "common.refreshStats": "Refresh stats",
    "common.loading": "Loading…",
    "common.builtin": "builtin",
    "common.notInstalled": "not installed",
    "common.uninstall": "Uninstall",
    "common.uninstalling": "Uninstalling…",
    "common.addFavorite": "Add to favorites",
    "common.removeFavorite": "Remove from favorites",
    "common.searchPlaceholder": "Search all skills by name or author…",
    "common.cancel": "Cancel",
    "common.range": "Range",
    "common.includeBuiltins": "Include built-in skills",
    "common.filterByAuthorHelp": "Filter by author (multi-select)",
    "header.title": "Skills Manager",
    "header.subtitle": "Skill calls, favorites, and uninstall across all local OpenCode sessions",
    "range.7": "Last 7 days",
    "range.14": "Last 14 days",
    "range.30": "Last 30 days",
    "range.90": "Last 90 days",
    "range.180": "Last 180 days",
    "range.365": "Last 365 days",
    "range.all": "All time",
    "sort.callsDesc": "Calls: high to low",
    "sort.callsAsc": "Calls: low to high",
    "sort.starsDesc": "GitHub stars: high to low",
    "sort.nameAsc": "Name: A to Z",
    "sort.nameDesc": "Name: Z to A",
    "font.small": "Small",
    "font.default": "Default",
    "font.large": "Large",
    "font.xlarge": "Extra large",
    "tab.usage": "Skill Usage",
    "tab.favorites": "Favorites",
    "tab.unused": "Never called",
    "stats.skillsCalled": "Skills called",
    "stats.totalCalls": "Total calls",
    "chart.callsPerDay": "Calls per day",
    "chart.hoverHint": "Hover a bar to see which skills were called that day",
    "chart.callOne": "{count} call",
    "chart.callOther": "{count} calls",
    "card.byAuthor": "by {author}",
    "card.lastUsed": "Last used {date}",
    "card.inRangeOne": "· {count} call in selected range",
    "card.inRangeOther": "· {count} calls in selected range",
    "card.allTimeOne": "· {count} call all time",
    "card.allTimeOther": "· {count} calls all time",
    "card.zeroAllTime": "0 calls all time",
    "card.mentionHelp": "Double-click to mention @{id}",
    "help.authorMissing": "Author metadata not found",
    "help.author": "Author: {author}",
    "help.bundled": "Bundled with OpenCode",
    "help.notInstalled": "Not found in any global skill folder",
    "help.openPath": "Open {path}",
    "help.openRepo": "{repo} · Click to open on GitHub",
    "help.openRepoWithStars": "{repo} · {stars} GitHub stars · Click to open on GitHub",
    "author.nSelected": "{count} authors",
    "search.title": "Search results",
    "search.zero": "0 skills",
    "search.noMatch": "No skills match \"{query}\"",
    "search.hint": "Try a shorter name, or search by author.",
    "search.matchedOne": "{count} skill matched",
    "search.matchedOther": "{count} skills matched",
    "usage.emptyTitle": "No skill calls found",
    "usage.emptyFilteredTitle": "No skills match the selected authors",
    "usage.emptyHint": "Try a longer range or use skills in a session first.",
    "usage.emptyFilteredHint": "Pick other authors or choose All authors.",
    "usage.footnote": "Tags show where a skill is installed (~/.agents = npx skills global folder, ~/.config/opencode = OpenCode config folder, ~/.claude = Claude Code compatibility link); click an install tag to open that folder. The GitHub repo label shows owner/repo with its star count in parentheses; click it to open GitHub. The trash button uninstalls the skill from the global skill folders (npx first, directory removal as fallback); built-in skills cannot be uninstalled.",
    "unused.emptyTitle": "No never-called skills",
    "unused.emptyHint": "Every installed skill has been called at least once in local session history.",
    "unused.emptyFilteredTitle": "No never-called skills match the selected authors",
    "favorites.emptyTitle": "No favorite skills yet",
    "favorites.emptyHint": "Click the star button on any skill card to pin it here.",
    "favorites.emptyFilteredTitle": "No favorite skills match the selected authors",
    "pagination.pageInfo": "Page {page} of {pages} · {count} skills",
    "footer.updated": "Updated {time}",
    "footer.local": "local session history",
    "footer.allTime": "all time",
    "footer.lastDays": "last {days} days",
    "footer.builtinsExcluded": "built-ins excluded",
    "error.loadTitle": "Could not load skill usage",
    "error.serverUnavailable": "The server part of the plugin is not available.",
    "error.unknown": "Unknown error",
    "uninstall.title": "Uninstall \"{id}\"?",
    "uninstall.body": "This removes the skill from this machine. It uses `npx skills remove` first, then falls back to deleting the skill directory if that fails.",
    "uninstall.successTitle": "Skill uninstalled",
    "uninstall.removed": "Removed \"{id}\"",
    "uninstall.failedTitle": "Uninstall failed",
    "loading.reading": "Reading local session history…",
  },
  "zh-CN": {
    "common.unknown": "未知",
    "common.author": "作者",
    "common.sort": "排序",
    "common.font": "字体",
    "common.language": "语言",
    "language.auto": "自动",
    "common.allAuthors": "所有作者",
    "common.none": "无",
    "common.all": "全选",
    "common.selectAuthors": "选择作者",
    "common.previous": "上一页",
    "common.next": "下一页",
    "common.go": "跳转",
    "common.jumpToPage": "跳转到页",
    "common.pagePlaceholder": "页码",
    "common.retry": "重试",
    "common.refreshStats": "刷新统计",
    "common.loading": "加载中…",
    "common.builtin": "内置",
    "common.notInstalled": "未安装",
    "common.uninstall": "卸载",
    "common.uninstalling": "卸载中…",
    "common.addFavorite": "收藏",
    "common.removeFavorite": "取消收藏",
    "common.searchPlaceholder": "按名称或作者搜索所有 skill…",
    "common.cancel": "取消",
    "common.range": "时间范围",
    "common.includeBuiltins": "包含内置 skill",
    "common.filterByAuthorHelp": "按作者筛选（多选）",
    "header.title": "Skills Manager",
    "header.subtitle": "统计本地所有 OpenCode 会话中的 skill 调用、收藏与卸载",
    "range.7": "最近 7 天",
    "range.14": "最近 14 天",
    "range.30": "最近 30 天",
    "range.90": "最近 90 天",
    "range.180": "最近 180 天",
    "range.365": "最近 365 天",
    "range.all": "全部时间",
    "sort.callsDesc": "调用次数：从高到低",
    "sort.callsAsc": "调用次数：从低到高",
    "sort.starsDesc": "GitHub star：从高到低",
    "sort.nameAsc": "名称：A→Z",
    "sort.nameDesc": "名称：Z→A",
    "font.small": "小",
    "font.default": "默认",
    "font.large": "大",
    "font.xlarge": "特大",
    "tab.usage": "Skill 使用情况",
    "tab.favorites": "收藏",
    "tab.unused": "从未调用",
    "stats.skillsCalled": "调用过的 skill",
    "stats.totalCalls": "总调用次数",
    "chart.callsPerDay": "每日调用次数",
    "chart.hoverHint": "悬停柱状条查看当天调用的 skill",
    "chart.callOne": "{count} 次调用",
    "chart.callOther": "{count} 次调用",
    "card.byAuthor": "作者：{author}",
    "card.lastUsed": "最近使用 {date}",
    "card.inRangeOne": "· 所选范围内 {count} 次调用",
    "card.inRangeOther": "· 所选范围内 {count} 次调用",
    "card.allTimeOne": "· 全时段 {count} 次调用",
    "card.allTimeOther": "· 全时段 {count} 次调用",
    "card.zeroAllTime": "全时段 0 次调用",
    "card.mentionHelp": "双击卡片插入 @{id}",
    "help.authorMissing": "未找到作者信息",
    "help.author": "作者：{author}",
    "help.bundled": "OpenCode 内置",
    "help.notInstalled": "所有全局 skill 目录中均未找到",
    "help.openPath": "打开 {path}",
    "help.openRepo": "{repo} · 点击打开 GitHub",
    "help.openRepoWithStars": "{repo} · {stars} 个 GitHub star · 点击打开 GitHub",
    "author.nSelected": "{count} 位作者",
    "search.title": "搜索结果",
    "search.zero": "0 个 skill",
    "search.noMatch": "没有匹配“{query}”的 skill",
    "search.hint": "试试更短的名称，或按作者搜索。",
    "search.matchedOne": "匹配 {count} 个 skill",
    "search.matchedOther": "匹配 {count} 个 skill",
    "usage.emptyTitle": "没有找到 skill 调用",
    "usage.emptyFilteredTitle": "没有符合所选作者的 skill",
    "usage.emptyHint": "试试更长的时间范围，或先在会话中使用 skill。",
    "usage.emptyFilteredHint": "选择其他作者，或选择“所有作者”。",
    "usage.footnote": "标签表示 skill 安装位置（~/.agents = npx skills 全局目录，~/.config/opencode = OpenCode 配置目录，~/.claude = Claude Code 兼容链接）；点击安装标签可打开对应目录。GitHub 仓库标签显示 owner/repo 和括号中的 star 数；点击可打开 GitHub。垃圾桶按钮会从全局 skill 目录卸载该 skill（优先 npx，失败时直接删除目录）；内置 skill 无法卸载。",
    "unused.emptyTitle": "没有从未调用的 skill",
    "unused.emptyHint": "本地会话历史中每个已安装 skill 都至少被调用过一次。",
    "unused.emptyFilteredTitle": "没有符合所选作者的从未调用 skill",
    "favorites.emptyTitle": "还没有收藏的 skill",
    "favorites.emptyHint": "点击任意 skill 卡片上的星标按钮即可收藏到这里。",
    "favorites.emptyFilteredTitle": "没有符合所选作者的收藏 skill",
    "pagination.pageInfo": "第 {page} / {pages} 页 · 共 {count} 个 skill",
    "footer.updated": "更新于 {time}",
    "footer.local": "本地会话历史",
    "footer.allTime": "全部时间",
    "footer.lastDays": "最近 {days} 天",
    "footer.builtinsExcluded": "不含内置 skill",
    "error.loadTitle": "无法加载 skill 使用情况",
    "error.serverUnavailable": "插件服务端不可用。",
    "error.unknown": "未知错误",
    "uninstall.title": "卸载“{id}”？",
    "uninstall.body": "这会从本机移除该 skill。优先执行 `npx skills remove`，失败时直接删除 skill 目录。",
    "uninstall.successTitle": "已卸载 skill",
    "uninstall.removed": "已移除“{id}”",
    "uninstall.failedTitle": "卸载失败",
    "loading.reading": "正在读取本地会话历史…",
  },
  "zh-TW": {
    "common.unknown": "未知",
    "common.author": "作者",
    "common.sort": "排序",
    "common.font": "字型",
    "common.language": "語言",
    "language.auto": "自動",
    "common.allAuthors": "所有作者",
    "common.none": "無",
    "common.all": "全選",
    "common.selectAuthors": "選擇作者",
    "common.previous": "上一頁",
    "common.next": "下一頁",
    "common.go": "跳轉",
    "common.jumpToPage": "跳轉到頁",
    "common.pagePlaceholder": "頁碼",
    "common.retry": "重試",
    "common.refreshStats": "重新整理統計",
    "common.loading": "載入中…",
    "common.builtin": "內建",
    "common.notInstalled": "未安裝",
    "common.uninstall": "解除安裝",
    "common.uninstalling": "解除安裝中…",
    "common.addFavorite": "收藏",
    "common.removeFavorite": "取消收藏",
    "common.searchPlaceholder": "依名稱或作者搜尋所有 skill…",
    "common.cancel": "取消",
    "common.range": "時間範圍",
    "common.includeBuiltins": "包含內建 skill",
    "common.filterByAuthorHelp": "依作者篩選（多選）",
    "header.title": "Skills Manager",
    "header.subtitle": "統計本機所有 OpenCode 工作階段中的 skill 呼叫、收藏與解除安裝",
    "range.7": "最近 7 天",
    "range.14": "最近 14 天",
    "range.30": "最近 30 天",
    "range.90": "最近 90 天",
    "range.180": "最近 180 天",
    "range.365": "最近 365 天",
    "range.all": "全部時間",
    "sort.callsDesc": "呼叫次數：從高到低",
    "sort.callsAsc": "呼叫次數：從低到高",
    "sort.starsDesc": "GitHub star：從高到低",
    "sort.nameAsc": "名稱：A→Z",
    "sort.nameDesc": "名稱：Z→A",
    "font.small": "小",
    "font.default": "預設",
    "font.large": "大",
    "font.xlarge": "特大",
    "tab.usage": "Skill 使用情況",
    "tab.favorites": "收藏",
    "tab.unused": "從未呼叫",
    "stats.skillsCalled": "呼叫過的 skill",
    "stats.totalCalls": "總呼叫次數",
    "chart.callsPerDay": "每日呼叫次數",
    "chart.hoverHint": "將滑鼠移到長條查看當天呼叫的 skill",
    "chart.callOne": "{count} 次呼叫",
    "chart.callOther": "{count} 次呼叫",
    "card.byAuthor": "作者：{author}",
    "card.lastUsed": "最近使用 {date}",
    "card.inRangeOne": "· 所選範圍內 {count} 次呼叫",
    "card.inRangeOther": "· 所選範圍內 {count} 次呼叫",
    "card.allTimeOne": "· 全時段 {count} 次呼叫",
    "card.allTimeOther": "· 全時段 {count} 次呼叫",
    "card.zeroAllTime": "全時段 0 次呼叫",
    "card.mentionHelp": "雙擊卡片插入 @{id}",
    "help.authorMissing": "找不到作者資訊",
    "help.author": "作者：{author}",
    "help.bundled": "OpenCode 內建",
    "help.notInstalled": "所有全域 skill 目錄中均找不到",
    "help.openPath": "開啟 {path}",
    "help.openRepo": "{repo} · 點擊開啟 GitHub",
    "help.openRepoWithStars": "{repo} · {stars} 個 GitHub star · 點擊開啟 GitHub",
    "author.nSelected": "{count} 位作者",
    "search.title": "搜尋結果",
    "search.zero": "0 個 skill",
    "search.noMatch": "沒有符合「{query}」的 skill",
    "search.hint": "試試更短的名稱，或依作者搜尋。",
    "search.matchedOne": "符合 {count} 個 skill",
    "search.matchedOther": "符合 {count} 個 skill",
    "usage.emptyTitle": "沒有找到 skill 呼叫",
    "usage.emptyFilteredTitle": "沒有符合所選作者的 skill",
    "usage.emptyHint": "試試更長的時間範圍，或先在工作階段中使用 skill。",
    "usage.emptyFilteredHint": "選擇其他作者，或選擇「所有作者」。",
    "usage.footnote": "標籤表示 skill 安裝位置（~/.agents = npx skills 全域目錄，~/.config/opencode = OpenCode 設定目錄，~/.claude = Claude Code 相容連結）；點擊安裝標籤可開啟對應目錄。GitHub 倉庫標籤顯示 owner/repo 與括號中的 star 數；點擊可開啟 GitHub。垃圾桶按鈕會從全域 skill 目錄解除安裝該 skill（優先 npx，失敗時直接刪除目錄）；內建 skill 無法解除安裝。",
    "unused.emptyTitle": "沒有從未呼叫的 skill",
    "unused.emptyHint": "本機工作階段歷史中每個已安裝 skill 都至少被呼叫過一次。",
    "unused.emptyFilteredTitle": "沒有符合所選作者的從未呼叫 skill",
    "favorites.emptyTitle": "還沒有收藏的 skill",
    "favorites.emptyHint": "點擊任意 skill 卡片上的星標按鈕即可收藏到這裡。",
    "favorites.emptyFilteredTitle": "沒有符合所選作者的收藏 skill",
    "pagination.pageInfo": "第 {page} / {pages} 頁 · 共 {count} 個 skill",
    "footer.updated": "更新於 {time}",
    "footer.local": "本機工作階段歷史",
    "footer.allTime": "全部時間",
    "footer.lastDays": "最近 {days} 天",
    "footer.builtinsExcluded": "不含內建 skill",
    "error.loadTitle": "無法載入 skill 使用情況",
    "error.serverUnavailable": "外掛伺服器端無法使用。",
    "error.unknown": "未知錯誤",
    "uninstall.title": "解除安裝「{id}」？",
    "uninstall.body": "這會從本機移除該 skill。優先執行 `npx skills remove`，失敗時直接刪除 skill 目錄。",
    "uninstall.successTitle": "已解除安裝 skill",
    "uninstall.removed": "已移除「{id}」",
    "uninstall.failedTitle": "解除安裝失敗",
    "loading.reading": "正在讀取本機工作階段歷史…",
  },
  ko: {
    "common.unknown": "알 수 없음",
    "common.author": "작성자",
    "common.sort": "정렬",
    "common.font": "글꼴",
    "common.language": "언어",
    "language.auto": "자동",
    "common.allAuthors": "모든 작성자",
    "common.none": "없음",
    "common.all": "전체",
    "common.selectAuthors": "작성자 선택",
    "common.previous": "이전",
    "common.next": "다음",
    "common.go": "이동",
    "common.jumpToPage": "페이지로 이동",
    "common.pagePlaceholder": "페이지",
    "common.retry": "다시 시도",
    "common.refreshStats": "통계 새로고침",
    "common.loading": "불러오는 중…",
    "common.builtin": "내장",
    "common.notInstalled": "설치되지 않음",
    "common.uninstall": "제거",
    "common.uninstalling": "제거 중…",
    "common.addFavorite": "즐겨찾기 추가",
    "common.removeFavorite": "즐겨찾기 제거",
    "common.searchPlaceholder": "이름 또는 작성자로 모든 스킬 검색…",
    "common.cancel": "취소",
    "common.range": "기간",
    "common.includeBuiltins": "내장 스킬 포함",
    "common.filterByAuthorHelp": "작성자로 필터링(다중 선택)",
    "header.title": "Skills Manager",
    "header.subtitle": "로컬 모든 OpenCode 세션의 스킬 호출, 즐겨찾기 및 제거",
    "range.7": "최근 7일",
    "range.14": "최근 14일",
    "range.30": "최근 30일",
    "range.90": "최근 90일",
    "range.180": "최근 180일",
    "range.365": "최근 365일",
    "range.all": "전체 기간",
    "sort.callsDesc": "호출 수: 높은 순",
    "sort.callsAsc": "호출 수: 낮은 순",
    "sort.starsDesc": "GitHub 스타: 많은 순",
    "sort.nameAsc": "이름: A→Z",
    "sort.nameDesc": "이름: Z→A",
    "font.small": "작게",
    "font.default": "기본",
    "font.large": "크게",
    "font.xlarge": "아주 크게",
    "tab.usage": "스킬 사용",
    "tab.favorites": "즐겨찾기",
    "tab.unused": "호출 안 됨",
    "stats.skillsCalled": "호출한 스킬",
    "stats.totalCalls": "총 호출 수",
    "chart.callsPerDay": "일별 호출 수",
    "chart.hoverHint": "막대에 마우스를 올려 해당 일자의 스킬 확인",
    "chart.callOne": "{count}회 호출",
    "chart.callOther": "{count}회 호출",
    "card.byAuthor": "작성자: {author}",
    "card.lastUsed": "마지막 사용 {date}",
    "card.inRangeOne": "· 선택 기간 {count}회 호출",
    "card.inRangeOther": "· 선택 기간 {count}회 호출",
    "card.allTimeOne": "· 전체 기간 {count}회 호출",
    "card.allTimeOther": "· 전체 기간 {count}회 호출",
    "card.zeroAllTime": "전체 기간 0회 호출",
    "card.mentionHelp": "두 번 클릭하여 @{id} 삽입",
    "help.authorMissing": "작성자 메타데이터 없음",
    "help.author": "작성자: {author}",
    "help.bundled": "OpenCode 내장",
    "help.notInstalled": "전역 스킬 폴더에서 찾을 수 없음",
    "help.openPath": "{path} 열기",
    "help.openRepo": "{repo} · 클릭하여 GitHub 열기",
    "help.openRepoWithStars": "{repo} · GitHub 스타 {stars}개 · 클릭하여 GitHub 열기",
    "author.nSelected": "작성자 {count}명",
    "search.title": "검색 결과",
    "search.zero": "0개 스킬",
    "search.noMatch": "\"{query}\"와 일치하는 스킬 없음",
    "search.hint": "더 짧은 이름으로 검색하거나 작성자로 검색해 보세요.",
    "search.matchedOne": "{count}개 스킬 일치",
    "search.matchedOther": "{count}개 스킬 일치",
    "usage.emptyTitle": "스킬 호출이 없습니다",
    "usage.emptyFilteredTitle": "선택한 작성자와 일치하는 스킬이 없습니다",
    "usage.emptyHint": "더 긴 기간을 선택하거나 세션에서 스킬을 먼저 사용해 보세요.",
    "usage.emptyFilteredHint": "다른 작성자를 선택하거나 모든 작성자를 선택하세요.",
    "usage.footnote": "태그는 스킬 설치 위치를 나타냅니다(~/.agents = npx skills 전역 폴더, ~/.config/opencode = OpenCode 설정 폴더, ~/.claude = Claude Code 호환 링크). 설치 태그를 클릭하면 해당 폴더가 열립니다. GitHub 저장소 라벨은 owner/repo와 괄호 안의 스타 수를 표시하며 클릭하면 GitHub가 열립니다. 휴지통 버튼은 전역 스킬 폴더에서 스킬을 제거합니다(npx 우선, 실패 시 디렉터리 직접 삭제). 내장 스킬은 제거할 수 없습니다.",
    "unused.emptyTitle": "호출되지 않은 스킬이 없습니다",
    "unused.emptyHint": "로컬 세션 기록에서 모든 설치된 스킬이 한 번 이상 호출되었습니다.",
    "unused.emptyFilteredTitle": "선택한 작성자와 일치하는 호출되지 않은 스킬이 없습니다",
    "favorites.emptyTitle": "아직 즐겨찾기한 스킬이 없습니다",
    "favorites.emptyHint": "스킬 카드의 별 버튼을 클릭하면 여기에 고정됩니다.",
    "favorites.emptyFilteredTitle": "선택한 작성자와 일치하는 즐겨찾기 스킬이 없습니다",
    "pagination.pageInfo": "{page} / {pages} 페이지 · 총 {count}개 스킬",
    "footer.updated": "업데이트 {time}",
    "footer.local": "로컬 세션 기록",
    "footer.allTime": "전체 기간",
    "footer.lastDays": "최근 {days}일",
    "footer.builtinsExcluded": "내장 스킬 제외",
    "error.loadTitle": "스킬 사용량을 불러올 수 없음",
    "error.serverUnavailable": "플러그인 서버 부분을 사용할 수 없습니다.",
    "error.unknown": "알 수 없는 오류",
    "uninstall.title": "\"{id}\" 제거할까요?",
    "uninstall.body": "이 기기에서 스킬을 제거합니다. 먼저 `npx skills remove`를 실행하고 실패하면 스킬 디렉터리를 직접 삭제합니다.",
    "uninstall.successTitle": "스킬 제거됨",
    "uninstall.removed": "\"{id}\" 제거됨",
    "uninstall.failedTitle": "제거 실패",
    "loading.reading": "로컬 세션 기록을 읽는 중…",
  },
  ja: {
    "common.unknown": "不明",
    "common.author": "作者",
    "common.sort": "並び替え",
    "common.font": "フォント",
    "common.language": "言語",
    "language.auto": "自動",
    "common.allAuthors": "すべての作者",
    "common.none": "なし",
    "common.all": "すべて",
    "common.selectAuthors": "作者を選択",
    "common.previous": "前へ",
    "common.next": "次へ",
    "common.go": "移動",
    "common.jumpToPage": "ページへ移動",
    "common.pagePlaceholder": "ページ",
    "common.retry": "再試行",
    "common.refreshStats": "統計を更新",
    "common.loading": "読み込み中…",
    "common.builtin": "組み込み",
    "common.notInstalled": "未インストール",
    "common.uninstall": "アンインストール",
    "common.uninstalling": "アンインストール中…",
    "common.addFavorite": "お気に入りに追加",
    "common.removeFavorite": "お気に入りから削除",
    "common.searchPlaceholder": "名前または作者で全スキルを検索…",
    "common.cancel": "キャンセル",
    "common.range": "期間",
    "common.includeBuiltins": "組み込みスキルを含める",
    "common.filterByAuthorHelp": "作者で絞り込み（複数選択）",
    "header.title": "Skills Manager",
    "header.subtitle": "ローカルのすべての OpenCode セッションにおけるスキル呼び出し、お気に入り、アンインストール",
    "range.7": "過去 7 日",
    "range.14": "過去 14 日",
    "range.30": "過去 30 日",
    "range.90": "過去 90 日",
    "range.180": "過去 180 日",
    "range.365": "過去 365 日",
    "range.all": "全期間",
    "sort.callsDesc": "呼び出し回数: 多い順",
    "sort.callsAsc": "呼び出し回数: 少ない順",
    "sort.starsDesc": "GitHub スター: 多い順",
    "sort.nameAsc": "名前: A→Z",
    "sort.nameDesc": "名前: Z→A",
    "font.small": "小",
    "font.default": "標準",
    "font.large": "大",
    "font.xlarge": "特大",
    "tab.usage": "スキル使用状況",
    "tab.favorites": "お気に入り",
    "tab.unused": "未呼び出し",
    "stats.skillsCalled": "呼び出したスキル",
    "stats.totalCalls": "総呼び出し回数",
    "chart.callsPerDay": "日別呼び出し回数",
    "chart.hoverHint": "バーにカーソルを合わせてその日のスキルを表示",
    "chart.callOne": "{count} 回の呼び出し",
    "chart.callOther": "{count} 回の呼び出し",
    "card.byAuthor": "作者: {author}",
    "card.lastUsed": "最終使用 {date}",
    "card.inRangeOne": "· 選択期間内 {count} 回の呼び出し",
    "card.inRangeOther": "· 選択期間内 {count} 回の呼び出し",
    "card.allTimeOne": "· 全期間 {count} 回の呼び出し",
    "card.allTimeOther": "· 全期間 {count} 回の呼び出し",
    "card.zeroAllTime": "全期間 0 回の呼び出し",
    "card.mentionHelp": "ダブルクリックで @{id} を挿入",
    "help.authorMissing": "作者情報が見つかりません",
    "help.author": "作者: {author}",
    "help.bundled": "OpenCode 組み込み",
    "help.notInstalled": "グローバルスキルフォルダに見つかりません",
    "help.openPath": "{path} を開く",
    "help.openRepo": "{repo} · クリックして GitHub を開く",
    "help.openRepoWithStars": "{repo} · GitHub スター {stars} · クリックして GitHub を開く",
    "author.nSelected": "{count} 人の作者",
    "search.title": "検索結果",
    "search.zero": "0 件のスキル",
    "search.noMatch": "「{query}」に一致するスキルはありません",
    "search.hint": "短い名前で検索するか、作者で検索してください。",
    "search.matchedOne": "{count} 件のスキルが一致",
    "search.matchedOther": "{count} 件のスキルが一致",
    "usage.emptyTitle": "スキル呼び出しが見つかりません",
    "usage.emptyFilteredTitle": "選択した作者に一致するスキルがありません",
    "usage.emptyHint": "より長い期間を試すか、セッションでスキルを先に使用してください。",
    "usage.emptyFilteredHint": "別の作者を選ぶか、すべての作者を選択してください。",
    "usage.footnote": "タグはスキルのインストール場所を示します（~/.agents = npx skills グローバルフォルダ、~/.config/opencode = OpenCode 設定フォルダ、~/.claude = Claude Code 互換リンク）。インストールタグをクリックするとそのフォルダが開きます。GitHub リポジトリラベルは owner/repo と括弧内のスター数を表示し、クリックで GitHub を開きます。ゴミ箱ボタンはグローバルスキルフォルダからスキルをアンインストールします（npx 優先、失敗時はディレクトリ削除）。組み込みスキルはアンインストールできません。",
    "unused.emptyTitle": "未呼び出しのスキルはありません",
    "unused.emptyHint": "ローカルセッション履歴ですべてのインストール済みスキルが少なくとも一度は呼び出されています。",
    "unused.emptyFilteredTitle": "選択した作者に一致する未呼び出しスキルがありません",
    "favorites.emptyTitle": "お気に入りのスキルはまだありません",
    "favorites.emptyHint": "スキルカードの星ボタンをクリックするとここに固定できます。",
    "favorites.emptyFilteredTitle": "選択した作者に一致するお気に入りスキルがありません",
    "pagination.pageInfo": "{page} / {pages} ページ · 合計 {count} 件のスキル",
    "footer.updated": "更新 {time}",
    "footer.local": "ローカルセッション履歴",
    "footer.allTime": "全期間",
    "footer.lastDays": "過去 {days} 日",
    "footer.builtinsExcluded": "組み込みスキル除外",
    "error.loadTitle": "スキル使用状況を読み込めません",
    "error.serverUnavailable": "プラグインのサーバー側が利用できません。",
    "error.unknown": "不明なエラー",
    "uninstall.title": "「{id}」をアンインストールしますか？",
    "uninstall.body": "このマシンからスキルを削除します。最初に `npx skills remove` を実行し、失敗した場合はスキルディレクトリを直接削除します。",
    "uninstall.successTitle": "スキルをアンインストールしました",
    "uninstall.removed": "「{id}」を削除しました",
    "uninstall.failedTitle": "アンインストール失敗",
    "loading.reading": "ローカルセッション履歴を読み込み中…",
  },
}

module.exports = plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server")
  const Store = ctx.GetService("Store")
  const Dialog = ctx.GetService("Dialog")
  const Toast = ctx.GetService("Toast")
  const Layout = ctx.GetService("Layout")
  const System = ctx.GetService("System")
  const Links = ctx.GetService("Links")
  const Composer = ctx.GetService("Composer")
  const I18n = ctx.GetService("I18n")
  const App = ctx.GetService("App")
  const changed = ctx.CreateSignal()
  const searchEditor = typeof ctx.CreateEditor === "function" ? ctx.CreateEditor("") : null
  const pageEditors = {
    unused: typeof ctx.CreateEditor === "function" ? ctx.CreateEditor("") : null,
    favorites: typeof ctx.CreateEditor === "function" ? ctx.CreateEditor("") : null,
  }

  /** @param {string} tag */
  function matchLanguage(tag) {
    const value = String(tag || "").trim().toLowerCase().replace(/_/g, "-")
    if (!value) return "en"
    if (value === "zht" || value.includes("hant") || /(^|-)zh-(tw|hk|mo)(-|$)/.test(value)) return "zh-TW"
    if (value.startsWith("zh")) return "zh-CN"
    if (value.startsWith("ko")) return "ko"
    if (value.startsWith("ja")) return "ja"
    if (value.startsWith("en")) return "en"
    return "en"
  }

  function systemLanguage() {
    try {
      if (I18n && typeof I18n.Locale === "function") {
        const info = I18n.Locale()
        if (info && typeof info.tag === "string" && info.tag) return matchLanguage(info.tag)
        if (info && typeof info.id === "string" && info.id) return matchLanguage(info.id)
      }
    } catch {}
    try {
      if (App && typeof App.Locale === "function") {
        const locale = App.Locale()
        if (typeof locale === "string" && locale) return matchLanguage(locale)
      }
    } catch {}
    try {
      return matchLanguage(Intl.DateTimeFormat().resolvedOptions().locale)
    } catch {
      return "en"
    }
  }

  function activeLanguage() {
    const pref = state && state.prefs ? state.prefs.language : "auto"
    if (pref && pref !== "auto" && I18N[pref]) return pref
    return systemLanguage()
  }

  /**
   * @param {string} key
   * @param {Record<string, string | number>} [vars]
   */
  function t(key, vars) {
    const language = activeLanguage()
    const dict = I18N[language] || I18N.en
    const template = dict[key] ?? I18N.en[key] ?? key
    if (!vars) return template
    return template.replace(/\{(\w+)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
    )
  }

  /**
   * @param {{ value: string, labelKey: string }[]} options
   * @returns {{ value: string, label: string }[]}
   */
  function localizedOptions(options) {
    return options.map((option) => ({ value: option.value, label: t(option.labelKey) }))
  }

  /** @returns {number} */
  function fontScale() {
    const value = state && state.prefs ? state.prefs.fontSize : "default"
    return FONT_SCALES[value] || 1
  }

  /** @param {number} size */
  function scaledFontSize(size) {
    const scale = fontScale()
    if (scale === 1) return size
    return Math.max(8, Math.round(size * scale))
  }

  /**
   * @param {string | number} content
   * @param {any} [props]
   */
  function text(content, props) {
    const options = props ? { ...props } : {}
    const base = typeof options.size === "number" ? options.size : 13
    options.size = scaledFontSize(base)
    return ui.text(content, options)
  }

  /**
   * @param {unknown} value
   * @returns {Prefs}
   */
  function normalizePrefs(value) {
    const source = value && typeof value === "object" ? /** @type {Record<string, unknown>} */ (value) : {}
    const days = DAY_OPTIONS.some((option) => option.value === String(source.days))
      ? String(source.days)
      : DEFAULT_PREFS.days
    const sort = SORT_OPTIONS.some((option) => option.value === String(source.sort))
      ? String(source.sort)
      : DEFAULT_PREFS.sort
    const includeBuiltins = source.includeBuiltins === true
    const tab = TAB_IDS.includes(String(source.tab)) ? /** @type {TabId} */ (String(source.tab)) : DEFAULT_PREFS.tab
    const fontSize = FONT_SIZE_OPTIONS.some((option) => option.value === String(source.fontSize))
      ? String(source.fontSize)
      : DEFAULT_PREFS.fontSize
    const language = LANGUAGE_OPTIONS.some((option) => option.value === String(source.language))
      ? String(source.language)
      : DEFAULT_PREFS.language
    return { days, sort, includeBuiltins, tab, fontSize, language }
  }

  const prefsStore = typeof Store?.Value === "function" ? Store.Value("prefs", { ...DEFAULT_PREFS }) : null
  let prefs = normalizePrefs(prefsStore ? prefsStore.Get() : DEFAULT_PREFS)

  /**
   * @param {unknown} value
   * @returns {string[]}
   */
  function normalizeFavorites(value) {
    if (!Array.isArray(value)) return []
    /** @type {string[]} */
    const result = []
    for (const item of value) {
      if (typeof item === "string" && item && !result.includes(item)) result.push(item)
    }
    return result
  }

  const favoritesStore = typeof Store?.Value === "function" ? Store.Value("favorites", /** @type {string[]} */ ([])) : null
  /** @type {Set<string>} */
  let favorites = new Set(normalizeFavorites(favoritesStore ? favoritesStore.Get() : []))

  /** @type {PanelState} */
  let state = {
    prefs,
    loading: false,
    loaded: false,
    error: "",
    data: null,
    uninstalling: "",
    unusedPage: 1,
    favoritesPage: 1,
    authorFilters: { usage: null, favorites: null, unused: null },
    authorFilterOpen: { usage: false, favorites: false, unused: false },
  }
  let loadSeq = 0
  let disposed = false
  /** @type {{ date: string, calls: number, items: { id: string, count: number }[] } | null} */
  let hoveredBar = null

  /** @param {Prefs} next */
  function savePrefs(next) {
    prefs = normalizePrefs(next)
    state = { ...state, prefs }
    if (prefsStore && typeof prefsStore.Set === "function") {
      try {
        prefsStore.Set(prefs)
      } catch {}
    }
  }

  function requestDays() {
    return state.prefs.days === "all" ? null : Number(state.prefs.days)
  }

  function statsInput() {
    return {
      days: requestDays(),
      includeBuiltins: state.prefs.includeBuiltins,
    }
  }

  /** @param {any} res */
  function rpcOutput(res) {
    const body = res && res.json
    if (body && typeof body === "object" && "output" in body) return body.output
    return body
  }

  async function load() {
    hoveredBar = null
    const seq = ++loadSeq
    state = { ...state, loading: true, error: "" }
    changed.Fire()

    let res
    try {
      res = await Server.RpcAsync(RPC_ID, "stats", statsInput())
    } catch (error) {
      if (seq !== loadSeq || disposed) return
      state = { ...state, loading: false, error: String(error) }
      changed.Fire()
      return
    }
    if (seq !== loadSeq || disposed) return

    if (!res || !res.ok) {
      const detail = res && res.error ? String(res.error) : t("error.serverUnavailable")
      state = { ...state, loading: false, loaded: true, error: detail }
      changed.Fire()
      return
    }

    state = { ...state, loading: false, loaded: true, error: "", data: /** @type {StatsData} */ (rpcOutput(res)) }
    changed.Fire()
  }

  /** @param {string} value */
  function setDays(value) {
    const next = normalizePrefs({ ...state.prefs, days: value })
    if (next.days === state.prefs.days) return
    savePrefs(next)
    void load()
  }

  /** @param {string} value */
  function setSort(value) {
    const next = normalizePrefs({ ...state.prefs, sort: value })
    if (next.sort === state.prefs.sort) return
    savePrefs(next)
    state = { ...state, unusedPage: 1, favoritesPage: 1 }
    changed.Fire()
  }

  /** @param {string} value */
  function setFontSize(value) {
    const next = normalizePrefs({ ...state.prefs, fontSize: value })
    if (next.fontSize === state.prefs.fontSize) return
    savePrefs(next)
    changed.Fire()
  }

  /** @param {string} value */
  function setLanguage(value) {
    const next = normalizePrefs({ ...state.prefs, language: value })
    if (next.language === state.prefs.language) return
    savePrefs(next)
    changed.Fire()
  }

  /**
   * @param {"unusedPage" | "favoritesPage"} key
   * @param {number} page
   */
  function setPage(key, page) {
    state = { ...state, [key]: Math.max(1, Math.floor(page)) }
    changed.Fire()
  }

  /** @param {unknown} author */
  function authorCategoryValue(author) {
    const value = String(author || "").trim()
    if (!value || value.toLowerCase() === "unknown") return "__unknown__"
    return value
  }

  /**
   * @param {Array<SkillStat | CatalogSkill>} items
   * @returns {{ value: string, label: string }[]}
   */
  function authorFilterOptions(items) {
    const seen = new Set()
    for (const item of items) seen.add(authorCategoryValue(item.author))
    const named = [...seen].filter((name) => name !== "__unknown__").sort((a, b) => a.localeCompare(b))
    return [
      { value: "__unknown__", label: t("common.unknown") },
      ...named.map((name) => ({ value: name, label: name })),
    ]
  }

  /**
   * @param {"usage" | "favorites" | "unused"} tab
   * @param {Array<SkillStat | CatalogSkill>} items
   * @returns {Set<string>}
   */
  function authorSelection(tab, items) {
    const options = authorFilterOptions(items)
    const stored = state.authorFilters[tab]
    if (stored === null || stored === undefined) return new Set(options.map((option) => option.value))
    const valid = new Set(options.map((option) => option.value))
    return new Set(stored.filter((value) => valid.has(value)))
  }

  /**
   * @param {SkillStat | CatalogSkill} item
   * @param {Set<string>} selection
   */
  function matchesAuthor(item, selection) {
    return selection.has(authorCategoryValue(item.author))
  }

  /**
   * @param {"usage" | "favorites" | "unused"} tab
   * @param {string[] | null} values
   */
  function setAuthorSelection(tab, values) {
    state = { ...state, authorFilters: { ...state.authorFilters, [tab]: values } }
    if (tab === "unused") state = { ...state, unusedPage: 1 }
    if (tab === "favorites") state = { ...state, favoritesPage: 1 }
    changed.Fire()
  }

  /** @param {"usage" | "favorites" | "unused"} tab */
  function toggleAuthorFilterOpen(tab) {
    state = {
      ...state,
      authorFilterOpen: { ...state.authorFilterOpen, [tab]: !state.authorFilterOpen[tab] },
    }
    changed.Fire()
  }

  /**
   * @param {"usage" | "favorites" | "unused"} tab
   * @param {Array<SkillStat | CatalogSkill>} items
   * @param {string} value
   * @param {boolean} checked
   */
  function setAuthorOption(tab, items, value, checked) {
    const options = authorFilterOptions(items).map((option) => option.value)
    const selection = authorSelection(tab, items)
    if (checked) selection.add(value)
    else selection.delete(value)
    const allSelected = options.every((option) => selection.has(option))
    setAuthorSelection(tab, allSelected ? null : options.filter((option) => selection.has(option)))
  }

  /**
   * @param {"usage" | "favorites" | "unused"} tab
   * @param {boolean} all
   */
  function setAllAuthors(tab, all) {
    setAuthorSelection(tab, all ? null : [])
  }

  /** @type {{ key: string, at: number }} */
  let lastCardPress = { key: "", at: 0 }
  const DOUBLE_PRESS_MS = 350

  /** @param {string} id */
  function insertSkillMention(id) {
    if (!Composer) return
    try {
      if (typeof Composer.Active === "function" && !Composer.Active()) return
      if (typeof Composer.InsertText === "function") Composer.InsertText(` @${id}`)
      if (typeof Composer.Focus === "function") Composer.Focus()
    } catch {}
  }

  /**
   * @param {string} key
   * @param {string} id
   * @param {any} event
   */
  function handleCardPress(key, id, event) {
    if (event && event.key && event.key !== key) return
    const now = Date.now()
    if (lastCardPress.key === key && now - lastCardPress.at <= DOUBLE_PRESS_MS) {
      lastCardPress = { key: "", at: 0 }
      insertSkillMention(id)
      return
    }
    lastCardPress = { key, at: now }
  }

  /** @param {boolean} value */
  function setIncludeBuiltins(value) {
    const next = normalizePrefs({ ...state.prefs, includeBuiltins: value })
    if (next.includeBuiltins === state.prefs.includeBuiltins) return
    savePrefs(next)
    void load()
  }

  /** @param {string} value */
  function setTab(value) {
    const next = normalizePrefs({ ...state.prefs, tab: value })
    if (next.tab === state.prefs.tab) return
    hoveredBar = null
    savePrefs(next)
    changed.Fire()
  }

  /** @param {string} id */
  function toggleFavorite(id) {
    const next = new Set(favorites)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    favorites = next
    if (favoritesStore && typeof favoritesStore.Set === "function") {
      try {
        favoritesStore.Set([...favorites])
      } catch {}
    }
    changed.Fire()
  }

  /** @param {string} id */
  function removeFavorite(id) {
    if (!favorites.has(id)) return
    const next = new Set(favorites)
    next.delete(id)
    favorites = next
    if (favoritesStore && typeof favoritesStore.Set === "function") {
      try {
        favoritesStore.Set([...favorites])
      } catch {}
    }
  }

  /** @param {string} id */
  async function uninstallSkill(id) {
    if (state.uninstalling) return
    const confirmed = await Dialog.ConfirmAsync({
      title: t("uninstall.title", { id }),
      body: t("uninstall.body"),
      confirmLabel: t("common.uninstall"),
      cancelLabel: t("common.cancel"),
      destructive: true,
    })
    if (!confirmed) return

    state = { ...state, uninstalling: id }
    changed.Fire()

    let res
    try {
      res = await Server.RpcAsync(RPC_ID, "uninstall", { skill: id })
    } catch (error) {
      res = { ok: false, error: String(error) }
    }
    if (disposed) return

    const result = res && res.ok ? rpcOutput(res) : null
    if (result && result.ok) {
      Toast.Success(t("uninstall.successTitle"), t("uninstall.removed", { id }))
      removeFavorite(id)
    } else {
      const message = result && result.message ? result.message : res && res.error ? String(res.error) : t("error.unknown")
      Toast.Error(t("uninstall.failedTitle"), message)
    }

    state = { ...state, uninstalling: "" }
    await load()
  }

  /**
   * @template {{ id: string, total: number, stars: number | null }} T
   * @param {T[]} skills
   * @param {string} sort
   * @returns {T[]}
   */
  function sortSkills(skills, sort) {
    const list = [...skills]
    if (sort === "calls_asc") list.sort((a, b) => a.total - b.total || a.id.localeCompare(b.id))
    else if (sort === "stars_desc") {
      list.sort(
        (a, b) =>
          (b.stars ?? -1) - (a.stars ?? -1) ||
          b.total - a.total ||
          a.id.localeCompare(b.id),
      )
    } else if (sort === "name_asc") list.sort((a, b) => a.id.localeCompare(b.id))
    else if (sort === "name_desc") list.sort((a, b) => b.id.localeCompare(a.id))
    else list.sort((a, b) => b.total - a.total || a.id.localeCompare(b.id))
    return list
  }

  /** @param {SkillStat} skill */
  function isInstalled(skill) {
    if (skill.builtin) return false
    const installed = skill && skill.installed
    return Boolean(installed && (installed.npx || installed.opencode || installed.claude))
  }

  /** @param {string} date */
  function shortDate(date) {
    return typeof date === "string" && date.length >= 10 ? date.slice(5) : String(date || "")
  }

  /** @param {number} ms */
  function formatTime(ms) {
    if (!ms) return ""
    const date = new Date(ms)
    /** @param {number} value */
    const pad = (value) => String(value).padStart(2, "0")
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  }

  /** @param {string} url */
  function openUrl(url) {
    if (!url) return
    try {
      if (System && typeof System.OpenExternal === "function") {
        System.OpenExternal(url)
        return
      }
      if (Links && typeof Links.Open === "function") Links.Open({ href: url })
    } catch {}
  }

  /** @param {string} repo */
  function openRepo(repo) {
    if (!repo) return
    openUrl(`https://github.com/${repo}`)
  }

  /** @param {string} path */
  function revealPath(path) {
    if (!path) return
    try {
      if (System && typeof System.Reveal === "function") {
        System.Reveal(path)
        return
      }
      if (System && typeof System.OpenPath === "function") System.OpenPath(path)
    } catch {}
  }

  /**
   * @param {string} base
   * @param {string} id
   */
  function joinPath(base, id) {
    if (!base) return ""
    const sep = base.includes("\\") ? "\\" : "/"
    return `${base.replace(/[\\/]+$/, "")}${sep}${id}`
  }

  /**
   * @param {SkillStat | CatalogSkill} skill
   * @param {"npx" | "opencode" | "claude"} key
   */
  function installDir(skill, key) {
    const dirs = state.data && state.data.skillDirs
    const base = dirs ? dirs[key] : ""
    return joinPath(base || "", skill.id)
  }

  /**
   * @param {{
   *   key: string,
   *   text: string,
   *   icon?: string,
   *   fill: Color,
   *   color: Color,
   *   iconColor?: Color,
   *   border?: Color,
   *   hover?: Color,
   *   mono?: boolean,
   *   help?: string,
   *   onPress?: () => void,
   * }} opts
   */
  function styledPill(opts) {
    /** @type {any[]} */
    const children = []
    if (opts.icon) children.push(ui.icon(opts.icon, { size: 11, color: opts.iconColor || opts.color }))
    children.push(
      text(opts.text, {
        size: 10,
        weight: "medium",
        color: opts.color,
        mono: opts.mono !== false,
        noWrap: true,
      }),
    )
    return ui.row(
      {
        key: opts.key,
        gap: 3,
        align: "center",
        px: 6,
        py: 2,
        radius: 4,
        fill: opts.fill,
        border: opts.border,
        color: opts.color,
        hover: opts.hover,
        role: opts.onPress ? "button" : "none",
        focusable: Boolean(opts.onPress),
        label: opts.help || opts.text,
        help: opts.help,
        cursor: opts.onPress ? "pointer" : "default",
        onPress: opts.onPress,
      },
      children,
    )
  }

  /**
   * @param {SkillStat | CatalogSkill} skill
   * @param {"npx" | "opencode" | "claude"} key
   * @param {string} text
   */
  function locationPill(skill, key, text) {
    const path = installDir(skill, key)
    const help = path ? t("help.openPath", { path }) : text
    const onPress = () => revealPath(path)
    if (key === "claude") {
      return styledPill({
        key: `install-${key}-${skill.id}`,
        text,
        onPress,
        help,
        fill: "#D97757",
        border: "#D97757",
        color: "#1F1F1F",
        hover: "#C46345",
      })
    }
    if (key === "opencode") {
      return styledPill({
        key: `install-${key}-${skill.id}`,
        text,
        onPress,
        help,
        fill: "#007AFF",
        border: "#007AFF",
        color: "#FFFFFF",
        hover: "#0066D6",
      })
    }
    return styledPill({
      key: `install-${key}-${skill.id}`,
      text,
      onPress,
      help,
      fill: "surface-3",
      border: "border-weak",
      color: "text-base",
      hover: "surface-hover",
    })
  }

  /** @param {SkillStat | CatalogSkill} skill */
  function installedBadges(skill) {
    /** @type {any[]} */
    const nodes = []
    if (skill.builtin) {
      nodes.push(
        ui.badge({
          text: t("common.builtin"),
          variant: "accent",
          mono: true,
          help: t("help.bundled"),
        }),
      )
      return nodes
    }
    if (skill.installed.npx) nodes.push(locationPill(skill, "npx", "~/.agents"))
    if (skill.installed.opencode) nodes.push(locationPill(skill, "opencode", "~/.config/opencode"))
    if (skill.installed.claude) nodes.push(locationPill(skill, "claude", "~/.claude"))
    if (nodes.length === 0) {
      nodes.push(
        ui.badge({
          text: t("common.notInstalled"),
          variant: "subtle",
          help: t("help.notInstalled"),
        }),
      )
    }
    return nodes
  }

  /** @param {SkillStat | CatalogSkill} skill */
  function renderRepoLabel(skill) {
    const repo = skill.repo || null
    if (!repo) return null
    const stars = typeof skill.stars === "number" && Number.isFinite(skill.stars) ? skill.stars : null
    const text = stars === null ? repo : `${repo} (${formatStars(stars)})`
    const help =
      stars === null
        ? t("help.openRepo", { repo })
        : t("help.openRepoWithStars", { repo, stars: stars.toLocaleString("en-US") })
    return styledPill({
      key: `repo-${skill.id}`,
      text,
      icon: "github",
      onPress: () => openRepo(repo),
      help,
      fill: "surface-2",
      border: "border-weak",
      color: "text-strong",
      hover: "surface-hover",
    })
  }

  /** @param {SkillStat | CatalogSkill} skill */
  function renderRepoRow(skill) {
    const label = renderRepoLabel(skill)
    if (!label) return null
    return ui.row({ w: "full", gap: 6, align: "center", wrap: true }, [label])
  }

  /** @param {SkillStat | CatalogSkill} skill */
  function renderCardMeta(skill) {
    /** @type {any[]} */
    const nodes = []
    const repoRow = renderRepoRow(skill)
    if (repoRow) nodes.push(repoRow)
    if (!skill.repo) {
      const category = authorCategoryValue(skill.author)
      const label = category === "__unknown__" ? t("common.unknown") : category
      nodes.push(
        text(t("card.byAuthor", { author: label }), {
          size: 11,
          color: "text-weaker",
          noWrap: true,
          truncate: true,
          help: category === "__unknown__" ? t("help.authorMissing") : t("help.author", { author: label }),
        }),
      )
    }
    return nodes
  }

  /** @param {number} count */
  function formatStars(count) {
    if (count >= 1_000_000) {
      const value = count / 1_000_000
      return `${value >= 100 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, "")}m`
    }
    if (count >= 1000) {
      const value = count / 1000
      return `${value >= 100 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, "")}k`
    }
    return String(count)
  }

  /** @param {string} id */
  function renderFavoriteButton(id) {
    const active = favorites.has(id)
    const label = active ? t("common.removeFavorite") : t("common.addFavorite")
    return ui.iconButton({
      key: `favorite-${id}`,
      icon: active ? "star-filled" : "star",
      label,
      help: label,
      pressed: active,
      size: "small",
      variant: "ghost",
      color: active ? "status-warning" : undefined,
      onPress: () => toggleFavorite(id),
    })
  }

  /**
   * @param {string} id
   * @param {boolean} disabled
   * @param {boolean} busy
   */
  function renderUninstallButton(id, disabled, busy) {
    return ui.iconButton({
      key: `uninstall-${id}`,
      icon: "trash",
      label: busy ? t("common.uninstalling") : t("common.uninstall"),
      help: busy ? t("common.uninstalling") : t("common.uninstall"),
      size: "small",
      variant: "ghost",
      color: "status-danger",
      disabled: disabled || busy,
      cursor: disabled || busy ? "not-allowed" : "pointer",
      onPress: busy ? undefined : () => void uninstallSkill(id),
    })
  }

  /**
   * @param {SkillStat | CatalogSkill} skill
   * @param {boolean} disabled
   * @param {boolean} busy
   */
  function renderCardActions(skill, disabled, busy) {
    return ui.row({ gap: 6, align: "center", shrink: true }, [
      renderFavoriteButton(skill.id),
      renderUninstallButton(skill.id, disabled, busy),
    ])
  }

  /**
   * @param {string} label
   * @param {string | number} value
   */
  function statCard(label, value) {
    return ui.col(
      {
        grow: 1,
        minW: 96,
        pad: 10,
        gap: 2,
        fill: "surface-1",
        border: "border-weak",
        radius: 8,
      },
      [
        text(String(value), { size: 18, weight: "semibold", color: "text-strong", tabular: true }),
        text(label, { size: 11, color: "text-weak" }),
      ],
    )
  }

  function renderToolbar() {
    return ui.row({ w: "full", gap: 8, align: "center", wrap: true }, [
      text(t("common.range"), { size: 11, color: "text-weak" }),
      ui.select({
        key: "days-select",
        value: state.prefs.days,
        options: localizedOptions(DAY_OPTIONS),
        disabled: Boolean(state.uninstalling),
        w: 132,
        onChange: (event) => {
          if (event.value !== undefined) setDays(String(event.value))
        },
      }),
      ui.row({ gap: 6, align: "center" }, [
        ui.switch({
          key: "include-builtins-switch",
          checked: state.prefs.includeBuiltins,
          disabled: Boolean(state.uninstalling),
          onChange: (event) => setIncludeBuiltins(Boolean(event.checked)),
        }),
        text(t("common.includeBuiltins"), { size: 11, color: "text-weak" }),
      ]),
      ui.spacer({ grow: 1 }),
      state.loading
        ? ui.row({ gap: 6, align: "center" }, [
            ui.loader({ size: 12 }),
            text(t("common.loading"), { size: 11, color: "text-weak" }),
          ])
        : ui.iconButton({
            icon: "refresh",
            label: t("common.refreshStats"),
            size: "small",
            variant: "ghost",
            disabled: Boolean(state.uninstalling),
            onPress: () => void load(),
          }),
    ])
  }

  function currentQuery() {
    return searchEditor ? String(searchEditor.Text() || "").trim() : ""
  }

  function renderSearchField() {
    if (!searchEditor) return null
    return ui.field({
      key: "skill-search",
      editor: searchEditor,
      placeholder: t("common.searchPlaceholder"),
      variant: "filter",
      w: "full",
    })
  }

  function renderLanguageControl() {
    return ui.row({ gap: 6, align: "center", shrink: true }, [
      ui.text(t("common.language"), { size: 13, color: "text-weak" }),
      ui.select({
        key: "language-select",
        value: state.prefs.language,
        options: LANGUAGE_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label || t(option.labelKey || ""),
        })),
        disabled: Boolean(state.uninstalling),
        w: 110,
        onChange: (event) => {
          if (event.value !== undefined) setLanguage(String(event.value))
        },
      }),
    ])
  }

  function renderFontSizeControl() {
    return ui.row({ gap: 6, align: "center", shrink: true }, [
      ui.text(t("common.font"), { size: 13, color: "text-weak" }),
      ui.select({
        key: "font-size-select",
        value: state.prefs.fontSize,
        options: localizedOptions(FONT_SIZE_OPTIONS),
        disabled: Boolean(state.uninstalling),
        w: 110,
        onChange: (event) => {
          if (event.value !== undefined) setFontSize(String(event.value))
        },
      }),
    ])
  }

  function renderHeader() {
    const searchField = renderSearchField()
    return ui.col({ w: "full", gap: 6 }, [
      ui.row({ w: "full", align: "start", justify: "between", gap: 8 }, [
        ui.col({ gap: 1, grow: 1, shrink: true }, [
          text(t("header.title"), { size: 15, weight: "semibold", color: "text-strong" }),
          text(t("header.subtitle"), {
            size: 11,
            color: "text-weak",
            wrap: true,
          }),
        ]),
        ui.row({ gap: 10, align: "center", shrink: true }, [
          renderFontSizeControl(),
          renderLanguageControl(),
        ]),
      ]),
      renderToolbar(),
      ...(searchField ? [searchField] : []),
    ])
  }

  function renderLoading() {
    return ui.col({ w: "full", h: "full", pad: 12, gap: 10, fill: "bg-base" }, [
      renderHeader(),
      ui.row({ gap: 8, align: "center", pad: 12 }, [
        ui.loader({ size: 14 }),
        text(t("loading.reading"), { size: 12, color: "text-weak" }),
      ]),
    ])
  }

  function renderError() {
    return ui.col(
      {
        w: "full",
        gap: 8,
        pad: 12,
        fill: "status-danger-bg",
        border: "border-weak",
        radius: 8,
      },
      [
        ui.row({ gap: 6, align: "center" }, [
          ui.icon("alert-triangle", { size: 14, color: "status-danger" }),
          text(t("error.loadTitle"), { size: 12, weight: "semibold", color: "status-danger" }),
        ]),
        text(state.error, { size: 11, color: "status-danger", wrap: true, selectable: true }),
        ui.button({
          text: t("common.retry"),
          icon: "refresh",
          size: "small",
          variant: "outline",
          onPress: () => void load(),
        }),
      ],
    )
  }

  /** @param {StatsData} data */
  function renderSummary(data) {
    return ui.row({ w: "full", gap: 8, wrap: true }, [
      statCard(t("stats.skillsCalled"), data.totalSkills),
      statCard(t("stats.totalCalls"), data.totalCalls),
    ])
  }

  /**
   * @param {StatsData} data
   * @param {string} date
   */
  function skillsOnDate(data, date) {
    const rows = []
    for (const skill of data.skills || []) {
      const entry = (skill.daily || []).find((item) => item.date === date)
      if (entry && entry.count > 0) rows.push({ id: skill.id, count: entry.count })
    }
    rows.sort((a, b) => b.count - a.count || a.id.localeCompare(b.id))
    return rows
  }

  /** @param {StatsData} data */
  function renderChart(data) {
    if (!data.daily || data.daily.length === 0) return null
    const max = data.daily.reduce((maxValue, item) => Math.max(maxValue, item.calls), 0)
    const labels = data.daily.map((item) => shortDate(item.date))
    const values = data.daily.map((item) => item.calls)
    return ui.col(
      {
        key: "daily-chart-card",
        w: "full",
        pad: 10,
        gap: 6,
        fill: "surface-1",
        border: "border-weak",
        radius: 8,
      },
      [
        ui.row({ w: "full", align: "center", justify: "between", gap: 8 }, [
          text(t("chart.callsPerDay"), { size: 12, weight: "semibold", color: "text-strong" }),
          text(data.firstDate && data.lastDate ? `${data.firstDate} → ${data.lastDate}` : "", {
            size: 10,
            color: "text-weak",
            mono: true,
          }),
        ]),
        ui.chart({
          key: "daily-chart",
          kind: "bar",
          w: "full",
          height: 150,
          labels,
          series: [{ name: "Calls", values, color: "accent" }],
          range: [0, Math.max(1, max)],
          onHover: (event) => {
            const index = event.index
            if (index === null || index === undefined) {
              if (hoveredBar) {
                hoveredBar = null
                changed.Fire()
              }
              return
            }
            const item = data.daily[index]
            if (!item || item.calls <= 0) {
              if (hoveredBar) {
                hoveredBar = null
                changed.Fire()
              }
              return
            }
            if (hoveredBar && hoveredBar.date === item.date) return
            hoveredBar = { date: item.date, calls: item.calls, items: skillsOnDate(data, item.date) }
            changed.Fire()
          },
        }),
      ],
    )
  }

  function renderHoverDetail() {
    if (!hoveredBar) {
      return ui.col(
        {
          key: "hover-detail",
          w: "full",
          minH: 34,
          pad: 8,
          gap: 4,
          fill: "surface-1",
          border: "border-weak",
          radius: 8,
          justify: "center",
        },
        [
          text(t("chart.hoverHint"), {
            size: 10,
            color: "text-weaker",
          }),
        ],
      )
    }
    const bar = hoveredBar
    return ui.col(
      {
        key: "hover-detail",
        w: "full",
        gap: 6,
        pad: 8,
        fill: "surface-1",
        border: "border-weak",
        radius: 8,
      },
      [
        ui.row({ w: "full", gap: 8, align: "center", wrap: true }, [
          text(bar.date, { size: 11, weight: "semibold", color: "text-strong", mono: true }),
          text(t(bar.calls === 1 ? "chart.callOne" : "chart.callOther", { count: bar.calls }), {
            size: 10,
            color: "text-weak",
            tabular: true,
          }),
        ]),
        ui.row({ w: "full", gap: 4, wrap: true, align: "center" }, [
          ...bar.items.map((item) =>
            ui.badge({
              key: `hover-skill-${item.id}`,
              text: `${item.id} × ${item.count}`,
              variant: "subtle",
              mono: true,
            }),
          ),
        ]),
      ],
    )
  }

  /** @param {SkillStat} skill */
  function renderSkillRow(skill) {
    const busy = state.uninstalling === skill.id
    const installed = isInstalled(skill)
    const disabled = Boolean(state.uninstalling) || !installed
    const neverCalled = skill.total === 0 && (!skill.daily || skill.daily.length === 0)
    const lastUsed = skill.daily && skill.daily.length > 0 ? skill.daily[skill.daily.length - 1].date : null
    const children = [
      ui.row({ w: "full", gap: 8, align: "center", justify: "between" }, [
        ui.col({ gap: 3, grow: 1, shrink: true }, [
          ui.row({ w: "full", gap: 6, align: "center", wrap: true }, [
            text(skill.id, { size: 13, weight: "semibold", color: "text-strong", mono: true }),
            ...installedBadges(skill),
          ]),
          ...renderCardMeta(skill),
        ]),
        renderCardActions(skill, disabled, busy),
      ]),
    ]

    if (!neverCalled && lastUsed) {
      children.push(
        ui.row({ w: "full", gap: 6, align: "center", wrap: true }, [
          text(t("card.lastUsed", { date: lastUsed }), {
            size: 10,
            color: "text-weak",
            mono: true,
            noWrap: true,
          }),
          text(
            t(skill.total === 1 ? "card.inRangeOne" : "card.inRangeOther", { count: skill.total }),
            {
              size: 10,
              color: "text-weak",
              tabular: true,
            },
          ),
        ]),
      )
    }

    return ui.col(
      {
        key: `skill-${skill.id}`,
        w: "full",
        gap: 6,
        pad: 10,
        fill: "surface-1",
        border: "border-weak",
        radius: 8,
        cursor: "pointer",
        help: t("card.mentionHelp", { id: skill.id }),
        onPress: (event) => handleCardPress(`skill-${skill.id}`, skill.id, event),
      },
      children,
    )
  }

  function renderSortControl() {
    return ui.row({ gap: 6, align: "center", shrink: true }, [
      ui.text(t("common.sort"), { size: 13, color: "text-weak" }),
      ui.select({
        key: "sort-select",
        value: state.prefs.sort,
        options: localizedOptions(SORT_OPTIONS),
        disabled: Boolean(state.uninstalling),
        w: 200,
        onChange: (event) => {
          if (event.value !== undefined) setSort(String(event.value))
        },
      }),
    ])
  }

  /**
   * @param {"usage" | "favorites" | "unused"} tab
   * @param {Array<SkillStat | CatalogSkill>} items
   */
  function renderAuthorFilter(tab, items) {
    const options = authorFilterOptions(items)
    const selection = authorSelection(tab, items)
    const allSelected = options.length > 0 && options.every((option) => selection.has(option.value))
    let summary = t("common.none")
    if (allSelected) summary = t("common.allAuthors")
    else if (selection.size === 1) {
      const selected = options.find((option) => selection.has(option.value))
      summary = selected ? selected.label : t("author.nSelected", { count: 1 })
    } else if (selection.size > 1) summary = t("author.nSelected", { count: selection.size })
    const open = Boolean(state.authorFilterOpen[tab])
    return ui.row({ gap: 6, align: "center", shrink: true }, [
      ui.text(t("common.author"), { size: 13, color: "text-weak" }),
      ui.button({
        key: `author-filter-toggle-${tab}`,
        text: summary,
        icon: open ? "chevron-down" : "chevron-right",
        size: "normal",
        variant: "outline",
        disabled: Boolean(state.uninstalling),
        help: t("common.filterByAuthorHelp"),
        onPress: () => toggleAuthorFilterOpen(tab),
      }),
    ])
  }

  /**
   * @param {"usage" | "favorites" | "unused"} tab
   * @param {Array<SkillStat | CatalogSkill>} items
   */
  function renderAuthorPanel(tab, items) {
    const options = authorFilterOptions(items)
    const selection = authorSelection(tab, items)
    return ui.col(
      {
        w: "full",
        gap: 6,
        pad: 8,
        fill: "surface-1",
        border: "border-weak",
        radius: 8,
      },
      [
        ui.row({ w: "full", align: "center", justify: "between", gap: 8 }, [
          ui.text(t("common.selectAuthors"), { size: 13, weight: "semibold", color: "text-strong" }),
          ui.row({ gap: 4, align: "center" }, [
            ui.button({
              key: `author-all-${tab}`,
              text: t("common.all"),
              size: "normal",
              variant: "ghost",
              disabled: Boolean(state.uninstalling),
              onPress: () => setAllAuthors(tab, true),
            }),
            ui.button({
              key: `author-none-${tab}`,
              text: t("common.none"),
              size: "normal",
              variant: "ghost",
              disabled: Boolean(state.uninstalling),
              onPress: () => setAllAuthors(tab, false),
            }),
          ]),
        ]),
        ui.col(
          { w: "full", gap: 4, maxH: 220, scrollY: true },
          options.map((option) =>
            ui.checkbox({
              key: `author-option-${tab}-${option.value}`,
              text: option.label,
              checked: selection.has(option.value),
              disabled: Boolean(state.uninstalling),
              onChange: (event) => setAuthorOption(tab, items, option.value, Boolean(event.checked)),
            }),
          ),
        ),
      ],
    )
  }

  /**
   * @param {"usage" | "favorites" | "unused"} tab
   * @param {Array<SkillStat | CatalogSkill>} items
   */
  function renderListControls(tab, items) {
    return ui.col({ w: "full", gap: 8 }, [
      ui.row({ w: "full", gap: 8, align: "center", wrap: true }, [
        renderAuthorFilter(tab, items),
        renderSortControl(),
      ]),
      ...(state.authorFilterOpen[tab] ? [renderAuthorPanel(tab, items)] : []),
    ])
  }

  /**
   * @param {any[]} cards
   * @param {number} width
   */
  function renderCardGrid(cards, width) {
    if (cards.length === 0) return null
    const threshold = Math.round(TWO_COLUMN_MIN_WIDTH * fontScale())
    if (width >= threshold) {
      return ui.col({ w: "full", gap: 8, cols: 2 }, cards)
    }
    return ui.col({ w: "full", gap: 8 }, cards)
  }

  /**
   * @param {StatsData} data
   * @param {number} width
   */
  function renderSkills(data, width) {
    const allSkills = sortSkills(data.skills || [], state.prefs.sort)
    const selection = authorSelection("usage", allSkills)
    const skills = allSkills.filter((skill) => matchesAuthor(skill, selection))
    /** @type {any[]} */
    const body = []
    if (skills.length === 0) {
      const filteredEmpty = allSkills.length > 0
      body.push(
        ui.col(
          {
            w: "full",
            gap: 6,
            pad: 16,
            align: "center",
            fill: "surface-1",
            border: "border-weak",
            radius: 8,
          },
          [
            ui.icon(filteredEmpty ? "search" : "bar-chart-2", { size: 24, color: "text-weaker" }),
            text(filteredEmpty ? t("usage.emptyFilteredTitle") : t("usage.emptyTitle"), {
              size: 13,
              weight: "semibold",
              color: "text-strong",
            }),
            text(
              filteredEmpty ? t("usage.emptyFilteredHint") : t("usage.emptyHint"),
              {
                size: 11,
                color: "text-weak",
                textAlign: "center",
                wrap: true,
              },
            ),
          ],
        ),
      )
    } else {
      const grid = renderCardGrid(
        skills.map((skill) => renderSkillRow(skill)),
        width,
      )
      if (grid) body.push(grid)
      body.push(
        text(t("usage.footnote"), { size: 10, color: "text-weaker", wrap: true }),
      )
    }
    return ui.col({ w: "full", gap: 8 }, [renderListControls("usage", allSkills), ...body])
  }

  /**
   * @param {number} page
   * @param {number} totalItems
   */
  function clampPage(page, totalItems) {
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE))
    return { page: Math.min(Math.max(1, Math.floor(page || 1)), totalPages), totalPages }
  }

  /**
   * @param {number} page
   * @param {number} totalPages
   * @param {number} totalItems
   * @param {"unused" | "favorites"} tab
   * @param {(page: number) => void} onChange
   */
  function renderPagination(page, totalPages, totalItems, tab, onChange) {
    if (totalItems <= PAGE_SIZE) return null
    const editor = pageEditors[tab]
    const jump = () => {
      if (!editor) return
      const parsed = Number.parseInt(editor.Text().trim(), 10)
      if (!Number.isFinite(parsed)) return
      const target = Math.min(Math.max(1, parsed), totalPages)
      editor.SetText("")
      onChange(target)
    }
    /** @type {any[]} */
    const jumpControls = [text(t("common.jumpToPage"), { size: 10, color: "text-weak" })]
    if (editor) {
      jumpControls.push(
        ui.field({
          key: `page-jump-${tab}`,
          editor,
          placeholder: t("common.pagePlaceholder"),
          size: "small",
          mono: true,
          w: 72,
          onSubmit: jump,
        }),
      )
    }
    jumpControls.push(
      ui.button({
        key: `page-go-${tab}`,
        text: t("common.go"),
        size: "small",
        variant: "outline",
        disabled: !editor,
        onPress: jump,
      }),
    )
    return ui.col({ w: "full", gap: 6 }, [
      ui.row({ w: "full", gap: 8, align: "center", justify: "between", wrap: true }, [
        ui.button({
          key: "page-prev",
          text: t("common.previous"),
          icon: "chevron-left",
          size: "small",
          variant: "outline",
          disabled: page <= 1,
          onPress: () => onChange(page - 1),
        }),
        text(t("pagination.pageInfo", { page, pages: totalPages, count: totalItems }), {
          size: 10,
          color: "text-weak",
          tabular: true,
        }),
        ui.button({
          key: "page-next",
          text: t("common.next"),
          icon: "chevron-right",
          size: "small",
          variant: "outline",
          disabled: page >= totalPages,
          onPress: () => onChange(page + 1),
        }),
      ]),
      ui.row({ w: "full", gap: 6, align: "center", wrap: true }, jumpControls),
    ])
  }

  /**
   * @param {StatsData} data
   * @param {number} width
   */
  function renderUnusedTab(data, width) {
    const allUnused = sortSkills(data.unused || [], state.prefs.sort)
    const selection = authorSelection("unused", allUnused)
    const filtered = allUnused.filter((skill) => matchesAuthor(skill, selection))
    const total = filtered.length
    const { page, totalPages } = clampPage(state.unusedPage, total)
    const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    const empty = !data.unusedTotal || allUnused.length === 0
    const filteredEmpty = !empty && total === 0
    /** @type {any[]} */
    const body = []
    if (empty) {
      body.push(
        ui.col(
          {
            w: "full",
            gap: 6,
            pad: 16,
            align: "center",
            fill: "surface-1",
            border: "border-weak",
            radius: 8,
          },
          [
            ui.icon("circle-check", { size: 22, color: "text-weaker" }),
            text(t("unused.emptyTitle"), { size: 12, weight: "semibold", color: "text-strong" }),
            text(t("unused.emptyHint"), {
              size: 11,
              color: "text-weak",
              textAlign: "center",
              wrap: true,
            }),
          ],
        ),
      )
    } else if (filteredEmpty) {
      body.push(
        ui.col(
          {
            w: "full",
            gap: 6,
            pad: 16,
            align: "center",
            fill: "surface-1",
            border: "border-weak",
            radius: 8,
          },
          [
            ui.icon("search", { size: 22, color: "text-weaker" }),
            text(t("unused.emptyFilteredTitle"), {
              size: 12,
              weight: "semibold",
              color: "text-strong",
            }),
            text(t("usage.emptyFilteredHint"), {
              size: 11,
              color: "text-weak",
              textAlign: "center",
              wrap: true,
            }),
          ],
        ),
      )
    } else {
      const grid = renderCardGrid(
        pageItems.map((skill) => renderSkillRow(skill)),
        width,
      )
      if (grid) body.push(grid)
      const pagination = renderPagination(page, totalPages, total, "unused", (next) => setPage("unusedPage", next))
      if (pagination) body.push(pagination)
    }
    return ui.col({ w: "full", gap: 8 }, [renderListControls("unused", allUnused), ...body])
  }

  /** @param {StatsData} data */
  function favoriteCatalogItems(data) {
    return (data.catalog || []).filter((item) => favorites.has(item.id))
  }

  /**
   * @param {StatsData} data
   * @param {number} width
   */
  function renderFavoritesTab(data, width) {
    const allItems = sortSkills(favoriteCatalogItems(data), state.prefs.sort)
    const selection = authorSelection("favorites", allItems)
    const filtered = allItems.filter((item) => matchesAuthor(item, selection))
    const total = filtered.length
    const { page, totalPages } = clampPage(state.favoritesPage, total)
    const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    /** @type {any[]} */
    const body = []
    if (allItems.length === 0) {
      body.push(
        ui.col(
          {
            w: "full",
            gap: 6,
            pad: 16,
            align: "center",
            fill: "surface-1",
            border: "border-weak",
            radius: 8,
          },
          [
            ui.icon("star", { size: 22, color: "text-weaker" }),
            text(t("favorites.emptyTitle"), { size: 12, weight: "semibold", color: "text-strong" }),
            text(t("favorites.emptyHint"), {
              size: 11,
              color: "text-weak",
              textAlign: "center",
              wrap: true,
            }),
          ],
        ),
      )
    } else if (total === 0) {
      body.push(
        ui.col(
          {
            w: "full",
            gap: 6,
            pad: 16,
            align: "center",
            fill: "surface-1",
            border: "border-weak",
            radius: 8,
          },
          [
            ui.icon("search", { size: 22, color: "text-weaker" }),
            text(t("favorites.emptyFilteredTitle"), {
              size: 12,
              weight: "semibold",
              color: "text-strong",
            }),
            text(t("usage.emptyFilteredHint"), {
              size: 11,
              color: "text-weak",
              textAlign: "center",
              wrap: true,
            }),
          ],
        ),
      )
    } else {
      const grid = renderCardGrid(
        pageItems.map((item) => renderCatalogRow(item)),
        width,
      )
      if (grid) body.push(grid)
      const pagination = renderPagination(page, totalPages, total, "favorites", (next) =>
        setPage("favoritesPage", next),
      )
      if (pagination) body.push(pagination)
    }
    return ui.col({ w: "full", gap: 8 }, [renderListControls("favorites", allItems), ...body])
  }

  /** @param {StatsData} data */
  function renderTabBar(data) {
    const items = [
      { id: "usage", label: t("tab.usage"), icon: "window-analytics", badge: String(data.totalSkills) },
      { id: "favorites", label: t("tab.favorites"), icon: "star", badge: String(favoriteCatalogItems(data).length) },
      { id: "unused", label: t("tab.unused"), icon: "clock", badge: String(data.unusedTotal) },
    ]
    if (typeof ui.tabs === "function") {
      return ui.tabs({
        key: "manager-tabs",
        w: "full",
        items,
        value: state.prefs.tab,
        variant: "pill",
        size: "small",
        onChange: (event) => {
          if (event && event.value) setTab(String(event.value))
        },
      })
    }
    return ui.row(
      { w: "full", gap: 4, wrap: true },
      items.map((item) =>
        ui.button({
          key: `tab-${item.id}`,
          text: `${item.label} (${item.badge})`,
          size: "small",
          variant: state.prefs.tab === item.id ? "primary" : "outline",
          onPress: () => setTab(item.id),
        }),
      ),
    )
  }

  /** @param {CatalogSkill} item */
  function renderCatalogRow(item) {
    const busy = state.uninstalling === item.id
    const installed = isInstalled(/** @type {SkillStat} */ ({ ...item, daily: [] }))
    const disabled = Boolean(state.uninstalling) || !installed
    const children = [
      ui.row({ w: "full", gap: 8, align: "center", justify: "between" }, [
        ui.col({ gap: 3, grow: 1, shrink: true }, [
          ui.row({ w: "full", gap: 6, align: "center", wrap: true }, [
            text(item.id, { size: 13, weight: "semibold", color: "text-strong", mono: true }),
            ...installedBadges(item),
          ]),
          ...renderCardMeta(item),
        ]),
        renderCardActions(item, disabled, busy),
      ]),
      ui.row({ w: "full", gap: 6, align: "center", wrap: true }, [
        ...(item.lastUsed
          ? [
              text(t("card.lastUsed", { date: item.lastUsed }), {
                size: 10,
                color: "text-weak",
                mono: true,
                noWrap: true,
              }),
              text(t(item.total === 1 ? "card.allTimeOne" : "card.allTimeOther", { count: item.total }), {
                size: 10,
                color: "text-weak",
                tabular: true,
              }),
            ]
          : [text(t("card.zeroAllTime"), { size: 10, color: "text-weak", tabular: true })]),
      ]),
    ]
    return ui.col(
      {
        key: `search-skill-${item.id}`,
        w: "full",
        gap: 6,
        pad: 10,
        fill: "surface-1",
        border: "border-weak",
        radius: 8,
        cursor: "pointer",
        help: t("card.mentionHelp", { id: item.id }),
        onPress: (event) => handleCardPress(`search-skill-${item.id}`, item.id, event),
      },
      children,
    )
  }

  /**
   * @param {StatsData} data
   * @param {string} query
   * @param {number} width
   */
  function renderSearchResults(data, query, width) {
    const needle = query.toLowerCase()
    const matches = (data.catalog || [])
      .filter(
        (item) =>
          item.id.toLowerCase().includes(needle) || String(item.author || "").toLowerCase().includes(needle),
      )
      .sort((a, b) => {
        const ap = a.id.toLowerCase().startsWith(needle) ? 0 : 1
        const bp = b.id.toLowerCase().startsWith(needle) ? 0 : 1
        return ap - bp || a.id.localeCompare(b.id)
      })

    if (matches.length === 0) {
      return ui.col({ w: "full", gap: 8 }, [
        ui.row({ w: "full", align: "center", justify: "between", gap: 8 }, [
          text(t("search.title"), { size: 12, weight: "semibold", color: "text-strong" }),
          text(t("search.zero"), { size: 10, color: "text-weak" }),
        ]),
        ui.col(
          {
            w: "full",
            gap: 6,
            pad: 16,
            align: "center",
            fill: "surface-1",
            border: "border-weak",
            radius: 8,
          },
          [
            ui.icon("search", { size: 22, color: "text-weaker" }),
            text(t("search.noMatch", { query }), { size: 12, weight: "semibold", color: "text-strong" }),
            text(t("search.hint"), {
              size: 11,
              color: "text-weak",
              textAlign: "center",
              wrap: true,
            }),
          ],
        ),
      ])
    }

    const grid = renderCardGrid(
      matches.map((item) => renderCatalogRow(item)),
      width,
    )
    return ui.col({ w: "full", gap: 8 }, [
      ui.row({ w: "full", align: "center", justify: "between", gap: 8 }, [
        text(t("search.title"), { size: 12, weight: "semibold", color: "text-strong" }),
        text(t(matches.length === 1 ? "search.matchedOne" : "search.matchedOther", { count: matches.length }), {
          size: 10,
          color: "text-weak",
        }),
      ]),
      ...(grid ? [grid] : []),
    ])
  }

  /**
   * @param {any} view
   * @param {number} width
   */
  function renderPanel(view, width) {
    if (state.loading && !state.data && !state.error) return renderLoading()
    const children = [renderHeader()]
    if (state.error) children.push(renderError())
    const data = state.data
    const query = currentQuery()
    if (data && query) {
      children.push(renderSearchResults(data, query, width))
      return ui.col({ w: "full", h: "full", pad: 12, gap: 10, fill: "bg-base", scrollY: true }, children)
    }
    if (data) {
      children.push(renderTabBar(data))
      if (state.prefs.tab === "unused") {
        children.push(renderUnusedTab(data, width))
      } else if (state.prefs.tab === "favorites") {
        children.push(renderFavoritesTab(data, width))
      } else {
        children.push(renderSummary(data))
        const chartKey = `${data.generatedAt}:${data.days ?? "all"}:${state.prefs.includeBuiltins}`
        const chart = view.Memo("skill-usage-chart", chartKey, () => renderChart(data))
        if (chart) {
          children.push(chart)
          children.push(renderHoverDetail())
        }
        children.push(renderSkills(data, width))
      }
      const footerParts = [
        t("footer.updated", { time: formatTime(data.generatedAt) }),
        t("footer.local"),
        data.days === null ? t("footer.allTime") : t("footer.lastDays", { days: data.days }),
      ]
      if (!state.prefs.includeBuiltins) footerParts.push(t("footer.builtinsExcluded"))
      children.push(
        text(footerParts.join(" · "), { size: 10, color: "text-weaker" }),
      )
    }
    return ui.col({ w: "full", h: "full", pad: 12, gap: 10, fill: "bg-base", scrollY: true }, children)
  }

  ctx.AddCommand({
    id: "open",
    title: "Skills Manager: Open panel",
    description: "View skill call counts, favorites, and uninstall skills",
    keywords: "skills manager usage stats calls favorites uninstall",
    group: "Skills",
    bind: "mod+shift+u",
    slash: { name: "skills-manager" },
    requiresSession: true,
    run: () => Layout.TogglePanel(PANEL_ID),
  })

  ctx.AddPanel({
    id: PANEL_ID,
    title: "Skills Manager",
    description: "Skill calls, favorites, and uninstall across all local sessions",
    icon: "window-analytics",
    order: -5,
    width: 480,
    mobile: {
      title: "Skills Manager",
      order: -5,
      kind: "drawer",
      icon: "window-analytics",
    },
    /**
     * @param {any} view
     * @param {any} props
     */
    render(view, props) {
      const searchVersion = searchEditor ? searchEditor.Version() : 0
      const width = props && typeof props.width === "number" ? props.width : 480
      return view.Memo(
        "skill-usage-panel",
        `${changed.Version()}:${searchVersion}:${Math.round(width)}`,
        () => renderPanel(view, width),
      )
    },
    onFocus() {
      void load()
    },
  })

  if (I18n && I18n.Changed && typeof I18n.Changed.Connect === "function") {
    I18n.Changed.Connect(() => changed.Fire())
  }
  if (App && App.LocaleChanged && typeof App.LocaleChanged.Connect === "function") {
    App.LocaleChanged.Connect(() => changed.Fire())
  }

  ctx.FocusChanged.Connect((focused) => {
    if (focused) void load()
  })

  ctx.Disposing.Connect(() => {
    disposed = true
  })

  task.spawn(async () => {
    await load()
  })
})
