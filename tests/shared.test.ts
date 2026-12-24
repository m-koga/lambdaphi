// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The files shared with the sister app (scripts/shared.ts): each is here, and names no single app (what is an app's
// own is in its scripts/app.ts); the description of the app is complete. A shared test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { APP } from '../scripts/app.ts';
import { SHARED } from '../scripts/shared.ts';

const ROOT = path.join(import.meta.dirname, '..');

test('every shared file is here and names no single app', () => {
  const apps = /lambda\s*phi|sigma\s*omega/i;
  for (const f of SHARED) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8').replaceAll('LambdaPhi and SigmaOmega', '');
    assert.ok(!apps.test(text), `${f} names ${text.match(apps)?.[0]}`);
  }
  assert.ok(SHARED.includes('scripts/shared.ts') && SHARED.includes('tests/shared.test.ts'));
});

test('the description of the app (scripts/app.ts)', () => {
  assert.match(APP.name, /^[A-Z]\w+$/);
  assert.ok(APP.title.startsWith(APP.name));
  assert.match(APP.repo, /^[\w-]+\/[\w-]+$/);
  assert.notEqual(APP.sister, path.basename(APP.repo));
  assert.match(APP.version(), /^\d+\.\d+\.\d+$/);
  assert.match(APP.core.global, /^[A-Z]\w+$/);
  assert.match(APP.core.file, /^[a-z][\w-]*$/);
  const files = APP.core.files();
  assert.ok(files.length > 0 && files.every(f => fs.existsSync(path.join(ROOT, 'src', 'ts', f))));
  for (const f of APP.core.globalTypes)
    assert.ok(f.endsWith('.d.ts') && fs.existsSync(path.join(ROOT, 'src', 'ts', f)));
});
