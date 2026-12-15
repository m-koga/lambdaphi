// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= What the settings choose to show: the section of the settings and the panels =================
   The section of S.card (424-settings-cards.ts), and the panels of S.panels (the menu Plots to show): the others have
   the class off (not shown, whatever the settings use); a panel shown appears when the settings use it. Called by
   update() (440-update.ts), so that a link, a file or a reset shows its section and panels. */
import { PANEL_IDS } from './057-panels.ts';
import { S } from './060-state.ts';
import { $ } from './400-dom.ts';
import { showCard } from './424-settings-cards.ts';

/** Shows the section of the settings and the panels the settings choose, and hides the others */
export function showChosen() {
  showCard();
  for (const id of PANEL_IDS) $(id).classList.toggle('off', !S.panels.includes(id));
}
