// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Every source file starts with its license and copyright
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const files = (dir: string, ext: RegExp): string[] =>
  fs.existsSync(path.join(ROOT, dir))
    ? fs
        .readdirSync(path.join(ROOT, dir))
        .filter(f => ext.test(f))
        .map(f => path.join(dir, f))
    : [];

test('license headers', () => {
  const all = [
    ...files('src/ts', /\.ts$/),
    ...files('src/css', /\.css$/),
    ...files('scripts', /\.ts$/),
    ...files('tests', /\.ts$/),
    ...files('ui', /\.ts$/),
    ...files('.github/workflows', /\.yml$/),
    'playwright.config.ts',
  ];
  for (const f of all) {
    const head = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').slice(0, 2).join('\n');
    assert.match(head, /SPDX-License-Identifier: Apache-2\.0[^\n]*\n[^\n]*Copyright 2026 Masanobu Koga/, f);
  }
});
