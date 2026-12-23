# OpenCode Skills Manager

[English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | **한국어** | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![npm downloads](https://img.shields.io/npm/dm/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![GitHub release](https://img.shields.io/github/v/release/AnDong35/opencode-skills-manager)](https://github.com/AnDong35/opencode-skills-manager/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

로컬에 설치된 스킬을 관리하는 OpenCode Desktop GUI 플러그인입니다. 모든 로컬 OpenCode 세션의 스킬 호출 통계, 실시간 검색, 즐겨찾기, GitHub 스타 수, 작성자 필터, 업데이트 가능한 스킬 감지 및 원클릭 업데이트, 네트워크/프록시 설정, 페이지네이션, 5개 언어, 원클릭 제거 기능을 제공합니다.

## 주요 기능

- **스킬 호출 통계**: 로컬 OpenCode 데이터베이스(`opencode.db`)에서 모든 세션, 서브에이전트 세션, 프로젝트의 `skill` 도구 호출을 집계하고 날짜별로 표시합니다.
- **네 개의 탭**:
  - **스킬 사용**: 요약 카드(**호출한 스킬**, **총 호출 수**), 일별 호출 막대 차트(막대에 마우스를 올리면 차트 아래에 해당 일자의 스킬 호출 상세 표시), 선택 기간에 호출된 스킬 목록.
  - **즐겨찾기**: 별 버튼으로 고정한 스킬.
  - **호출 안 됨**: 로컬 기록 전체에서 호출이 0회인 모든 설치된 스킬. 페이지당 20개로 페이지네이션.
  - **업데이트**: 업데이트 가능한 GitHub 잠금 스킬의 작성자 업데이트 날짜, 상대 업데이트 시간, 지연 일수, 작성자 필터, 페이지네이션 및 업데이트 버튼.
- **탭 간 공통 컨트롤**:
  - 정렬: 호출 수 높은 순 / 낮은 순, GitHub 스타 많은 순, 이름 A→Z / Z→A. 탭을 전환해도 선택한 정렬이 유지됩니다.
  - 작성자 필터: 다중 선택 체크박스 패널, 기본값 **모든 작성자**. **알 수 없음**도 작성자로 취급되어 항상 맨 앞에 표시됩니다. **전체** / **없음** 버튼으로 한 번에 선택/해제할 수 있으며 각 탭의 필터 상태는 독립적으로 유지됩니다.
  - **내장 스킬 포함** 토글: 모든 스킬 목록 탭(스킬 사용, 즐겨찾기, 호출 안 됨), 검색 결과, 즐겨찾기, 카운트에 모두 적용되는 전역 스위치입니다. 내장 스킬(`browser`, `opencode`, `report`)은 기본적으로 제외되며 제거할 수 없습니다.
- **업데이트 탭**(맨 오른쪽): `npx skills` 잠금 파일에 등록된 GitHub 스킬의 로컬 폴더 해시가 업스트림 기본 브랜치와 다른지 감지해 현재/최신 버전의 작성자 업데이트 날짜, 상대 업데이트 시간, 지연 일수를 표시합니다. 작성자 필터, 페이지네이션, 이 탭에서만 제공되는 **업데이트 지연일: 높은 순** 정렬을 지원합니다. 업데이트 버튼은 먼저 `npx skills update -g -y <skill>`을 실행하고, npx가 없거나 실패하면 GitHub에서 최신 스킬 파일을 직접 다운로드해 로컬 폴더와 lock 파일을 갱신합니다. 같은 업데이트 버튼은 Skill Usage, 즐겨찾기, 호출 안 됨, 검색 결과의 업데이트가 필요한 모든 스킬 카드에도 표시됩니다.
- **기간 필터**: 최근 7 / 14 / 30 / 90 / 180 / 365일 또는 전체 기간(기본값: 최근 30일).
- **실시간 검색**: 키를 입력할 때마다 이름 또는 작성자로 모든 설치된 스킬을 필터링합니다. Enter가 필요 없습니다.
- **GitHub 저장소 라벨과 스타**: GitHub 소스가 있는 카드는 별도의 저장소 행 `owner/repo (35.2k)`를 표시하며 클릭하면 GitHub 저장소가 열립니다. `npx skills` 전역 lock 파일(`~/.agents/.skill-lock.json`)에 GitHub 소스가 있는 스킬만 저장소와 스타를 표시합니다. 저장소가 없는 카드는 해당 행을 생략하고, 저장소가 있는 카드는 중복되는 `by <작성자>` 줄을 생략합니다.
- **설치 위치 태그**: 스킬이 설치된 위치를 표시하며 클릭하면 시스템 파일 관리자(Windows 탐색기, macOS Finder, Linux 파일 관리자)에서 해당 스킬 폴더가 열립니다. `~/.claude`는 Claude 공식 주황(`#D97757`), `~/.config/opencode`는 OpenCode 공식 파랑(`#007AFF`), `~/.agents`는 중립 색상이며 `builtin`은 내장 스킬을 표시합니다.
- **즐겨찾기 및 제거**: 모든 카드에 즐겨찾기 별 버튼과 휴지통 버튼이 있습니다. 제거 시 확인을 받은 뒤 먼저 `npx skills remove -g <skill> -y`를 실행하고 실패하면 `~/.agents/skills`, `~/.config/opencode/skills`, `~/.claude/skills`에서 스킬 디렉터리를 직접 삭제합니다. 비활성화된 휴지통 버튼(내장/미설치)은 `not-allowed` 커서를 표시합니다.
- **더블 클릭으로 멘션**: 스킬 카드(검색 결과 포함)를 더블 클릭하면 활성 입력창에 ` @<skill>`을 삽입하고 포커스합니다.
- **페이지네이션**: 호출 안 됨과 즐겨찾기 목록은 페이지당 20개이며 이전 / 다음, 페이지 정보, **페이지로 이동** 입력창 + **이동** 버튼을 제공합니다.
- **글꼴 크기**: 오른쪽 위 드롭다운(작게 / 기본 / 크게 / 아주 크게)으로 모든 콘텐츠 텍스트 크기를 조절하며 선택이 저장됩니다.
- **다국어**: 오른쪽 위 언어 드롭다운에서 **자동**(기본값, 로컬/앱 locale을 따름: `zh-TW`/`zh-HK`/`zh-Hant` → 繁體中文, 기타 `zh` → 简体中文, `ko` → 한국어, `ja` → 日本語, 그 외 → English) 및 English, 简体中文, 繁體中文, 한국어, 日本語를 선택할 수 있습니다. 변경 즉시 적용되며 저장됩니다.
- **반응형 카드 그리드**: 패널이 충분히 넓어지면(기본 글꼴에서 760 포인트, 선택한 글꼴 크기에 따라 임계값 조정) 카드 목록이 한 열에서 두 열로 자동 전환됩니다.

## 요구 사항

- OpenCode Desktop(플러그인 contract `1.22`, OpenCode Desktop / `@opencode/plugin` 2.6.7 기준 테스트).
- Windows, macOS 또는 Linux.
- 선택 사항: 공식 제거(`npx skills remove`)를 위한 `npx skills`; 없으면 디렉터리 직접 삭제로 대체합니다.
- 선택 사항: 스타 조회 시 익명 GitHub API 한도가 부족하면 로컬 `gh` 로그인(`gh auth token`)을 사용합니다.

## 설치

### npm에서 설치(권장)

```sh
opencode plugin add opencode-skills-manager@latest
```

설치 후 OpenCode Desktop을 재시작하거나 리로드하고, 처음 사용할 때 **설정 → 확장 → 플러그인**에서 **Skills Manager**와 `server-rpc` 권한을 승인합니다.

### GitHub Releases에서 설치(수동 / 오프라인)

1. [Releases](https://github.com/AnDong35/opencode-skills-manager/releases)에서 최신 `opencode-skills-manager-v0.3.0.zip`을 다운로드합니다.
2. 영구 폴더에 압축을 풉니다. 예:
   - Windows: `D:/Tools/opencode-skills-manager`
   - macOS / Linux: `~/tools/opencode-skills-manager`
3. `~/.config/opencode/opencode.jsonc`의 `plugins` 배열에 해당 폴더 경로를 추가합니다:

```jsonc
{
  "plugins": ["D:/Tools/opencode-skills-manager"]
}
```

4. OpenCode Desktop을 재시작하거나 리로드합니다.
5. 처음 사용할 때 **설정 → 확장 → 플러그인**에서 **Skills Manager**와 `server-rpc` 권한을 승인합니다.

일반 사용에는 빌드가 필요 없습니다. OpenCode Desktop이 `gui/init.js`를 직접 로드하고 서버는 Bun으로 `src/index.ts`를 로드합니다.

### 로컬 저장소에서 설치(개발)

```bash
git clone https://github.com/AnDong35/opencode-skills-manager.git
cd opencode-skills-manager
bun install
```

`~/.config/opencode/opencode.jsonc`의 `plugins`를 체크아웃 폴더로 지정한 뒤 OpenCode Desktop을 재시작하거나 리로드합니다.

## 사용 방법

- 세션 사이드 패널 런처에서 **Skills Manager** 패널을 열거나 **Skills Manager: Open panel** 명령(`Ctrl/Cmd+Shift+U`, 슬래시 명령 `/skills-manager`)을 실행합니다.
- **스킬 사용**, **즐겨찾기**, **호출 안 됨**, **업데이트** 탭을 전환합니다. 기간, 정렬, 작성자 필터, 내장 스킬 토글이 표시 내용을 제어합니다.
- **업데이트** 탭에서 업데이트 아이콘을 클릭해 스킬을 업데이트합니다(우선 npx, 실패 시 GitHub 다운로드).
- 카드의 별을 클릭해 즐겨찾기에 추가/제거합니다.
- 설치 위치 태그를 클릭해 스킬 폴더를 열고, 저장소 라벨(괄호 안 스타 포함)을 클릭해 GitHub를 엽니다.
- 카드를 더블 클릭해 입력창에 ` @<skill>`을 삽입합니다.
- 휴지통 버튼을 클릭해 스킬을 제거합니다(확인 필요).
- 오른쪽 위 **글꼴** 및 **언어** 드롭다운으로 텍스트 크기와 인터페이스 언어를 조정합니다.

## 설정

**설정 → Skills Manager**에서 네트워크 및 캐시 동작을 구성합니다:

- **GitHub 액세스**: GitHub 직접 연결(기본값), `gh-proxy.com` 미러 또는 사용자 지정 미러 프리픽스(예: `https://gh-proxy.com/`; 원본 GitHub URL이 프리픽스 뒤에 붙습니다).
- **로컬 gh 토큰 사용**: 사용 가능한 경우 `gh auth token`을 읽습니다(기본 켜짐).
- **요청 시간 초과**: 5 / 10 / 20 / 30초.
- **프록시**: 활성화한 뒤 HTTP / HTTPS / SOCKS5, 호스트, 포트(기본 `127.0.0.1:7890`)를 설정합니다. 비활성화 시 상세 항목이 숨겨집니다. GitHub 직접 연결 또는 미러와 함께 사용할 수 있으며 `npx skills update`에도 전달됩니다.
- **업데이트 확인 캐시 TTL**: 12시간 / 1일(기본값) / 2 / 3 / 7 / 15 / 30일.
- **연결 테스트**, **설정 저장**, **캐시 지우기** 버튼을 제공합니다.
- 설정은 `~/.local/share/opencode/skill-usage/config.json`에 저장되며, 네트워크 설정이 바뀌면 기존 스타/업데이트 캐시가 자동으로 지워집니다.

## 작동 방식

플러그인은 두 부분으로 구성됩니다:

- **서버 부분**(`src/index.ts`, `src/stats.ts`, `src/github-stars.ts`): RPC 계약(`src/rpc.ts`)을 등록하는 Bun 서버 플러그인.
  - `stats`는 `opencode.db`를 읽기 전용으로 열고 OpenCode v2의 두 저장 형식을 병합합니다:
    - `session_part`(최근 도구 파트)
    - `session_message.data` 콘텐츠 배열(이전 / 압축된 어시스턴트 메시지)
  - tool call id로 중복을 제거해 각 `skill` 호출을 한 번만 집계합니다.
  - GitHub 스타는 `~/.agents/.skill-lock.json`(`sourceType: "github"`)에서 확인하고 GitHub REST API로 가져와 `~/.local/share/opencode/skill-usage/stars-cache.json`에 캐시합니다(24시간 TTL). 익명 한도가 소진되면 로컬 `gh auth token`으로 재시도합니다.
  - `stats` 응답에는 GUI가 호스트의 크로스 플랫폼 파일 관리자로 열 수 있도록 세 설치 폴더의 절대 경로(`skillDirs`)가 포함되며, GUI 페이지네이션을 위해 호출 안 된 스킬 전체 목록을 반환합니다.
  - `uninstall`은 skill id를 검증하고 `npx skills remove -g <id> -y`를 먼저 시도한 뒤 디렉터리를 직접 삭제합니다.
- **GUI 부분**(`gui/plugin.toml`, `gui/init.js`): contract `1.22`를 사용하는 OpenCode Desktop 창 플러그인으로 `ui.*` 노드 API를 통해 사이드 패널을 렌더링합니다. 사용자 정의 `star` / `star-filled` 아이콘은 `gui/icons/`에 있습니다.

### 환경 변수

- `OPENCODE_SKILL_USAGE_DB`: `opencode.db` 경로 재정의(기본값: `~/.local/share/opencode/opencode.db`, 플랫폼/XDG 변형 포함).
- `OPENCODE_SKILL_USAGE_HOME`: `~/.agents`, `~/.config` 조회에 사용할 홈 디렉터리 재정의.
- `OPENCODE_SKILL_USAGE_STARS_CACHE`: 스타 캐시 파일 경로 재정의.
- `OPENCODE_DATA_DIR` / `XDG_DATA_HOME`: 표준 OpenCode 데이터 디렉터리 재정의.

## 개인정보

- 세션 데이터는 로컬에만 남습니다. 플러그인은 이 컴퓨터의 `opencode.db`만 읽습니다.
- 유일한 네트워크 요청은 저장소 스타 수를 가져오는 GitHub REST API(`GET https://api.github.com/repos/<owner>/<repo>`)입니다.
- 텔레메트리, 계정, 데이터 업로드가 없습니다.

## 제한 사항

- 통계는 이 컴퓨터의 로컬 서버 데이터베이스만 포함하며 원격 서버의 세션은 집계하지 않습니다.
- 선택한 기간에 호출되지 않은 스킬은 스킬 사용 목록에 표시되지 않습니다(검색, 즐겨찾기, 호출 안 됨에서는 찾을 수 있음).
- 제거는 전역 스킬 폴더만 대상으로 하며 프로젝트 로컬 `.opencode/skills` 사본은 건드리지 않습니다.
- 제거 후 서버가 `/reload`되거나 새 세션이 열려야 스킬 카탈로그에서 사라질 수 있습니다.
- GitHub 스타는 저장소 단위이므로 같은 저장소의 여러 스킬은 동일한 스타 수를 표시합니다.

## 개발

```bash
bun install
bun x tsc -p gui/tsconfig.json --noEmit   # GUI JSDoc 타입 검사
bun build src/index.ts --target=bun --outdir /tmp/skills-manager-build
```

런타임에는 빌드가 필요 없습니다. OpenCode Desktop이 소스 파일을 직접 로드합니다.

## 라이선스

[MIT](LICENSE)
