# LambdaPhi への貢献

[English](CONTRIBUTING.md) | 日本語

関心を持っていただきありがとうございます。不具合の報告、マニュアルや翻訳の修正、改良の提案を、GitHub の Issue とプルリクエストで歓迎します。

## 準備

- Node.js 22.18 以降（ビルドに Node.js 組み込みの型の除去機能を使います）。その後 `npm ci`。
- ブラウザのテストは Chromium を使います：`npx playwright install chromium`。インストール済みの Chrome を使うときは `CHROME_PATH` を設定します。

## ビルドとテスト

```
npm run build      # src/ から index.html を作る
npm test           # ビルド、型チェック、単体テスト
npm run test:ui    # ブラウザのテスト（Playwright）
npm run format     # TypeScript のファイルを整形（CI は npm run format:check で確かめる）
npm run docs       # MODULES.md と CITATION.cff を作り直す
npm run accuracy   # 結果を厳密解と比べる（ACCURACY.md の表）
npm run pixcmp -- /tmp/index.before.html  # 前の版と新しい版の表示を比べる（作り直しで何も変わらないこと）
npm run performance  # Chrome で時間を計測する（PERFORMANCE.md の表）
npm run language   # 言語ごとに足りないもの
```

`npm test`、`npm run test:ui`、`npm run check`、`npm run format:check` がすべて通る必要があります。プルリクエストごとに GitHub Actions でも実行されます。テストとソースファイルの一覧は README.ja.md にあります。

## 決まり

- **生成されるファイルではなくソースを直す。** `index.html`、`MODULES.md`、`CITATION.cff`、`docs/manual/*.md` の生成部分はビルドが書きます。マージの衝突を解いたあとも、`npm run build`、`npm run docs`、`npm run manual` で作り直してください。
- **版番号と更新履歴。** アプリを変えたら、`src/ts/010-changelog.ts` の `CHANGELOG` の先頭に新しい版を加えます（セマンティック バージョニング：2 番目の数は新機能、3 番目は修正と文言）。項目は英語（`en`）と日本語（`ja`）で同じ内容にします。
- **言語。** 画面の文字列、コメント、テスト名は英語で書き、画面の文字列は `src/i18n.json` で訳します（日本語・中国語・韓国語・タイ語・フランス語・ドイツ語・スペイン語・ポルトガル語・ロシア語）。`npm run language -- missing <コード> lacks.json` がその言語に足りない文字列を書き出し、`npm run language -- fill <コード> lacks.json` が訳を辞書に入れます（どの文字列にも訳があることを `tests/i18n.test.ts` が確かめます）。利用者マニュアルはページのすべての言語で書きます（`docs/manual/manual.<言語>.md`。画面の名前はその言語のもの。`tests/manual.test.ts`）。マニュアルを変えるときはすべての言語を直し、スクリーンショットは `npm run manual -- --shots` で撮り直します。README、SPEC、CONTRIBUTING は英語版と日本語版の両方を更新します。
- **拡張。** 例の系・区画・設定の区画・設定・制御や入力や外乱の種類・設計仕様・自己採点の演習・設計課題・書き出し・言語の新しい種類は、それぞれの表の 1 項目です（README の「拡張」）。そのあと名前の訳を加え、すべての言語のマニュアルに説明を書き、SPEC と README を両方の言語で更新します。足りないものは型検査とテストが示します：ほかの表の項目（型のエラー）、訳（`tests/i18n.test.ts`）、マニュアルでの名前（`tests/manual.test.ts`）、不完全な定義（`tests/kinds.test.ts`、`tests/state.test.ts`）。
- **保存したデータ。** ファイル、リンク（教科書のものも）、ブラウザに保存した配置は、以前と同じ意味に読み続けなければなりません（`tests/saved-formats.test.ts`）。設定や配置の項目を変えるときも `tests/saved-formats.json` の保存した項目は書き換えず、古いデータを読む手順を足してから、新しいキーを記録します。
- **仕様書。** `SPEC.md`／`SPEC.ja.md` に書いてある内容を変えたときは、両方を更新します。
- **教科書。** 教科書『動かしてわかる現代制御』（`m-koga/lambdaphi-textbook`）は、グローバルの `S`、`loadScenarioFromURL`、`<meta name="version">`、`src/ts/015-languages.ts` の言語、リンクの例題 `#lang=…&s=…`、チャンネル `lambdaphi`、`npm run core` の計算の層（その公開 API、`scripts/core-api.ts`）を使います。これらを変えるときは、そのことを明記してください。
- **再利用。** コアは 1 つのモジュールです。2 つのファイルが同じ名前を export しません（型も。`tests/modules.test.ts`）。ほかのページが使う名前は公開 API（`scripts/core-api.ts`）に足します。2 度書いたコードは 1 つの関数にします。`SHARED`（`scripts/shared.ts`）のスクリプトは SigmaOmega と同じファイルです。同じままになるように変え（LambdaPhi に固有のことは `scripts/app.ts` へ）、`node scripts/shared.ts --copy` で写します（[REUSE.md](REUSE.md)）。
- **ページの要素。** `$(id)` は HTML にある id だけを受け取ります（要素の型はビルドが書く `src/ts/element-ids.d.ts` から決まります）。データから作る id は `byId<E>(id)` で探します。
- **区画は表示し、計算の層が計算する。** 区画が表示する数や行列は、表示の中でなく 400 未満の関数で求めます（単体テストを付けます）。ページは `030-matrix`・`055-poly`・`090-analysis` から値を import しません（`tests/modules.test.ts`）。
- **ファイルと関数の長さ。** `src/ts` の各ファイルは 1 つの話題を持ち、それをタイトルに書きます。ファイルの番号はその層を表します（README の「スクリプトの構成」）。新しいファイルにはその層の、関係するファイルの間の空いた番号を付け、番号の小さいファイルからだけ import します。ファイルは 600 行以内、関数は 80 行以内にします（`tests/modules.test.ts`）。長くなったら名前付きの部分に分けてください。
- **数値精度。** 計算を変えたときも `tests/accuracy.test.ts` が通る必要があります。結果が変わったら `npm run accuracy` を実行し、`ACCURACY.md`・`ACCURACY.ja.md` の表を更新します。
- **時間効率。** 計算や描画を変えたときも `tests/performance.test.ts` が通る必要があります。時間が目立って変わったら `npm run performance` を実行し、`PERFORMANCE.md` と `PERFORMANCE.ja.md` の表を更新してください。
- **ライセンスの表示。** 新しいソースファイルの先頭には、`SPDX-License-Identifier: Apache-2.0` と `Copyright 2026 Masanobu Koga` の 2 行をコメントで入れます（`tests/license-headers.test.ts`）。

## 保守

- **依存関係。** Dependabot（`.github/dependabot.yml`）が、開発用のツール（npm）や GitHub Actions に新しい版が出ると、週に 1 回プルリクエストを作ります。マイナーとパッチの更新はまとめて 1 つになります。テストが通ればマージしてください。MathJax は 3 のままにします（ページは CDN から読み込みます）。MathJax 4 へ移すときは、`src/index.html` と `package.json` を一緒に手で変えます。
- **カバレッジ。** `npm run coverage` で、単体テストとブラウザのテストが実行したコードを測ります（一度も実行されなかった関数は `coverage/uncovered.txt`、行は `coverage/uncovered-lines.txt`）。新しいコードもテストで実行されるようにしてください。
- **リリース**は、開発者が版のタグを push して行います（README.ja.md の「版の管理と更新履歴」）。

## 貢献のライセンス

LambdaPhi は Apache License 2.0（[LICENSE](LICENSE)）で公開しています。特に断りがなければ、送っていただいた貢献も同じ条件で提供されたものとします（ライセンスの第 5 条）。

## 開発者（メンテナー）向けのファイル

`CLAUDE.md` と `.claude/` は、開発者が使う AI のコーディング支援ツール向けの手順です（`.claude/README.md`）。貢献する方は読む必要はありません。
