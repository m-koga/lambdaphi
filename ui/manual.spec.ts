// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The user manual: the button opens it in the language of the page, its links move inside it without changing the
// address (which holds the settings), and it closes
import { test, expect, open } from './fixtures.ts';

test('the manual opens in the language of the page and its links stay inside it', async ({ page }) => {
  await open(page);
  await expect(page.locator('#openManual')).toHaveText('使い方');
  await page.click('#openManual');
  const dlg = page.locator('#manualDlg');
  await expect(dlg).toBeVisible();
  await expect(page.locator('#manualBody h1')).toHaveText('LambdaPhi 利用者マニュアル');
  const url = page.url();
  await page.locator('#manualBody a[href="#8-設計課題と自己採点の演習"]').click();
  await expect(page.locator('#manualBody h2[id="8-設計課題と自己採点の演習"]')).toBeInViewport();
  expect(page.url()).toBe(url);
  await page.click('#closeManual');
  await expect(dlg).toBeHidden();
  await page.selectOption('#langSel', 'en');
  await page.click('#openManual');
  await expect(page.locator('#manualBody h1')).toHaveText('LambdaPhi User Manual');
  await expect(page.locator('#manualBody img')).toHaveCount(0);
});
