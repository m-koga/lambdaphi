// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Servo systems: precompensation, the integrator, a step disturbance, a plant that differs from the model, the
// specifications checked, and the poles fitted when the control changes
import { test, expect, open } from './fixtures.ts';

type Win = {
  lastResult: {
    servo: { N: number | null; kz: number | null } | null;
    measures: { final: number; error: number; overshoot: number; settling: number; maxU: number[] } | null;
    closedEigs: { re: number }[] | null;
  } | null;
};
const result = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (globalThis as unknown as Win).lastResult);

test('precompensation for the DC motor: N = 10 and the step is followed', async ({ page }) => {
  await open(page);
  await page.selectOption('#control', 'precomp');
  await expect(page.locator('#servoBox')).toBeVisible();
  await page.fill('#poles', '-4, -5');
  const r = (await result(page))!;
  expect(r.servo!.N).toBeCloseTo(10, 9);
  expect(Math.abs(r.measures!.error)).toBeLessThan(1e-6);
  await expect(page.locator('#fbInfo table.servo')).toContainText('N');
});

test('a step disturbance: an error with precompensation, none with the integrator', async ({ page }) => {
  await open(page);
  await page.selectOption('#control', 'precomp');
  await page.fill('#poles', '-4, -5');
  await page.selectOption('#distKind', 'step');
  await page.fill('#distAmp', '0.5');
  await page.fill('#distT0', '2');
  await page.fill('#tEnd', '8');
  // the error at the end of the whole response, read from the response itself
  const errorAtEnd = () =>
    page.evaluate(() => {
      const r = (globalThis as unknown as { lastResult: { response: { y: number[][]; r: number[] } } }).lastResult
        .response;
      return r.r.at(-1)! - r.y.at(-1)![0];
    });
  expect(await errorAtEnd()).toBeCloseTo(-0.05, 6);
  // the integrator: one more pole is added for it, and the error goes away
  await page.selectOption('#control', 'integral');
  await expect(page.locator('#poles')).toHaveValue('-4, -5, -6');
  expect(Math.abs(await errorAtEnd())).toBeLessThan(1e-5);
  expect((await result(page))!.closedEigs!.length).toBe(3);
  // back to precompensation: the pole of the integrator is dropped
  await page.selectOption('#control', 'precomp');
  await expect(page.locator('#poles')).toHaveValue('-4, -5');
});

test('a plant that differs from the model: the precompensation misses, the integrator does not', async ({ page }) => {
  await open(page);
  await page.selectOption('#control', 'precomp');
  await page.fill('#poles', '-4, -5');
  await page.fill('#tEnd', '6');
  await expect(page.locator('#plantParams')).toBeHidden();
  await page.check('#mismatch');
  const r = page.locator('#plantParams input[data-plant="R"]');
  await expect(r).toHaveValue('2');
  await r.fill('3');
  expect(Math.abs((await result(page))!.measures!.error)).toBeGreaterThan(0.01);
  await page.selectOption('#control', 'integral');
  expect(Math.abs((await result(page))!.measures!.error)).toBeLessThan(1e-4);
  // the design is that of the model: its poles are those asked for
  expect((await result(page))!.closedEigs!.map(z => Math.round(z.re * 1e6) / 1e6).sort((a, b) => a - b)).toEqual([
    -6, -5, -4,
  ]);
});

test('the specifications are checked: ✓ when met, ✗ when not', async ({ page }) => {
  await open(page);
  await page.selectOption('#control', 'integral');
  await page.fill('#poles', '-4, -5, -6');
  await page.fill('#specOs', '50');
  await page.fill('#specU', '1');
  const table = page.locator('#fbInfo table.servo');
  await expect(table.locator('tr', { hasText: '行き過ぎ量' })).toContainText('✓');
  await expect(table.locator('tr', { hasText: 'max |' })).toContainText('✗');
});

test('the reference can be a ramp, and its curve is drawn with the outputs', async ({ page }) => {
  await open(page);
  await page.selectOption('#inputKind', 'ramp');
  await page.selectOption('#control', 'integral');
  await page.fill('#poles', '-4, -5, -6');
  await page.check('#showY');
  await expect(page.locator('#timeLegend')).toContainText('r（目標値）');
});
