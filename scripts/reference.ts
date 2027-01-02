// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The reference values of python-control =================
   npm run reference: writes the systems of tests/reference/cases.ts into tests/reference/systems.json, then runs
   tests/reference/make.py (python-control and slycot: pip install control slycot), which writes
   tests/reference/values.json. Both files are committed: the tests and npm run accuracy need no Python. */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { REF_CASES } from '../tests/reference/cases.ts';

const dir = new URL('../tests/reference/', import.meta.url);
writeFileSync(
  new URL('systems.json', dir),
  JSON.stringify(
    REF_CASES.map(k => ({ ...k, poles: k.poles?.map(p => [p.re, p.im]) ?? null })),
    null,
    1,
  ) + '\n',
);
execFileSync('python3', [new URL('make.py', dir).pathname], { stdio: 'inherit' });
