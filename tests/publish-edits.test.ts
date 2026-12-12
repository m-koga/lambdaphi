// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Publishing a new version as text replacements (scripts/publish-edits.ts)
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../scripts/build.ts';
import { MAX_EDITS, applyEdits, makeChecks, makeEdits, trimTitle } from '../scripts/publish-edits.ts';

const page = build().html;
const lines = page.split('\n');
// The page with the given lines replaced (index → new text, or null to delete the line)
const changed = (ch: Record<number, string | null>) =>
  lines.flatMap((l, i) => (i in ch ? (ch[i] === null ? [] : [ch[i] as string]) : [l])).join('\n');

// a line after line `from` among short lines (not in the dictionary, whose entries are long lines)
const shortAt = (from: number) =>
  lines.findIndex((_, i) => i > from && [-2, -1, 0, 1, 2].every(d => lines[i + d].length < 200));
test('the edits turn the published page into the new one, each old text unique when it is applied', () => {
  const brace = lines.findIndex((l, i) => i > 1500 && l === '  }'); // a line that occurs many times
  const cases: [string, string][] = [
    ['one line', changed({ 5: '<meta name="version" content="9.9.9">' })],
    ['a repeated line', changed({ [brace]: '  } // changed' })],
    [
      'insert and delete',
      changed({ 100: lines[100] + '\n/* new */', [shortAt(1000)]: null, 2200: 'x = 1;\n' + lines[2200] }),
    ],
    ['first and last lines', changed({ 0: '<!doctype html>', [lines.length - 2]: lines[lines.length - 2] + ' ' })],
  ];
  for (const [name, next] of cases) {
    const edits = makeEdits(page, next);
    assert.equal(applyEdits(page, edits), next, name);
    assert.ok(edits.length >= 1 && edits.length <= 3, `${name}: ${edits.length} edits`);
    assert.ok(
      edits.every(e => e.old_text.length < 2000),
      `${name}: an old text is long`,
    );
  }
  assert.deepEqual(makeEdits(page, page), []);
});

test('many scattered changes are merged into at most 64 edits', () => {
  const ch: Record<number, string> = {};
  for (let i = 50; i < lines.length - 50; i += Math.floor(lines.length / 150)) ch[i] = lines[i] + ' /* c */';
  const next = changed(ch),
    edits = makeEdits(page, next);
  assert.ok(edits.length <= MAX_EDITS, `${edits.length} edits`);
  assert.equal(applyEdits(page, edits), next);
});

test('the checks after publishing read the changed lines of the new page', () => {
  const added = Array.from({ length: 100 }, (_, i) => `/* added ${i} */`).join('\n');
  const next = changed({ 5: '<meta name="version" content="9.9.9">', 1000: null, 2000: lines[2000] + '\n' + added }),
    nl = next.split('\n'),
    checks = makeChecks(page, next);
  // what each check expects is what the new page has there (offset counted from 1, as read_artifact does)
  for (const c of checks) assert.equal(c.text, nl.slice(c.offset - 1, c.offset - 1 + c.limit).join('\n'));
  const read = (i: number) => checks.some(c => i >= c.offset - 1 && i < c.offset - 1 + c.limit);
  assert.ok(read(5), 'the changed line');
  assert.ok(read(999) && read(1000), 'the lines around the deleted one');
  // the 100 added lines (2000 … 2099 in the new page, 0-based, after the deleted line): first and last 3, and samples
  for (const i of [2000, 2002, 2097, 2099, 2040]) assert.ok(read(i), `added line ${i}`);
  assert.ok(!read(2020), 'not every added line is read');
  assert.ok(checks.length <= 6, `${checks.length} reads`);
  assert.deepEqual(makeChecks(page, page), []);
});

test('an unchanged <title> line is left out of the edits (edit_version refuses to touch it), a changed one stays', () => {
  const page = (v: string, title = 'LambdaPhi') =>
    `<!DOCTYPE html>\n<head>\n<meta charset="utf-8">\n<meta name="version" content="${v}">\n<title>${title}</title>\n<link rel="icon" href="x">\n</head>\n<body>\n</body>\n`;
  const a = page('1.0.0'),
    b = page('1.0.1');
  const edits = makeEdits(a, b);
  assert.equal(applyEdits(a, edits), b);
  for (const e of edits) assert.ok(!e.old_text.includes('<title>'), e.old_text);
  // the title itself changed: it must stay in the edit
  const c = page('1.0.1', 'Renamed');
  assert.ok(makeEdits(b, c).some(e => e.old_text.includes('<title>LambdaPhi</title>')));
  // trimTitle on its own: the context before and after the title is cut at the title
  assert.deepEqual(trimTitle({ old_text: 'a\n<title>t</title>\nb\nc\n', new_text: 'a\n<title>t</title>\nB\nc\n' }), {
    old_text: 'b\nc\n',
    new_text: 'B\nc\n',
  });
  assert.deepEqual(trimTitle({ old_text: 'b\n<title>t</title>\n', new_text: 'B\n<title>t</title>\n' }), {
    old_text: 'b\n',
    new_text: 'B\n',
  });
});
