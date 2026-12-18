// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Adding a language (scripts/language.ts): its entry written into LANGUAGES, the texts it lacks listed
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { missingTexts, withLanguage } from '../scripts/language.ts';
import { texts } from '../scripts/ui-texts.ts';

const LANG_FILE = path.join(import.meta.dirname, '..', 'src', 'ts', '015-languages.ts');

test('a language added to LANGUAGES: its entry at the end, in the form of the others', () => {
  const src = fs.readFileSync(LANG_FILE, 'utf8'),
    out = withLanguage(src, 'eo', 'eo', "Esperanto l'provo", '"Noto Sans",sans-serif');
  assert.match(
    out,
    /\n {2}eo: \{ tag: 'eo', name: 'Esperanto l\\'provo', font: '"Noto Sans",sans-serif' \},\n\} as const satisfies/,
  );
  assert.equal(out.replace(/ {2}eo: [^\n]*\n/, ''), src);
  assert.throws(() => withLanguage(src, 'ja', 'ja', 'x', 'y'), /already/);
  assert.throws(() => withLanguage(src, 'French', 'fr', 'x', 'y'), /code/);
});

test('the texts a language lacks: none for Japanese, all for a language not yet translated', () => {
  assert.deepEqual(missingTexts('ja'), []);
  assert.equal(missingTexts('xx').length, texts().size);
});
