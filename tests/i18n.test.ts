// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The dictionary: every text of the page has its translation in every language, and no entry is left unused
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from '../src/ts/015-languages.ts';
import { MODELS } from '../src/ts/050-models.ts';

const SRC = path.join(import.meta.dirname, '..', 'src');
const dict = JSON.parse(fs.readFileSync(path.join(SRC, 'i18n.json'), 'utf8')) as Record<string, Record<string, string>>;
const unq = (s: string) => s.replace(/\\(.)/g, '$1');

/** The English texts of the page: data-i18n and data-i18n-title of the template, the first argument of T() and InputError, the names of
 *  the models and their parameters, and the texts passed to T() through a table (marked in the source with T_) */
export function texts(): Set<string> {
  const out = new Set<string>();
  const html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  for (const m of html.matchAll(/<[^>]*\bdata-i18n(?![-\w])[^>]*>([^<]+)</g)) out.add(m[1].trim());
  for (const m of html.matchAll(/\bdata-i18n-title="([^"]+)"/g)) out.add(m[1]);
  for (const f of fs.readdirSync(path.join(SRC, 'ts')).filter(f => f.endsWith('.ts'))) {
    const src = fs.readFileSync(path.join(SRC, 'ts', f), 'utf8');
    for (const m of src.matchAll(/\b(?:T|new InputError)\(\s*'((?:[^'\\]|\\.)*)'/g)) out.add(unq(m[1]));
    for (const m of src.matchAll(/\b(?:T|new InputError)\(\s*"((?:[^"\\]|\\.)*)"/g)) out.add(unq(m[1]));
    // the sentences and labels of the self-check exercises (125-quiz.ts, 126-quiz-steps.ts): the values of their
    // properties t, ask and label
    for (const m of src.matchAll(/\b(?:t|ask|label):\s*'((?:[^'\\]|\\.)*)'/g)) out.add(unq(m[1]));
    // the texts of a table translated later: the values of an object literal marked "// T: …" on the line before
    // (they may hold {names}); in a table of objects, the values of their properties name and analysis
    for (const m of src.matchAll(/\/\/ T:[^\n]*\n\s*[^{]*\{((?:[^{}]|\{\w+\}|\{[^{}]*:[^{}]*\})*)\}/g)) {
      const flat = m[1].replace(/\{[^{}]*:[^{}]*\}/g, o => {
        for (const v of o.matchAll(/\b(?:name|analysis):\s*'((?:[^'\\]|\\.)*)'/g)) out.add(unq(v[1]));
        return '';
      });
      for (const v of flat.matchAll(/:\s*'((?:[^'\\]|\\.)*)'/g)) out.add(unq(v[1]));
    }
  }
  for (const m of Object.values(MODELS)) {
    out.add(m.name);
    for (const p of m.params) out.add(p.name);
    for (const s of m.stateInfo) out.add(s.name);
  }
  return out;
}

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
