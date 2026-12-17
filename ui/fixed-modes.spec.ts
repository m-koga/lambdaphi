// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';

type Win = {
  S: Record<string, unknown>;
  update: () => void;
  frameOf: (c: HTMLCanvasElement) => { X: (x: number) => number; Y: (y: number) => number } | null;
};

test('an eigenvalue no K moves: framed in the plot of the poles, kept by pole placement, and it cannot be dragged', async ({
  page,
}) => {
  await open(page, '', 'one');
  await page.evaluate(() => {
    const g = globalThis as unknown as Win;
    Object.assign(g.S, {
      model: 'custom',
      A: '[-1 1 0; 0 -2 0; 0 0 1]',
      B: '[1; 0; 1]',
      C: '[1 0 1]',
      D: '[0]',
      control: 'statefb',
      gainBy: 'poles',
      poles: '-2, -3, -4',
      panels: ['eigPanel', 'coPanel'],
    });
    g.update();
  });
  await expect(page.locator('#eigNote')).toContainText('破線の □：可制御でない');
  await expect(page.locator('#coInfo')).toContainText('極配置ではその固有値を極の中にそのまま書く');
  await expect(page.locator('#eigInfo')).toContainText('-4');
  // a press on the fixed pole −2 says why it stays; the pole −3 can be dragged
  const at = (re: number) =>
    page.evaluate(re => {
      const g = globalThis as unknown as Win,
        c = document.getElementById('eigPlot') as HTMLCanvasElement,
        f = g.frameOf(c)!,
        b = c.getBoundingClientRect();
      return { x: b.left + f.X(re), y: b.top + f.Y(0) };
    }, re);
  const fixed = await at(-2);
  await page.mouse.move(fixed.x, fixed.y);
  await page.mouse.down();
  await page.mouse.move(fixed.x - 30, fixed.y);
  await page.mouse.up();
  await expect(page.locator('#toast')).toContainText('この極は動かせない');
  expect(await page.evaluate(() => (globalThis as unknown as Win).S.poles)).toBe('-2, -3, -4');
});

test('the observer panel draws the error of the estimate and the separation of the poles', async ({ page }) => {
  await open(page, '', 'one');
  await page.evaluate(() => {
    const g = globalThis as unknown as Win;
    Object.assign(g.S, {
      model: 'dcmotor',
      x0: '[1 1]',
      control: 'statefb',
      gainBy: 'poles',
      poles: '-3, -4',
      observer: 'full',
      obsPoles: '-8, -9',
      panels: ['obsPanel'],
    });
    g.update();
  });
  await expect(page.locator('#obsErr')).toBeVisible();
  await expect(page.locator('#obsInfo')).toContainText('分離定理');
  await expect(page.locator('#obsErrNote')).toContainText('-8, -9');
  await expect(page.locator('#obsErrLegend span')).toHaveCount(2);
  // poles of the observer that cannot be read: the error and no plot
  await page.evaluate(() => {
    const g = globalThis as unknown as Win;
    g.S.obsPoles = '-8';
    g.update();
  });
  await expect(page.locator('#obsErr')).toBeHidden();
});
