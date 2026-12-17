// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The texts of the page to translate, and the dictionary src/i18n.json (read by tests/i18n.test.ts and by
// scripts/language.ts, which lists what each language lacks and adds languages and translations)
import fs from 'node:fs';
import path from 'node:path';
import { MODELS } from '../src/ts/050-models.ts';

const SRC = path.join(import.meta.dirname, '..', 'src');
export const DICTIONARY = path.join(SRC, 'i18n.json');
const unq = (s: string) => s.replace(/\\(.)/g, '$1');

/** The dictionary: for each English text, its translation in each language but English */
export type Dictionary = Record<string, Record<string, string>>;
export const readDictionary = (): Dictionary => JSON.parse(fs.readFileSync(DICTIONARY, 'utf8')) as Dictionary;
/** Writes the dictionary in its form: two spaces, one entry a key, a line at the end */
export const writeDictionary = (d: Dictionary) => fs.writeFileSync(DICTIONARY, JSON.stringify(d, null, 2) + '\n');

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
    // (they may hold {names}); in a table of objects, the values of their properties name and item
    for (const m of src.matchAll(/\/\/ T:[^\n]*\n\s*[^{]*\{((?:[^{}]|\{\w+\}|\{[^{}]*:[^{}]*\})*)\}/g)) {
      const flat = m[1].replace(/\{[^{}]*:[^{}]*\}/g, o => {
        for (const v of o.matchAll(/\b(?:name|item):\s*'((?:[^'\\]|\\.)*)'/g)) out.add(unq(v[1]));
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
