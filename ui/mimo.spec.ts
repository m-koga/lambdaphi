// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Several inputs and outputs: the four-tank system (its end time, the transfer function matrix), pole placement
// with two inputs (the smallest gain or by weights), and a servo following both levels
import { test, expect, open } from './fixtures.ts';

type Win = {
  lastResult: { closedEigs: { re: number }[] | null; response: { y: number[][] } } | null;
  S: { tEnd: number; track: number };
};
const result = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (globalThis as unknown as Win).lastResult);

test('the four-tank system: its end time, the transfer function matrix and the relative gains', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'fourtank');
  await expect(page.locator('#tEnd')).toHaveValue('300');
  await expect(page.locator('#tfInfo')).toContainText('伝達関数行列 G(s)');
  await expect(page.locator('#pzInfo')).toContainText('1.4');
  await expect(page.locator('#pzInfo')).toContainText('Λ');
});

test('pole placement with two inputs: the smallest gain, or by the weights g', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'fourtank');
  await page.selectOption('#control', 'statefb');
  await expect(page.locator('#placeRow')).toBeVisible();
  await page.fill('#poles', '-0.1, -0.12, -0.15, -0.2');
  let r = (await result(page))!;
  expect(r.closedEigs!.map(z => Math.round(z.re * 1e6) / 1e6).sort((a, b) => a - b)).toEqual([
    -0.2, -0.15, -0.12, -0.1,
  ]);
  await page.selectOption('#placeBy', 'weights');
  await expect(page.locator('#weights')).toHaveValue('[1 2]');
  await expect(page.locator('#fbInfo')).toContainText('g = [1 2]');
  r = (await result(page))!;
  expect(r.closedEigs!.map(z => Math.round(z.re * 1e6) / 1e6).sort((a, b) => a - b)).toEqual([
    -0.2, -0.15, -0.12, -0.1,
  ]);
});

test('an integral servo following both levels: the reference to h2, h1 back at 0', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'fourtank');
  await page.selectOption('#control', 'integral');
  await page.selectOption('#track', '-1');
  await page.selectOption('#gainBy', 'lqr');
  await expect(page.locator('#lqrQ')).toHaveValue('[1 1 1 1 1 1]');
  await page.selectOption('#inputCh', '1');
  await expect(page.locator('#fbInfo')).toContainText('h1 の最終値');
  const y = (await result(page))!.response.y.at(-1)!;
  expect(Math.abs(y[1] - 1)).toBeLessThan(1e-3);
  expect(Math.abs(y[0])).toBeLessThan(1e-3);
});
