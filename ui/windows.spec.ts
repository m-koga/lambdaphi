// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Panels in separate windows (494-panel-windows.ts): ⧉ opens a panel in a new window, kept up to date and zoomed as in
// the page; ↩ or closing the window brings it back; the views keep one panel; the windows open when the page is left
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
