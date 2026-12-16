// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

// the box of a canvas, brought into view
async function boxOf(page: Page, id: string) {
  await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  return (await page.locator(`#${id}`).boundingBox())!;
}
const fitOn = (page: Page) => page.locator('#plotTools [data-z="fit"]');

test('a plot zoomed by the wheel and the buttons, moved by a drag, shown whole by a double-click', async ({ page }) => {
  await open(page, '', 'one');
  const b = await boxOf(page, 'timePlot'),
    cx = b.x + b.width / 2,
    cy = b.y + b.height / 2;
  await page.mouse.move(cx, cy);
  await expect(page.locator('#plotTools')).toBeVisible();
  await expect(fitOn(page)).not.toHaveClass(/on/);
  await page.mouse.wheel(0, -300);
  await page.mouse.move(cx + 2, cy);
  await expect(fitOn(page)).toHaveClass(/on/);
  // the whole plot again by a double-click, zoomed again by the button ＋, whole by the button
  await page.mouse.dblclick(cx, cy);
  await page.mouse.move(cx + 3, cy);
  await expect(fitOn(page)).not.toHaveClass(/on/);
  await page.click('#plotTools [data-z="in"]');
  await expect(fitOn(page)).toHaveClass(/on/);
  await page.click('#plotTools [data-z="fit"]');
  await expect(fitOn(page)).not.toHaveClass(/on/);
  // a drag moves it
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx - 60, cy + 20, { steps: 4 });
  await page.mouse.up();
  await page.mouse.move(cx + 1, cy);
  await expect(fitOn(page)).toHaveClass(/on/);
});

test('the tooltip gives the values of the point near the pointer, with the name of its curve', async ({ page }) => {
  await open(page, '', 'one');
  const b = await boxOf(page, 'timePlot');
  let shown = false;
  for (let f = 0.05; f < 0.95 && !shown; f += 0.01) {
    await page.mouse.move(b.x + b.width * 0.4, b.y + b.height * f);
    shown = await page.locator('#plotTip').isVisible();
  }
  expect(shown).toBe(true);
  await expect(page.locator('#plotTip')).toContainText('時間 t (s): ');
  await page.mouse.move(5, 5);
  await expect(page.locator('#plotTip')).toBeHidden();
});

test('a drag on the pole locus moves it and puts nothing in the settings', async ({ page }) => {
  await open(page, '', 'one');
  await page.click('#analysisMenuBtn');
  await page.click('#analysisMenuList [data-panel="locusPanel"]');
  await page.keyboard.press('Escape');
  const before = await page.evaluate(() => JSON.stringify((globalThis as unknown as { S: unknown }).S));
  const b = await boxOf(page, 'locusPlot'),
    cx = b.x + b.width / 2,
    cy = b.y + b.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 50, cy + 30, { steps: 5 });
  await page.mouse.up();
  const after = await page.evaluate(() => JSON.stringify((globalThis as unknown as { S: unknown }).S));
  expect(after).toBe(before);
});
