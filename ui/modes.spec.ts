// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';

test('the modes: a row for each mode, x(0) put on an eigenvector, a Jordan block refused', async ({ page }) => {
  await open(page, '', 'one');
  await page.click('#analysisMenuBtn');
  await page.click('#analysisMenuList [data-panel="modePanel"]');
  await page.keyboard.press('Escape');
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="controller"]');
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-2, -4');
  await page.press('#poles', 'Enter');
  const rows = page.locator('#modeInfo table.modes tr');
  await expect(rows).toHaveCount(3);
  await expect(page.locator('#modeLegend span')).toHaveCount(3);
  // the second eigenvector as x(0): the first mode is not excited
  await page.locator('#modeInfo button[data-mode="1"]').click();
  await expect(rows.nth(1).locator('td').nth(3)).toHaveText('0');
  const x0 = await page.evaluate(() => (globalThis as unknown as { S: { x0: string } }).S.x0);
  expect(x0).toMatch(/^\[/);
  // an output chosen instead of a state
  await page.selectOption('#modeVar', 'y:0');
  await expect(page.locator('#modeVar')).toHaveValue('y:0');
  // a double pole placed with one input
  await page.fill('#poles', '-2, -2');
  await page.press('#poles', 'Enter');
  await expect(page.locator('#modeInfo')).toContainText('ジョルダンブロック');
  await expect(rows).toHaveCount(0);
});
