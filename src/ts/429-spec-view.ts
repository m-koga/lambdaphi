// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of the design specifications: each limit, the value, ✓ or ✗ =================
   The specifications set in the section Design specifications of the settings, checked on the results (109-specs.ts):
   a table of each limit, the value measured and ✓ or ✗, and whether all are met. The button opens that section. */
import { T } from './020-i18n.ts';
import { S } from './060-state.ts';
import { fmt } from './080-scenario.ts';
import type { Result } from './102-results.ts';
import { specChecks, specRegion, timeGuides } from './109-specs.ts';
import { $, esc } from './400-dom.ts';
import { openCardOf } from './424-settings-cards.ts';
import { drawDominant, initDominant } from './428-dominant-view.ts';
import { drawLocus, initLocus } from './427-locus-view.ts';
import { drawModes, initModes } from './423-mode-view.ts';
import { drawSweep, initSweep } from './421-sweep-view.ts';
import { fillSettings } from './422-settings-input.ts';
import { drawBode, initBode } from './415-bode-view.ts';
import type { PanelId } from './057-panels.ts';

/** The limits of the specifications drawn on the plots: on the time response (of a servo) and on the poles */
export const specLimits = (r: Result) => ({ guides: timeGuides(r, S), region: specRegion(S) });

// the panel of the design specifications (r: null when the settings have an error)
function drawSpecs(r: Result | null) {
  if (!r) {
    $('specInfo').innerHTML = `<p class="note">${esc(T('The settings have an error.'))}</p>`;
    return;
  }
  const checks = specChecks(r, S);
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
          `<tr><th>${esc(T(c.label))}</th><td>${c.at} ${fmt(c.limit)}</td><td>${Number.isFinite(c.value) ? fmt(c.value) : '—'}</td><td>${
            c.ok ? '<b class="ok">✓</b>' : '<b class="ng">✗</b>'
          }</td></tr>`,
      )
      .join('') +
    `</table><p class="spec-verdict ${all ? 'ok' : 'ng'}">${esc(all ? T('All the specifications are met.') : T('{n} of {m} specifications are not met.', { n: checks.filter(c => !c.ok).length, m: checks.length }))}</p>` +
    `<p class="note">${esc(r.measures ? T('The response: the output followed by the servo system (— : not settled by the end).') : T('The response: the step response from the input to the output of the panel Transfer function (— : not measured).'))}</p>`;
}

/** The drawings of the panels of the design from the results (null: the settings have an error): the design
 *  specifications, the dominant poles (428-dominant-view.ts), the pole locus (427-locus-view.ts), the modes
 *  (423-mode-view.ts), the parameter sweep (421-sweep-view.ts) and the frequency response (415-bode-view.ts) */
export const DESIGN_DRAW: Partial<Record<PanelId, (r: Result | null) => void>> = {
  specPanel: drawSpecs,
  dominantPanel: drawDominant,
  locusPanel: r => drawLocus(!!r),
  modePanel: drawModes,
  bodePanel: drawBode,
  sweepPanel: r => drawSweep(!!r, r?.sys.outputs, r?.sys.inputs),
};

/** Sets up the panels of the design: the button that opens the section Design specifications of the settings, the
 *  panels of the dominant poles (428-dominant-view.ts), of the pole locus (427-locus-view.ts), of the modes (423-mode-view.ts), of the sweep (421-sweep-view.ts) and of the frequency response (415-bode-view.ts); change: what to do
 *  after the settings change */
export function initSpecs(change: () => void) {
  initDominant(change);
  initLocus(change);
  initModes(change);
  initBode(change);
  initSweep(() => {
    fillSettings();
    change();
  }, change);
  $('specEdit').addEventListener('click', () => {
    const card = document.querySelector<HTMLElement>('.scard[data-card="spec"]');
    if (card) openCardOf(card);
  });
}
