// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The menu "System setup" (424-settings-cards.ts): the plant shown at first, one section at a time, the keys of the
// menu, the section kept in a link, a part of the block diagram opening its section, and the saturation of the input
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

// a design task chosen in the menu Controller design (none: no task)
async function chooseTask(page: Page, kind: string) {
  await page.click('#designMenuBtn');
  await page.click(`#designMenuList [data-task="${kind}"]`);
}

const shown = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('#settings .scard')].filter(c => !c.hidden).map(c => c.dataset.card),
  );

test('one section at a time, chosen in the menu System setup; the plant at first', async ({ page }) => {
  await open(page, '', 'one');
  expect(await shown(page)).toEqual(['plant']);
  await expect(page.locator('#sysMenuList')).toBeHidden();
  await page.click('#sysMenuBtn');
  const items = page.locator('#sysMenuList [role="menuitemradio"]');
  await expect(items).toHaveText([
    '制御対象',
    '制御器',
    '目標値（入力）',
    '外乱',
    '観測ノイズ',
    '操作量の飽和',
    '設計仕様',
  ]);
  await expect(items.first()).toHaveAttribute('aria-checked', 'true');
  await expect(items.first()).toBeFocused();
  await items.nth(1).click();
  await expect(page.locator('#sysMenuList')).toBeHidden();
  expect(await shown(page)).toEqual(['controller']);
  await expect(page.locator('#control')).toBeVisible();
  await expect(page.locator('#model')).toBeHidden();
  // the keys: Enter opens, down twice, Enter chooses; Escape closes with the focus back on the button
  await page.locator('#sysMenuBtn').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  expect(await shown(page)).toEqual(['disturbance']);
  await page.click('#sysMenuBtn');
  await page.keyboard.press('Escape');
  await expect(page.locator('#sysMenuList')).toBeHidden();
  await expect(page.locator('#sysMenuBtn')).toBeFocused();
  // a click elsewhere closes it
  await page.click('#sysMenuBtn');
  await page.click('#timePanel h2');
  await expect(page.locator('#sysMenuList')).toBeHidden();
});

test('the section is kept in a link; a part of the block diagram opens its section', async ({ page }) => {
  await open(page, '', 'one');
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="noise"]');
  const hash = await page.evaluate(() =>
    (globalThis as unknown as { linkHash: (lang: string) => string }).linkHash('ja'),
  );
  await open(page, hash.startsWith('#') ? hash : '#' + hash, 'one');
  expect(await shown(page)).toEqual(['noise']);
  // the plant of the block diagram: the section Plant, with the list of the models
  await page.locator('#blockBox [data-go="model"]').click();
  expect(await shown(page)).toEqual(['plant']);
  await expect(page.locator('#model')).toBeFocused();
});

test('the saturation of the input: each |u| at most u_max', async ({ page }) => {
  await open(page, '', 'one');
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="controller"]');
  await page.selectOption('#control', 'integral');
  const maxU = () =>
    page.evaluate(() => {
      const r = (globalThis as unknown as { lastResult: { response: { u: number[][] } } }).lastResult;
      return Math.max(...r.response.u.map(u => Math.max(...u.map(Math.abs))));
    });
  const free = await maxU();
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="saturation"]');
  await page.check('#satOn');
  await page.fill('#satMax', String(free / 4));
  expect(await maxU()).toBeLessThanOrEqual(free / 4 + 1e-12);
  await expect(page.locator('#blockBox')).toContainText('飽和');
  await page.fill('#satMax', '0');
  await expect(page.locator('#satMax')).toHaveClass(/bad/);
});

test('a design task chosen: started, its panel shown, the other panels and the section kept', async ({ page }) => {
  await open(page, '', 'one');
  await expect(page.locator('#taskPanel')).toBeHidden();
  await chooseTask(page, 'servo');
  await expect(page.locator('#taskPanel')).toBeVisible();
  await expect(page.locator('#timePanel')).toBeVisible();
  await expect(page.locator('#blockPanel')).toBeVisible();
  await expect(page.locator('#eigPanel')).toBeHidden();
  await expect(page.locator('#model')).toBeVisible();
});
