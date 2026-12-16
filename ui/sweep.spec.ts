// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';

test('the parameter sweep: a row and a curve for each value, the values written, a row clicked put in the settings', async ({
  page,
}) => {
  await open(page, '', 'one');
  await page.click('#analysisMenuBtn');
  await page.click('#analysisMenuList [data-panel="sweepPanel"]');
  await page.keyboard.press('Escape');
  // without control: a parameter of the model, four values around its value
  const rows = page.locator('#sweepTable tr[data-row]');
  await expect(rows).toHaveCount(4);
  await expect(page.locator('#sweepTable')).toContainText('（今）');
  // state feedback: the gain, with three values written
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="controller"]');
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-3, -4');
  await page.press('#poles', 'Enter');
  await page.selectOption('#sweepParam', 'gain');
  await page.fill('#sweepVals', '1 2 2 -1 4');
  await page.press('#sweepVals', 'Enter');
  await expect(page.locator('#sweepVals')).toHaveValue('1, 2, 4');
  await expect(rows).toHaveCount(3);
  await expect(page.locator('#sweepLegend span')).toHaveCount(3);
  await rows.nth(1).click();
  const st = await page.evaluate(() => (globalThis as unknown as { S: { gainBy: string; K: string } }).S);
  expect(st.gainBy).toBe('gain');
  expect(st.K).toMatch(/^\[/);
  // an input drawn instead of an output
  await page.selectOption('#sweepVar', 'u:0');
  await expect(page.locator('#sweepVar')).toHaveValue('u:0');
});
