// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The settings panel: the poles, weights and gains filled in when a control is chosen (also as z), what a wrong
// text leaves alone, the rows of several inputs and outputs, the realization, the numbers of the input and of the
// digital control, the program copied, and the poles dragged in the plot of the eigenvalues
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

type Win = {
  S: {
    poles: string;
    obsPoles: string;
    Q: string;
    weights: string;
    track: number;
    freq: number;
    realization: string;
    dist: { ch: number };
    sample: { delay: boolean; quant: number; T: number };
  };
  lastResult: { dPoles: unknown[] | null; closedEigs: { re: number; im: number }[] | null } | null;
  frameOf: (c: HTMLCanvasElement) => { X: (x: number) => number; Y: (y: number) => number } | undefined;
};
const S = (page: Page) => page.evaluate(() => (globalThis as unknown as Win).S);

test('the poles filled in as z for the discrete-time design; a wrong text of the poles is left as it is', async ({
  page,
}) => {
  await open(page);
  await page.check('#sampleOn');
  await page.fill('#sampleT', '0.1');
  await page.selectOption('#sampleDesign', 'discrete');
  await page.selectOption('#control', 'statefb');
  await expect(page.locator('#poles')).toHaveValue('0.9048, 0.8187');
  // a wrong text: the observer gets poles of its own, and the integrator does not change the text
  await page.uncheck('#sampleOn');
  await page.fill('#poles', '-4, x');
  await page.selectOption('#observer', 'full');
  await expect(page.locator('#obsPoles')).toHaveValue('-2, -4');
  await page.selectOption('#control', 'integral');
  await expect(page.locator('#poles')).toHaveValue('-4, x');
  await expect(page.locator('#errPoles')).not.toBeEmpty();
});

test('a wrong Q is kept when the integrator is turned on; a sine input keeps only a positive frequency', async ({
  page,
}) => {
  await open(page);
  await page.selectOption('#control', 'statefb');
  await page.selectOption('#gainBy', 'lqr');
  await page.fill('#lqrQ', '[1 2');
  await page.selectOption('#control', 'integral');
  await expect(page.locator('#lqrQ')).toHaveValue('[1 2');
  await expect(page.locator('#errQ')).not.toBeEmpty();
  await page.selectOption('#inputKind', 'sine');
  await page.fill('#freq', '2');
  await page.fill('#freq', '0');
  expect((await S(page)).freq).toBe(2);
});

test('several inputs and outputs: the weights of the inputs, the output followed, the channel of the disturbance', async ({
  page,
}) => {
  await open(page);
  await page.selectOption('#model', 'fourtank');
  await page.selectOption('#control', 'statefb');
  await page.selectOption('#placeBy', 'weights');
  await page.fill('#weights', '[2 1]');
  await expect(page.locator('#fbInfo')).toContainText('g = [2 1]');
  // a servo following one level: one pole more than the states
  await page.selectOption('#control', 'integral');
  await page.selectOption('#track', '1');
  expect((await S(page)).track).toBe(1);
  expect((await S(page)).poles.split(',').length).toBe(5);
  await page.selectOption('#distKind', 'step');
  await page.selectOption('#distCh', '1');
  expect((await S(page)).dist.ch).toBe(1);
  // precompensation for both levels shows the matrix N
  await page.selectOption('#control', 'precomp');
  await page.selectOption('#track', '-1');
  await expect(page.locator('#fbInfo')).toContainText('N');
  // the motion with the model before linearization drawn beside it
  await page.check('#compare');
  await expect(page.locator('#motion')).toBeVisible();
});

test('the realization of a transfer function: controllable or observable canonical form', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'tf');
  await page.selectOption('#realization', 'observable');
  expect((await S(page)).realization).toBe('observable');
  await expect(page.locator('#sysInfo')).toBeVisible();
});

test('digital control: the delay, the period, the resolution of the A/D conversion, the program copied', async ({
  page,
  context,
}) => {
  await open(page);
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-4, -5');
  await page.check('#sampleOn');
  const poles = async () => await page.evaluate(() => (globalThis as unknown as Win).lastResult!.dPoles!.length);
  expect(await poles()).toBe(2);
  await page.check('#sampleDelay');
  expect((await S(page)).sample.delay).toBe(true);
  expect(await poles()).toBe(3);
  await page.fill('#sampleT', '0.2');
  await page.fill('#sampleT', '-1');
  expect((await S(page)).sample.T).toBe(0.2);
  await page.fill('#sampleQuant', '0.01');
  expect((await S(page)).sample.quant).toBe(0.01);
  await page.fill('#sampleQuant', '');
  expect((await S(page)).sample.quant).toBe(0);
  // the plant different from the model: the poles of the sampled loop with the plant
  await page.check('#mismatch');
  await page.locator('#plantParams input').first().fill('2');
  await expect(page.locator('#dtInfo')).toContainText('シミュレーションする制御対象での極');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.click('#copyCode');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(await page.locator('#code').textContent());
  // a clipboard that refuses: nothing breaks
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('refused')) },
      configurable: true,
    }),
  );
  await page.click('#copyCode');
});

test('a pair of complex poles dragged in the plot moves together and stays off the real axis', async ({ page }) => {
  await open(page);
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-2±2j');
  await page.locator('#eigPlot').scrollIntoViewIfNeeded();
  const at = (re: number, im: number) =>
    page.evaluate(
      ([re, im]) => {
        const c = document.getElementById('eigPlot') as HTMLCanvasElement,
          f = (globalThis as unknown as Win).frameOf(c)!,
          r = c.getBoundingClientRect();
        return { x: r.left + f.X(re), y: r.top + f.Y(im) };
      },
      [re, im],
    );
  const p = await at(-2, 2),
    q = await at(-3, 0);
  // the cursor shows a pole that can be picked
  await page.mouse.move(p.x, p.y);
  expect(await page.locator('#eigPlot').evaluate(c => (c as HTMLElement).style.cursor)).toBe('grab');
  await page.mouse.down();
  await page.mouse.move(q.x, q.y, { steps: 5 });
  await page.mouse.up();
  const eigs = (await page.evaluate(() => (globalThis as unknown as Win).lastResult!.closedEigs!)).map(z => [
    Math.round(z.re * 100) / 100,
    Math.round(z.im * 100) / 100,
  ]);
  // the pair moved left, toward the real axis (the axes follow the poles while they move), and is still a conjugate
  // pair off the real axis, written with ±
  expect(eigs[0][0]).toBeLessThan(-2.2);
  expect(eigs[0][0]).toBe(eigs[1][0]);
  expect(eigs[0][1]).toBe(-eigs[1][1]);
  expect(Math.abs(eigs[0][1])).toBeGreaterThan(0);
  expect(Math.abs(eigs[0][1])).toBeLessThan(2);
  expect((await S(page)).poles).toContain('±');
});

test('every list of the panel is built from its table of names, and follows the language', async ({ page }) => {
  await open(page);
  type Lists = { CHOICES: Record<string, Record<string, string>>; CODE_LANGS: Record<string, { name: string }> };
  const lists = () =>
    page.evaluate(() => {
      const w = globalThis as unknown as Lists,
        opts = (id: string) =>
          [...(document.getElementById(id) as HTMLSelectElement).options].map(o => [o.value, o.textContent]);
      return {
        tables: w.CHOICES,
        shown: Object.fromEntries(Object.keys(w.CHOICES).map(id => [id, opts(id)])),
        code: opts('codeLang'),
        langs: Object.entries(w.CODE_LANGS).map(([k, l]) => [k, l.name]),
      };
    });
  let l = await lists();
  expect(Object.keys(l.tables).length).toBeGreaterThan(5);
  for (const [id, names] of Object.entries(l.tables)) {
    expect(
      l.shown[id].map(([v]) => v),
      id,
    ).toEqual(Object.keys(names));
    // Japanese: every name translated (none left in English)
    l.shown[id].forEach(([v, text]) => expect(text, `${id}: ${v}`).not.toBe(names[v as string]));
  }
  expect(l.code).toEqual(l.langs);
  await page.selectOption('#langSel', 'en');
  l = await lists();
  for (const [id, names] of Object.entries(l.tables))
    expect(
      l.shown[id].map(([, t]) => t),
      id,
    ).toEqual(Object.values(names));
});
