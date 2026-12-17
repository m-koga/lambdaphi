// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Leftovers of removed features (as tests/leftovers.test.ts of SigmaOmega): style rules and stored layout items that
// nothing uses any more (the dictionary is checked by i18n.test.ts). When one of these tests fails after a change,
// remove what it names (or, if it is still used in a way these tests do not see, say so in the code that uses it).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { defaultLayout } from '../src/ts/115-layout.ts';

const SRC = path.join(import.meta.dirname, '..', 'src');
const read = (dir: string, ext: string) =>
  fs
    .readdirSync(path.join(SRC, dir))
    .filter(f => f.endsWith(ext))
    .map(f => ({ f, text: fs.readFileSync(path.join(SRC, dir, f), 'utf8') }));
// the page: its template and its scripts, without the change log (it names old features)
const page =
  fs.readFileSync(path.join(SRC, 'index.html'), 'utf8') +
  read('ts', '.ts')
    .filter(x => x.f !== '010-changelog.ts')
    .map(x => x.text)
    .join('\n');

test('every class and id of the style sheet is still used by the page', () => {
  const unused: string[] = [];
  for (const { f, text } of read('css', '.css')) {
    // the selectors only: comments, strings and the declarations (colours such as #fff) taken out
    let sel = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^']*'|"[^"]*"/g, '');
    for (let prev = ''; prev !== sel;) [prev, sel] = [sel, sel.replace(/\{[^{}]*\}/g, ' ')];
    const names = new Set([...sel.matchAll(/[.#]([a-zA-Z][\w-]*)/g)].map(m => m[1]));
    for (const n of names) if (!new RegExp(`(^|[^\\w-])${n}($|[^\\w-])`).test(page)) unused.push(`${f}: ${n}`);
  }
  assert.deepEqual(unused, [], 'style rules for classes or ids nothing uses (src/css):\n' + unused.join('\n'));
});

test('every item of the stored layout is still used by the page', () => {
  // without the places that only list, copy or check the items: the default layout and the reading of a saved one
  const s = page
    .replace(/export function defaultLayout\(\)[\s\S]*?\n\}\n/, '')
    .replace(/export function layoutOf\([\s\S]*?\n\}\n/, '');
  const unused = Object.keys(defaultLayout()).filter(k => !new RegExp(`\\.${k}\\b|'${k}'`).test(s));
  assert.deepEqual(unused, [], 'layout items nothing reads (Layout in src/ts/115-layout.ts):\n' + unused.join('\n'));
});
