// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { citation } from '../scripts/gen-docs.ts';
import { CHANGELOG } from '../src/ts/010-changelog.ts';

test('CITATION.cff is up to date (npm run docs): the version and date of the newest entry of the change log', () => {
  const file = fs.readFileSync(path.join(import.meta.dirname, '..', 'CITATION.cff'), 'utf8');
  assert.equal(file, citation());
  assert.match(file, new RegExp(`^version: ${CHANGELOG[0].v.replace(/\./g, '\\.')}$`, 'm'));
  assert.match(file, new RegExp(`^date-released: ${CHANGELOG[0].d}$`, 'm'));
});
