// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';

test('the dominant poles: the formulas beside the response, and the poles placed from ζ and ωn or the specifications', async ({
  page,
}) => {
  await open(page, '', 'one');
  await page.click('#analysisMenuBtn');
  await page.click('#analysisMenuList [data-panel="dominantPanel"]');
  await page.keyboard.press('Escape');
  await expect(page.locator('#dominantPanel')).toBeVisible();
  // the DC motor without control: two real poles
  await expect(page.locator('#domInfo')).toContainText('τ =');
  // ζ = 0.5, ωn = 3 placed by state feedback: the formulas and the response agree (a second-order system)
  await page.fill('#domZeta', '0.5');
  await page.fill('#domWn', '3');
  await expect(page.locator('#domPoles')).toContainText('-1.5±2.598j');
  await page.click('#domUse');
  await expect(page.locator('#domInfo')).toContainText('ζ = 0.5');
  const cells = page.locator('#domInfo table.dom tr').nth(1).locator('td');
  await expect(cells.nth(0)).toHaveText('16.3');
  await expect(cells.nth(1)).toHaveText('16.3');
  expect(await page.evaluate(() => (globalThis as unknown as { S: { control: string; poles: string } }).S.poles)).toBe(
    '-1.5±2.598j',
  );
  // from the design specifications: 10 % and 2 s
  await page.click('#domFromSpec');
  await expect(page.locator('#domPoles')).toContainText('設計仕様');
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="spec"]');
  await page.fill('#specOs', '10');
  await page.press('#specOs', 'Enter');
  await page.fill('#specTs', '2');
  await page.press('#specTs', 'Enter');
  await page.click('#domFromSpec');
  await expect(page.locator('#domZeta')).toHaveValue('0.5912');
  await expect(page.locator('#domWn')).toHaveValue('3.383');
});
