// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Observers: the full and reduced orders, the estimate, the poles of the whole loop, dragging a pole of the
// observer, measurement noise and the errors
import { test, expect, open } from './fixtures.ts';

type Win = {
  lastResult: {
    obs: { L: number[][]; no: number } | null;
    loopEigs: { re: number }[] | null;
    response: { x: number[][]; xhat: number[][]; ym: number[][]; y: number[][] };
  } | null;
};
const result = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (globalThis as unknown as Win).lastResult);
const sorted = (zs: { re: number }[]) => zs.map(z => Math.round(z.re * 1e6) / 1e6).sort((a, b) => a - b);

test('the full observer of the DC motor: L = [13; 22], the estimate reaches the state', async ({ page }) => {
  await open(page);
  await expect(page.locator('#obsPanel')).toBeHidden();
  await page.selectOption('#observer', 'full');
  await expect(page.locator('#obsBox')).toBeVisible();
  await page.fill('#obsPoles', '-8, -10');
  await page.fill('#xhat0', '[0.5; 0]');
  const r = (await result(page))!;
  expect(r.obs!.L.map(row => Math.round(row[0] * 1e9) / 1e9)).toEqual([13, 22]);
  expect(Math.abs(r.response.x.at(-1)![1] - r.response.xhat.at(-1)![1])).toBeLessThan(1e-6);
  await expect(page.locator('#obsPanel')).toBeVisible();
  await expect(page.locator('#timeLegend')).toContainText('（推定値）');
});

test('state feedback with the observer: the poles of the whole loop and the controller as a transfer function', async ({
  page,
}) => {
  await open(page);
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-4, -5');
  await page.selectOption('#observer', 'full');
  // the default poles of the observer: three times those of the control
  await expect(page.locator('#obsPoles')).toHaveValue('-12, -15');
  expect(sorted((await result(page))!.loopEigs!)).toEqual([-15, -12, -5, -4]);
  await expect(page.locator('#eigNote')).toContainText('青い ×');
  await expect(page.locator('#obsInfo')).toContainText('ω から v への制御器');
  // the reduced order: one pole of the observer
  await page.selectOption('#observer', 'reduced');
  await expect(page.locator('#obsPoles')).toHaveValue('-12');
  expect((await result(page))!.obs!.no).toBe(1);
  expect(sorted((await result(page))!.loopEigs!)).toEqual([-12, -5, -4]);
});

test('a blue × dragged moves a pole of the observer', async ({ page }) => {
  await open(page);
  await page.selectOption('#observer', 'full');
  await page.fill('#obsPoles', '-8, -10');
  const canvas = page.locator('#eigPlot');
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!,
    at = await page.evaluate(() => {
      const f = (
        globalThis as unknown as { frameOf: (c: Element) => { X: (x: number) => number; Y: (y: number) => number } }
      ).frameOf(document.getElementById('eigPlot')!);
      return { x: f.X(-10), y: f.Y(0), right: f.X(-6) };
    });
  await page.mouse.move(box.x + at.x, box.y + at.y);
  await page.mouse.down();
  await page.mouse.move(box.x + at.right, box.y + at.y, { steps: 4 });
  await page.mouse.up();
  const v = await page.inputValue('#obsPoles');
  expect(v.startsWith('-8, ')).toBe(true);
  expect(Number(v.split(',')[1])).toBeGreaterThan(-8);
});

test('measurement noise enters the measured output, the same every time', async ({ page }) => {
  await open(page);
  await page.selectOption('#observer', 'full');
  await page.fill('#obsPoles', '-8, -10');
  await page.fill('#noise', '0.01');
  const a = (await result(page))!.response;
  expect(Math.abs(a.ym[100][0] - a.y[100][0])).toBeGreaterThan(0);
  await page.fill('#noise', '0.02');
  await page.fill('#noise', '0.01');
  const b = (await result(page))!.response;
  expect(b.ym[100][0]).toBe(a.ym[100][0]);
});

test('an observer that cannot be made: the angle alone, or a wrong number of poles', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'pendulum');
  await page.click('#toMatrices');
  await page.fill('#matC', '[0 1 0 0]');
  await page.fill('#matD', '');
  await page.selectOption('#observer', 'full');
  await page.fill('#obsPoles', '-4, -5, -6, -7');
  await expect(page.locator('#errObsPoles')).toHaveText(
    '可観測でない：固有値 0, 0 はどの L でも動かない。極の中にそのまま書く',
  );
  await page.fill('#obsPoles', '-4, -5');
  await expect(page.locator('#errObsPoles')).toHaveText('オブザーバの極を 4 個書く');
});
