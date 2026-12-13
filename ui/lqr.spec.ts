// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Optimal control (LQR): the weights filled in, the panel (P, the least cost, the return difference), the errors of
// the weights, the integrator with a weight of n + 1 rows, and the weights in a link
import { test, expect, open } from './fixtures.ts';

type Win = {
  lastResult: { K: number[][] | null; closedEigs: { re: number }[] | null; lqr: { J: number; P: number[][] } | null };
  S: { Q: string; R: string; gainBy: string };
};
const result = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (globalThis as unknown as Win).lastResult);

test('LQR for the inverted pendulum: the weights filled in, P, the cost and a stable closed loop', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'pendulum');
  await page.fill('#x0', '[0 0.1 0 0]');
  await page.selectOption('#control', 'statefb');
  await page.selectOption('#gainBy', 'lqr');
  await expect(page.locator('#lqrQ')).toHaveValue('[1 1 1 1]');
  await expect(page.locator('#lqrR')).toHaveValue('1');
  await expect(page.locator('#fbInfo')).toContainText('最小の評価関数');
  await expect(page.locator('#fbInfo')).toContainText('|1 + K(jωI − A)⁻¹B| の最小値');
  const r = (await result(page))!;
  expect(r.lqr!.P.length).toBe(4);
  expect(Math.max(...r.closedEigs!.map(z => z.re))).toBeLessThan(0);
  // with q1 = 1 and r = 1 the gain of the position is −√(q1/r) in size
  expect(Math.abs(Math.abs(r.K![0][0]) - 1)).toBeLessThan(1e-6);
  // a heavier weight of the position: a larger gain of the position, a larger cost
  await page.fill('#lqrQ', '[100 1 1 1]');
  const r2 = (await result(page))!;
  expect(Math.abs(Math.abs(r2.K![0][0]) - 10)).toBeLessThan(1e-6);
  expect(r2.lqr!.J).toBeGreaterThan(r.lqr!.J);
});

test('the errors of the weights, and Q made to fit the integrator', async ({ page }) => {
  await open(page);
  await page.selectOption('#control', 'statefb');
  await page.selectOption('#gainBy', 'lqr');
  await page.fill('#lqrQ', '[1 2; 3 4]');
  await expect(page.locator('#errQ')).toHaveText('Q は対称行列にする');
  expect((await result(page))!.K).toBeNull();
  await page.fill('#lqrQ', '[1 1]');
  await page.fill('#lqrR', '0');
  await expect(page.locator('#errR')).toHaveText('R は正定値にする');
  await page.fill('#lqrR', '0.1');
  await expect(page.locator('#errR')).toBeEmpty();
  await page.selectOption('#control', 'integral');
  await expect(page.locator('#lqrQ')).toHaveValue('[1 1 1]');
  expect(Math.max(...(await result(page))!.closedEigs!.map(z => z.re))).toBeLessThan(0);
  // the weights are kept in a link
  const s = await page.evaluate(() => (globalThis as unknown as Win).S);
  expect([s.gainBy, s.Q, s.R]).toEqual(['lqr', '[1 1 1]', '0.1']);
});
