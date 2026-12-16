// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';

test('the Bode plot: the plant, the closed loop and the loop with its margins; the tooltip in rad/s', async ({
  page,
}) => {
  await open(page, '', 'one');
  await page.click('#analysisMenuBtn');
  await page.click('#analysisMenuList [data-panel="bodePanel"]');
  await page.keyboard.press('Escape');
  // without control: the plant alone
  await expect(page.locator('#bodeKind option')).toHaveCount(1);
  await expect(page.locator('#bodeInfo table')).toHaveCount(0);
  // state feedback with high gains: the loop crosses 0 dB, its phase margin shown
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="controller"]');
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-20, -30');
  await page.press('#poles', 'Enter');
  await expect(page.locator('#bodeKind option')).toHaveCount(3);
  await page.selectOption('#bodeKind', 'loop');
  await expect(page.locator('#bodeIo')).toBeHidden();
  await expect(page.locator('#bodeInfo')).toContainText('位相余裕');
  await expect(page.locator('#bodeInfo')).toContainText('rad/s');
  // the tooltip gives ω, not its logarithm
  await page.locator('#bodeMag').scrollIntoViewIfNeeded();
  const b = (await page.locator('#bodeMag').boundingBox())!;
  let shown = false;
  for (let f = 0.02; f < 0.98 && !shown; f += 0.01) {
    await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * f);
    shown = await page.locator('#plotTip').isVisible();
  }
  expect(shown).toBe(true);
  const w = Number((await page.locator('#plotTip').innerText()).split('\n')[0].split(': ')[1]);
  expect(w).toBeGreaterThan(0.5);
  // the closed loop: the input and output can be chosen again (shown when the system has several)
  await page.selectOption('#bodeKind', 'closed');
  await expect(page.locator('#bodeIo')).not.toHaveAttribute('hidden', '');
});
