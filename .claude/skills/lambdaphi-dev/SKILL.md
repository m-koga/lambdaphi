---
name: lambdaphi-dev
description: Use when changing, testing or releasing the LambdaPhi (Modern Control Simulator) web app (GitHub m-koga/lambdaphi): features, UI, refactors, tests, version bump and republish. This copy in the repository is the authoritative one.
---

# LambdaPhi（状態空間 制御シミュレーター）の開発

> **開発者（メンテナー）用。** Claude Code がこのリポジトリで作業するときに読む手順書（日本語）。SigmaOmega の手順書（`m-koga/sigmaomega` の `.claude/skills/control-sim-dev/SKILL.md`）と同じ考え方で、このアプリに合わせて短くしたもの。

- リポジトリ：`m-koga/lambdaphi`（作業場所 `/home/claude/lambdaphi`）。教科書は `m-koga/lambdaphi-textbook`。
- 公開先：アーティファクト slug `55fb916a-a1cb-43d4-b6db-462bf21181fc`（開発中。組織への共有は開発者が claude.ai で行う）。その後 GitHub Pages。
- 開発者は Claude の複数のアカウントから作業する。別のアカウントの会話・記憶・文書は見えないので、要るものはこのリポジトリにある：計画と進み具合は `PLAN.md`、手順はこのファイル。アーティファクトの所有者でないアカウントは `publish_files` で公開できないので、3. の `edit_version` の手順を使う。
- アーティファクトの中ではアドレスの `#lang=…&s=…` が使えない（ビューアーの制限）。リンクを試すのは手元か GitHub Pages で行う。ファイルの保存は、アーティファクトに宣言した機能 `downloads`（2026-12-15 に宣言済み）を通して行う（`450-files.ts` の `saveText`。`window.claude` がないところでは普通のダウンロード）。アーティファクトを作り直したら `declare_capabilities` で `{downloads: true}` を宣言し直す。
- 返答はすべて日本語。UI の文字列・コメント・テスト名は英語。

## 0. 準備

1. `npm ci`（Node ≥ 22.18）。ブラウザのテストは `/usr/bin/google-chrome` を使う。
2. `git status` が空であることを確かめてから `git pull --rebase`。最新の版番号は `src/ts/010-changelog.ts` の先頭で確かめる。
3. 前回の push の CI を確かめる：`gh run list -L 3`。失敗していたら先に直す（2026-12 現在、GitHub Actions はアカウントの支払いのエラーで動かない。そのときは手元のテストで代え、開発者に伝える）。
4. 次に作るものは `PLAN.md` の「進み具合」で確かめる。
5. 公開中の版（base_version）は `get_artifact` で確かめる（別のアカウントが公開していることがある）。

## 1. 構成

- `src/index.html`（`@@VERSION@@`、`@@COPYRIGHT@@`、`/*@@CSS@@*/`、`//@@JS@@`）、`src/css/NNN-*.css`（話題ごと：020 ページの配置、025 メニュー、030 区画、035 設定、040 取っ手、045 表示の小物、050 設定パネルの帯、055 区画の幅と高さ、065 解析・設計の区画、067 演習・仕様・代表極・モード・掃引の区画、070 マニュアル、090 画面の幅などの @media（いつも最後のファイル）。番号の順につなぐので、後のファイルが前を上書きする。1 ファイル 200 行まで）、`src/i18n.json`（英語をキーにした日本語の辞書）、`src/ts/NNN-*.ts`。
- `src/ts` は ES モジュール。`scripts/build.ts` が esbuild でファイル名の順に 1 つのスクリプトにまとめ、`index.html` を作る。各ファイルは番号の小さいファイルだけを import する（`tests/modules.test.ts`）。
  - 計算の層（400 未満、ページに触れない）：010 更新履歴、015 言語、020 翻訳 `T()`、030 行列（`solve`・`expm`・`eig`）、040 式と行列の構文解析、045 数の表記（`fmt`・`fmtValue`・`fmtComplex`）、050 例の系 `MODELS`、055 多項式と正準形による実現、056 自己採点の演習の種類、058 入力と外乱の信号（`SIGNALS`、乱数 `uniformOf`、観測ノイズの列 `noiseSequence`）、059 設定の種類と名前の表、060 設定 `S` と `systemOf()`、070 時間応答と安定性、080 シナリオとリンク、090 解析（伝達関数、ステップ応答の指標、特異値とランク、可制御性・可観測性）、093 LQR、095 状態フィードバック、096 オブザーバの設計（`observerOf`・`placeDual`）、097 サーボ系、098 オブザーバを使う制御の閉ループと応答（`simulateObserver`）、099 ディジタル制御、100 設定の実行、101 ディジタル制御器のプログラム（C・Python）、102 実行の結果（`resultOf`、`lastResult` の中身）、103–108 設計課題（103 課題の型と共通の部分、104–106 種類ごと：DC モーター・オブザーバ・倒立振子、107 課題の表 `TASKS` と作り方、108 採点）、113 代表極による 2 次系近似（代表極、公式、近似の応答、ζ・ωn から極）、119 周波数応答（`bodeOf`・`bodeKinds`、余裕 `marginsOf`、ω の範囲 `frequencies`）、118 結果の書き出し（時間応答の CSV `timeCSV`、極の CSV `polesCSV`、行列のスクリプト `matricesText`）、117 パラメータの掃引（値ごとの実行 `sweepOf`、値の読み取り `parseSweep`、初めの値 `sweepDefaults`）、116 モードへの分解（自由運動の行列 `modeSystemOf`、モード `modesOf`、各モードの動き `modeMotion`）、114 パラメータを変えたときの極の軌跡（パラメータの表 `locusParams`、軌跡 `locusOf`、指した値を設定にする `locusChange`）、110 1 つの値の設定の変更（設定の種類ごとの表と `setChoice` などの関数。変更に伴う極・ゲイン・重みの補完もここ）、112 設定のまとまった変更（モデル・行列・課題・自己採点の演習・区画・初期化。110 と 112 がページが S を変える唯一の道）、120 全体システムのブロック線図（設定が使う部分から SVG の文字列を作る。新しい部分は `DiagramParts` と描く関数に足す）、109 設計仕様の判定（表 `SPECS`、時間応答の限界と極の領域）、125 自己採点の演習の問題・答え・判定・確かめる設定、126 その解き方、115 区画の配置（段に並んだ区画、幅の割合、図の高さ、設定パネルの幅。新しい区画は `PANEL_IDS` に足す）、121 設定パネルの下の区画（`moveUnder`・`canLeaveViews`・`stepUnder`）。単体テストはこれらを直接 import する。`scripts/build-core.ts` がこれらを `LambdaPhiCore` にまとめ、教科書の数値の計算と Web 版で使う。
  - ページの層：400 要素と翻訳の適用（別のウィンドウの文書も `$` で探し、`eachDocument` で各文書に同じ準備をする）、406 別のウィンドウに出ている区画、494 区画と設定パネルの区画を別のウィンドウへ（⧉・↩）、410 図（最後に描いた図を保ち、拡大した範囲 `zoomPlot`・`panPlot`・`fitPlot` で描き直す。点の検索 `pointNear`。線の名前 `name` はツールチップに出る）、415 周波数応答の区画（ボード線図 2 枚、対象の選択、余裕の表。入出力は S.io で 420・422 の bodeIn/bodeOut）、411 区画のビューの表（すべての区画。各区画を描くファイルが読み込み時に `addView(区画, { draw(r, run), init(ctx) })` で登録し、440 の `update()` が `drawViews`、990 が `initViews` で、名前を知らずに描き・初期化する。区画に属さない起動時の設定は `addSetup` で登録する。r が null なら設定に誤りがあり、区画は自分を空にし、系が要る区画は隠す。`missingViews()` が空であることをブラウザのテストが確かめる）、412 図の拡大・移動・全体表示とツールチップ（document で受ける。極のドラッグなど区画が自分で使う pointerdown は defaultPrevented にする）、420 設定パネル（行の表示と誤り）、405 ツールバーのメニューの共通の仕組み（`dropdown()`。新しいメニューは HTML に `.menu` のボタンと一覧を置いてこれを呼ぶ）、450 のメニュー「ファイル」、423 モードの区画（表示する変数、表、x(0) = v のボタン）、424 メニュー「系の設定」（設定の区画を 1 つずつ表示。区画は `CARD_NAMES`（059）と HTML の `<div class="scard" data-card>`、表示中は `S.card`）、421 パラメータの掃引の区画（パラメータ・値・表示する変数、図、表、行のクリック）、422 設定パネルの入力（要素の id の表、`fillSettings`、`CHOICES`）、425 動きの絵、427 極の軌跡の区画（パラメータの選択、指した値、クリックで設定に入れる）、428 代表極の区画、429 設計仕様の区画、430 表示（と HTML の小物）、431 自己採点の演習の区画（問題・入力・答え合わせ・解き方・確かめる）、432 状態フィードバック・サーボ系の表示、433 ディジタル制御の表示、434 ブロック線図の区画（部分のクリックで設定の欄へ）、435 動きの再生、436 メニュー「演習」（設計課題を選ぶ）と課題の区画の番号・ボタン、437 設計課題のパネル、438 伝達関数と可制御性の表示、439 オブザーバの表示、440 `update()`（実行して 411 の `drawViews` で描くだけ）、445 極のドラッグ（411 の `addSetup` で起動時に設定）、446 例題の名前と課題文（設定の区画 `scenario` とページ上部の帯。帯は main の 1 行目で全幅）、448 ファイルの保存（`saveFile`。ビューアーの `downloads` かダウンロード）とメニュー「ファイル」の結果の書き出し、図の PNG のボタン、450 リンクとファイル、460 言語、470 教科書のリンクのチャンネル（`lambdaphi`）、480 マニュアル、488 区画の取っ手（ドラッグ・矢印キー・Esc、最小の幅の測り方。配置を知らない）、489 スマートフォンの下のバー（設定か図。`settingsOnPhone`・`viewsOnPhone`）、490 区画の移動と大きさの変更（並べ方のプリセット `presetLayout`。1 段に `MAX_IN_ROW` = 4 まで）（区画ごとの最小の幅は 057 の `PANELS`。並ばない段は縦に `fitRows`）と設定パネルの帯（≪ でたたむ・⇔ で広げる。`Layout.folded`）、492 メニュー「表示する図」「解析・設計」「表示の設定」と区画の × のボタン（解析・設計の区画は 057 の `PANELS` の `analysis`。表示する区画は設定 `S.panels`、初めは `FIRST_PANELS`。表示しない区画にはクラス `off`（426）。⠿・縁・境の取っ手、ブラウザへの保存 `lambdaphi-layout-v2`、メニュー「表示の設定」の「配置を元に戻す」）、990 起動。
- ブラウザのテストの `open(page)` は設定のすべての区画を表示する（隠れた区画の欄も操作できるように）。区画の切り替えを試すときは `open(page, '', 'one')`。
- 区画は 1 ファイル 1 区画（`addView` は 1 ファイル 1 回）で、`S` を import せず、描画 `draw(r, run, st)` と初期化の context（`settings`・`change`・`apply`）で受け取った設定を使う。共通の HTML は 413。設定は 060（型と既定値）・062（`systemOf`）・063（`applySettings`）。
- ファイル間の連絡は 401 のフック（`emit` で実行、`on` で追加。`settingsChanged`・`viewsChanged`・`exerciseChosen`）。別のファイルの関数を変数に設定する方式は使わない（テストが確かめる）。新しい連絡は `Hooks` に 1 項目足す。
- モジュールの決まり（`tests/modules.test.ts`、SigmaOmega と同じ）：import するファイルは 14 個まで、export する名前は 16 個まで（共通の道具 030 を除く。110 の例外はなくした）、export はファイルの外（ほかのファイル・テスト・スクリプト）で使うものだけ、ページのファイルは `S` に代入しない（110・112 の関数を呼ぶ）、再代入する変数をほかのファイルが import しない（`LANG` を除く）、ページの要素は 1 つのファイルか、表示と操作の組（`scripts/modules.ts` の `SHOWN_AND_HANDLED`）だけが使う。ファイルを足したり import を変えたら `npm run docs` で `MODULES.md` を作り直す（生成物。手で直さない）。
- アイコンは `src/icon.svg`（ビルドがヘッダーとファビコンに入れる）。変えたら `npm run icon` でホーム画面の `src/icon-180.png`（と `icon-512.png`）を作り直してから `npm run build`。
- 保存したデータ：ファイル・リンク・ブラウザに保存したレイアウトは、前の版のものも同じ意味に読む（`tests/saved-formats.json` と `tests/saved-formats.test.ts`）。設定やレイアウトの項目を変えて失敗したら、保存した項目は書き換えず、古いデータを読む手順（新しい形式）を足してから、項目の一覧を記録し直す。
- 使われなくなった CSS の規則やレイアウトの項目は `tests/leftovers.test.ts` が見つける。開発用スクリプトのブラウザは `scripts/browser.ts` で起動する。
- 拡張（例の系、区画、設定の区画、設定、入力と外乱、設計仕様、演習、設計課題、書き出し、言語）は README の「Extending」に従う。区画は `PANELS` の 1 項目と `src/index.html` の `<template data-panel>`（枠と見出しはビルドが `scripts/panels.ts` で作る）と `addView`。言語は `npm run language`。
- 再利用（`REUSE.md`）：コア（`npm run core`、`.js`・`.mjs`・型 `.d.mts`・`.d.ts`）の公開 API は `scripts/core-api.ts`。教科書が使う名前を変えたり除いたりするときは教科書も同時に直す。`SHARED`（`scripts/shared.ts`）のスクリプトとテストは SigmaOmega と同じファイル。変えたら `node scripts/shared.ts --copy` で `../sigmaomega` に写し、そちらのテストも通して両方を公開する。アプリに固有のことは `scripts/app.ts` に書く。
- 例の系を足すときは `MODELS`（050）に 1 項目を足し、名前とパラメータ名の訳を `src/i18n.json` に足す（`tests/i18n.test.ts` と `tests/state.test.ts` が確かめる）。
- 種類を足すときは表に 1 項目を足す（ページのリストは表から作る。訳は `src/i18n.json`。`tests/kinds.test.ts` と `ui/settings.spec.ts` が確かめる）：
  - 入力の種類：`SIGNALS` と `INPUT_NAMES`（058。値と生成器）。外乱の種類：`DIST_NAMES`（058、生成器のある信号）
  - 制御・ゲインの決め方・複数入力の配置・オブザーバ・ディジタル制御の設計・実現：`CONTROL_NAMES`、`GAIN_BY_NAMES`、`PLACE_BY_NAMES`、`OBSERVER_NAMES`、`DESIGN_NAMES`、`REALIZATION_NAMES`（059。計算の側はそれぞれの層で扱う。設定の変更とその後の補完は 110 の `CHOICE_SETTINGS`）
  - 設定の欄：110 の表（`CHOICE_SETTINGS`・`NUMBER_SETTINGS`・`FLAG_SETTINGS`・`INDEX_SETTINGS`、文字の設定は `setText`）に 1 項目、422 の要素の id の表（`CHOICE_INPUTS` など）に 1 項目。新しいリストは HTML に空の `<select>` を置く（`CHOICES` は 422 の表から作る）
  - 自己採点の演習の種類：056 の `QUIZ_KINDS`・`QUIZ_NAMES` と 125 の `QUIZZES` に 1 項目（問題を作る `make`、問い `ask`、答え `answers`、シミュレーターで確かめる設定 `use` と区画 `panel`）、126 の `quizSteps` に解き方。文と答えの名前は英語のまま書き（`t:`・`ask:`・`label:` の値を `tests/i18n.test.ts` が拾う）、`src/i18n.json` に訳を足す。`tests/quiz.test.ts` が答えをシミュレーターの計算と比べる
  - 区画：057 の表 `PANELS` に 1 項目（見出し、メニュー「解析・設計」の項目名 `analysis`、最小の幅 `min`、初めに表示 `first`、初めの配置 `top`・`beside`・`share`）、`src/index.html` に `<section class="card" id="…Panel">`、描き方はその区画のファイルで `addView`（411）。メニュー・配置・設定 `S.panels` は表から作る（`tests/kinds.test.ts` が確かめる）
  - 設計仕様：054 の表 `SPEC_KINDS` に 1 項目（入力の群・ラベル・区画での名前・≤/≥・最大値・入力の id・設定のキー）と、109 の `MEASURES` にその測り方。型・初期値・例題の読み込み（060）、数の設定（110）、設定パネルの入力（422 が作る）は表から作る
  - 結果の書き出し：448 の表 `EXPORTS` に 1 項目（メニューのラベルと、ファイル名・本文・種類を返す関数。本文は 118 で作る）。メニュー「ファイル」の項目は表から作る
  - サーボ系の種類：閉ループ（設計する系、ゲイン全体、r から y への A・B・C・D）は 097 の `servoLoop` 1 か所で作り、極（`servoPoles`）、モード（116）、周波数応答（119）、LQR の情報（102）はそこから作る
  - 制御の種類：059 の `CONTROL_NAMES` に 1 項目と、`traitsOf` の表 `REFERENCE` に参照入力の入り方（v として入力へ・前置補償 N・積分器）。計算と表示は名前でなく性質（`feedback`・`servo`・`precomp`・`integrator`）で分ける。既存の種類と同じ性質なら、ほかは変えなくてよい。新しい入り方なら、097（設計と `servoLoop`）・098・099・101 の参照入力 `rIn`、120 のブロック線図を足す
  - 制御器のプログラムの言語：`CODE_LANGS`（101。書き出す関数）
  - 設計課題の種類：種類ごとのファイル（104–106 のように。`TaskKindDef`：名前と目標の文（前の行に `// T:`）、種、仕様の量、作り方）を足し、`TASKS`（107）と `TASK_KINDS`（059）に 1 項目。要求する構造を足すなら `Requirement`（103）と 108 の表
- UI の文字列は英語で `T('…')`（HTML は `data-i18n`）。表に置いて後で `T()` に渡す文字列は、その表の前の行に `// T: …` と書く（`tests/i18n.test.ts` がそこから拾う）。
- 新しいソースファイルの先頭には `SPDX-License-Identifier: Apache-2.0` と `Copyright 2026 Masanobu Koga` の 2 行を入れる。3 行目にファイルの題（`/* ===== 題 ===== */`）を書く。1 ファイルに 1 つの話題で 600 行以内（更新履歴を除く）、関数は 80 行以内（`tests/modules.test.ts`）。長くなったら、何をするかをコメントに書いた名前付きの部分に分ける。入力の誤りは `asError`（040）で `InputError` にする。

## 2. 進め方

1. 今のコードを読む。表に足せるものは表に足す。
2. 画面で確かめる：Playwright の一時スクリプトでスクリーンショットを撮り、Read で見る。終わったら消す。作り直しなど表示を変えないはずの変更では、変更の前に `cp index.html /tmp/index.before.html` し、後で `npm run build && npm run pixcmp -- /tmp/index.before.html` が `identical` になることを確かめる（約 1 分）。ページの要素は `$(id)`（HTML にある id。型はビルドが作る `src/ts/element-ids.d.ts`）、データから作る id は `byId<E>(id)`。
3. テスト：単体 `tests/*.test.ts`（設定を変えて実行する共通の準備は `tests/helpers.ts` の `settingsWith`・`runWith`・`SECOND_ORDER`）、ブラウザ `ui/*.spec.ts`（`./fixtures.ts` の `test`・`expect`・`open`。ページのエラーで失敗する）。数値の計算を変えたら、解析解か信頼できる参照値と比べるテストを足す。
   新しい機能や分岐には、それを実行するテストを足す。`npm run coverage`（単体とブラウザ、約 3 分。`-- --unit` は単体だけ）でファイルごとのカバレッジを見て、`coverage/uncovered-lines.txt` の行が新しく増えていないことを確かめる（2027-01-02、v1.35.1 で行の 99.6 %。読み込み直しの前の記録も数える）。
4. 版番号を上げ、更新履歴（en と ja を同じ数・同じ順）を `src/ts/010-changelog.ts` の先頭に書く。README（英語・日本語）を更新する。書かれている動作が変わるときは仕様書（`SPEC.md`・`SPEC.ja.md`）も両方の言語で更新する。計算や描画を変えて精度や時間が変わったら、`npm run accuracy`（`-- --lang=ja`）と `npm run performance`（約 3 分）の表で `ACCURACY*.md`・`PERFORMANCE*.md` を更新する。`npm run docs` は `MODULES.md` と `CITATION.cff`（更新履歴の最新の版と日付）を作る（手で直さない）。

## 3. 公開の手順

```bash
npm run format
npm run docs          # MODULES.md
npm test              # build + typecheck + unit tests
npm run test:ui       # Playwright
npm run check
npm run format:check
git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -m "vX.Y.Z: <summary>

Co-Authored-By: Claude <model> <noreply@anthropic.com>"
git pull --rebase
git -c push.negotiate=true push origin main
```

- コミットの帰属行は `Co-Authored-By: Claude …` の 1 行だけ。`Claude-Session:` 行は入れない。
- その後、アーティファクトを更新する：`publish_files`（slug は上、files `[{as:'index.html', path:'<作業場所>/index.html'}]`、base_version は `get_artifact` で得た公開中の版、共有中なら shared_live、label `vX.Y.Z`）。
- `publish_files` が所有者専用（owner-only）として拒否されたとき（このアカウントが所有者でない）は、アーティファクトが組織に共有され編集の権限があれば、`edit_version` で変わった部分だけを置き換えて公開する（SigmaOmega と同じ手順）：
  1. `get_artifact` で base_version と共有の状態（shared_live）を、`read_artifact`（limit 10）で公開中の版番号（`<meta name="version">`）を確かめる。
  2. `npm run edits -- <公開中の版>`。公開中の版のページを git の履歴から探し、`index.html` にする置き換えを `/tmp/publish-edits.json` に書く（浅い clone で見つからないと言われたら `git fetch --depth=50 origin main` してからやり直す）。
  3. そのファイルを Read し、`edit_version`（slug は上、base_version、edits はファイルの中身をそのまま、shared_live、label `vX.Y.Z`）を呼ぶ。old_text・new_text は空白も含めて一字一句写す。1 か所でも合わなければ何も公開されないので、手順 1 からやり直す。
  4. `/tmp/publish-edits-checks.json` の `totalLines` が `read_artifact` の `total_lines` と一致すること、`checks` の各項目を `read_artifact`（offset・limit）で読んだ内容が `text` と一字一句同じであることを確かめる。違っていたら直す置き換えを当て直す。
  - スクリプトが too large と言ったとき（置き換えが 64 個か、置き換え元・置き換え後が合計 64 KiB を超える）と、`edit_version` も権限で拒否されたときは、回避しない。push までで止め、「GitHub には vX.Y.Z を push 済み。アーティファクトの更新は所有者のアカウントで `index.html` を公開する必要がある」と報告する。別の新しいアーティファクトを勝手に作らない。
- GitHub のリリース：タグは開発者が手で作る（タグの push が拒否されても回避しない）。開発者が `vX.Y.Z` のタグを push すると、`.github/workflows/release.yml` がリリース（`index.html`・`lambdaphi-core.js`・サイトの zip、説明は `node scripts/gen-docs.ts --notes` で更新履歴から）を作り、Pages の公開元が GitHub Actions なら GitHub Pages にも置く（SigmaOmega と同じ）。タグの版が更新履歴の最新でないと失敗する。リリースの後は `gh run list -w Release -L 1` で結果を確かめ、失敗していれば原因を報告する。
- `PLAN.md` の「進み具合」の表を更新する。
- 教科書側：版を上げたら `lambdaphi-textbook` で `node tools/numbers.mjs` を動かし、値の変化を確かめる。

## 4. 報告

日本語で簡潔に：何が変わったか（版、テストの結果、公開の結果）、使い方、見つけて直した不具合。
