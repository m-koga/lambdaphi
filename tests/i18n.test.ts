// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The dictionary: every text of the page has its translation in every language, and no entry is left unused
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readDictionary, texts } from '../scripts/ui-texts.ts';
import { LANGUAGES } from '../src/ts/015-languages.ts';

const dict = readDictionary();

test('every text has its translation in every language but English', () => {
  const langs = Object.keys(LANGUAGES).filter(l => l !== 'en'),
    missing = [...texts()].flatMap(t => langs.filter(l => !dict[t]?.[l]).map(l => `${l}: ${t}`));
  assert.deepEqual(missing, []);
});
test('no entry of the dictionary is unused', () => {
  const used = texts();
  assert.deepEqual(
    Object.keys(dict).filter(k => !used.has(k)),
    [],
  );
});
test('the translations keep the {names} of the English text', () => {
  for (const [k, v] of Object.entries(dict))
    for (const [l, t] of Object.entries(v))
      assert.deepEqual(
        [...t.matchAll(/\{\w+\}/g)].map(String).sort(),
        [...k.matchAll(/\{\w+\}/g)].map(String).sort(),
        `${l}: ${k}`,
      );
});
