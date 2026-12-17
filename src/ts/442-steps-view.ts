// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of the calculation steps: how a result is found by hand, step by step =================
   The calculation chosen (127-calc-steps.ts) for the system of the settings: each step a sentence and its formula,
   typeset in TeX when MathJax has loaded. The choice is kept while the page is open; a calculation the settings do
   not allow (pole placement without its poles) falls back to the characteristic polynomial. */
import { T } from './020-i18n.ts';
import type { InputError } from './040-parser.ts';
import type { Settings } from './060-state.ts';
import type { Result } from './102-results.ts';
import { CALC_NAMES, type CalcKind, calcKinds, calcSteps } from './127-calc-steps.ts';
import { $, esc } from './400-dom.ts';
import { texSpan } from './407-tex.ts';
import { addView } from './411-panel-views.ts';
import { errorHtml } from './413-view-html.ts';

// the calculation chosen in the panel
let chosen: CalcKind = 'charpoly';

// the names U_c and U_o of the sentences with their subscripts
const sub = (html: string) => html.replace(/\bU_([co])\b/g, 'U<sub>$1</sub>');

/** Shows the steps of the calculation chosen (nothing when the settings have an error) */
function drawSteps(r: Result | null, st: Settings) {
  const sel = $<HTMLSelectElement>('stepsKind'),
    body = $('stepsBody');
  if (!r) {
    body.innerHTML = '';
    return;
  }
  const kinds = calcKinds(r.sys, st),
    kind = kinds.includes(chosen) ? chosen : 'charpoly';
  sel.innerHTML = kinds.map(k => `<option value="${k}">${esc(T(CALC_NAMES[k]))}</option>`).join('');
  sel.value = kind;
  let html: string;
  try {
    html = `<ol class="calc-steps">${calcSteps(kind, r.sys, st)
      .map(
        s =>
          `<li><p>${sub(esc(T(s.t, s.v)))}</p>${s.eq ? `<div class="calc-eq">${texSpan(s.eq.tex, s.eq.html)}</div>` : ''}</li>`,
      )
      .join('')}</ol>`;
  } catch (e) {
    html = errorHtml(e as InputError);
  }
  body.innerHTML = html;
}

addView('stepsPanel', {
  draw: (r, _run, st) => drawSteps(r, st),
  init: ({ change }) =>
    $('stepsKind').addEventListener('change', () => {
      chosen = $<HTMLSelectElement>('stepsKind').value as CalcKind;
      change();
    }),
});
