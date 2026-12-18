// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The user manual: its generated blocks are up to date, every screenshot it shows exists, its links to sections
// reach a heading, and the page has its HTML in each language
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MANUAL_DIR, MANUAL_LANGS, filled, manualPath } from '../scripts/manual.ts';
import { mdToHtml, slug } from '../scripts/manual-html.ts';
import { MANUAL_SHOTS } from '../scripts/manual-shots.ts';
import { manualHtml } from '../scripts/build.ts';

test('the generated blocks of the manual are up to date (npm run manual)', () => {
  for (const l of MANUAL_LANGS) assert.equal(fs.readFileSync(manualPath(l), 'utf8'), filled(l), l);
});
test('the manuals have the same sections and screenshots, and every screenshot exists', () => {
  const heads = (l: string) =>
    [...fs.readFileSync(manualPath(l as 'ja'), 'utf8').matchAll(/^(#{2,3}) (\d+(\.\d+)?)/gm)].map(m => m[2]);
  for (const l of MANUAL_LANGS) assert.deepEqual(heads(l), heads('en'), l);
  for (const l of MANUAL_LANGS) {
    const md = fs.readFileSync(manualPath(l), 'utf8'),
      imgs = [...md.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(m => m[1]);
    assert.deepEqual(
      imgs,
      MANUAL_SHOTS.map(s => `img/${s.name}.${l}.png`),
    );
    for (const f of imgs) assert.ok(fs.existsSync(path.join(MANUAL_DIR, f)), f);
  }
});
test('every link to a section reaches a heading', () => {
  for (const l of MANUAL_LANGS) {
    const html = mdToHtml(fs.readFileSync(manualPath(l), 'utf8')),
      ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
    for (const m of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(m[1]), `${l}: #${m[1]}`);
  }
});
test('the HTML of the page: headings with ids, tables, no images, bars in cells', () => {
  const h = mdToHtml(
    '## 1. A b\n\n| x | y |\n|---|---|\n| \\|u\\| | **b** `c` |\n\n![p](img/a.png)\n\n- one\n  more\n- two',
  );
  assert.match(h, /<h2 id="1-a-b">1\. A b<\/h2>/);
  assert.match(h, /<td>\|u\|<\/td><td><b>b<\/b> <code>c<\/code><\/td>/);
  assert.doesNotMatch(h, /<img/);
  assert.match(h, /<li>one more<\/li><li>two<\/li>/);
  assert.equal(slug('6.2 最適制御（LQR）'), '62-最適制御lqr');
  const pages = manualHtml();
  assert.deepEqual(Object.keys(pages).sort(), [...MANUAL_LANGS].sort());
  assert.match(pages.ja, /<h2 id="8-設計課題と自己採点の演習">/);
});

// What a new entry of a table lacks: its description in the manual of each language (the name of the entry as the page
// shows it, in English and translated by src/i18n.json)
test('the manuals name every model, panel, section of the settings, exercise, design task and export of the page', async () => {
  const { MODELS } = await import('../src/ts/050-models.ts'),
    { PANEL_IDS, menuName } = await import('../src/ts/057-panels.ts'),
    { QUIZ_NAMES } = await import('../src/ts/056-quiz-kinds.ts'),
    { CARD_NAMES } = await import('../src/ts/059-kinds.ts'),
    { TASKS } = await import('../src/ts/107-task.ts'),
    { readDictionary } = await import('../scripts/ui-texts.ts'),
    dict = readDictionary(),
    // the labels of File › Export results (448-export.ts: a file of the page, read as text)
    exportSrc = fs.readFileSync(new URL('../src/ts/448-export.ts', import.meta.url), 'utf8'),
    exports = [...exportSrc.matchAll(/\blabel: '([^']+)'/g)].map(m => m[1]),
    names: [string, string][] = [
      ...Object.values(MODELS).map((m): [string, string] => ['model', m.name]),
      ...PANEL_IDS.map((id): [string, string] => ['panel', menuName(id)]),
      ...Object.values(CARD_NAMES).map((n): [string, string] => ['section', n]),
      ...Object.values(QUIZ_NAMES).map((n): [string, string] => ['exercise', n]),
      ...Object.values(TASKS).map((t): [string, string] => ['design task', t.name]),
      ...exports.map((n): [string, string] => ['export', n]),
    ],
    md = Object.fromEntries(MANUAL_LANGS.map(l => [l, fs.readFileSync(manualPath(l), 'utf8')]));
  assert.ok(exports.length >= 7);
  const missing = names.flatMap(([kind, n]) =>
    MANUAL_LANGS.filter(l => !md[l].includes(l === 'en' ? n : (dict[n]?.[l] ?? n))).map(
      l => `${kind} "${l === 'en' ? n : (dict[n]?.[l] ?? n)}" in manual.${l}.md`,
    ),
  );
  assert.deepEqual(missing, [], 'describe these in docs/manual:\n' + missing.join('\n'));
});
