// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Saving files, and the export of the results =================
   saveFile saves a text or an image: through the viewer of claude.ai when the page is in one, else as a download.
   The items of the menu File under Export results save the time response and the poles as CSV and the matrices for
   MATLAB/Octave or Python (118-export.ts), from the settings run again; a button PNG on the plot under the pointer
   saves that plot as an image. */
import { T } from './020-i18n.ts';
import { PANELS, type PanelId } from './057-panels.ts';
import { S } from './060-state.ts';
import { runSettings } from './100-run.ts';
import { type Result, resultOf } from './102-results.ts';
import { type MatrixLanguage, matricesText, polesCSV, timeCSV } from './118-export.ts';
import { $, toast } from './400-dom.ts';

// In the artifact viewer of claude.ai a page cannot download a file itself: the viewer's capability 'downloads'
// saves it, after asking the viewer (window.claude.use('downloads'); null: the viewer does not offer it). Elsewhere
// (a file on the disk, GitHub Pages) there is no window.claude, and the page downloads the file itself.
type Saver = { save: (r: { filename: string; data: string | Blob }) => Promise<unknown> };
type ClaudeApi = { use?: (name: string) => Promise<unknown> };
let saver: Promise<Saver | null> | null = null;
/** The capability of the viewer that saves files (null: the page is not in the viewer); asked once */
export function viewerSaver(): Promise<Saver | null> | null {
  const api = (globalThis as { claude?: ClaudeApi }).claude;
  if (!api || typeof api.use !== 'function') return null;
  saver ??= api
    .use('downloads')
    .then(x => (x && typeof (x as Saver).save === 'function' ? (x as Saver) : null))
    .catch(() => null);
  return saver;
}
/** Saves a text or an image as a file: through the viewer of claude.ai when the page is in one, else as a download */
export async function saveFile(filename: string, data: string | Blob, mime = 'application/json') {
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
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// the results of the settings now (null, with a message, when they have an error)
function results(): Result | null {
  const r = resultOf(runSettings(S), S);
  if (!r) toast(T('The settings have an error: nothing to export.'));
  return r;
}
// the files of the menu: their names and texts
const EXPORTS: Record<string, () => [string, string, string] | null> = {
  time: () => {
    const r = results();
    return r && ['lambdaphi_time_response.csv', timeCSV(r), 'text/csv'];
  },
  poles: () => {
    const r = results();
    return r && ['lambdaphi_poles.csv', polesCSV(r, T), 'text/csv'];
  },
  matlab: () => matrices('matlab'),
  python: () => matrices('python'),
};
function matrices(lang: MatrixLanguage): [string, string, string] | null {
  const r = results();
  return (
    r && [lang === 'matlab' ? 'lambdaphi_matrices.m' : 'lambdaphi_matrices.py', matricesText(r, S, lang), 'text/plain']
  );
}

// the plot under the pointer, whose image the button PNG saves
let target: HTMLCanvasElement | null = null;
// the name of the image of a plot: its panel's heading in English (time_response.png)
function imageName(c: HTMLCanvasElement): string {
  const id = c.closest('section.card')?.id as PanelId | undefined,
    name = id && id in PANELS ? PANELS[id].name : 'plot';
  return `lambdaphi_${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')}.png`;
}
/** The image of a plot on a white background, at the pixels of the canvas */
async function plotImage(c: HTMLCanvasElement): Promise<Blob | null> {
  const out = document.createElement('canvas');
  out.width = c.width;
  out.height = c.height;
  const g = out.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, out.width, out.height);
  g.drawImage(c, 0, 0);
  return new Promise(res => out.toBlob(b => res(b), 'image/png'));
}
// the button PNG at the top right of the plot under the pointer
function placeButton(e: PointerEvent) {
  const btn = $('pngButton'),
    el = e.target as HTMLElement;
  if (el === btn) return;
  const c = el.closest?.('canvas.plot') as HTMLCanvasElement | null;
  if (!c || !c.offsetWidth) {
    btn.hidden = true;
    target = null;
    return;
  }
  target = c;
  const r = c.getBoundingClientRect();
  btn.hidden = false;
  btn.style.left = `${r.right - btn.offsetWidth - 4}px`;
  btn.style.top = `${r.top + 4}px`;
}

/** Connects the items Export results of the menu File and the button PNG of the plots (once, at start-up) */
export function initExport() {
  for (const b of document.querySelectorAll<HTMLElement>('[data-export]'))
    b.addEventListener('click', () => {
      const f = EXPORTS[b.dataset.export ?? '']?.();
      if (f) void saveFile(...f);
    });
  document.addEventListener('pointermove', placeButton);
  window.addEventListener('scroll', () => ($('pngButton').hidden = true), true);
  $('pngButton').addEventListener('click', async () => {
    if (!target) return;
    const blob = await plotImage(target);
    if (blob) await saveFile(imageName(target), blob, 'image/png');
  });
}
