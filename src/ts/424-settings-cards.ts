// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menu "System setup": the sections of the settings, one shown at a time =================
   As in SigmaOmega: the menu lists the sections of the settings (CARD_NAMES: plant, controller, reference, disturbance,
   measurement noise, actuator saturation, design specifications; the name and task of the scenario and Compare &
   reset are in the menu File); only the one chosen (S.card, kept in links and files) is shown under the
   design task (the menu itself: 405-menu.ts). */
import { CARD_NAMES, type CardKey } from './059-kinds.ts';
import { S } from './060-state.ts';
import { setChoice } from './110-settings-changes.ts';
import { $, applyI18n } from './400-dom.ts';
import { dropdown } from './405-menu.ts';

// what to do when a section is chosen: the settings panel shown when it is folded (490-panel-layout.ts)
let reveal = () => {};
const cards = () => [...document.querySelectorAll<HTMLElement>('#settings .scard')],
  items = () => [...$('sysMenuList').querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')];

/** Shows the section of the settings chosen in S.card (and checks it in the menu) */
export function showCard() {
  for (const c of cards()) c.hidden = c.dataset.card !== S.card;
  for (const b of items()) b.setAttribute('aria-checked', String(b.dataset.card === S.card));
}
/** Shows the section `key` of the settings */
function openCard(key: string) {
  if (setChoice('card', key)) showCard();
  reveal();
}
/** Shows the section of the settings an element is in (as a part of the block diagram does; a section in a separate
 *  window: its note in the settings panel, 494-panel-windows.ts) */
export function openCardOf(el: Element) {
  const c = el.closest<HTMLElement>('.scard');
  if (c?.dataset.card) openCard(c.dataset.card);
}

/** Builds the menu "System setup" from the sections (once, at start-up) and shows the section of S.card; show: what
 *  shows the settings panel when it is folded */
export function initCards(show: () => void) {
  reveal = show;
  const list = $('sysMenuList');
  // the name and task of the scenario, and Compare & reset, are opened from the menu File, not from this menu
  for (const key of (Object.keys(CARD_NAMES) as CardKey[]).filter(k => k !== 'scenario' && k !== 'compare')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitemradio');
    b.dataset.card = key;
    b.dataset.i18n = '';
    b.textContent = CARD_NAMES[key];
    b.addEventListener('click', () => openCard(key));
    list.append(b);
  }
  applyI18n(list);
  dropdown('sysMenu', 'sysMenuBtn', 'sysMenuList', items, () => items().find(b => b.dataset.card === S.card));
  showCard();
}
