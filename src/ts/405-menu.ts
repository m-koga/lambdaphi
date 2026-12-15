// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= A menu of the toolbar: a list opened under its button =================
   As dropdown() of SigmaOmega, shared by the menus File (450-files.ts), System setup (424-settings-cards.ts) and Plots
   to show (490-panel-layout.ts): the button opens and closes the list; a choice of an item (but in a list that stays
   open while several items are chosen, keepOpen), a click elsewhere or Escape closes it, with the focus back on the
   button; the arrow keys (and Home, End) move between its items. */
import { $ } from './400-dom.ts';

/** Makes the element `menu` (its button `btnId` and list `listId`) a menu whose items are items(); focus() is the item
 *  focused when it opens (the first by default); with keepOpen a choice leaves it open. Returns the function that
 *  opens or closes it */
export function dropdown(
  menuId: string,
  btnId: string,
  listId: string,
  items: () => HTMLElement[],
  focus: () => HTMLElement | undefined = () => undefined,
  keepOpen = false,
): (open: boolean) => void {
  const menu = $(menuId),
    btn = $(btnId),
    list = $(listId);
  const setOpen = (open: boolean) => {
    list.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) (focus() ?? items()[0])?.focus();
  };
  btn.addEventListener('click', () => setOpen(list.hidden === true));
  // an item chosen: the menu closes (the item does what it does), the focus back on the button
  list.addEventListener('click', e => {
    if (keepOpen || !items().some(it => it.contains(e.target as Node))) return;
    setOpen(false);
    btn.focus();
  });
  list.addEventListener('keydown', e => {
    const all = items(),
      at = all.indexOf(document.activeElement as HTMLElement),
      to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      all[(to + all.length) % all.length].focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      btn.focus();
    }
  });
  document.addEventListener('click', e => {
    if (!list.hidden && !menu.contains(e.target as Node)) setOpen(false);
  });
  return setOpen;
}
