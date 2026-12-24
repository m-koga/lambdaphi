// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Renders an old and a new build with the same settings and compares them exactly: every canvas (as an image) and the
// HTML of every panel. A change that should not alter what is drawn or computed (a refactoring, a change of the
// tests or of the documents) is checked with it:
//   cp index.html /tmp/index.before.html     (before the change)
//   npm run build && npm run pixcmp -- /tmp/index.before.html [<new index.html>]   (the new one: ./index.html)
// The cases are every example model, and the controls, observers, servo systems, digital control, tasks and exercises
// on one; add a case to CASES for a new kind of setting. Uses CHROME_PATH, /usr/bin/google-chrome or Playwright's own
// Chromium (scripts/browser.ts). It ends with the exit code 1 if anything differs.
import path from 'node:path';
import type { Page } from '@playwright/test';
import { launchBrowser } from './browser.ts';

const root = path.resolve(import.meta.dirname, '..');
const [oldArg, newArg] = process.argv.slice(2);
if (!oldArg) {
  console.error('usage: npm run pixcmp -- <old index.html> [<new index.html>]');
  process.exit(2);
}
const oldHtml = path.resolve(oldArg),
  newHtml = path.resolve(newArg ?? path.join(root, 'index.html'));

/** A case: a model (setModel) and settings put over its own (Object.assign on S, objects merged one level down) */
interface Case {
  name: string;
  model?: string;
  s?: Record<string, unknown>;
}
const CASES: Case[] = [
  // every example model as it opens, and the two ways to write a system
  ...['dcmotor', 'msd', 'pendulum', 'fourtank', 'custom', 'tf'].map(model => ({ name: model, model })),
  { name: 'pole placement', s: { control: 'statefb', gainBy: 'poles', poles: '-4, -5' } },
  { name: 'gain written, saturation', s: { control: 'statefb', gainBy: 'gain', K: '2 1', sat: { on: true, max: 1 } } },
  { name: 'LQR', s: { control: 'statefb', gainBy: 'lqr', Q: '10 1', R: '1' } },
  { name: 'servo: precompensation', s: { control: 'precomp', poles: '-3, -4' } },
  {
    name: 'servo: integrator, disturbance',
    s: { control: 'integral', poles: '-3, -4, -5', dist: { kind: 'step', amp: 0.5, t0: 2 } },
  },
  {
    name: 'full-order observer, noise',
    s: { control: 'statefb', poles: '-4, -5', observer: 'full', obsPoles: '-10, -12', noise: 0.01 },
  },
  { name: 'reduced-order observer', s: { control: 'statefb', poles: '-4, -5', observer: 'reduced', obsPoles: '-10' } },
  {
    name: 'digital: continuous design',
    s: { control: 'statefb', poles: '-4, -5', sample: { on: true, T: 0.1, design: 'continuous' } },
  },
  {
    name: 'digital: discrete design, delay',
    s: { control: 'statefb', poles: '0.5, 0.6', sample: { on: true, T: 0.1, design: 'discrete', delay: true } },
  },
  {
    name: 'pendulum: state feedback, compare',
    model: 'pendulum',
    s: { control: 'statefb', poles: '-2, -3, -4, -5', compare: true },
  },
  { name: 'four tanks: weights', model: 'fourtank', s: { control: 'statefb', placeBy: 'weights', weights: '1 1' } },
  { name: 'mismatch', s: { control: 'statefb', poles: '-4, -5', mismatch: true } },
  ...['servo', 'observer', 'pendulum', 'digital'].map(kind => ({ name: `task ${kind}`, s: { task: { kind, n: 3 } } })),
  ...['eig', 'place', 'lqr', 'c2d'].map(kind => ({ name: `exercise ${kind}`, s: { quiz: { kind, n: 5 } } })),
];

const browser = await launchBrowser();

/** What the page shows in a case: its canvases (by id) and the HTML of its panels and settings */
async function render(file: string, c: Case) {
  const page: Page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  // the web fonts cannot load from the disk: left out, as in the browser tests
  await page.route(/^https?:/, r => r.abort());
  await page.goto('file://' + file);
  await page.waitForFunction(() => (globalThis as unknown as { lastResult: unknown }).lastResult !== null);
  await page.evaluate((c: Case) => {
    // names of the page's script (scripts/build.ts puts every exported name on globalThis)
    const g = globalThis as unknown as {
      S: Record<string, unknown> & { panels: string[] };
      PANEL_IDS: string[];
      setModel: (k: string) => boolean;
      update: () => void;
    };
    if (c.model) g.setModel(c.model);
    for (const [k, v] of Object.entries(c.s ?? {}))
      g.S[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...(g.S[k] as object), ...v } : v;
    g.S.panels = [...g.PANEL_IDS];
    g.update();
  }, c);
  // the parts drawn after the results (MathJax, the views of the panels)
  await page.waitForTimeout(400);
  const out = await page.evaluate(() => ({
    canvases: [...document.querySelectorAll('canvas')].map(cv => [
      cv.id || cv.closest('[id]')?.id || '',
      cv.toDataURL(),
    ]),
    // the HTML of each panel and of the settings (each a section.card) (MathJax numbers its glyphs in the order typeset: left out)
    text: [...document.querySelectorAll('section.card')].map(e => [
      e.id,
      e.innerHTML.replace(/MJX-\d+-/g, 'MJX-').replace(/ ctxtmenu_counter="\d+"/g, ''),
    ]),
  }));
  await page.close();
  return out;
}

// the first difference of two texts, from a little before it
function firstDiff(a: string, b: string) {
  let k = 0;
  while (k < a.length && a[k] === b[k]) k++;
  const from = Math.max(0, k - 80);
  return `at ${k}\n  old: ${a.slice(from, from + 240)}\n  new: ${b.slice(from, from + 240)}`;
}

let bad = 0;
for (const c of CASES) {
  const [a, b] = [await render(oldHtml, c), await render(newHtml, c)];
  // matched by id and order (a canvas or a panel only in the new page is not compared)
  const pair = (xs: string[][], ys: string[][]) => {
    const seen = new Map<string, number>(),
      key = (id: string) => `${id}#${(seen.set(id, (seen.get(id) ?? 0) + 1), seen.get(id))}`,
      ny = new Map<string, string>();
    for (const [id, v] of ys) ny.set(key(id), v);
    seen.clear();
    return xs.map(([id, v]) => [key(id), v, ny.get(key(id))] as const);
  };
  for (const [id, v, w] of pair(a.canvases, b.canvases))
    if (w !== undefined && v !== w) (bad++, console.log(`DIFF ${c.name}: canvas ${id}`));
  for (const [id, v, w] of pair(a.text, b.text))
    if (w !== undefined && v !== w) (bad++, console.log(`DIFF ${c.name}: ${id} ${firstDiff(v, w)}`));
  console.log(`${c.name}: ${a.canvases.length} canvases and ${a.text.length} parts compared`);
}
await browser.close();
console.log(bad ? `${bad} differences` : 'identical');
process.exit(bad ? 1 : 0);
