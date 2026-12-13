// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Digital control: sampling turned on (the panel, the z-plane, the update equations), the poles moved between s and
// z with the way of the design, deadbeat control, and the errors
import { test, expect, open } from './fixtures.ts';

type Z = { re: number; im: number };
type Win = {
  lastResult: { dPoles: Z[] | null; response: { x: number[][]; ks: number[] } } | null;
  S: { poles: string; sample: { on: boolean; design: string; T: number } };
};
const result = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (globalThis as unknown as Win).lastResult);

test('sampling the DC motor: the panel, the poles of the sampled loop, the program', async ({ page }) => {
  await open(page);
  await expect(page.locator('#dtPanel')).toBeHidden();
  await page.check('#sampleOn');
  await expect(page.locator('#dtPanel')).toBeVisible();
  await expect(page.locator('#dtInfo')).toContainText('パルス伝達関数');
  await page.fill('#x0', '[1; 0]');
  await page.selectOption('#inputKind', 'none');
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-4, -5');
  await page.fill('#sampleT', '0.2');
  await expect(page.locator('#dtInfo')).toContainText('ディジタル制御系の極');
  const r = (await result(page))!;
  expect(r.dPoles!.length).toBe(2);
  expect(r.response.ks.length).toBe(26);
  await expect(page.locator('#code')).toContainText('void step(const double x[NX], double r, double u[NU])');
  await page.selectOption('#codeLang', 'python');
  await expect(page.locator('#code')).toContainText('class Controller:');
  // the continuous-time control beside the digital one
  await expect(page.locator('#timeLegend')).toContainText('（連続時間の制御）');
});

test('the poles move to z = e^{sT} with the discrete-time design; deadbeat in two samples', async ({ page }) => {
  await open(page);
  await page.fill('#x0', '[1; 0]');
  await page.selectOption('#inputKind', 'none');
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-4, -5');
  await page.check('#sampleOn');
  await page.fill('#sampleT', '0.1');
  await page.selectOption('#sampleDesign', 'discrete');
  await expect(page.locator('#poles')).toHaveValue('0.6703, 0.6065');
  await page.fill('#poles', '0, 0');
  const r = (await result(page))!;
  expect(Math.max(...r.response.x[r.response.ks[2]].map(Math.abs))).toBeLessThan(1e-9);
  // back to the continuous design: z = 0 cannot be moved, the text is kept
  await page.selectOption('#sampleDesign', 'continuous');
  await expect(page.locator('#poles')).toHaveValue('0, 0');
});

test('the reduced-order observer is refused in digital control', async ({ page }) => {
  await open(page);
  await page.check('#sampleOn');
  await page.selectOption('#observer', 'reduced');
  await expect(page.locator('#errObsPoles')).toHaveText('ディジタル制御では同一次元オブザーバを使う');
});
