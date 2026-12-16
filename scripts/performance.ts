// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Time efficiency of LambdaPhi (see PERFORMANCE.md): measures in a real browser how long the page takes to start, to
// compute and draw everything again after a change (update) and to change the language, for typical and for the
// heaviest settings, at the normal speed of this computer and with the processor slowed down 4 times (like a slower
// laptop or a phone); and, in Node, how long the computation alone takes. Prints the tables of PERFORMANCE.md (or,
// with --lang=ja, of PERFORMANCE.ja.md) as Markdown.
// Usage: npm run performance [-- --lang=ja]   (about two minutes)
// Uses CHROME_PATH, or /usr/bin/google-chrome. The web fonts are not loaded, so the network is not measured.
import { chromium, type Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { applySettings, defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { runSettings } from '../src/ts/100-run.ts';
import { resultOf } from '../src/ts/102-results.ts';
import { sweepOf } from '../src/ts/117-sweep.ts';

const ja = process.argv.includes('--lang=ja');
const tr = (en: string, j: string) => (ja ? j : en);
const root = path.resolve(import.meta.dirname, '..');
const PAGE = 'file://' + path.join(root, 'index.html');
const SLOW = 4;
const RUNS = 7;

/** A case: its name and the changes of the settings (every panel shown unless `first`) */
export interface Case {
  name: string;
  ja: string;
  s: Partial<Settings>;
  first?: boolean;
  /** the parameter sweep shown with 8 values of the gain */
  sweep?: boolean;
}
const PEND = {
  model: 'pendulum' as const,
  control: 'statefb' as const,
  gainBy: 'poles' as const,
  poles: '-2, -3, -4, -5',
};
export const CASES: Case[] = [
  {
    name: 'Start-up settings (DC motor), the first panels',
    ja: '起動時の設定（DC モーター）、初めの区画',
    s: {},
    first: true,
  },
  { name: 'Start-up settings, every panel', ja: '起動時の設定、すべての区画', s: {} },
  { name: 'Cart inverted pendulum, state feedback', ja: '台車型倒立振子、状態フィードバック', s: PEND },
  {
    name: 'Cart inverted pendulum, observer and noise',
    ja: '台車型倒立振子、オブザーバとノイズ',
    s: { ...PEND, observer: 'full', obsPoles: '-6, -7, -8, -9', noise: 0.01 },
  },
  {
    name: 'Cart inverted pendulum, digital control',
    ja: '台車型倒立振子、ディジタル制御',
    s: { ...PEND, sample: { on: true, T: 0.05, design: 'continuous', delay: false, quant: 0 } },
  },
  {
    name: 'Cart inverted pendulum, model before linearization compared',
    ja: '台車型倒立振子、線形化前のモデルと比較',
    s: { ...PEND, compare: true },
  },
  {
    name: 'Four-tank system (4 states, 2 inputs, 2 outputs)',
    ja: '4 タンク系（4 状態、2 入力、2 出力）',
    s: { model: 'fourtank' },
  },
  { name: 'Cart inverted pendulum, sweep of 8 values', ja: '台車型倒立振子、8 個の値の掃引', s: PEND, sweep: true },
];

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const ms = (x: number) => (x < 10 ? x.toFixed(1) : x.toFixed(0));

async function openPage(rate = 1): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  // no web fonts: the network is not measured
  await page.route(/^https?:/, r => r.abort());
  if (rate !== 1) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  }
  return page;
}
const ready = (page: Page) =>
  page.waitForFunction(() => (globalThis as unknown as { lastResult: unknown }).lastResult !== null);

/** The time from the start of the navigation to the first drawing (the first results and the next frame) */
async function startup(rate: number): Promise<number> {
  const times: number[] = [];
  for (let i = 0; i < 5; i++) {
    const page = await openPage(rate);
    const t0 = Date.now();
    await page.goto(`${PAGE}#lang=ja`);
    await ready(page);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r(null))));
    times.push(Date.now() - t0);
    await page.close();
  }
  return median(times);
}

// the settings of a case put in the page, every panel shown (unless the first panels), and the sweep set up
async function setCase(page: Page, k: Case) {
  await page.evaluate(
    ([s, first]) => {
      const g = globalThis as unknown as {
        S: { panels: string[] };
        applySettings: (d: unknown, st: unknown) => void;
        defaultSettings: () => Record<string, unknown>;
        fillSettings: () => void;
        PANEL_IDS: string[];
        update: () => void;
      };
      g.applySettings({ ...g.defaultSettings(), ...(s as object) }, g.S);
      if (!first) g.S.panels = [...g.PANEL_IDS];
      g.fillSettings();
      g.update();
    },
    [k.s, !!k.first] as const,
  );
  if (k.sweep) {
    await page.selectOption('#sweepParam', 'gain');
    await page.fill('#sweepVals', '0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4');
    await page.press('#sweepVals', 'Enter');
  }
  if ((await page.evaluate(() => (globalThis as unknown as { lastResult: unknown }).lastResult)) === null)
    throw new Error(`the settings of "${k.name}" have an error`);
}
/** The time of update(): everything computed and drawn, with the style and the layout of the page brought up to date
 *  (median of RUNS; between two runs the page waits for a frame) */
async function updateTime(page: Page): Promise<number> {
  return page.evaluate(async runs => {
    const g = globalThis as unknown as { update: () => void },
      times: number[] = [];
    for (let i = 0; i < runs; i++) {
      await new Promise(r => requestAnimationFrame(() => r(null)));
      const t = performance.now();
      g.update();
      void document.body.offsetHeight;
      times.push(performance.now() - t);
    }
    return times.sort((a, b) => a - b)[Math.floor(runs / 2)];
  }, RUNS);
}
/** The time of a change of the language (to English and back), with the style and the layout brought up to date */
async function languageTime(page: Page): Promise<number> {
  const times: number[] = [];
  for (const l of ['en', 'ja', 'en', 'ja', 'en']) {
    const t = await page.evaluate(async lang => {
      await new Promise(r => requestAnimationFrame(() => r(null)));
      const sel = document.getElementById('langSel') as HTMLSelectElement,
        t0 = performance.now();
      sel.value = lang;
      sel.dispatchEvent(new Event('change'));
      void document.body.offsetHeight;
      return performance.now() - t0;
    }, l);
    times.push(t);
  }
  return median(times);
}
/** The computation alone in Node: the settings run and their results (and the sweep), median of RUNS, in ms */
export function computeTime(k: Case): number {
  const st = defaultSettings();
  applySettings({ ...st, ...k.s }, st);
  const times: number[] = [];
  // two runs first, not counted: the code compiled by the engine
  for (let i = -2; i < RUNS; i++) {
    const t = performance.now();
    resultOf(runSettings(st), st);
    if (k.sweep) sweepOf(st, 'gain', [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]);
    if (i >= 0) times.push(performance.now() - t);
  }
  return median(times);
}

// the rows of the table of update: each case at both speeds, with the computation alone in Node
async function updateRows(): Promise<string[][]> {
  const rows: string[][] = [];
  for (const k of CASES) {
    const a = await openPage(1),
      b = await openPage(SLOW);
    for (const p of [a, b]) {
      await p.goto(`${PAGE}#lang=ja`);
      await ready(p);
      await setCase(p, k);
    }
    rows.push([
      ja ? k.ja : k.name,
      `${ms(computeTime(k))} ms`,
      `${ms(await updateTime(a))} ms`,
      `${ms(await updateTime(b))} ms`,
    ]);
    await a.close();
    await b.close();
  }
  return rows;
}

let browser: Awaited<ReturnType<typeof chromium.launch>>;
async function main() {
  browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ?? (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined),
  });
  const out: string[] = [];
  const table = (title: string, head: string[], rows: string[][]) => {
    out.push(`### ${title}`, '', `| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`);
    for (const r of rows) out.push(`| ${r.join(' | ')} |`);
    out.push('');
  };
  // the download
  const html = fs.readFileSync(path.join(root, 'index.html'));
  const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;
  table(
    tr(
      'Download size of the page (index.html, everything in one file)',
      'ページのダウンロードの大きさ（index.html、すべて 1 つのファイル）',
    ),
    [tr('Form', '形'), tr('Size', '大きさ')],
    [
      [tr('As it is', 'そのまま'), kb(html.length)],
      ['gzip', kb(zlib.gzipSync(html, { level: 9 }).length)],
      ['Brotli', kb(zlib.brotliCompressSync(html).length)],
    ],
  );
  // the start-up
  const s1 = await startup(1),
    s4 = await startup(SLOW);
  table(
    tr('Start-up (without the network): to the first drawing', '起動（ネットワークを除く）：最初の描画まで'),
    [tr('This computer', 'この計算機'), tr(`Processor ${SLOW}× slower`, `処理速度 ${SLOW} 分の 1`)],
    [[`${ms(s1)} ms`, `${ms(s4)} ms`]],
  );
  // update, by case, at both speeds; the computation alone in Node
  const rows = await updateRows();
  table(
    tr(
      'Computing and drawing everything again after a change (update)',
      '変更のあとにすべてを計算して描き直す時間（update）',
    ),
    [
      tr('Settings', '設定'),
      tr('Computation alone (Node)', '計算だけ（Node）'),
      tr('update, this computer', 'update、この計算機'),
      tr(`update, processor ${SLOW}× slower`, `update、処理速度 ${SLOW} 分の 1`),
    ],
    rows,
  );
  // the language
  const la = await openPage(1),
    lb = await openPage(SLOW);
  for (const p of [la, lb]) {
    await p.goto(`${PAGE}#lang=ja`);
    await ready(p);
    await setCase(p, CASES[1]);
  }
  table(
    tr('Changing the language (every panel shown)', '言語の切り替え（すべての区画を表示）'),
    [tr('This computer', 'この計算機'), tr(`Processor ${SLOW}× slower`, `処理速度 ${SLOW} 分の 1`)],
    [[`${ms(await languageTime(la))} ms`, `${ms(await languageTime(lb))} ms`]],
  );
  out.push(
    tr(
      `Measured on ${os.cpus()[0]?.model ?? 'this computer'} (${os.cpus().length} cores), ${browser.version()}.`,
      `${os.cpus()[0]?.model ?? 'この計算機'}（${os.cpus().length} コア）、${browser.version()} で測った。`,
    ),
  );
  await browser.close();
  console.log(out.join('\n'));
}
// run when called as a script (the test imports the cases and computeTime only)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
