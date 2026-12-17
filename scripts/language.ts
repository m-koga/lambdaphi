// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The languages of the page (as npm run language of SigmaOmega):
//   npm run language                          what each language lacks: the texts not translated, the manual
//   npm run language -- missing <code> [file] the texts <code> lacks as JSON { "English": "" }, to fill (on the
//                                             console, or written to file)
//   npm run language -- fill <code> <file>    puts the translations of a JSON file { "English": "translation" } into
//                                             the dictionary (only texts of the page; an empty one is left out)
//   npm run language -- add <code> <tag> <name> [font]
//                                             adds a language to LANGUAGES (src/ts/015-languages.ts): its code, its
//                                             lang attribute, its name in the menu in that language, the font of its
//                                             plots (default: that of Japanese); then fill its texts
// A language without its manual (docs/manual/manual.<code>.md) shows the English one. The textbook built on
// LambdaPhi takes its languages from LANGUAGES too (its screenshots and links in the app's language).
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from '../src/ts/015-languages.ts';
import { readDictionary, texts, writeDictionary } from './ui-texts.ts';

const ROOT = path.join(import.meta.dirname, '..'),
  LANG_FILE = path.join(ROOT, 'src', 'ts', '015-languages.ts');

/** The texts of the page a language has no translation for, in the order of the page's texts */
export function missingTexts(code: string): string[] {
  const d = readDictionary();
  return [...texts()].filter(t => !d[t]?.[code]);
}

/** Puts translations into the dictionary; returns how many were put and the keys that are no text of the page */
export function fillTranslations(code: string, tr: Record<string, string>): { put: number; unknown: string[] } {
  const d = readDictionary(),
    known = texts(),
    unknown: string[] = [];
  let put = 0;
  for (const [k, v] of Object.entries(tr)) {
    if (!known.has(k)) unknown.push(k);
    else if (typeof v === 'string' && v.trim()) {
      d[k] = { ...d[k], [code]: v };
      put++;
    }
  }
  writeDictionary(d);
  return { put, unknown };
}

/** The text of 015-languages.ts with a language added at the end of LANGUAGES */
export function withLanguage(source: string, code: string, tag: string, name: string, font: string): string {
  if (!/^[a-z]{2,3}$/.test(code)) throw new Error(`a language code is two or three small letters: ${code}`);
  if (Object.hasOwn(LANGUAGES, code)) throw new Error(`the language ${code} is already there`);
  const end = source.indexOf('} as const satisfies');
  if (end < 0) throw new Error('015-languages.ts: the end of LANGUAGES was not found');
  const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  return `${source.slice(0, end)}  ${code}: { tag: ${q(tag)}, name: ${q(name)}, font: ${q(font)} },\n${source.slice(end)}`;
}

function report() {
  const all = texts().size;
  for (const [code, l] of Object.entries(LANGUAGES)) {
    if (code === 'en') continue;
    const miss = missingTexts(code),
      manual = fs.existsSync(path.join(ROOT, 'docs', 'manual', `manual.${code}.md`));
    console.log(
      `${code} (${l.name}): ${all - miss.length}/${all} texts translated` +
        `${miss.length ? ` (npm run language -- missing ${code} lacks.json)` : ''}; manual ${manual ? 'yes' : 'no (English shown)'}`,
    );
  }
}

if (process.argv[1] === import.meta.filename) {
  const [cmd, ...a] = process.argv.slice(2);
  if (!cmd) report();
  else if (cmd === 'missing' && a[0]) {
    const json = JSON.stringify(Object.fromEntries(missingTexts(a[0]).map(t => [t, ''])), null, 2) + '\n';
    if (a[1]) fs.writeFileSync(a[1], json);
    else process.stdout.write(json);
  } else if (cmd === 'fill' && a[0] && a[1]) {
    const { put, unknown } = fillTranslations(
      a[0],
      JSON.parse(fs.readFileSync(a[1], 'utf8')) as Record<string, string>,
    );
    console.log(`${put} translations put into src/i18n.json`);
    if (unknown.length) console.log(`not texts of the page (left out):\n${unknown.join('\n')}`);
  } else if (cmd === 'add' && a[0] && a[1] && a[2]) {
    const font = a[3] ?? LANGUAGES.ja.font;
    fs.writeFileSync(LANG_FILE, withLanguage(fs.readFileSync(LANG_FILE, 'utf8'), a[0], a[1], a[2], font));
    console.log(
      `${a[0]} added to LANGUAGES. Next: npm run language -- missing ${a[0]} lacks.json, translate, ` +
        `npm run language -- fill ${a[0]} lacks.json, then npm test.`,
    );
  } else {
    console.error(
      'usage: npm run language [-- missing <code> [file] | fill <code> <file> | add <code> <tag> <name> [font]]',
    );
    process.exit(1);
  }
}
