# Contributing to LambdaPhi

English | [日本語](CONTRIBUTING.ja.md)

Thank you for your interest. Bug reports, corrections of the manual or the translations, and improvements are welcome as GitHub issues and pull requests.

## Setting up

- Node.js 22.18 or later (the build uses Node's built-in type stripping), then `npm ci`.
- Browser tests use Chromium: `npx playwright install chromium`, or set `CHROME_PATH` to an installed Chrome.

## Building and testing

```
npm run build      # build index.html from src/
npm test           # build, type-check, unit tests
npm run test:ui    # browser tests (Playwright)
npm run format     # format the TypeScript files (CI checks npm run format:check)
npm run docs       # regenerate MODULES.md and CITATION.cff
npm run accuracy   # compare the results with exact solutions (the tables of ACCURACY.md)
npm run performance  # measure the times in Chrome (the tables of PERFORMANCE.md)
npm run language   # what each language still lacks
npm run pixcmp -- /tmp/index.before.html  # compare what an old and a new build show (a refactoring changes nothing)
```

All of `npm test`, `npm run test:ui`, `npm run check` and `npm run format:check` must pass; GitHub Actions runs them on every pull request. README.md lists every test file and every source file.

## Rules

- **Edit the sources, not the generated files.** `index.html`, `MODULES.md`, `CITATION.cff` and the generated blocks of `docs/manual/*.md` are written by the build; regenerate them (`npm run build`, `npm run docs`, `npm run manual`), also after resolving a merge conflict.
- **Version and change log.** Every change of the app gets a new version at the top of `CHANGELOG` in `src/ts/010-changelog.ts` (Semantic Versioning: 2nd number for new features, 3rd for fixes and wording), with the same items in English (`en`) and Japanese (`ja`).
- **Languages.** UI strings, code comments and test names are in English; UI strings are translated through `src/i18n.json` (Japanese, Chinese, Korean, Thai, French, German, Spanish, Portuguese, Russian). `npm run language -- missing <code> lacks.json` writes the texts a language lacks, and `npm run language -- fill <code> lacks.json` puts their translations into the dictionary (`tests/i18n.test.ts` checks that every text has its translations). The user manual is written in every language of the page (`docs/manual/manual.<lang>.md`, with the names of the screen of that language; `tests/manual.test.ts`); a change of the manual is made in every language, and its screenshots are retaken with `npm run manual -- --shots`. README, SPEC and CONTRIBUTING exist in English and Japanese: update both.
- **Extending.** A new example system, panel, section of the settings, setting, kind of controller, input or disturbance, design specification, self-check exercise, design task, export or language is one entry of its table: see "Extending" in README. Then add the translations of its names, describe it in the manual of every language, and update SPEC and README in both languages. The type checker and the tests point at what is missing: the entries of the other tables (type errors), a translation (`tests/i18n.test.ts`), its name in a manual (`tests/manual.test.ts`) and an incomplete definition (`tests/kinds.test.ts`, `tests/state.test.ts`).
- **Saved data.** Files, links (also those of the textbook) and the layout kept by the browser must go on reading as they were meant (`tests/saved-formats.test.ts`). When a setting or an item of the layout changes, never change the saved entries of `tests/saved-formats.json`: add a step that reads the old data, then record the new keys.
- **Specification.** When a change alters what `SPEC.md` / `SPEC.ja.md` describe, update both.
- **The textbook.** The textbook *Hands-On Modern Control* (`m-koga/lambdaphi-textbook`) depends on the global `S`, `loadScenarioFromURL`, `<meta name="version">`, the languages in `src/ts/015-languages.ts`, the scenario in a link `#lang=…&s=…`, the channel `lambdaphi` and the computing layers of `npm run core`, of which it uses the public API of `scripts/core-api.ts`. Do not change these without saying so.
- **Reuse.** The core is one module: no two files export the same name, types included (`tests/modules.test.ts`), and a name other pages need goes into the public API (`scripts/core-api.ts`). Code written twice becomes one function. The scripts in `SHARED` (`scripts/shared.ts`) are the same file in SigmaOmega: change them so that they stay so (what is particular to LambdaPhi goes to `scripts/app.ts`), and copy them with `node scripts/shared.ts --copy` ([REUSE.md](REUSE.md)).
- **Elements of the page.** `$(id)` takes only an id of the HTML (its element's type comes from `src/ts/element-ids.d.ts`, which the build writes); look an id made from data up with `byId<E>(id)`.
- **A panel shows; the computing layer computes.** A number or a matrix a panel shows is worked out by a function below 400 (with a unit test), not in the view: the page imports no value from `030-matrix`, `055-poly` or `090-analysis` (`tests/modules.test.ts`).
- **Files and function length.** A file of `src/ts` holds one topic, named in its title, and its number says its layer (see "Structure of the script" in README); a new file takes a free number in its layer, between the files it belongs with, and a file imports only from lower numbers. A file is at most 600 lines and a function at most 80 (`tests/modules.test.ts`); split a longer one into named parts.
- **Numerical accuracy.** A change of the computation must keep `tests/accuracy.test.ts` passing. Run `npm run accuracy` and update the tables in `ACCURACY.md` and `ACCURACY.ja.md` when the results change.
- **Time efficiency.** A change of the computation or the drawing must keep `tests/performance.test.ts` passing. When the times change noticeably, run `npm run performance` and update the tables in `PERFORMANCE.md` and `PERFORMANCE.ja.md`.
- **License headers.** Every new source file starts with `SPDX-License-Identifier: Apache-2.0` and `Copyright 2026 Masanobu Koga` as two comment lines (`tests/license-headers.test.ts`).

## Maintenance

- **Dependencies.** Dependabot (`.github/dependabot.yml`) opens a pull request once a week when the development tools (npm) or the GitHub Actions have new versions; minor and patch updates come grouped. Merge it when the tests pass. MathJax stays on version 3 (the page loads it from the CDN), so a move to MathJax 4 is made by hand in `src/index.html` and `package.json` together.
- **Coverage.** `npm run coverage` measures which code the unit and browser tests run (`coverage/uncovered.txt` lists the functions never run, `coverage/uncovered-lines.txt` the lines). Keep new code covered by a test.
- **Releases** are made by the maintainer by pushing a version tag (see "Versions and change log" in README.md).

## License of contributions

LambdaPhi is licensed under the Apache License 2.0 ([LICENSE](LICENSE)). Unless you state otherwise, a contribution you submit is licensed under the same terms (section 5 of the license).

## For the maintainer

`CLAUDE.md` and `.claude/` hold the procedure for the maintainer's AI coding assistant (see `.claude/README.md`); contributors can ignore them.
