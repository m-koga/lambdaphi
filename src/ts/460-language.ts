// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The language of the page ================= */
import { LANGUAGES } from './015-languages.ts';
import { isLang, LANG, LANG_KEY, type Lang, setLangCode } from './020-i18n.ts';
import { $, applyI18n } from './400-dom.ts';
import { fitMenubar } from './405-menu.ts';
import { fillSettings } from './422-settings-input.ts';
import { update } from './440-update.ts';

/** Shows the page in a language */
export function setLang(l: Lang) {
  setLangCode(l);
  try {
    localStorage.setItem(LANG_KEY, l);
  } catch (e) {}
  document.documentElement.lang = LANGUAGES[l].tag;
  $<HTMLSelectElement>('langSel').value = l;
  applyI18n();
  fitMenubar();
  fillSettings();
  update();
}
/** The language menu (once, at start-up) */
export function initLanguage() {
  const sel = $<HTMLSelectElement>('langSel');
  sel.innerHTML = (Object.keys(LANGUAGES) as Lang[])
    .map(l => `<option value="${l}">${LANGUAGES[l].name}</option>`)
    .join('');
  sel.value = LANG;
  sel.addEventListener('change', () => isLang(sel.value) && setLang(sel.value));
}
/** Starts the page in the language of its link (#lang=…), else the one kept in the browser or of the browser */
export function startLanguage() {
  const m = location.hash.match(/[#&]lang=([A-Za-z-]+)/),
    l = m && m[1].toLowerCase();
  setLang(isLang(l) ? l : LANG);
}
