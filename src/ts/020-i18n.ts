// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Internationalization: the dictionary and T() (the languages: 015) =================
   UI strings are written in English and translated through the dictionary I18N (keys are the English strings).
   T(english, {vars}) returns the string in the current language; strings missing from the dictionary stay in English. */
import { LANGUAGES } from './015-languages.ts';

/** The dictionary: English text → { language: text } */
export type I18nDict = Record<string, Partial<Record<Lang, string>>>;
// prettier-ignore
export const I18N = '@@I18N@@' as unknown as I18nDict; // the build puts the dictionary (src/i18n.json) here
/** Display language */
export type Lang = keyof typeof LANGUAGES;
export const isLang = (x: unknown): x is Lang =>
  typeof x === 'string' && Object.prototype.hasOwnProperty.call(LANGUAGES, x);
/** The key under which the page keeps the chosen language */
export const LANG_KEY = 'lambdaphi-lang';
// Default language: the saved choice if any; otherwise the browser language (English if not supported)
function detectLang(): Lang {
  try {
    const sv = globalThis.localStorage?.getItem(LANG_KEY);
    if (isLang(sv)) return sv;
  } catch (e) {}
  const nav = globalThis.navigator,
    list = nav ? (nav.languages?.length ? nav.languages : [nav.language || 'en']) : ['en'];
  for (const x of list) {
    const p = String(x).toLowerCase().split('-')[0];
    if (isLang(p)) return p;
  }
  return 'en';
}
export let LANG: Lang = detectLang();
/** Changes the display language (the page is updated by setLang in 470-language.ts) */
export function setLangCode(l: Lang) {
  LANG = l;
}
/** The text in the current language, with {name} filled from vars */
export function T(k: string, vars?: Record<string, string | number>): string {
  let s = k;
  if (LANG !== 'en') {
    const t = I18N[k]?.[LANG];
    if (t) s = t;
  }
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, n) => (n in vars ? String(vars[n]) : m));
  return s;
}
