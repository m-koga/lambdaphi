// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Start-up: builds the page and opens the settings of the address ================= */
import { CHANGELOG } from './010-changelog.ts';
import { isLang, LANG } from './020-i18n.ts';
import { $ } from './400-dom.ts';
import { initSettings } from './422-settings-input.ts';
import { initMotion } from './435-animation.ts';
import { initTask } from './436-task-settings.ts';
import { initPoleDrag } from './445-pole-drag.ts';
import { update } from './440-update.ts';
import { initFiles, loadScenarioFromURL } from './450-files.ts';
import { initLanguage, setLang } from './460-language.ts';
import { listenForLinks } from './470-link-tab.ts';
import { initManual } from './480-manual.ts';
import { initLayout, showSide } from './490-panel-layout.ts';
import { initCards } from './424-settings-cards.ts';

$('ver').textContent = 'v' + CHANGELOG[0].v;
initLayout(update);
initCards(showSide);
initLanguage();
initSettings();
initTask(update);
initMotion();
initPoleDrag();
initFiles();
listenForLinks();
initManual();
const m = location.hash.match(/[#&]lang=([A-Za-z-]+)/),
  l = m && m[1].toLowerCase();
setLang(isLang(l) ? l : LANG);
loadScenarioFromURL();
let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(update, 100);
});
