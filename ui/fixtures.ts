// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The common setup of the browser tests: the built page (index.html) opened from the disk, an empty storage, and a
// failure on any error of the page
import path from 'node:path';
import { test as base, expect, type Page } from '@playwright/test';

export const PAGE = 'file://' + path.join(import.meta.dirname, '..', 'index.html');
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e)));
    // a page opened from the disk cannot load the web fonts: those requests are left out
    await page.route(/^https?:/, r => r.abort());
    await use(page);
    expect(errors).toEqual([]);
  },
});
export { expect };
/** Opens the page (with an address after '#', if given) and waits for the first results */
export async function open(page: Page, hash = '') {
  await page.goto(PAGE + hash);
  await page.waitForFunction(() => (globalThis as unknown as { lastResult: unknown }).lastResult !== null);
}
