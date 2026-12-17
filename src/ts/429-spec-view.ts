// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of the design specifications: each limit, the value, ✓ or ✗ =================
   The specifications set in the section Design specifications of the settings, checked on the results (109-specs.ts):
   a table of each limit, the value measured and ✓ or ✗, and whether all are met. The button opens that section. */
import { T } from './020-i18n.ts';
import { fmt, fmtValue } from './045-format.ts';
import type { Settings } from './060-state.ts';
import type { Result } from './102-results.ts';
import { specChecks } from './109-specs.ts';
import { $, esc } from './400-dom.ts';
import { addView } from './411-panel-views.ts';
import type { Run } from './100-run.ts';
import { openCardOf } from './424-settings-cards.ts';

// the panel of the design specifications (r: null when the settings have an error)
function drawSpecs(r: Result | null, _run: Run, st: Settings) {
  if (!r) {
    $('specInfo').innerHTML = `<p class="note">${esc(T('The settings have an error.'))}</p>`;
    return;
  }
  const checks = specChecks(r, st);
  if (!checks.length) {
    $('specInfo').innerHTML =
      `<p class="note">${esc(T('No specification is set: set them in System setup › Design specifications.'))}</p>`;
    return;
  }
  const all = checks.every(c => c.ok);
  $('specInfo').innerHTML =
    `<table class="facts spec"><tr><th></th><th>${esc(T('Specification'))}</th><th>${esc(T('Value'))}</th><th></th></tr>` +
    checks
      .map(
        c =>
          `<tr><th>${esc(T(c.label))}</th><td>${c.at} ${fmt(c.limit)}</td><td>${fmtValue(c.value)}</td><td>${
            c.ok ? '<b class="ok">✓</b>' : '<b class="ng">✗</b>'
          }</td></tr>`,
      )
      .join('') +
    `</table><p class="spec-verdict ${all ? 'ok' : 'ng'}">${esc(all ? T('All the specifications are met.') : T('{n} of {m} specifications are not met.', { n: checks.filter(c => !c.ok).length, m: checks.length }))}</p>` +
    `<p class="note">${esc(r.measures ? T('The response: the output followed by the servo system (— : not settled by the end).') : T('The response: the step response from the input to the output of the panel Transfer function (— : not measured).'))}</p>`;
}

// the button that opens the section Design specifications of the settings
function initSpecs() {
  $('specEdit').addEventListener('click', () => {
    const card = document.querySelector<HTMLElement>('.scard[data-card="spec"]');
    if (card) openCardOf(card);
  });
}

addView('specPanel', { draw: drawSpecs, init: initSpecs });
