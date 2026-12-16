// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Links and files: the settings in the address of the page or in a JSON file ================= */
import { LANG, T } from './020-i18n.ts';
import { applyScenario, linkHash, scenarioInHash, scenarioOf } from './080-scenario.ts';
import { $, toast } from './400-dom.ts';
import { dropdown } from './405-menu.ts';
import { resetSettings } from './112-settings-actions.ts';
import { fillSettings } from './422-settings-input.ts';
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
function openScenario(d: unknown) {
  applyScenario(d);
  fillSettings();
  update();
}

// In the artifact viewer of claude.ai a page cannot download a file itself: the viewer's capability 'downloads'
// saves it, after asking the viewer (window.claude.use('downloads'); null: the viewer does not offer it). Elsewhere
// (a file on the disk, GitHub Pages) there is no window.claude, and the page downloads the file itself.
type Saver = { save: (r: { filename: string; data: string }) => Promise<unknown> };
type ClaudeApi = { use?: (name: string) => Promise<unknown> };
let saver: Promise<Saver | null> | null = null;
function viewerSaver(): Promise<Saver | null> | null {
  const api = (globalThis as { claude?: ClaudeApi }).claude;
  if (!api || typeof api.use !== 'function') return null;
  saver ??= api
    .use('downloads')
    .then(x => (x && typeof (x as Saver).save === 'function' ? (x as Saver) : null))
    .catch(() => null);
  return saver;
}
/** Saves a text as a file: through the viewer of claude.ai when the page is in one, else as a download */
async function saveText(filename: string, data: string) {
  const viewer = viewerSaver();
  if (viewer) {
    const s = await viewer;
    if (!s) {
      toast(T('Files cannot be saved here'));
      return;
    }
    try {
      await s.save({ filename, data });
    } catch (e) {
      // the viewer said no: nothing to report
      if ((e as { code?: string })?.code !== 'declined') toast(T('The file could not be saved'));
    }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Connects the buttons of the toolbar (once, at start-up) */
export function initFiles() {
  dropdown('fileMenu', 'fileMenuBtn', 'fileMenuList', () => [
    ...$('fileMenuList').querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ]);
  // ask the viewer for its capability at once, so that a click does not wait for it
  viewerSaver();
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
  $('saveFile').addEventListener('click', () => saveText('lambdaphi.json', JSON.stringify(scenarioOf(), null, 2)));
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
    resetSettings();
    fillSettings();
    update();
  });
}
