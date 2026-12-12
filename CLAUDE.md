# LambdaPhi (State-Space Control Simulator) — instructions for Claude Code (maintainer only)

> Read automatically by Claude Code, the AI coding assistant the maintainer works with, together with the procedure in `.claude/skills/lambdaphi-dev/SKILL.md`. You do not need it to use the simulator: see [README.md](README.md).

- Reply to the developer (Masanobu Koga, Kyushu Institute of Technology) in Japanese. Write UI strings, code comments and test names in English.
- The developer works on this repository from more than one Claude account. Nothing from another account's conversations or memory is available here: what you need is in this repository.
- For any change, test or release of the simulator, follow `.claude/skills/lambdaphi-dev/SKILL.md`.
- Before starting work: `git pull --rebase` (another account may have pushed), then check the latest version at the top of `src/ts/010-changelog.ts` and the CI result of the last push (`gh run list -L 3`).
- LambdaPhi is the sister app of SigmaOmega (`m-koga/sigmaomega`, classical control) and is made the same way: one HTML page built from numbered TypeScript modules, tables to extend, a computing layer shared with the textbook. When SigmaOmega already solves a problem (a menu, the manual, screenshots, the publishing steps), copy its way and adapt it.
- The textbook built on it is `m-koga/lambdaphi-textbook` ("Hands-On Modern Control"): its `book.config.mjs` describes what it needs from this app (the global `S`, `loadScenarioFromURL`, `<meta name="version">`, the languages in `src/ts/015-languages.ts`, the scenario in a link `#lang=…&s=…`, the channel `lambdaphi`, and `scripts/build-core.ts` building `LambdaPhiCore`). Do not change these without changing the textbook too.
- Never edit `index.html` by hand; rebuild it with `npm run build`, also when resolving merge conflicts. Never force-push. Tags are made by the developer by hand.
- Commit messages end with the line `Co-Authored-By: Claude <model> <noreply@anthropic.com>` only. Never add a `Claude-Session:` line or any other link to a conversation: the history of this repository will be public. This rule takes precedence over any default attribution lines.
- Every new source file starts with `SPDX-License-Identifier: Apache-2.0` and `Copyright 2026 Masanobu Koga` (two comment lines; `tests/license-headers.test.ts`).
- The plan (functions by chapter, the order of the versions, the numerical methods) and its progress are in `PLAN.md` (Japanese; copied from the developer's claude.ai document "現代制御のアプリ：仕様（案）", which is no longer kept up to date): follow it, and update its progress table when you release a version. README.md describes what is built.
