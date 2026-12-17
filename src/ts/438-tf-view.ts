// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of the transfer function =================
   Only the transfer function: from the input to the output chosen (its poles, zeros and gains are in the panel Poles
   and zeros, 418-poles-view.ts), and the matrix G(s) of several inputs and outputs. */
import { $ } from './400-dom.ts';
import { type Settings, type System } from './060-state.ts';
import { addView } from './411-panel-views.ts';
import { chosenTf, fracHtml, tfMatrixHtml } from './413-view-html.ts';

/** The panel Transfer function: the transfer function chosen, and the matrix G(s) of a system of several inputs or
 *  outputs (their poles, zeros and gains are in the panel Poles and zeros) */
function drawTf(sys: System, st: Settings) {
  const { g, name } = chosenTf(sys, st);
  $('tfInfo').innerHTML =
    `<div class="tf">${fracHtml(g.num, g.den, 's', name)}</div>` + (sys.m * sys.p > 1 ? tfMatrixHtml(sys).table : '');
}
addView('tfPanel', {
  draw: (r, _run, st) => {
    $('tfPanel').hidden = !r;
    if (r) drawTf(r.sys, st);
  },
});
