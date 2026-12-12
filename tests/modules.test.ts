// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The layers of the script: each file imports only files with a lower number, and the computing layers (below 400)
// never touch the page
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PAGE_LAYER, scriptFiles } from '../scripts/build.ts';

const TS = path.join(import.meta.dirname, '..', 'src', 'ts');
const src = (f: string) => fs.readFileSync(path.join(TS, f), 'utf8');

test('each file imports only files with a lower number', () => {
  for (const f of scriptFiles())
    for (const m of src(f).matchAll(/from '\.\/([^']+)'/g)) {
      assert.ok(fs.existsSync(path.join(TS, m[1])), `${f} imports ${m[1]}, which does not exist`);
      assert.ok(m[1] < f, `${f} imports ${m[1]}`);
    }
});
test('the computing layers do not touch the page', () => {
  for (const f of scriptFiles().filter(f => Number(f.slice(0, 3)) < PAGE_LAYER)) {
    const code = src(f).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    assert.doesNotMatch(code, /\b(document|window|HTMLElement|location)\b/, f);
  }
});
