# OpenCode Skills Manager

[English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [한국어](README.ko.md) | **日本語**

[![npm version](https://img.shields.io/npm/v/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![npm downloads](https://img.shields.io/npm/dm/opencode-skills-manager)](https://www.npmjs.com/package/opencode-skills-manager)
[![GitHub release](https://img.shields.io/github/v/release/AnDong35/opencode-skills-manager)](https://github.com/AnDong35/opencode-skills-manager/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

ローカルにインストールされたスキルを管理する OpenCode Desktop GUI プラグインです。すべてのローカル OpenCode セッションのスキル呼び出し統計、ライブ検索、お気に入り、GitHub スター数、作者フィルター、更新可能なスキルの検出とワンクリック更新、ネットワーク/プロキシ設定、ページネーション、5 言語、ワンクリックアンインストールを提供します。

## 機能

- **スキル呼び出し統計**: ローカルの OpenCode データベース（`opencode.db`）から、すべてのセッション、サブエージェントセッション、プロジェクトの `skill` ツール呼び出しを集計し、日別に表示します。
- **4 つのタブ**:
  - **スキル使用状況**: サマリーカード（**呼び出したスキル**、**総呼び出し回数**）、日別呼び出しバーチャート（バーにカーソルを合わせるとチャート下にその日の呼び出し詳細を表示）、選択期間に呼び出されたスキル一覧。
  - **お気に入り**: 星ボタンで固定したスキル。
  - **未呼び出し**: ローカル履歴全体で呼び出しが 0 回のすべてのインストール済みスキル。1 ページ 20 件でページネーション。
  - **更新あり**: 更新可能な GitHub ロック済みスキルの作者更新日、相対更新時間、遅れ日数、作者フィルター、ページネーション、更新ボタン。
- **タブ共通コントロール**:
  - 並び替え: 呼び出し回数の多い順 / 少ない順、GitHub スターの多い順、名前 A→Z / Z→A。タブを切り替えても選択した並び替えを維持します。
  - 作者フィルター: 複数選択チェックボックスパネル、既定は **すべての作者**。**不明** も作者として扱い常に先頭に表示されます。**すべて** / **なし** ボタンで一括選択・解除が可能で、各タブのフィルター状態は独立して保持されます。
  - **組み込みスキルを含める** トグル: すべてのスキル一覧タブ（スキル使用状況、お気に入り、未呼び出し）、検索結果、お気に入り、件数のすべてに適用されるグローバルスイッチです。組み込みスキル（`browser`、`opencode`、`report`）は既定で除外され、アンインストールできません。
- **更新ありタブ**（最右）: `npx skills` のロックファイルに登録された GitHub スキルのローカルフォルダハッシュが上流のデフォルトブランチと異なるかを検出し、現在/最新バージョンの作者更新日、相対更新時間、遅れ日数を表示します。作者フィルター、ページネーション、このタブだけに表示される **更新の遅れ日数: 多い順** 並び替えをサポートします。更新ボタンはまず `npx skills update -g -y <skill>` を実行し、npx が使えない・失敗した場合は GitHub から最新スキルファイルを直接ダウンロードしてローカルフォルダと lock ファイルを更新します。同じ更新ボタンは、スキル使用状況、お気に入り、未呼び出し、検索結果の更新が必要なすべてのスキルカードにも表示されます。
- **期間フィルター**: 過去 7 / 14 / 30 / 90 / 180 / 365 日、または全期間（既定: 過去 30 日）。
- **ライブ検索**: キー入力ごとに名前または作者でインストール済みスキルを絞り込みます。Enter は不要です。
- **GitHub リポジトリラベルとスター**: GitHub ソースを持つカードは別行に `owner/repo (35.2k)` を表示し、クリックすると GitHub リポジトリを開きます。`npx skills` のグローバル lock ファイル（`~/.agents/.skill-lock.json`）に GitHub ソースがあるスキルのみリポジトリとスターを表示します。リポジトリのないカードはこの行を省略し、リポジトリのあるカードは重複する `by <作者>` 行を省略します。
- **インストール場所タグ**: スキルのインストール場所を表示し、クリックするとシステムのファイルマネージャー（Windows エクスプローラー、macOS Finder、Linux ファイルマネージャー）でそのスキルのフォルダを開きます。`~/.claude` は Claude の公式オレンジ（`#D97757`）、`~/.config/opencode` は OpenCode の公式ブルー（`#007AFF`）、`~/.agents` はニュートラル色、`builtin` は組み込みスキルを表します。
- **お気に入りとアンインストール**: すべてのカードに星ボタンとゴミ箱ボタンがあります。アンインストールは確認後、まず `npx skills remove -g <skill> -y` を実行し、失敗した場合は `~/.agents/skills`、`~/.config/opencode/skills`、`~/.claude/skills` のスキルディレクトリを直接削除します。無効なゴミ箱ボタン（組み込み / 未インストール）では `not-allowed` カーソルが表示されます。
- **ダブルクリックでメンション**: スキルカード（検索結果を含む）をダブルクリックすると、アクティブな入力欄に ` @<skill>` を挿入してフォーカスします。
- **ページネーション**: 未呼び出しとお気に入りは 1 ページ 20 件で、前へ / 次へ、ページ情報、**ページへ移動** 入力欄 + **移動** ボタンを備えています。
- **フォントサイズ**: 右上のドロップダウン（小 / 標準 / 大 / 特大）でコンテンツの文字サイズを調整でき、選択は保存されます。
- **多言語**: 右上の言語ドロップダウンで **自動**（既定、ローカル / アプリの locale に追従: `zh-TW`/`zh-HK`/`zh-Hant` → 繁體中文、その他の `zh` → 简体中文、`ko` → 한국어、`ja` → 日本語、それ以外 → English）と English、简体中文、繁體中文、한국어、日本語を選択できます。変更は即時反映され保存されます。
- **レスポンシブカードグリッド**: パネルが十分に広い場合（既定フォントで 760 ポイント、選択フォントサイズに応じて閾値が変化）、カード一覧が 1 列から 2 列へ自動的に切り替わります。

## 動作要件

- OpenCode Desktop（プラグイン contract `1.22`、OpenCode Desktop / `@opencode/plugin` 2.6.7 でテスト済み）。
- Windows、macOS、または Linux。
- オプション: 公式アンインストール（`npx skills remove`）用の `npx skills`。利用できない場合はディレクトリ直接削除にフォールバックします。
- オプション: 匿名 GitHub API の上限が不足した場合に `gh auth token` を利用してスター取得の上限を上げられます。

## インストール

### npm からインストール（推奨）

```sh
opencode plugin add opencode-skills-manager@latest
```

インストール後に OpenCode Desktop を再起動またはリロードし、初回は **設定 → 拡張機能 → プラグイン** で **Skills Manager** と `server-rpc` 権限を承認します。

### GitHub Releases から（手動 / オフライン）

1. [Releases](https://github.com/AnDong35/opencode-skills-manager/releases) から最新の `opencode-skills-manager-v0.3.0.zip` をダウンロードします。
2. 永続的なフォルダに展開します。例:
   - Windows: `D:/Tools/opencode-skills-manager`
   - macOS / Linux: `~/tools/opencode-skills-manager`
3. `~/.config/opencode/opencode.jsonc` の `plugins` 配列にそのフォルダパスを追加します:

```jsonc
{
  "plugins": ["D:/Tools/opencode-skills-manager"]
}
```

4. OpenCode Desktop を再起動またはリロードします。
5. 初回は **設定 → 拡張機能 → プラグイン** で **Skills Manager** と `server-rpc` 権限を承認します。

通常利用にビルドは不要です。OpenCode Desktop が `gui/init.js` を直接読み込み、サーバーは Bun 経由で `src/index.ts` を読み込みます。

### ローカルリポジトリから（開発）

```bash
git clone https://github.com/AnDong35/opencode-skills-manager.git
cd opencode-skills-manager
bun install
```

`~/.config/opencode/opencode.jsonc` の `plugins` をチェックアウトフォルダに向けてから OpenCode Desktop を再起動 / リロードします。

## 使い方

- セッションのサイドパネルランチャーから **Skills Manager** パネルを開くか、コマンド **Skills Manager: Open panel**（`Ctrl/Cmd+Shift+U`、スラッシュコマンド `/skills-manager`）を実行します。
- **スキル使用状況**、**お気に入り**、**未呼び出し**、**更新あり** を切り替えます。期間、並び替え、作者フィルター、組み込みスキルトグルが表示内容を制御します。
- **更新あり** で更新アイコンをクリックするとスキルを更新します（まず npx、失敗時は GitHub からダウンロード）。
- カードの星をクリックしてお気に入りに追加 / 解除します。
- インストール場所タグをクリックしてスキルフォルダを開き、リポジトリラベル（括弧内のスター含む）をクリックして GitHub を開きます。
- カードをダブルクリックして入力欄に ` @<skill>` を挿入します。
- ゴミ箱ボタンをクリックしてスキルをアンインストールします（確認あり）。
- 右上の **フォント** と **言語** ドロップダウンで文字サイズと UI 言語を調整します。

## 設定

**設定 → Skills Manager** でネットワークとキャッシュの動作を設定できます:

- **GitHub へのアクセス**: GitHub 直接接続（既定）、`gh-proxy.com` ミラー、またはカスタムミラープレフィックス（例: `https://gh-proxy.com/`。元の GitHub URL がプレフィックスの後ろに連結されます）。
- **ローカル gh トークンを使用**: 利用可能な場合は `gh auth token` を読みます（既定でオン）。
- **リクエストタイムアウト**: 5 / 10 / 20 / 30 秒。
- **プロキシ**: 有効にすると HTTP / HTTPS / SOCKS5、ホスト、ポート（既定 `127.0.0.1:7890`）を設定できます。無効時は詳細項目を非表示にします。GitHub 直接接続やミラーと併用でき、`npx skills update` にも渡されます。
- **更新チェックのキャッシュ TTL**: 12 時間 / 1 日（既定）/ 2 / 3 / 7 / 15 / 30 日。
- **接続テスト**、**設定を保存**、**キャッシュを消去** ボタンを備えています。
- 設定は `~/.local/share/opencode/skill-usage/config.json` に保存され、ネットワーク設定を変更すると古いスター/更新キャッシュが自動で消去されます。

## 仕組み

プラグインは 2 つの部分で構成されています:

- **サーバー側**（`src/index.ts`、`src/stats.ts`、`src/github-stars.ts`）: RPC 契約（`src/rpc.ts`）を登録する Bun サーバープラグイン。
  - `stats` は `opencode.db` を読み取り専用で開き、OpenCode v2 の 2 つの保存形式を統合します:
    - `session_part`（最近のツールパート）
    - `session_message.data` のコンテンツ配列（古い / 圧縮されたアシスタントメッセージ）
  - tool call id で重複を排除し、各 `skill` 呼び出しを 1 回だけ集計します。
  - GitHub スターは `~/.agents/.skill-lock.json`（`sourceType: "github"`）から解決し、GitHub REST API で取得して `~/.local/share/opencode/skill-usage/stars-cache.json` にキャッシュします（24 時間 TTL）。匿名枠が尽きた場合はローカルの `gh auth token` で再試行します。
  - `stats` の応答には、GUI がホストのクロスプラットフォームなファイルマネージャーで開くための 3 つのインストールフォルダの絶対パス（`skillDirs`）と、GUI ページネーション用の未呼び出しスキル全件が含まれます。
  - `uninstall` は skill id を検証し、`npx skills remove -g <id> -y` を先に試してからディレクトリを直接削除します。
- **GUI 側**（`gui/plugin.toml`、`gui/init.js`）: contract `1.22` を使う OpenCode Desktop ウィンドウプラグインで、`ui.*` ノード API でサイドパネルを描画します。カスタムの `star` / `star-filled` アイコンは `gui/icons/` にあります。

### 環境変数

- `OPENCODE_SKILL_USAGE_DB`: `opencode.db` のパスを上書き（既定: `~/.local/share/opencode/opencode.db`、プラットフォーム / XDG のバリエーションあり）。
- `OPENCODE_SKILL_USAGE_HOME`: `~/.agents` と `~/.config` の検索に使うホームディレクトリを上書き。
- `OPENCODE_SKILL_USAGE_STARS_CACHE`: スターキャッシュファイルのパスを上書き。
- `OPENCODE_DATA_DIR` / `XDG_DATA_HOME`: 標準の OpenCode データディレクトリ上書き。

## プライバシー

- セッションデータはローカルに留まります。プラグインはこのマシンの `opencode.db` のみを読み込みます。
- 唯一のネットワークリクエストはリポジトリスター数を取得する GitHub REST API（`GET https://api.github.com/repos/<owner>/<repo>`）です。
- テレメトリー、アカウント、データアップロードはありません。

## 制限事項

- 統計はこのマシンのローカルサーバーデータベースのみが対象で、リモートサーバーのセッションは集計されません。
- 選択期間に呼び出されていないスキルはスキル使用状況一覧に表示されません（検索、お気に入り、未呼び出しからは見つかります）。
- アンインストールはグローバルなスキルフォルダのみ対象で、プロジェクト内の `.opencode/skills` コピーには触れません。
- アンインストール後、サーバーが `/reload` されるか新しいセッションを開くまでスキルカタログから消えない場合があります。
- GitHub スターはリポジトリ単位のため、同じリポジトリの複数スキルは同じスター数を表示します。

## 開発

```bash
bun install
bun x tsc -p gui/tsconfig.json --noEmit   # GUI JSDoc の型チェック
bun build src/index.ts --target=bun --outdir /tmp/skills-manager-build
```

実行時にビルドは不要です。OpenCode Desktop がソースファイルを直接読み込みます。

## ライセンス

[MIT](LICENSE)
