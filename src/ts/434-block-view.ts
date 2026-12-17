// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of the block diagram =================
   The block diagram of the whole system (120-block-diagram.ts), drawn again when its parts or the language change.
   A click on a part (or Enter on it) goes to the input of the settings it is set by. */
import { LANG } from './020-i18n.ts';
import type { Settings } from './060-state.ts';
import { diagramOf, partsOf } from './120-block-diagram.ts';
import { $ } from './400-dom.ts';
import { addView } from './411-panel-views.ts';
import { openCardOf } from './424-settings-cards.ts';

let key = '';
// the input of the settings a part names: shown in the middle of the screen, with the focus
function goTo(target: EventTarget | null) {
  const id = target instanceof Element ? target.getAttribute('data-go') : null,
    el = id ? document.getElementById(id) : null;
  if (!el) return;
  // in a section of the settings not shown: that section first
  openCardOf(el);
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.focus({ preventScroll: true });
}

// the block diagram of the settings (drawn again only when its parts or the language changed)
function drawBlock(st: Settings) {
  const box = $('blockBox'),
    p = partsOf(st),
    k = JSON.stringify(p) + LANG;
  if (k === key) return;
  key = k;
  const d = diagramOf(p);
  box.innerHTML = d.svg;
  // the same scale whatever the parts: a shorter diagram takes less of the width
  box.style.setProperty('--dgw', `${d.w}px`);
  box.onclick = e => goTo(e.target);
  box.onkeydown = e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    goTo(e.target);
  };
}

// the block diagram is drawn whatever the errors of the settings: it shows the parts they use
addView('blockPanel', { draw: (_r, _run, st) => drawBlock(st) });
