// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Panels in separate windows (494-panel-windows.ts): ⧉ opens a panel in a new window, as tall as the window, kept up to
// date and zoomed as in the page; ↩ or closing the window brings it back; the views keep one panel; the windows open when the page is left
// are opened again from View settings
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

const inViews = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll('main > .views section:not([hidden])')].map(c => c.id));

test('a panel in a separate window: kept up to date, zoomed there, back by ↩ or by closing the window', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page, '', 'one');
  const [win] = await Promise.all([page.context().waitForEvent('page'), page.click('#timePanel .pwin-out')]);
  await expect(win.locator('#timePanel canvas.plot')).toBeVisible();
  expect(await inViews(page)).not.toContain('timePanel');
  await expect(win.locator('#timePanel .pwin-in')).toBeVisible();
  await expect(win.locator('#timePanel .pclose')).toBeHidden();
  // as tall as its window, and taller with it (its plot too)
  const fills = () => win.evaluate(() => innerHeight - 24 - document.getElementById('timePanel')!.offsetHeight);
  await expect.poll(async () => Math.abs(await fills())).toBeLessThan(3);
  await win.setViewportSize({ width: 900, height: 800 });
  await expect.poll(async () => Math.abs(await fills())).toBeLessThan(3);
  expect((await win.locator('#timePanel canvas.plot').boundingBox())!.height).toBeGreaterThan(600);
  // its input changes the settings of the page, and its plot is drawn again
  await win.fill('#tEnd', '12');
  await win.locator('#tEnd').dispatchEvent('change');
  await expect.poll(() => page.evaluate(() => (globalThis as unknown as { S: { tEnd: number } }).S.tEnd)).toBe(12);
  // the wheel zooms its plot, as in the page: the button of the whole plot then stands out
  const c = (await win.locator('#timePanel canvas.plot').boundingBox())!;
  await win.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await win.mouse.wheel(0, -300);
  await win.mouse.move(c.x + c.width / 2 + 5, c.y + c.height / 2);
  await expect(win.locator('#plotTools [data-z="fit"]')).toHaveClass(/on/);
  // ↩: back in the page, the window closed
  await win.click('#timePanel .pwin-in');
  await expect.poll(() => win.isClosed()).toBe(true);
  expect(await inViews(page)).toContain('timePanel');
  // back at the height of the page (none set by its bottom edge)
  expect(await page.evaluate(() => document.getElementById('timePanel')!.style.getPropertyValue('--ph'))).toBe('');
  // closing the window brings it back too
  const [w2] = await Promise.all([page.context().waitForEvent('page'), page.click('#sysPanel .pwin-out')]);
  await expect(w2.locator('#sysPanel')).toBeVisible();
  await w2.close();
  await expect.poll(() => inViews(page)).toContain('sysPanel');
});

test('the views keep one panel; the windows open when the page is left are opened again', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page, '', 'one');
  const [w1] = await Promise.all([page.context().waitForEvent('page'), page.click('#timePanel .pwin-out')]);
  await expect(w1.locator('#timePanel')).toBeVisible();
  await Promise.all([page.context().waitForEvent('page'), page.click('#sysPanel .pwin-out')]);
  // the block diagram is the last panel in the views
  await expect(page.locator('#blockPanel .pwin-out')).toBeDisabled();
  await expect(page.locator('#blockPanel .pside-in')).toBeDisabled();
  // the page reloaded: its windows closed, offered again in View settings
  await page.reload();
  await expect.poll(() => page.context().pages().length).toBe(1);
  await page.click('#viewMenuBtn');
  await expect(page.locator('#reopenWindows')).toBeVisible();
  const opened: Page[] = [];
  page.context().on('page', p => opened.push(p));
  await page.click('#reopenWindows');
  await expect.poll(() => opened.length).toBeGreaterThan(0);
  await expect(opened[0].locator('section.card')).toBeVisible();
});

test('a section of the settings in a separate window: its inputs change the page; a note left in the settings panel', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page, '', 'one');
  const [win] = await Promise.all([
    page.context().waitForEvent('page'),
    page.click('.scard[data-card="plant"] > .pwin-out'),
  ]);
  await expect(win.locator('#model')).toBeVisible();
  // the note in the settings panel, where the section was
  await expect(page.locator('#settings .pop-note[data-card="plant"]')).toBeVisible();
  // its inputs are the settings of the page
  const before = await page.evaluate(() => (globalThis as unknown as { S: { model: string } }).S.model);
  await win.selectOption('#model', { index: 1 });
  await expect
    .poll(() => page.evaluate(() => (globalThis as unknown as { S: { model: string } }).S.model))
    .not.toBe(before);
  // another section chosen in the menu System setup: shown in the settings panel, the plant stays in its window
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="controller"]');
  await expect(page.locator('#settings .scard[data-card="controller"]')).toBeVisible();
  await expect(page.locator('#settings .pop-note')).toBeHidden();
  await expect(win.locator('#model')).toBeVisible();
  // the plant chosen again: its note, whose button brings it back
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="plant"]');
  await page.click('#settings .pop-note button >> nth=1');
  await expect.poll(() => win.isClosed()).toBe(true);
  await expect(page.locator('#settings .scard[data-card="plant"] #model')).toBeVisible();
  await expect(page.locator('#settings .pop-note')).toHaveCount(0);
  // ↩ in its window too
  const [w2] = await Promise.all([
    page.context().waitForEvent('page'),
    page.click('.scard[data-card="plant"] > .pwin-out'),
  ]);
  await w2.click('.scard > .pwin-in');
  await expect.poll(() => w2.isClosed()).toBe(true);
  await expect(page.locator('#settings .scard[data-card="plant"] #model')).toBeVisible();
});

test('the user manual in a separate window: Help shows it there; ↩ brings it back to its dialog', async ({ page }) => {
  await open(page, '', 'one');
  await page.click('#openManual');
  const [win] = await Promise.all([page.context().waitForEvent('page'), page.click('#manualOut')]);
  await expect(win.locator('#manualBody h1')).toBeVisible();
  await expect(page.locator('#manualDlg')).toBeHidden();
  // Help while it is in its window: the window, not the dialog
  await page.click('#openManual');
  await expect(page.locator('#manualDlg')).toBeHidden();
  await win.click('.manual-back');
  await expect.poll(() => win.isClosed()).toBe(true);
  await page.click('#openManual');
  await expect(page.locator('#manualDlg #manualBody h1')).toBeVisible();
});
