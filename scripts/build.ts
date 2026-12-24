// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Build the single-file index.html from the sources in src/
//   src/index.html   page template (placeholders: @@VERSION@@, @@COPYRIGHT@@, @@ICON@@, @@ICON_URI@@, @@TOUCH_ICON@@,
//                    /*@@CSS@@*/, //@@JS@@; the panels made from their templates at <!--@@PANELS@@-->, scripts/panels.ts)
//   src/icon.svg     the icon (header and favicon); src/icon-180.png made from it by npm run icon (home screen)
//   src/css/*.css    style sheet, one file for each part of the page, joined in the order of their numbers
//   src/i18n.json    translation dictionary (keys are the English strings), put at '@@I18N@@' of 020-i18n.ts
//   docs/manual/manual.<lang>.md  the user manual, as HTML (scripts/manual-html.ts) at '@@MANUAL@@' of 480-manual.ts
//   src/ts/*.ts      script in TypeScript, one ES module per topic, bundled by esbuild into one script of the page.
//                    The entry imports every file in file-name order, which is the order in which their top-level
//                    code runs (each file imports only files with a lower number; tests/modules.test.ts checks).
//                    The files below 400 are the computing layers (no page): the unit tests import them directly,
//                    and scripts/build-core.ts bundles them for other pages. 990-init.ts builds the page.
//                    The exported names are also reachable on the page (window), read live, for the tests, the
//                    textbook's tools and the console.
// The version number in <meta name="version"> is taken from the first entry of CHANGELOG (010-changelog.ts).
//   Usage: npm run build            (writes index.html)
//          npm run build -- --check (fails if index.html is not up to date)
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { mdToHtml } from './manual-html.ts';
import { expandPanels } from './panels.ts';
import { update as updateElementIds } from './gen-element-ids.ts';

const ROOT = path.join(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'index.html');
export const INIT_FILE = '990-init.ts';
export const I18N_MARK = '"@@I18N@@"';
export const MANUAL_MARK = '"@@MANUAL@@"';
/** The user manual (docs/manual/manual.<lang>.md) as HTML for the page, by language */
export function manualHtml(): Record<string, string> {
  const dir = path.join(ROOT, 'docs', 'manual');
  return Object.fromEntries(
    fs
      .readdirSync(dir)
      .map(f => f.match(/^manual\.([\w-]+)\.md$/))
      .filter(m => m !== null)
      .map(m => [m[1], mdToHtml(fs.readFileSync(path.join(dir, m[0]), 'utf8'))]),
  );
}
/** The first file of the page layers: the files below it are the computing layers */
export const PAGE_LAYER = 400;

const read = (f: string) => fs.readFileSync(path.join(SRC, f), 'utf8');

/** The files of the style sheet (src/css), in the order of their numbers */
export const cssFiles = () =>
  fs
    .readdirSync(path.join(SRC, 'css'))
    .filter(f => /^\d{3}-[\w-]+\.css$/.test(f))
    .sort();
// the style sheet: its files joined, each without its two license lines (the page has them once)
const styleSheet = () =>
  cssFiles()
    .map(f => read(`css/${f}`).split('\n').slice(2).join('\n'))
    .join('');

/** The script files of the page in file-name order (withInit: false leaves out the start-up file) */
export function scriptFiles({ withInit = true } = {}): string[] {
  return fs
    .readdirSync(path.join(SRC, 'ts'))
    .filter(f => /^\d{3}-[\w-]+\.ts$/.test(f))
    .sort()
    .filter(f => withInit || f !== INIT_FILE);
}

// the entry of the bundle: every file in order, then their exported names on the page (getters, read live)
function entry(files: string[]): string {
  return `${files.map((f, i) => `import * as m${i} from './${f}';`).join('\n')}
const seen = {};
for (const [file, m] of [${files.map((f, i) => `['${f}', m${i}]`).join(', ')}])
  for (const name of Object.keys(m)) {
    if (seen[name]) throw new Error(name + ' is exported by both ' + seen[name] + ' and ' + file);
    seen[name] = file;
    Object.defineProperty(globalThis, name, { get: () => m[name], configurable: true, enumerable: true });
  }
`;
}

/** The version number: the first entry of CHANGELOG in 010-changelog.ts */
export function version(): string {
  const m = read('ts/010-changelog.ts').match(/const CHANGELOG\b[^=]*=\s*\[[\s\S]*?\bv: *'([^']+)'/);
  if (!m) throw new Error('the version number was not found in the first entry of CHANGELOG');
  return m[1];
}

// esbuild: the bundle of the entry (and its source map, with sourceMap)
function esbundle(
  entryText: string,
  { minify = false, sourceMap = false, format = 'iife' as 'iife' | 'esm' } = {},
): { js: string; map: string | null } {
  const out = esbuild.buildSync({
    stdin: { contents: entryText, resolveDir: path.join(SRC, 'ts'), sourcefile: 'entry.js', loader: 'js' },
    bundle: true,
    format,
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
    minify,
    write: false,
    logLevel: 'silent',
    ...(sourceMap ? { sourcemap: 'external' as const, outfile: path.join(ROOT, 'page.js') } : {}),
  });
  const js = out.outputFiles.find(f => !f.path.endsWith('.map'))!.text,
    map = out.outputFiles.find(f => f.path.endsWith('.map'));
  return { js, map: map ? map.text : null };
}
// the dictionary (or {} with dictionary: false)
function dictionaryText(dictionary: boolean): string {
  const dict = dictionary ? read('i18n.json').trim() : '{}';
  JSON.parse(dict); // fail early on a broken file
  return dict;
}

/** Bundles the files with esbuild (a script, or with format 'esm' an ES module) and puts the dictionary at its
 *  placeholder (or {} with dictionary: false) */
export function bundle(
  entryText: string,
  { minify = false, dictionary = true, format = 'iife' as 'iife' | 'esm' } = {},
): string {
  const { js } = esbundle(entryText, { minify, format });
  if (js.split(I18N_MARK).length !== 2) throw new Error('the placeholder of the dictionary must appear exactly once');
  return js.replace(I18N_MARK, () => dictionaryText(dictionary));
}

/** The script of the page: the bundle of every file with the dictionary and the user manual put at their
 *  placeholders. With sourceMap, also the bundle before that (raw), its source map, and where the data were put:
 *  at an offset of raw, a placeholder of mark characters replaced by length characters (scripts/coverage.ts) */
export function pageScript({ sourceMap = false } = {}): {
  js: string;
  raw: string;
  map: string | null;
  inserted: { at: number; mark: number; length: number }[];
} {
  const { js: raw, map } = esbundle(entry(scriptFiles()), { sourceMap }),
    data: [string, string][] = [
      [I18N_MARK, dictionaryText(true)],
      [MANUAL_MARK, JSON.stringify(manualHtml())],
    ];
  for (const [mark] of data)
    if (raw.split(mark).length !== 2) throw new Error(`the placeholder ${mark} must appear exactly once`);
  const inserted = data
    .map(([mark, what]) => ({ at: raw.indexOf(mark), mark: mark.length, length: what.length, what }))
    .sort((a, b) => a.at - b.at);
  let js = '',
    from = 0;
  for (const x of inserted) {
    js += raw.slice(from, x.at) + x.what;
    from = x.at + x.mark;
  }
  js += raw.slice(from);
  return { js, raw, map, inserted: inserted.map(({ at, mark, length }) => ({ at, mark, length })) };
}

/** The copyright notice: the author in package.json and the years of CHANGELOG */
export function copyright(): string {
  const { author } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as { author?: string };
  if (!author) throw new Error('package.json has no author');
  const years = [...read('ts/010-changelog.ts').matchAll(/\bd: *'(\d{4})-\d\d-\d\d'/g)].map(m => Number(m[1]));
  const [y0, y1] = [Math.min(...years), Math.max(...years)];
  return `Copyright © ${y0 === y1 ? y0 : `${y0}–${y1}`} ${author}`;
}

/** The icon (src/icon.svg): in the header at @@ICON@@ (without its comments and line breaks) and as the favicon at
 *  @@ICON_URI@@ (a data: URI); the home-screen icon src/icon-180.png (npm run icon) at @@TOUCH_ICON@@ */
export function icon() {
  const svg = read('icon.svg')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .trim();
  return {
    svg,
    uri: 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/%20/g, ' '),
    touch: 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, 'icon-180.png')).toString('base64'),
  };
}

/** The page */
export function build(): { html: string; version: string; files: number } {
  const files = scriptFiles(),
    v = version(),
    // the script, with the dictionary and the user manual (at the placeholder of 480-manual.ts)
    { js } = pageScript();
  // the panels first, from their templates (before the script, whose text could look like a template)
  let html = expandPanels(read('index.html'));
  for (const ph of ['@@VERSION@@', '/*@@CSS@@*/\n', '//@@JS@@\n', '@@ICON@@', '@@ICON_URI@@', '@@TOUCH_ICON@@'])
    if (html.split(ph).length !== 2) throw new Error(`the placeholder ${ph.trim()} must appear exactly once`);
  const ic = icon();
  html = html
    .replaceAll('@@COPYRIGHT@@', copyright())
    .replace('@@VERSION@@', v)
    .replace('@@ICON_URI@@', () => ic.uri)
    .replace('@@TOUCH_ICON@@', () => ic.touch)
    .replace('@@ICON@@', () => ic.svg)
    .replace('/*@@CSS@@*/\n', () => styleSheet())
    .replace('//@@JS@@\n', () => js);
  return { html, version: v, files: files.length };
}

if (process.argv[1] === import.meta.filename) {
  const { html, version: v, files } = build();
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (cur !== html || !updateElementIds({ check: true })) {
      console.error('index.html or src/ts/element-ids.d.ts is not up to date with src/. Run: npm run build');
      process.exit(1);
    }
    console.log(`index.html is up to date (v${v})`);
  } else {
    // the types of the ids of the page, for $ (scripts/gen-element-ids.ts; written when they change)
    updateElementIds();
    fs.writeFileSync(OUT, html);
    console.log(`index.html built: v${v}, ${files} script files, ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
  }
}
