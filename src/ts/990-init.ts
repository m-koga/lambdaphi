// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Start-up: builds the page and opens the settings of the address ================= */
import { initViews } from './411-panel-views.ts';
import { fillSettings, initSettings } from './422-settings-input.ts';
import { onExercise } from './436-task-settings.ts';
import { update } from './440-update.ts';
import { initFiles, loadScenarioFromURL } from './450-files.ts';
import { initCompare } from './452-compare.ts';
import { initLanguage, startLanguage } from './460-language.ts';
import { listenForLinks } from './470-link-tab.ts';
import { initManual } from './480-manual.ts';
import { initChangeLog } from './482-change-log.ts';
import { initLayout, placeExercise } from './490-panel-layout.ts';
import { initPanelMenus } from './492-panel-menus.ts';
import { initPanelWindows } from './494-panel-windows.ts';

initChangeLog();
initLayout(update);
onExercise(placeExercise);
initPanelMenus(update);
initPanelWindows(update);
initLanguage();
initSettings();
// the views of the panels and the other set-ups that registered (411-panel-views.ts): the menu Exercises, the
// animation, dragging the poles, the inputs of the panels
initViews({
  change: update,
  apply: () => {
    fillSettings();
    update();
  },
});
initFiles();
initCompare();
listenForLinks();
initManual();
startLanguage();
loadScenarioFromURL();
let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(update, 100);
});
