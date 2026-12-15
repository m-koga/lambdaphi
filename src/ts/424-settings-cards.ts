// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menu "System setup": the sections of the settings, one shown at a time =================
   As in SigmaOmega: the menu lists the sections of the settings (CARD_NAMES: plant, controller, reference, disturbance,
   measurement noise, actuator saturation); only the one chosen (S.card, kept in links and files) is shown under the
   design task. The menu opens with its button, closes with a choice, a click elsewhere or Escape (the focus back on
   the button); the arrow keys move between its items. */
import { CARD_NAMES, type CardKey } from './059-kinds.ts';
import { S } from './060-state.ts';
import { setChoice } from './110-settings-changes.ts';
import { $, applyI18n } from './400-dom.ts';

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
}
/** Shows the section of the settings an element is in (as a part of the block diagram does) */
export function openCardOf(el: Element) {
  const c = el.closest<HTMLElement>('#settings .scard');
  if (c?.dataset.card) openCard(c.dataset.card);
}

// the menu opened or closed; the focus on the item checked when it opens
function setOpen(open: boolean) {
  $('sysMenuList').hidden = !open;
  $('sysMenuBtn').setAttribute('aria-expanded', String(open));
  if (open) (items().find(b => b.dataset.card === S.card) ?? items()[0])?.focus();
}
// the keys of the open menu: up and down move, Home and End go to the ends, Escape closes it
function onKeys(e: KeyboardEvent) {
  const all = items(),
    at = all.indexOf(document.activeElement as HTMLButtonElement),
    to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
  if (to !== undefined) {
    e.preventDefault();
    all[(to + all.length) % all.length].focus();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    setOpen(false);
    $('sysMenuBtn').focus();
  }
}

/** Builds the menu "System setup" from the sections (once, at start-up) and shows the section of S.card */
export function initCards() {
  const list = $('sysMenuList');
  for (const key of Object.keys(CARD_NAMES) as CardKey[]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitemradio');
    b.dataset.card = key;
    b.dataset.i18n = '';
    b.textContent = CARD_NAMES[key];
    b.addEventListener('click', () => {
      openCard(key);
      setOpen(false);
      $('sysMenuBtn').focus();
    });
    list.append(b);
  }
  applyI18n(list);
  $('sysMenuBtn').addEventListener('click', () => setOpen(list.hidden === true));
  list.addEventListener('keydown', onKeys);
  document.addEventListener('click', e => {
    if (!list.hidden && !$('sysMenu').contains(e.target as Node)) setOpen(false);
  });
  showCard();
}
