// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The page: its elements, the translation of its texts, messages ================= */
import { T } from './020-i18n.ts';

/** The element of an id of the page, in the page or in one of its separate windows (throws if there is none): only
 *  the ids of the HTML (src/index.html, and the HTML the scripts write), each with the type of its element
 *  (src/ts/element-ids.d.ts, made by the build from them), so that a wrong id or element is an error of the types */
export const $ = <K extends keyof ElementById>(id: K): ElementById[K] => byId<ElementById[K]>(id as string);
/** The element of any id, as $ (for an id made from data, as of a panel) */
export function byId<E extends Element = HTMLElement>(id: string): E {
  let el = document.getElementById(id);
  for (const d of otherDocs) el ??= d.getElementById(id);
  if (!el) throw new Error(`no element #${id}`);
  return el as unknown as E;
}
// the documents of the separate windows that hold panels of the page (494-panel-windows.ts), and what each
// document needs (the listeners of the zoom of the plots, for one): set up in the page and in each of them
const otherDocs = new Set<Document>(),
  setups: ((d: Document) => void)[] = [];
/** A document of a separate window joins the page (its ids found by $, its texts translated, its setups made), or
 *  leaves it */
export function addDocument(d: Document, on = true) {
  if (!on) return void otherDocs.delete(d);
  otherDocs.add(d);
  for (const f of setups) f(d);
}
/** The page and the documents of its separate windows */
export const allDocuments = (): Document[] => [document, ...otherDocs];
/** What every document of the page needs: made now in the page, and in each separate window when it opens */
export function eachDocument(f: (d: Document) => void) {
  setups.push(f);
  f(document);
}
/** Translates the texts of the page marked data-i18n: the English text is kept in data-en the first time */
export function applyI18n(root: ParentNode = document) {
  // (the page: its separate windows too)
  if (root === document) for (const d of otherDocs) applyI18n(d);
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
    el.dataset.en ??= el.textContent ?? '';
    el.textContent = T(el.dataset.en);
  });
  // the names of the elements with no text of their own (the handles of the panels): their title and label
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach(el => {
    el.title = T(el.dataset.i18nTitle!);
    el.setAttribute('aria-label', el.title);
  });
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
