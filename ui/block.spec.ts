// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The panel of the block diagram (434-block-view.ts): drawn again from the parts the settings use, in the language
// of the page, and a part going to the input of its settings (a click, or Enter)
import { test, expect, open } from './fixtures.ts';

test('the block diagram follows the settings, and a part shows its settings', async ({ page }) => {
  await open(page);
  const box = page.locator('#blockBox');
  await expect(box.locator('svg')).toBeVisible();
  await expect(box.locator('[data-go="control"]')).toHaveCount(0);
  await page.selectOption('#model', 'dcmotor');
  await page.selectOption('#control', 'integral');
  await page.selectOption('#observer', 'full');
  await expect(box.locator('[data-go="control"]')).toHaveCount(3);
  await expect(box).toContainText('オブザーバ');
  await page.check('#sampleOn');
  await expect(box).toContainText('零次ホールド');
  await expect(box).toContainText('ディジタル制御器');
  // a click on the observer: its list of the settings, with the focus
  await box.locator('[data-go="observer"]').click();
  await expect(page.locator('#observer')).toBeFocused();
  // Enter on the plant: the list of the models
  await box.locator('[data-go="model"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#model')).toBeFocused();
  // the language of the page
  await page.selectOption('#langSel', 'en');
  await expect(box).toContainText('Observer');
  await expect(box.locator('[data-go="observer"] title')).toHaveText('Show the settings of Observer');
});
