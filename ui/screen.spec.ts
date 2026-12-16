// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

// the panels shown in each row of the page
const shownRows = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main > .views > .prow')]
      .map(r => [...r.children].filter(c => !c.classList.contains('off') && !(c as HTMLElement).hidden).map(c => c.id))
      .filter(r => r.length),
  );

test('a panel closed by its ×, and shown again from its menu', async ({ page }) => {
  await open(page, '', 'one');
  await expect(page.locator('#timePanel')).not.toHaveClass(/\boff\b/);
  await page.click('#timePanel .pclose');
  await expect(page.locator('#timePanel')).toHaveClass(/\boff\b/);
  expect(await page.evaluate(() => (globalThis as unknown as { S: { panels: string[] } }).S.panels)).not.toContain(
    'timePanel',
  );
  await page.click('#plotMenuBtn');
  await expect(page.locator('#plotMenuList [data-panel="timePanel"]')).toHaveAttribute('aria-checked', 'false');
  await page.click('#plotMenuList [data-panel="timePanel"]');
  await expect(page.locator('#timePanel')).not.toHaveClass(/\boff\b/);
});

test('the presets of View settings: one a row, two side by side, side by side', async ({ page }) => {
  await open(page, '', 'one');
  for (const id of ['eigPanel', 'coPanel']) {
    await page.click('#analysisMenuBtn');
    await page.click(`#analysisMenuList [data-panel="${id}"]`);
    await page.keyboard.press('Escape');
  }
  const choose = async (p: string) => {
    await page.click('#viewMenuBtn');
    await page.click(`#viewMenuList [data-preset="${p}"]`);
  };
  await choose('1');
  let rows = await shownRows(page);
  expect(rows[0]).toEqual(['blockPanel']);
  expect(rows.every(r => r.length === 1)).toBe(true);
  expect(rows.flat().length).toBe(5);
  await choose('2');
  rows = await shownRows(page);
  expect(rows.map(r => r.length)).toEqual([1, 2, 2]);
  await choose('row');
  rows = await shownRows(page);
  expect(rows.map(r => r.length)).toEqual([1, 4]);
  // the layout kept in the browser
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('lambdaphi-layout-v2') ?? '{}'));
  expect((saved.rows as string[][]).some(r => r.length === 4)).toBe(true);
});

test('the menu bar: an icon on each button, the short names on a narrow screen', async ({ page }) => {
  await open(page, '', 'one');
  await expect(page.locator('.toolbar .mb-ic')).toHaveCount(7);
  await expect(page.locator('#sysMenuBtn .mb-full')).toBeVisible();
  await page.setViewportSize({ width: 700, height: 800 });
  await expect(page.locator('#sysMenuBtn .mb-short')).toHaveText('系');
  await expect(page.locator('#sysMenuBtn .mb-short')).toBeVisible();
  await expect(page.locator('#sysMenuBtn .mb-full')).toBeHidden();
});

test('a smartphone: the bar at the bottom shows the settings or the views; the menus show what they act on', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, '', 'one');
  await expect(page.locator('#phoneBar')).toBeVisible();
  await expect(page.locator('#side')).toBeHidden();
  await expect(page.locator('#timePanel')).toBeVisible();
  await page.click('#phoneBar [data-m="set"]');
  await expect(page.locator('#side')).toBeVisible();
  await expect(page.locator('#timePanel')).toBeHidden();
  // a panel chosen: the views
  await page.click('#analysisMenuBtn');
  await page.click('#analysisMenuList [data-panel="eigPanel"]');
  await page.keyboard.press('Escape');
  await expect(page.locator('#eigPanel')).toBeVisible();
  await expect(page.locator('#side')).toBeHidden();
  // a section of the settings chosen: the settings
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="controller"]');
  await expect(page.locator('#control')).toBeVisible();
  // wider: both, and no bar
  await page.setViewportSize({ width: 1300, height: 800 });
  await expect(page.locator('#phoneBar')).toBeHidden();
  await expect(page.locator('#side')).toBeVisible();
  await expect(page.locator('#timePanel')).toBeVisible();
});

test('the icon: in the header, as the favicon and as the home-screen icon', async ({ page }) => {
  await open(page, '', 'one');
  await expect(page.locator('header .app-logo svg')).toBeVisible();
  expect(await page.getAttribute('link[rel="icon"]', 'href')).toMatch(/^data:image\/svg\+xml,/);
  expect(await page.getAttribute('link[rel="apple-touch-icon"]', 'href')).toMatch(/^data:image\/png;base64,/);
});

test('a narrow window: the panels stay at the right of the settings, which narrow first; one column on a smartphone', async ({
  page,
}) => {
  const place = () =>
    page.evaluate(() => {
      const s = document.getElementById('settings')!.getBoundingClientRect(),
        v = document.querySelector('main > .views')!.getBoundingClientRect();
      return {
        side: s.width,
        right: s.right,
        left: v.left,
        views: v.width,
        scroll: document.documentElement.scrollWidth,
      };
    });
  await page.setViewportSize({ width: 1100, height: 800 });
  await open(page, '', 'one');
  for (const w of [1100, 800, 660]) {
    await page.setViewportSize({ width: w, height: 800 });
    await expect.poll(async () => (await place()).left > (await place()).right).toBe(true);
    const p = await place();
    expect(p.side).toBeGreaterThanOrEqual(219);
    expect(p.views).toBeGreaterThanOrEqual(299);
    expect(p.scroll).toBeLessThanOrEqual(w);
  }
  expect((await place()).side).toBeLessThan(340);
  // a smartphone: the settings or the views, chosen in the bar at the bottom
  await page.setViewportSize({ width: 600, height: 800 });
  await expect(page.locator('#phoneBar')).toBeVisible();
});

test('the header: the name and its subtitle; the version opens the change log', async ({ page }) => {
  await open(page, '', 'one');
  await expect(page.locator('header .app-sub')).toHaveText('現代制御シミュレーター');
  await expect(page.locator('header p')).toHaveCount(0);
  const v = await page.locator('#ver').textContent();
  await page.click('#ver');
  await expect(page.locator('#logDlg')).toBeVisible();
  await expect(page.locator('#logHead')).toHaveText('更新履歴');
  await expect(page.locator('#logBody h3').first()).toContainText(v!);
  expect(await page.locator('#logBody h3').count()).toBeGreaterThan(10);
  await page.click('#closeLog');
  await expect(page.locator('#logDlg')).toBeHidden();
});
