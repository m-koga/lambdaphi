// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Links and files: the settings in the address of the page or in a JSON file ================= */
import { LANG, T } from './020-i18n.ts';
import { applyScenario, linkHash, scenarioInHash, scenarioOf } from './080-scenario.ts';
import { resetSettings } from './112-settings-actions.ts';
import { $, toast } from './400-dom.ts';
import { dropdown } from './405-menu.ts';
import { fillSettings } from './422-settings-input.ts';
import { update } from './440-update.ts';
import { drawScenario, editScenario, initScenario } from './446-scenario-view.ts';
import { initExport, saveFile, viewerSaver } from './448-export.ts';

/** Opens the scenario of an address after '#' (#lang=…&s=…), if it holds one */
export function loadScenarioFromURL(hash: string = location.hash) {
  const d = scenarioInHash(hash);
  if (!d) return;
  try {
    applyScenario(d);
  } catch (e) {
    toast(T('This link cannot be opened'));
    return;
  }
  fillSettings();
  update();
  drawScenario();
}
/** Opens a scenario (an object read from a file) */
function openScenario(d: unknown) {
  applyScenario(d);
  fillSettings();
  update();
  drawScenario();
}

/** Connects the items of the menu File (once, at start-up): the exports of the results in 448-export.ts */
export function initFiles() {
  dropdown('fileMenu', 'fileMenuBtn', 'fileMenuList', () => [
    ...$('fileMenuList').querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ]);
  // ask the viewer for its capability at once, so that a click does not wait for it
  viewerSaver();
  initExport();
  initScenario();
  $('scenarioEdit').addEventListener('click', editScenario);
  $('copyLink').addEventListener('click', async () => {
    const url = location.href.replace(/#.*$/, '') + linkHash(LANG);
    try {
      history.replaceState(null, '', linkHash(LANG));
    } catch (e) {}
    try {
      await navigator.clipboard.writeText(url);
      toast(T('The link was copied'));
    } catch (e) {
      toast(T('The link is in the address bar'));
    }
  });
  $('saveFile').addEventListener('click', () => saveFile('lambdaphi.json', JSON.stringify(scenarioOf(), null, 2)));
  const fileInput = $<HTMLInputElement>('fileInput');
  $('openFile').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    fileInput.value = '';
    if (!f) return;
    try {
      openScenario(JSON.parse(await f.text()));
    } catch (e) {
      toast(T('This file cannot be opened'));
    }
  });
  $('reset').addEventListener('click', resetAll);
}
/** Sets every setting back to its first value (File › Reset to defaults, and the section Compare & reset) */
export function resetAll() {
  resetSettings();
  fillSettings();
  update();
  drawScenario();
}
