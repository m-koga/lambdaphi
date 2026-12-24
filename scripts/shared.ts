// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The development scripts and tests that LambdaPhi and SigmaOmega share: the same file in both apps. What is
// particular to an app comes from its scripts/app.ts (names, the sister app, how its core is made) and its other own
// files, never from a shared file, which names no single app (tests/shared.test.ts). See REUSE.md.
//   Usage: node scripts/shared.ts          lists the shared files that differ from the sister app's (cloned next to
//                                          this one: ../<APP.sister>)
//          node scripts/shared.ts --copy   copies this app's shared files there (then run that app's tests)
import fs from 'node:fs';
import path from 'node:path';
import { APP } from './app.ts';

const ROOT = path.join(import.meta.dirname, '..');

/** The shared files, by their path in the repository */
export const SHARED = [
  'scripts/shared.ts',
  'scripts/build-core.ts',
  'scripts/browser.ts',
  'scripts/gen-element-ids.ts',
  'scripts/icon-png.ts',
  'scripts/pages.ts',
  'scripts/publish-edits.ts',
  'tests/core-api.test.ts',
  'tests/shared.test.ts',
];

/** The folder of the sister app, or null when it is not cloned next to this one */
export function sisterDir(): string | null {
  const dir = path.join(ROOT, '..', APP.sister);
  return fs.existsSync(path.join(dir, 'scripts', 'app.ts')) ? dir : null;
}

/** The shared files that are not the same in the sister app (missing there, or different) */
export const differing = (dir: string) =>
  SHARED.filter(f => {
    const there = path.join(dir, f);
    return !fs.existsSync(there) || fs.readFileSync(there, 'utf8') !== fs.readFileSync(path.join(ROOT, f), 'utf8');
  });

if (process.argv[1] === import.meta.filename) {
  const dir = sisterDir();
  if (!dir) {
    console.error(`${APP.sister} is not cloned next to this repository (with scripts/app.ts)`);
    process.exit(1);
  }
  const files = differing(dir);
  if (process.argv.includes('--copy')) {
    for (const f of files) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
    }
    console.log(files.length ? `copied to ${dir}: ${files.join(', ')}` : 'the shared files are the same');
  } else console.log(files.length ? `different in ${dir}:\n  ${files.join('\n  ')}` : 'the shared files are the same');
}
