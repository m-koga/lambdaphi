// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of the state equation: the matrices of the system and its sizes ================= */
import { $, esc } from './400-dom.ts';
import type { System } from './060-state.ts';
import { T } from './020-i18n.ts';
import { addView } from './411-panel-views.ts';
import { matHtml } from './413-view-html.ts';

/** Shows the matrices of the system and its sizes */
function drawSystem(sys: System) {
  $('sysInfo').innerHTML =
    `<div class="mats">${matHtml('A', sys.A)}${matHtml('B', sys.B)}${matHtml('C', sys.C)}${matHtml('D', sys.D)}</div>` +
    `<p class="dims">${esc(
      T('States ({n}): {states} · Inputs ({m}): {inputs} · Outputs ({p}): {outputs}', {
        n: sys.n,
        m: sys.m,
        p: sys.p,
        states: sys.states.join(', '),
        inputs: sys.inputs.join(', '),
        outputs: sys.outputs.join(', '),
      }),
    )}</p>`;
}
addView('sysPanel', { draw: r => (r ? drawSystem(r.sys) : void ($('sysInfo').innerHTML = '')) });
