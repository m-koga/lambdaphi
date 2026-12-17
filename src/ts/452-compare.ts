// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The section Compare & reset (as in SigmaOmega) =================
   Opened from the menu File: holds the time response of the moment with a label (at most four, drawn in grey under
   the current one by 430-time-view.ts, kept in 070-response.ts), lists the held responses with their colours and labels,
   clears them, and sets the settings back to their first values. */
import { T } from './020-i18n.ts';
import { S } from './060-state.ts';
import { clearHeld, heldColor, heldResponses, holdResponse, MAX_HELD, setHeldLabel } from './070-response.ts';
import { runSettings } from './100-run.ts';
import { resultOf } from './102-results.ts';
import { $ } from './400-dom.ts';
import { openCardOf } from './424-settings-cards.ts';
import { update } from './440-update.ts';
import { resetAll } from './450-files.ts';

const input = (id: string) => $<HTMLInputElement>(id);

/** The number of held responses, and a field for the label of each, its colour beside it */
function drawHeld() {
  const held = heldResponses(),
    n = held.length;
  $('heldInfo').textContent = n
    ? T('Holding {n} (grey lines in the time response)', { n })
    : T('Held responses are drawn as grey lines under the current time response (up to 4).');
  $('heldList').replaceChildren(
    ...held.map((h, i) => {
      const row = document.createElement('label'),
        sw = document.createElement('span'),
        inp = document.createElement('input');
      row.className = 'held-row';
      sw.className = 'held-sw';
      sw.style.background = heldColor(i);
      inp.type = 'text';
      inp.value = h.label;
      inp.placeholder = T('Held {n}', { n: i + 1 });
      inp.setAttribute('aria-label', T('Label of held response {n}', { n: i + 1 }));
      inp.addEventListener('change', () => {
        setHeldLabel(i, inp.value.trim());
        update();
      });
      row.append(sw, inp);
      return row;
    }),
  );
  input('holdLabel').placeholder = T('Held {n}', { n: Math.min(n + 1, MAX_HELD) });
  $<HTMLButtonElement>('clearHold').disabled = !n;
}

/** Connects the section and its item of the menu File (once, at start-up) */
export function initCompare() {
  $('compareEdit').addEventListener('click', () => {
    openCardOf(input('holdLabel'));
    setTimeout(() => input('holdLabel').focus(), 0);
  });
  $('hold').addEventListener('click', () => {
    // the response of the settings now (none when they have an error)
    const r = resultOf(runSettings(S), S);
    if (!r) return;
    holdResponse(r.response, r.sys, input('holdLabel').value.trim());
    input('holdLabel').value = '';
    drawHeld();
    update();
  });
  $('clearHold').addEventListener('click', () => {
    clearHeld();
    drawHeld();
    update();
  });
  $('resetAll').addEventListener('click', resetAll);
  drawHeld();
}
