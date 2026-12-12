// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The page: its elements, the translation of its texts, messages ================= */
import { T } from './020-i18n.ts';

/** The element of an id (throws if the page has none) */
export function $<E extends HTMLElement = HTMLElement>(id: string): E {
  const el = document.getElementById(id);
  if (!el) throw new Error(`no element #${id}`);
  return el as E;
}
/** Translates the texts of the page marked data-i18n (the text) and data-i18n-title (the title): the English text
 *  is kept in data-en the first time */
export function applyI18n(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
    el.dataset.en ??= el.textContent ?? '';
    el.textContent = T(el.dataset.en);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach(el => {
    el.dataset.enTitle ??= el.title;
    el.title = T(el.dataset.enTitle);
  });
}
/** A new element with a translated text (it follows changes of the language) */
export function textEl(tag: string, english: string, cls = ''): HTMLElement {
  const el = document.createElement(tag);
  el.dataset.i18n = '';
  el.dataset.en = english;
  el.textContent = T(english);
  if (cls) el.className = cls;
  return el;
}
let toastTimer = 0;
/** A short message at the bottom of the page */
export function toast(text: string) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('on'), 2500);
}
/** Escapes a text for HTML */
export const esc = (s: string): string =>
  s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
