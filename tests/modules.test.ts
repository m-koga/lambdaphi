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
import { generate as generateElementIds, OUT as ELEMENT_IDS_OUT } from '../scripts/gen-element-ids.ts';
import {
  elementUsers,
  exportsOf,
  files,
  importsOf,
  layerOf,
  MODULES_MD,
  modulesMd,
  SHOWN_AND_HANDLED,
  hookUses,
} from '../scripts/modules.ts';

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

test('every file has its own number and is in a layer', () => {
  const nums = files().map(f => f.slice(0, 3));
  assert.equal(new Set(nums).size, nums.length, files().join(', '));
  assert.deepEqual(
    files().filter(f => !layerOf(f)),
    [],
  );
  for (const f of files()) assert.equal(!!layerOf(f)!.page, Number(f.slice(0, 3)) >= PAGE_LAYER, f);
});

test('imports and exports have the one form the other checks read (named, from ./NNN-name.ts)', () => {
  const bad: string[] = [];
  for (const f of files()) {
    const s = src(f),
      all = s.match(/^import\b/gm)?.length ?? 0,
      named = s.match(/^import (?:type )?\{[^}]*\} from '\.\/\d{3}-[\w-]+\.ts';$/gm)?.length ?? 0;
    if (all !== named) bad.push(`${f}: ${all - named} other import(s)`);
    for (const m of s.matchAll(/^export (?:\*|\{|default\b).*/gm)) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});

/* A file that needs many others does too much, and is split by what it does (as the views of the control 432, of
   the digital control 433 and of the analysis 438) */
const MAX_IMPORTS = 14;
test(`no file imports from more than ${MAX_IMPORTS} files`, () => {
  assert.deepEqual(
    files()
      .map(f => [f, importsOf(f).length] as const)
      .filter(([, n]) => n > MAX_IMPORTS),
    [],
  );
});
/* What a file exports is what the others may use; a short list keeps the rest its own. A file with more names is
   split by topic (as the kinds of the settings 059 from the settings 060). The shared toolkits offer more. */
const MAX_EXPORTS = 16;
const MANY_EXPORTS: Record<string, string> = {
  '030-matrix.ts': 'the matrices and complex numbers that every computation uses',
};
test(`no file exports more than ${MAX_EXPORTS} names, but the shared toolkits`, () => {
  assert.deepEqual(
    files()
      .filter(f => !MANY_EXPORTS[f])
      .map(f => [f, exportsOf(f).length] as const)
      .filter(([, n]) => n > MAX_EXPORTS),
    [],
  );
  for (const f of Object.keys(MANY_EXPORTS)) assert.ok(files().includes(f), `${f} exists`);
});

/* A file exports only what is used outside it: by another file, a test, a browser test, a script or the page (src/index.html: MathJax calls
   renderTeX when it has loaded) (the textbook
   reads the computing layers through LambdaPhiCore, scripts/build-core.ts). The rest is its own, and can be changed
   without looking elsewhere. */
test('every export is used outside its file', () => {
  const ROOT = path.join(import.meta.dirname, '..'),
    outside = ['tests', 'ui', 'scripts']
      .flatMap(d =>
        fs
          .readdirSync(path.join(ROOT, d))
          .filter(f => f.endsWith('.ts'))
          .map(f => fs.readFileSync(path.join(ROOT, d, f), 'utf8')),
      )
      .concat(fs.readFileSync(path.join(ROOT, 'src', 'index.html'), 'utf8'))
      .join('\n');
  const unused = files().flatMap(f =>
    exportsOf(f)
      .filter(n => {
        const re = new RegExp(`\\b${n}\\b`);
        return !files().some(g => g !== f && re.test(src(g))) && !re.test(outside);
      })
      .map(n => `${f}: ${n}`),
  );
  assert.deepEqual(unused, []);
});

// the code without comments and string contents (enough to look for names)
const code = (s: string) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
    .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g, "''");
/* The files of the page do not assign the settings S: they call the functions of 110-settings-changes.ts and
   112-settings-actions.ts (or of the
   settings, applySettings), so that every change of the settings is made below the page and tested without it
   (tests/settings.test.ts) */
test('the files of the page do not assign the settings: they call 110-settings-changes.ts and 112-settings-actions.ts', () => {
  const re =
    /\bS(?:\.\w+|\[[^\]]+\])+\)?\s*(?:=(?![=>])|\+=|-=|\+\+|--)|\(S(?:\.\w+|\[[^\]]+\])+ as [^)]*\)\s*=(?!=)|Object\.assign\(\s*S\b/;
  const bad = files()
    .filter(f => layerOf(f)!.page)
    .flatMap(f =>
      code(src(f))
        .split('\n')
        .flatMap((l, i) => (re.test(l) ? [`${f}:${i + 1}: ${l.trim()}`] : [])),
    );
  assert.deepEqual(bad, []);
});

/* A variable that can be assigned again is read by other files only through the functions of its own file; the
   exception is the language LANG (set by setLang), read almost everywhere */
test('no other file imports a variable that can be assigned again, but the language', () => {
  const lets = new Map<string, string>();
  for (const f of files()) for (const m of src(f).matchAll(/^export let (\w+)/gm)) lets.set(m[1], f);
  const bad = files().flatMap(f =>
    [...src(f).matchAll(/^import \{([^}]*)\} from '\.\/([\w.-]+)';/gm)].flatMap(m =>
      m[1]
        .split(',')
        .map(x => x.trim())
        .filter(n => lets.get(n) === m[2] && n !== 'LANG')
        .map(n => `${f}: ${n} (${m[2]})`),
    ),
  );
  assert.deepEqual(bad, []);
});

/* An element of the page is read and written by one file, or by the pair that shows it and handles it
   (SHOWN_AND_HANDLED); any other file asks one of them (as editMatrices(), 422-settings-input.ts) */
test('an element of the page is used by one file, or by the one that shows it and the one that handles it', () => {
  const pair = (u: string[]) => SHOWN_AND_HANDLED.some(p => p.join() === u.join());
  assert.deepEqual(
    [...elementUsers()].filter(([, u]) => u.length > 1 && !pair(u)).map(([id, u]) => `#${id}: ${u.join(', ')}`),
    [],
  );
  assert.ok(elementUsers().size > 50);
});

test('MODULES.md is up to date (npm run docs)', () => {
  assert.equal(fs.readFileSync(MODULES_MD, 'utf8'), modulesMd());
});

/* The ids of the page are typed: $(id) takes only an id of the HTML (src/index.html and the HTML of the scripts), with
   the type of its element, from src/ts/element-ids.d.ts that the build makes (scripts/gen-element-ids.ts); an id made
   from data is looked up with byId. */
test('src/ts/element-ids.d.ts is up to date (npm run build), and $ is given no type of element by hand', () => {
  assert.equal(fs.readFileSync(ELEMENT_IDS_OUT, 'utf8'), generateElementIds());
  const typed = files().flatMap(f => (src(f).match(/\$<[^>]+>\(/g) ?? []).map(m => `${f}: ${m}`));
  assert.deepEqual(typed, [], 'use $(id) for an id of the HTML (its type is known) and byId<E>(id) for another');
});

/* The style sheet is one file for each part of the page (src/css), joined in the order of their numbers: a later rule
   wins over an earlier one of the same weight. The rules for the widths of the screen and reduced motion (@media)
   are in the last file, so that they override the rules of every part (as in SigmaOmega). */
const MAX_CSS_LINES = 200;
test(`the style sheet: one file for each part, its title, at most ${MAX_CSS_LINES} lines, the @media rules in the last`, () => {
  const dir = path.join(TS, '..', 'css'),
    css = fs.readdirSync(dir).sort();
  assert.ok(css.length >= 5);
  for (const f of css) {
    assert.match(f, /^\d{3}-[a-z-]+\.css$/);
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.match(t.split('\n')[2], /^\/\* \S/, `${f}: its title on the third line`);
    assert.ok(t.split('\n').length <= MAX_CSS_LINES + 1, `${f}: at most ${MAX_CSS_LINES} lines`);
    if (f !== css.at(-1)) assert.doesNotMatch(t, /^@media/m, `${f}: its @media rules go to ${css.at(-1)}`);
  }
});

// the development scripts: a title after the license lines, not too long, the browser started by scripts/browser.ts
const SCRIPT_DIR = path.join(TS, '..', '..', 'scripts'),
  scriptNames = fs.readdirSync(SCRIPT_DIR).filter(f => f.endsWith('.ts')),
  script = (f: string) => fs.readFileSync(path.join(SCRIPT_DIR, f), 'utf8');
test('every script starts with its title after the license lines, and is not too long', () => {
  assert.deepEqual(
    scriptNames.filter(f => !/^(?:\/\/[^\n]*\n){2}(?:\/\/|\/\*) \S/.test(script(f))),
    [],
  );
  const long = scriptNames
    .map(f => [f, script(f).split('\n').length - 1] as const)
    .filter(([, n]) => n > MAX_FILE_LINES)
    .map(([f, n]) => `${f}: ${n} lines`);
  assert.deepEqual(long, []);
});
test('the scripts start the browser through scripts/browser.ts', () => {
  assert.deepEqual(
    scriptNames.filter(f => f !== 'browser.ts' && /chromium\.launch|CHROME_PATH \?\?/.test(script(f))),
    [],
  );
});

// one panel, one file: a file registers the view of at most one panel (411-panel-views.ts), and the HTML the views
// share is in 413-view-html.ts
test('a file registers the view of at most one panel', () => {
  const many = files()
    .map(f => [f, (src(f).match(/^addView\(/gm) ?? []).length] as const)
    .filter(([, n]) => n > 1)
    .map(([f, n]) => `${f}: ${n} views`);
  assert.deepEqual(many, []);
});

// the views draw from what they are given: the results, the run and the settings (draw), and the settings of their
// context (init); they never read the shared settings S (411-panel-views.ts)
// the names of every file are those of one script (the page puts them on globalThis, the core in one module and its
// types in one file): no two files export the same name, types included
test('no two files export the same name', () => {
  const seen = new Map<string, string>(),
    twice: string[] = [];
  for (const f of files())
    for (const n of exportsOf(f)) {
      if (seen.has(n)) twice.push(`${n}: ${seen.get(n)} and ${f}`);
      seen.set(n, f);
    }
  assert.deepEqual(twice, []);
});

// the page shows what the computing layer works out: no file of the page imports a value (types are fine) from the
// matrices, the polynomials or the analysis, so that what a panel shows is computed below it, where the unit tests
// and the textbook's computing layer reach it
test('the page imports no value from the matrices, the polynomials or the analysis', () => {
  const RAW = ['030-matrix.ts', '055-poly.ts', '090-analysis.ts'];
  const found = files()
    .filter(f => Number(f.slice(0, 3)) >= PAGE_LAYER)
    .flatMap(f =>
      [...src(f).matchAll(/^import \{([^}]*)\} from '\.\/([\w.-]+\.ts)';/gm)]
        .filter(m => RAW.includes(m[2]))
        .flatMap(m =>
          m[1]
            .split(',')
            .map(n => n.trim())
            .filter(n => n && !n.startsWith('type ')),
        )
        .map(n => `${f}: ${n}`),
    );
  assert.deepEqual(found, []);
});

test('the views take the settings as an argument: no file that registers a view imports S', () => {
  const readers = files().filter(
    f => /^addView\(/m.test(src(f)) && /import \{[^}]*(?<![\w.])S\b[^}]*\} from '\.\/060-state\.ts'/.test(src(f)),
  );
  assert.deepEqual(readers, []);
});

// every hook is run by a file and added to by another (a hook nobody runs, or nobody adds to, is removed), and the
// files tell each other of a moment only through the hooks: no exported setter of a function kept in a variable
test('every hook is run by one file and added to by another', () => {
  for (const [h, u] of hookUses()) {
    assert.ok(u.emit.length, `${h}: run by no file`);
    assert.ok(u.on.length, `${h}: added to by no file`);
    assert.ok(
      u.on.some(f => !u.emit.includes(f)),
      `${h}: only added to by the file that runs it`,
    );
  }
  assert.ok(hookUses().size >= 3);
  const setters = files().filter(f =>
    /^export (?:const|function) (?:set|on)[A-Z]\w*\s*[=(]\s*\(?\s*\w+: \([^)]*\) => void/m.test(src(f)),
  );
  assert.deepEqual(setters, []);
});
