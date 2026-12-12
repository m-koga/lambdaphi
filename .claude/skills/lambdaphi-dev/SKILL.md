---
name: lambdaphi-dev
description: Use when changing, testing or releasing the LambdaPhi (State-Space Control Simulator) web app (GitHub m-koga/lambdaphi): features, UI, refactors, tests, version bump and republish. This copy in the repository is the authoritative one.
---

# LambdaPhi（状態空間 制御シミュレーター）の開発

> **開発者（メンテナー）用。** Claude Code がこのリポジトリで作業するときに読む手順書（日本語）。SigmaOmega の手順書（`m-koga/sigmaomega` の `.claude/skills/control-sim-dev/SKILL.md`）と同じ考え方で、このアプリに合わせて短くしたもの。

- リポジトリ：`m-koga/lambdaphi`（作業場所 `/home/claude/lambdaphi`）。教科書は `m-koga/lambdaphi-textbook`。
- 公開先：アーティファクト slug `55fb916a-a1cb-43d4-b6db-462bf21181fc`（開発中。組織への共有は開発者が claude.ai で行う）。その後 GitHub Pages。
- アーティファクトの中ではファイルの保存（ダウンロード）とアドレスの `#lang=…&s=…` が使えない（ビューアーの制限）。リンクを試すのは手元か GitHub Pages で行う。
- 返答はすべて日本語。UI の文字列・コメント・テスト名は英語。

## 0. 準備

1. `npm ci`（Node ≥ 22.18）。ブラウザのテストは `/usr/bin/google-chrome` を使う。
2. `git status` が空であることを確かめてから `git pull --rebase`。最新の版番号は `src/ts/010-changelog.ts` の先頭で確かめる。
3. 前回の push の CI を確かめる：`gh run list -L 3`。失敗していたら先に直す。

## 1. 構成

- `src/index.html`（`@@VERSION@@`、`@@COPYRIGHT@@`、`/*@@CSS@@*/`、`//@@JS@@`）、`src/css/NNN-*.css`、`src/i18n.json`（英語をキーにした日本語の辞書）、`src/ts/NNN-*.ts`。
- `src/ts` は ES モジュール。`scripts/build.ts` が esbuild でファイル名の順に 1 つのスクリプトにまとめ、`index.html` を作る。各ファイルは番号の小さいファイルだけを import する（`tests/modules.test.ts`）。
  - 計算の層（400 未満、ページに触れない）：010 更新履歴、015 言語、020 翻訳 `T()`、030 行列（`solve`・`expm`・`eig`）、040 式と行列の構文解析、050 例の系 `MODELS`、055 多項式と正準形による実現、060 設定 `S` と `systemOf()`、070 時間応答と安定性、080 シナリオ・リンク・数の表記、090 解析（伝達関数、ステップ応答の指標、特異値とランク、可制御性・可観測性）。単体テストはこれらを直接 import する。`scripts/build-core.ts` がこれらを `LambdaPhiCore` にまとめ、教科書の数値の計算と Web 版で使う。
  - ページの層：400 要素と翻訳の適用、410 図、420 設定パネル、425 動きの絵、430 表示、435 動きの再生、438 伝達関数と可制御性の表示、440 `update()`、450 リンクとファイル、460 言語、470 教科書のリンクのチャンネル（`lambdaphi`）、990 起動。
- 例の系を足すときは `MODELS`（050）に 1 項目を足し、名前とパラメータ名の訳を `src/i18n.json` に足す（`tests/i18n.test.ts` と `tests/state.test.ts` が確かめる）。
- UI の文字列は英語で `T('…')`（HTML は `data-i18n`）。表に置いて後で `T()` に渡す文字列は、その表の前の行に `// T: …` と書く（`tests/i18n.test.ts` がそこから拾う）。
- 新しいソースファイルの先頭には `SPDX-License-Identifier: Apache-2.0` と `Copyright 2026 Masanobu Koga` の 2 行を入れる。

## 2. 進め方

1. 今のコードを読む。表に足せるものは表に足す。
2. 画面で確かめる：Playwright の一時スクリプトでスクリーンショットを撮り、Read で見る。終わったら消す。
3. テスト：単体 `tests/*.test.ts`、ブラウザ `ui/*.spec.ts`（`./fixtures.ts` の `test`・`expect`・`open`。ページのエラーで失敗する）。数値の計算を変えたら、解析解か信頼できる参照値と比べるテストを足す。
4. 版番号を上げ、更新履歴（en と ja を同じ数・同じ順）を `src/ts/010-changelog.ts` の先頭に書く。README（英語・日本語）を更新する。

## 3. 公開の手順

```bash
npm run format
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
- 教科書側：版を上げたら `lambdaphi-textbook` で `node tools/numbers.mjs` を動かし、値の変化を確かめる。

## 4. 報告

日本語で簡潔に：何が変わったか（版、テストの結果、公開の結果）、使い方、見つけて直した不具合。
