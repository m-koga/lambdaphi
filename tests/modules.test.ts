// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The layers of the script: each file imports only files with a lower number, and the computing layers (below 400)
// never touch the page. Each file holds one topic, said in its title, and is not too long; no function is too long.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as prettier from 'prettier';
import { PAGE_LAYER, scriptFiles } from '../scripts/build.ts';

const TS = path.join(import.meta.dirname, '..', 'src', 'ts');
const src = (f: string) => fs.readFileSync(path.join(TS, f), 'utf8');

test('each file imports only files with a lower number', () => {
  for (const f of scriptFiles())
    for (const m of src(f).matchAll(/from '\.\/([^']+)'/g)) {
      assert.ok(fs.existsSync(path.join(TS, m[1])), `${f} imports ${m[1]}, which does not exist`);
      assert.ok(m[1] < f, `${f} imports ${m[1]}`);
    }
});
test('the computing layers do not touch the page', () => {
  for (const f of scriptFiles().filter(f => Number(f.slice(0, 3)) < PAGE_LAYER)) {
    const code = src(f).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    assert.doesNotMatch(code, /\b(document|window|HTMLElement|location)\b/, f);
  }
});

// The longest a file may be (lines): a longer one holds more than one topic and is split. The change log is data.
const MAX_FILE_LINES = 600;
const DATA_FILES = ['010-changelog.ts'];
test(`each file has a title (its third line) and at most ${MAX_FILE_LINES} lines`, () => {
  for (const f of scriptFiles()) {
    const lines = src(f).split('\n');
    assert.match(lines[2], /^\/\* =+ \S/, `${f}: the title of the file on its third line, as /* ===== Title ===== */`);
    if (!DATA_FILES.includes(f)) assert.ok(lines.length <= MAX_FILE_LINES, `${f}: ${lines.length} lines`);
  }
});

// The longest a function may be: a longer one is split into named parts (each with a comment saying what it does),
// so that every function can be read and tested on its own (as in SigmaOmega)
const MAX_FUNCTION_LINES = 80;
// the syntax tree of a file, from the parser Prettier formats the sources with (not part of Prettier's typed API)
const parse = (text: string) =>
  (prettier as unknown as { __debug: { parse(t: string, o: object): Promise<{ ast: unknown }> } }).__debug.parse(text, {
    parser: 'babel-ts',
  });
type Node = {
  type?: string;
  loc?: { start: { line: number }; end: { line: number } };
  id?: { name?: string };
} & Record<string, unknown>;
/** The functions of a file longer than MAX_FUNCTION_LINES, as 'file:line name: n lines' */
async function longFunctions(file: string, text: string): Promise<string[]> {
  const long: string[] = [];
  const walk = (n: unknown, name: string) => {
    if (!n || typeof n !== 'object') return;
    const node = n as Node;
    let here = name;
    if (typeof node.type === 'string' && /Function|ObjectMethod|ClassMethod/.test(node.type) && node.loc) {
      here = node.id?.name ?? name;
      const lines = node.loc.end.line - node.loc.start.line + 1;
      if (lines > MAX_FUNCTION_LINES)
        long.push(`${file}:${node.loc.start.line} ${here || '(function)'}: ${lines} lines`);
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'loc' || k.endsWith('omments')) continue;
      const child =
        node.type === 'VariableDeclarator' && k === 'init' ? ((node.id as { name?: string }).name ?? here) : here;
      if (Array.isArray(v)) v.forEach(c => walk(c, child));
      else walk(v, child);
    }
  };
  walk((await parse(text)).ast, '');
  return long;
}
test(`no function of src/ts or scripts is longer than ${MAX_FUNCTION_LINES} lines`, async () => {
  const SCRIPTS = path.join(import.meta.dirname, '..', 'scripts'),
    files: [string, string][] = [
      ...scriptFiles().map(f => [f, src(f)] as [string, string]),
      ...fs
        .readdirSync(SCRIPTS)
        .filter(f => f.endsWith('.ts'))
        .map(f => [`scripts/${f}`, fs.readFileSync(path.join(SCRIPTS, f), 'utf8')] as [string, string]),
    ],
    long = (await Promise.all(files.map(([f, t]) => longFunctions(f, t)))).flat();
  assert.deepEqual(long, [], `functions longer than ${MAX_FUNCTION_LINES} lines:\n` + long.join('\n'));
});
