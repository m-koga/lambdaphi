// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Build lambdaphi-core.js: the computing layers of LambdaPhi (the files of src/ts below 400, which do not touch the
// page) as one script for other pages, such as the Web edition of the textbook "Hands-On Modern Control". It is an
// IIFE that sets globalThis.LambdaPhiCore: every exported name of those files (read live, as on the page: S is the
// current settings), and version, the version of LambdaPhi it was built from. The texts are in English only.
//   Usage: npm run core                 (writes core/lambdaphi-core.js; not committed)
//          node scripts/build-core.ts --out <file>
import fs from 'node:fs';
import path from 'node:path';
import { PAGE_LAYER, bundle, scriptFiles, version } from './build.ts';

const ROOT = path.join(import.meta.dirname, '..');

/** The files of the computing layers */
export const coreFiles = () => scriptFiles({ withInit: false }).filter(f => Number(f.slice(0, 3)) < PAGE_LAYER);

function entry(files: string[], v: string): string {
  return `${files.map((f, i) => `import * as m${i} from './${f}';`).join('\n')}
const core = { version: ${JSON.stringify(v)} };
for (const [file, m] of [${files.map((f, i) => `['${f}', m${i}]`).join(', ')}])
  for (const name of Object.keys(m)) {
    if (name in core) throw new Error(name + ' is exported twice (' + file + ')');
    Object.defineProperty(core, name, { get: () => m[name], enumerable: true });
  }
globalThis.LambdaPhiCore = core;
`;
}

/** The script of the core and the version of LambdaPhi */
export function buildCore(): { js: string; version: string } {
  const v = version(),
    js = bundle(entry(coreFiles(), v), { minify: true, dictionary: false });
  const head = `// LambdaPhi ${v}: the computing layers (lambdaphi-core). SPDX-License-Identifier: Apache-2.0\n// Copyright 2026 Masanobu Koga. Built by scripts/build-core.ts from https://github.com/m-koga/lambdaphi\n`;
  return { js: head + js, version: v };
}

if (process.argv[1] === import.meta.filename) {
  const i = process.argv.indexOf('--out'),
    file = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(ROOT, 'core', 'lambdaphi-core.js');
  const { js, version: v } = buildCore();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, js);
  console.log(
    `${path.relative(process.cwd(), file)}: LambdaPhi ${v}, ${coreFiles().length} files, ${Math.round(js.length / 1024)} KiB`,
  );
}
