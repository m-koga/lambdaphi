// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menus of the panels: Plots to show, Analysis and design, View settings =================
   Plots to show and Analysis and design choose the panels shown (S.panels: kept in links and files; shown by
   426-shown-panels.ts), each item checked when its panel is shown; the panels of Analysis and design are those with an
   item there in PANELS (057-panels.ts), the others are in Plots to show. View settings holds Reset the layout and the presets
   (their actions: 490-panel-layout.ts). Each panel has a button × that hides it. */
import { ANALYSIS_PANELS, menuName, PANEL_IDS, type PanelId } from './057-panels.ts';
import { S } from './060-state.ts';
import { setPanel } from './112-settings-actions.ts';
import { $, applyI18n } from './400-dom.ts';
import { dropdown } from './405-menu.ts';
import { viewsOnPhone } from './489-phone-bar.ts';

// a menu of panels to show (Plots to show, Analysis and design): an item checked for each panel shown; the list stays
// open while several are chosen
function panelMenu(redraw: () => void, menu: 'plotMenu' | 'analysisMenu', ids: PanelId[]) {
  const list = $(`${menu}List`),
    items = () => [...list.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')],
    check = () =>
      items().forEach(b => b.setAttribute('aria-checked', String(S.panels.includes(b.dataset.panel as PanelId))));
  for (const id of ids) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitemcheckbox');
    b.dataset.panel = id;
    b.dataset.i18n = '';
    b.textContent = menuName(id);
    b.addEventListener('click', () => {
      const on = !S.panels.includes(id);
      setPanel(id, on);
      check();
      redraw();
      // on a smartphone the views shown, with the panel chosen
      if (on) viewsOnPhone();
    });
    list.append(b);
  }
  applyI18n(list);
  dropdown(menu, `${menu}Btn`, `${menu}List`, items, undefined, true);
  $(`${menu}Btn`).addEventListener('click', check);
  check();
}

// T: the name of the button × of a panel
const CLOSE = { title: 'Hide this panel' };
// the button × at the top right of each panel: the panel hidden (shown again from its menu)
function closeButtons(redraw: () => void) {
  for (const id of PANEL_IDS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pclose';
    b.dataset.close = id;
    b.dataset.i18nTitle = CLOSE.title;
    b.textContent = '×';
    b.addEventListener('click', () => {
      setPanel(id, false);
      redraw();
    });
    $(id).append(b);
    applyI18n($(id));
  }
}

/** Builds the menus Plots to show, Analysis and design and View settings and the buttons × of the panels (once, at
 *  start-up); redraw draws the views again after a panel is shown or hidden */
export function initPanelMenus(redraw: () => void) {
  panelMenu(
    redraw,
    'plotMenu',
    PANEL_IDS.filter(id => !ANALYSIS_PANELS.includes(id)),
  );
  panelMenu(redraw, 'analysisMenu', ANALYSIS_PANELS);
  closeButtons(redraw);
  dropdown('viewMenu', 'viewMenuBtn', 'viewMenuList', () => [
    ...$('viewMenuList').querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ]);
}
