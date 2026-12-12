// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The page: models, matrices and their errors, the input, the language, links and the textbook's channel
import { test, expect, open } from './fixtures.ts';

type Win = {
  lastResult: { eigs: { re: number; im: number }[]; response: { y: number[][] }; sys: { n: number } } | null;
};
const result = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (globalThis as unknown as Win).lastResult);

test('starts with the DC motor, in Japanese, with its eigenvalues', async ({ page }) => {
  await open(page);
  await expect(page.locator('#eigPanel h2')).toHaveText('A の固有値');
  const r = await result(page);
  expect(r!.eigs.map(e => Math.round(e.re * 1e6) / 1e6)).toEqual([-2, -3]);
  await expect(page.locator('.verdict')).toHaveClass(/stable/);
});

test('the pendulum is unstable; its matrices can be edited', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'pendulum');
  await expect(page.locator('.verdict')).toHaveClass(/unstable/);
  await page.click('#toMatrices');
  await expect(page.locator('#model')).toHaveValue('custom');
  await expect(page.locator('#matA')).toHaveValue('[0 0 1 0; 0 0 0 1; 0 -0.98 0 0; 0 21.56 0 0]');
  expect((await result(page))!.sys.n).toBe(4);
});

test('errors of the matrices are shown, and the views follow the corrected text', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'custom');
  await page.fill('#matA', '[0 1; -2]');
  await expect(page.locator('#errA')).toHaveText('各行の要素の数をそろえてください');
  expect(await result(page)).toBeNull();
  await page.fill('#matA', '[0 1; -5 -2]');
  await expect(page.locator('#errA')).toBeEmpty();
  const r = await result(page);
  expect(r!.eigs.map(e => [Math.round(e.re * 1e9) / 1e9, Math.round(e.im * 1e9) / 1e9])).toEqual([
    [-1, 2],
    [-1, -2],
  ]);
});

test('the input rows follow the kind of input', async ({ page }) => {
  await open(page);
  await expect(page.locator('#freqRow')).toBeHidden();
  await expect(page.locator('#chRow')).toBeHidden();
  await page.selectOption('#inputKind', 'sine');
  await expect(page.locator('#freqRow')).toBeVisible();
  await page.selectOption('#inputKind', 'none');
  await expect(page.locator('#ampRow')).toBeHidden();
  expect((await result(page))!.response.y.every(v => v[0] === 0)).toBe(true);
});

test('English, and a link that opens a scenario', async ({ page }) => {
  await open(page);
  await page.selectOption('#langSel', 'en');
  await expect(page.locator('#eigPanel h2')).toHaveText('Eigenvalues of A');
  await page.selectOption('#model', 'msd');
  const hash = await page.evaluate(() => (globalThis as any).linkHash('en'));
  await page.goto('about:blank');
  await open(page, hash);
  await expect(page.locator('#model')).toHaveValue('msd');
  await expect(page.locator('#eigPanel h2')).toHaveText('Eigenvalues of A');
});

test('a running page opens a link sent on the channel of the textbook', async ({ page }) => {
  await open(page);
  const hash = await page.evaluate(() =>
    (globalThis as any).linkHash('ja', { ...(globalThis as any).S, model: 'msd' }),
  );
  // as the textbook does (tools/web/so-open.js): ask who is open ('ping'), then send the address to the answer
  await page.evaluate(
    h =>
      new Promise<void>(done => {
        const ch = new BroadcastChannel('lambdaphi');
        ch.onmessage = e => {
          if (e.data.type !== 'pong') return;
          ch.postMessage({ type: 'open', tab: e.data.tab, hash: h.slice(1) });
          done();
        };
        ch.postMessage({ type: 'ping', id: 'test' });
      }),
    hash,
  );
  await expect(page.locator('#model')).toHaveValue('msd');
});
