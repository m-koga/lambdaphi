// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menus of the panels: Plots to show, Analysis and design, View settings =================
   Plots to show and Analysis and design choose the panels shown (S.panels: kept in links and files; shown by
   426-shown-panels.ts), each item checked when its panel is shown; the panels of Analysis and design are those of
   ANALYSIS_NAMES (057-panels.ts), the others are in Plots to show. View settings holds Reset the layout (its action:
   490-panel-layout.ts). */
import { ANALYSIS_NAMES, ANALYSIS_PANELS, PANEL_IDS, PANEL_NAMES, type PanelId } from './057-panels.ts';
import { S } from './060-state.ts';
import { setPanel } from './110-settings-changes.ts';
import { $, applyI18n } from './400-dom.ts';
import { dropdown } from './405-menu.ts';

// a menu of panels to show (Plots to show, Analysis and design): an item checked for each panel shown; the list stays
// open while several are chosen
function panelMenu(
  redraw: () => void,
  menu: 'plotMenu' | 'analysisMenu',
  ids: PanelId[],
  names: Partial<Record<PanelId, string>>,
) {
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
    b.textContent = names[id] ?? id;
    b.addEventListener('click', () => {
      setPanel(id, !S.panels.includes(id));
      check();
      redraw();
    });
    list.append(b);
  }
  applyI18n(list);
  dropdown(menu, `${menu}Btn`, `${menu}List`, items, undefined, true);
  $(`${menu}Btn`).addEventListener('click', check);
  check();
}

/** Builds the menus Plots to show, Analysis and design and View settings (once, at start-up); redraw draws the views
 *  again after a panel is shown or hidden */
export function initPanelMenus(redraw: () => void) {
  panelMenu(
    redraw,
    'plotMenu',
    PANEL_IDS.filter(id => !ANALYSIS_PANELS.includes(id)),
    PANEL_NAMES,
  );
  panelMenu(redraw, 'analysisMenu', ANALYSIS_PANELS, ANALYSIS_NAMES);
  dropdown('viewMenu', 'viewMenuBtn', 'viewMenuList', () => [
    ...$('viewMenuList').querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ]);
}
