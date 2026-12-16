// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Saving files, and the export of the results =================
   saveFile saves a text or an image: through the viewer of claude.ai when the page is in one, else as a download.
   The items of the menu File under Export results save the time response and the poles as CSV and the matrices for
   MATLAB/Octave or Python (118-export.ts), from the settings run again. The buttons at the top right of the plot
   under the pointer zoom it in and out, show it whole (412-plot-zoom.ts: the wheel, drag and double-click) and save
   it as an image. */
import { T } from './020-i18n.ts';
import { PANELS, type PanelId } from './057-panels.ts';
import { S } from './060-state.ts';
import { runSettings } from './100-run.ts';
import { type Result, resultOf } from './102-results.ts';
import { type MatrixLanguage, matricesText, polesCSV, timeCSV } from './118-export.ts';
import { $, eachDocument, toast } from './400-dom.ts';
import { fitPlot, zoomed, zoomPlot } from './410-plot.ts';
import { initPlotZoom, plotAt } from './412-plot-zoom.ts';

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
/** An item of Export results: its label in the menu and the file it makes (its name, text and type; null: nothing,
 *  the settings having an error). A new export is an entry here (its text made in 118-export.ts). */
interface Export {
  label: string;
  file: () => [string, string, string] | null;
}
// T: the items of Export results in the menu File, in their order
const EXPORTS: Record<string, Export> = {
  time: {
    label: 'Time response (CSV)',
    file: () => {
      const r = results();
      return r && ['lambdaphi_time_response.csv', timeCSV(r), 'text/csv'];
    },
  },
  poles: {
    label: 'Eigenvalues and poles (CSV)',
    file: () => {
      const r = results();
      return r && ['lambdaphi_poles.csv', polesCSV(r, T), 'text/csv'];
    },
  },
  matlab: { label: 'Matrices (MATLAB/Octave)', file: () => matrices('matlab') },
  python: { label: 'Matrices (Python/NumPy)', file: () => matrices('python') },
};
function matrices(lang: MatrixLanguage): [string, string, string] | null {
  const r = results();
  return (
    r && [lang === 'matlab' ? 'lambdaphi_matrices.m' : 'lambdaphi_matrices.py', matricesText(r, S, lang), 'text/plain']
  );
}

// the plot under the pointer, that the buttons of the plots act on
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
// the buttons at the top right of the plot under the pointer (kept while the pointer is on them)
function placeTools(e: PointerEvent) {
  const tools = toolsOf(e.target);
  if (tools.contains(e.target as Node)) return;
  const c = plotAt(e);
  if (!c || !c.offsetWidth) {
    tools.hidden = true;
    target = null;
    return;
  }
  target = c;
  const r = c.getBoundingClientRect();
  // the button of the whole plot stands out while the plot is zoomed
  tools.querySelector('[data-z="fit"]')?.classList.toggle('on', zoomed(c));
  tools.hidden = false;
  tools.style.left = `${r.right - tools.offsetWidth - 4}px`;
  tools.style.top = `${r.top + 4}px`;
}
// what a button of the plot does
async function plotTool(z: string, c: HTMLCanvasElement) {
  const mid = () => [c.clientWidth / 2, c.clientHeight / 2] as const;
  if (z === 'in') zoomPlot(c, 1.5, ...mid());
  else if (z === 'out') zoomPlot(c, 1 / 1.5, ...mid());
  else if (z === 'fit') fitPlot(c);
  else {
    const blob = await plotImage(c);
    if (blob) await saveFile(imageName(c), blob, 'image/png');
  }
  toolsOf(c).querySelector('[data-z="fit"]')?.classList.toggle('on', zoomed(c));
}
// the buttons of the plots in the document of an element (the page, or a separate window with a panel: a copy there)
const toolsOf = (n: EventTarget | null) =>
  (n as Node | null)?.ownerDocument?.getElementById('plotTools') ?? $('plotTools');
// the buttons of the plots in a document: placed as the pointer moves, hidden when it scrolls
function toolsIn(d: Document) {
  if (!d.getElementById('plotTools')) d.body.append($('plotTools').cloneNode(true));
  const tools = toolsOf(d.body);
  d.addEventListener('pointermove', placeTools);
  d.defaultView?.addEventListener('scroll', () => (tools.hidden = true), true);
  for (const b of tools.querySelectorAll<HTMLElement>('button[data-z]'))
    b.addEventListener('click', () => {
      if (target) void plotTool(b.dataset.z ?? '', target);
    });
}

/** Connects the items Export results of the menu File, the zoom and the buttons of the plots (once, at start-up) */
export function initExport() {
  // the items of Export results, after its heading in the menu File
  const items = Object.entries(EXPORTS).map(([key, x]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.dataset.export = key;
    b.dataset.i18n = '';
    b.dataset.en = x.label;
    b.textContent = T(x.label);
    b.addEventListener('click', () => {
      const f = x.file();
      if (f) void saveFile(...f);
    });
    return b;
  });
  $('exportHead').after(...items);
  initPlotZoom();
  eachDocument(toolsIn);
}
