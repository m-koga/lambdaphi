// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';

test('the design specifications: set in their section, each ✓ or ✗ in their panel, the region drawn on the poles', async ({
  page,
}) => {
  await open(page, '', 'one');
  // the panel from the menu Analysis and design, at first with no specification
  await page.click('#analysisMenuBtn');
  await page.click('#analysisMenuList [data-panel="specPanel"]');
  await page.keyboard.press('Escape');
  await expect(page.locator('#specPanel')).toBeVisible();
  await expect(page.locator('#specInfo')).toContainText('仕様が設定されていない');
  // its button opens the section of the settings
  await page.click('#specEdit');
  await expect(page.locator('#specOs')).toBeVisible();
  // a servo with an integrator, and specifications: the poles -1, -2, -3 meet ζ and σ, the settling time not
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="controller"]');
  await page.selectOption('#control', 'integral');
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="spec"]');
  for (const [id, v] of [
    ['specZeta', '0.7'],
    ['specSigma', '1'],
    ['specTs', '0.5'],
  ]) {
    await page.fill(`#${id}`, v);
    await page.press(`#${id}`, 'Enter');
  }
  const rows = page.locator('#specInfo tr');
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(1)).toContainText('整定時間');
  await expect(rows.nth(1).locator('.ng')).toBeVisible();
  await expect(rows.nth(2).locator('.ok')).toBeVisible();
  await expect(rows.nth(3).locator('.ok')).toBeVisible();
  await expect(page.locator('.spec-verdict')).toHaveClass(/ng/);
  // a slow enough settling time: all met
  await page.fill('#specTs', '20');
  await page.press('#specTs', 'Enter');
  await expect(page.locator('.spec-verdict')).toHaveClass(/ok/);
  // kept in a link
  const hash = await page.evaluate(() => (globalThis as unknown as { linkHash: (l: string) => string }).linkHash('ja'));
  await open(page, hash, 'one');
  expect(
    await page.evaluate(() => (globalThis as unknown as { S: { spec: Record<string, number> } }).S.spec.zeta),
  ).toBe(0.7);
});
