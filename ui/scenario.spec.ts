// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';

test('the name and task of a scenario: written from the menu File, shown in the banner, hidden by ×, kept in a link', async ({
  page,
}) => {
  await open(page, '', 'one');
  await expect(page.locator('#scenarioBanner')).toBeHidden();
  // the section opened from the menu File
  await page.click('#fileMenuBtn');
  await page.click('#scenarioEdit');
  await expect(page.locator('#scTitle')).toBeVisible();
  await expect(page.locator('#scTitle')).toBeFocused();
  await expect(page.locator('#sysMenuList [data-card="scenario"]')).toHaveCount(0);
  await page.fill('#scTitle', 'Exercise 3');
  await page.fill('#scText', 'Place the poles at −2 ± 2j.\n\nWhat is K?');
  const banner = page.locator('#scenarioBanner');
  await expect(banner).toBeVisible();
  await expect(page.locator('#sbTitle')).toHaveText('Exercise 3');
  await expect(page.locator('#sbText p')).toHaveCount(2);
  // hidden by ×, shown again when the task changes
  await page.click('#sbClose');
  await expect(banner).toBeHidden();
  await page.fill('#scText', 'Place the poles at −3 ± 3j.');
  await expect(banner).toBeVisible();
  // a link opens with them
  const hash = await page.evaluate(() => (globalThis as unknown as { linkHash: (l: string) => string }).linkHash('ja'));
  await open(page, hash, 'one');
  await expect(page.locator('#sbTitle')).toHaveText('Exercise 3');
  await expect(page.locator('#sbText')).toContainText('−3 ± 3j');
  // the banner's Edit opens the section; reset to defaults clears them
  await page.click('#sbEdit');
  await expect(page.locator('#scText')).toHaveValue('Place the poles at −3 ± 3j.');
  await page.click('#fileMenuBtn');
  await page.click('#reset');
  await expect(banner).toBeHidden();
});
