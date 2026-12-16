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
  assert.deepEqual(heads('ja'), heads('en'));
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
  assert.deepEqual(Object.keys(pages).sort(), ['en', 'ja']);
  assert.match(pages.ja, /<h2 id="8-設計課題と自己採点の演習">/);
});
