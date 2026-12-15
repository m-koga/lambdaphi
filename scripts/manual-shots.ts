// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The screenshots of the user manual, docs/manual/img/<name>.<lang>.png: each opens the page in the language, puts a
// state into the settings and takes the part of the page named (npm run manual -- --shots; needs index.html built).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { MANUAL_DIR, MANUAL_LANGS } from './manual-paths.ts';

const PAGE = 'file://' + path.join(import.meta.dirname, '..', 'index.html');

/** The shots: the settings (a part of a scenario) and the element taken (none: the top of the page) */
export const MANUAL_SHOTS: { name: string; state: Record<string, unknown>; target?: string }[] = [
  {
    name: 'overview',
    state: {
      model: 'pendulum',
      x0: '[0; 0.1; 0; 0]',
      input: 'none',
      compare: true,
      tEnd: 1.5,
      plot: { x: false, y: true, u: false },
    },
  },
  {
    name: 'feedback',
    state: {
      model: 'pendulum',
      x0: '[0; 0.1; 0; 0]',
      control: 'statefb',
      poles: '-2, -3, -2±1j',
      compare: true,
      tEnd: 5,
      plot: { x: true, y: false, u: true },
    },
    target: '#fbPanel',
  },
  {
    name: 'observer',
    state: {
      model: 'msd',
      x0: '[1; 0]',
      input: 'none',
      control: 'statefb',
      poles: '-2, -3',
      observer: 'full',
      obsPoles: '-6, -8',
      tEnd: 5,
    },
    target: '#timePanel',
  },
  {
    name: 'digital',
    state: {
      model: 'dcmotor',
      control: 'integral',
      poles: '-2, -3, -4',
      sample: { on: true, T: 0.1, design: 'continuous', delay: false, quant: 0 },
      tEnd: 5,
    },
    target: '#dtPanel',
  },
  { name: 'mimo', state: { model: 'fourtank', tEnd: 300 }, target: '#tfPanel' },
  { name: 'task', state: { task: { kind: 'servo', n: 1 } }, target: '#taskPanel' },
];

export async function takeShots(only: string[] = []) {
  const dir = path.join(MANUAL_DIR, 'img');
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ?? (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined),
  });
  for (const lang of MANUAL_LANGS)
    for (const s of MANUAL_SHOTS.filter(x => !only.length || only.includes(x.name))) {
      const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
      // no fonts from the network: the shots are the same on every machine
      await page.route(/^https?:/, r => r.abort());
      await page.goto(`${PAGE}#lang=${lang}`);
      await page.evaluate(st => {
        const g = globalThis as unknown as {
          applyScenario: (d: unknown) => void;
          fillSettings: () => void;
          update: () => void;
          referenceDesign: (k: string, n: number) => unknown;
        };
        const task = (st as { task?: { kind: string; n: number } }).task;
        // every panel shown, so that the panel taken is on the page
        g.applyScenario(
          task
            ? { format: 1, ...(g.referenceDesign(task.kind, task.n) as object), panels: 'all' }
            : { format: 1, panels: 'all', ...st },
        );
        g.fillSettings();
        g.update();
      }, s.state);
      const file = path.join(dir, `${s.name}.${lang}.png`);
      if (s.target) await page.locator(s.target).screenshot({ path: file });
      else await page.screenshot({ path: file });
      console.log('wrote', path.relative(path.join(MANUAL_DIR, '..', '..'), file));
      await page.close();
    }
  await browser.close();
}
