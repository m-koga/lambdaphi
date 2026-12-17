// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';

type Win = { S: Record<string, unknown>; update: () => void };
const set = (page: import('@playwright/test').Page, c: Record<string, unknown>) =>
  page.evaluate(c => {
    const g = globalThis as unknown as Win;
    Object.assign(g.S, c);
    g.update();
  }, c);

test('the change of coordinates: the modal form, a T written, what does not change, and Use these matrices', async ({
  page,
}) => {
  await open(page, '', 'one');
  await set(page, { model: 'msd', x0: '[1 0]', input: 'none', panels: ['coordPanel'] });
  await expect(page.locator('#coordKind')).toHaveValue('modal');
  await expect(page.locator('#coordInfo .yes')).toHaveCount(3);
  await expect(page.locator('#coordLegend span')).toHaveCount(2);
  await expect(page.locator('#coordTRow')).toBeHidden();
  // a T written: wrong, then right
  await page.selectOption('#coordKind', 'custom');
  await expect(page.locator('#coordTRow')).toBeVisible();
  await expect(page.locator('#coordInfo .err')).toBeVisible();
  await page.fill('#coordT', '[1 0; 1 1]');
  await page.locator('#coordT').dispatchEvent('change');
  await expect(page.locator('#coordInfo .yes')).toHaveCount(3);
  // the system switched to the matrices in z
  await page.click('#coordUse');
  expect(await page.evaluate(() => (globalThis as unknown as Win).S.model)).toBe('custom');
  expect(await page.evaluate(() => (globalThis as unknown as Win).S.A)).toBe('[1 1; -6 -4]');
});

test('the Lyapunov function: P, the verdict, V along the motion and the level curves; an unstable system', async ({
  page,
}) => {
  await open(page, '', 'one');
  await set(page, { model: 'msd', x0: '[1 0]', input: 'none', panels: ['lyapPanel'] });
  await expect(page.locator('#lyapInfo .verdict.stable')).toBeVisible();
  await expect(page.locator('#lyapPlot')).toBeVisible();
  await expect(page.locator('#lyapPlane')).toBeVisible();
  await page.fill('#lyapQ', '[2 1]');
  await page.locator('#lyapQ').dispatchEvent('change');
  await expect(page.locator('#lyapInfo .verdict.stable')).toBeVisible();
  // the pendulum without control: not asymptotically stable, no level curves (four states)
  await set(page, { model: 'pendulum', x0: '[0 0.1 0 0]' });
  await page.fill('#lyapQ', '');
  await page.locator('#lyapQ').dispatchEvent('change');
  await expect(page.locator('#lyapInfo')).toBeVisible();
  await expect(page.locator('#lyapPlane')).toBeHidden();
  // with a state feedback: the closed loop, stable
  await set(page, { control: 'statefb', gainBy: 'poles', poles: '-2, -3, -4, -5' });
  await expect(page.locator('#lyapInfo')).toContainText('閉ループ');
  await expect(page.locator('#lyapInfo .verdict.stable')).toBeVisible();
});
