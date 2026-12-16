// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The change log =================
   The version number at the top right of the header opens the change log (010-changelog.ts) in a dialog, newest
   first, in the language of the page (English when an entry has not the language). */
import { CHANGELOG } from './010-changelog.ts';
import { LANG } from './020-i18n.ts';
import { $, esc } from './400-dom.ts';

// the entries as HTML: the version and date, then its items
const logHtml = () =>
  CHANGELOG.map(
    e =>
      `<h3>v${esc(e.v)} <small>${esc(e.d)}</small></h3><ul>${(LANG === 'ja' ? e.ja : e.en)
        .map(t => `<li>${esc(t)}</li>`)
        .join('')}</ul>`,
  ).join('');

/** Writes the version into the header and makes it open the change log (once, at start-up) */
export function initChangeLog() {
  const dlg = $<HTMLDialogElement>('logDlg');
  $('ver').textContent = 'v' + CHANGELOG[0].v;
  $('ver').addEventListener('click', () => {
    $('logBody').innerHTML = logHtml();
    if (!dlg.open) dlg.showModal();
    $('logBody').scrollTop = 0;
  });
  $('closeLog').addEventListener('click', () => dlg.close());
}
