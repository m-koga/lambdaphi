// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Links and files: the settings in the address of the page or in a JSON file ================= */
import { LANG, T } from './020-i18n.ts';
import { defaultSettings, S } from './060-state.ts';
import { applyScenario, linkHash, scenarioInHash, scenarioOf } from './080-scenario.ts';
import { $, toast } from './400-dom.ts';
import { fillSettings } from './420-settings.ts';
import { update } from './440-update.ts';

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
}
/** Opens a scenario (an object read from a file) */
export function openScenario(d: unknown) {
  applyScenario(d);
  fillSettings();
  update();
}

/** Connects the buttons of the toolbar (once, at start-up) */
export function initFiles() {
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
  $('saveFile').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(scenarioOf(), null, 2)], { type: 'application/json' }));
    a.download = 'lambdaphi.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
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
  $('reset').addEventListener('click', () => {
    Object.assign(S, defaultSettings());
    fillSettings();
    update();
  });
}
