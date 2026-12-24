<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Reuse

LambdaPhi can be reused in two ways: its computing layers as a library for other pages and programs (the core), and
its development scripts, shared with its sister app SigmaOmega (`m-koga/sigmaomega`).

## The core

`npm run core` writes four files to `core/` (also attached to every release):

| File | What it is |
| --- | --- |
| `lambdaphi-core.js` | A script that sets the global `LambdaPhiCore` (`<script src="lambdaphi-core.js">` in a page) |
| `lambdaphi-core.mjs` | The same as an ES module: `import * as LP from './lambdaphi-core.mjs'`, in a page or in Node |
| `lambdaphi-core.d.mts` | Its types, with the comments of the source (editors and TypeScript find them next to the module) |
| `lambdaphi-core.d.ts` | The type of the global `LambdaPhiCore`, for a script of a page (`/// <reference path="lambdaphi-core.d.ts" />`) |

The core holds every exported name of the computing layers (`APP.core.files()` in `scripts/app.ts`), read live (`S`
is the current settings), and `version`. It needs no page: no element, no storage (the language is English without
a browser). Only the names of the **public API** (`CORE_API` in `scripts/core-api.ts`) are promised from one version
to the next; the others may change. The globals of the page that other pages use (`PAGE_API`) are listed there too.
`tests/core-api.test.ts` checks that every name is there, that the module runs in Node and computes as the page does,
and that the types check a program and a page script that use them; `tests/modules.test.ts` checks that no two files
export the same name, types included, so that the core is one module.

```js
import * as LP from './lambdaphi-core.mjs';
const s = LP.defaultSettings();
const { sys } = LP.systemOf(s);
console.log(LP.polesText(LP.eig(sys.A), 3)); // the eigenvalues of the first example
```

The textbook built on LambdaPhi (*Hands-On Modern Control*, `m-koga/lambdaphi-textbook`) uses the core for the numbers and the interactive parts of its Web edition, and
the public API in its data. To rename or remove a name of the public API, change the textbook in the same step.

## The shared development scripts

The files listed in `SHARED` (`scripts/shared.ts`) are the same file in LambdaPhi and SigmaOmega: the build of the core,
the browser of the scripts, the types of the element ids, the icons, the GitHub Pages site, publishing as text
replacements, and their tests. A shared file names no single app (`tests/shared.test.ts`): what is particular to an
app is in its `scripts/app.ts` (its names, its sister app, how its core is made) and `scripts/core-api.ts` (its public
API).

With the sister app cloned next to this repository (`../sigmaomega`):

```bash
node scripts/shared.ts          # the shared files that differ from the sister app's
node scripts/shared.ts --copy   # copy this app's shared files there; then run that app's tests (npm test)
```

A change of a shared file is made in one app, copied with `--copy`, and released in both. A script that becomes the
same in both apps is added to `SHARED`, with what differs moved to `scripts/app.ts`.
