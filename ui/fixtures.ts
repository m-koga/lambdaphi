// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The common setup of the browser tests: the built page (index.html) opened from the disk, an empty storage, and a
// failure on any error of the page; with COV_DIR set (npm run coverage), the JavaScript coverage of each test is
// written there
import fs from 'node:fs';
import path from 'node:path';
import { test as base, expect, type Page } from '@playwright/test';

export const PAGE = 'file://' + path.join(import.meta.dirname, '..', 'index.html');
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e)));
    // a page opened from the disk cannot load the web fonts: those requests are left out
    await page.route(/^https?:/, r => r.abort());
    if (process.env.COV_DIR) await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await use(page);
    if (process.env.COV_DIR)
      fs.writeFileSync(
        path.join(process.env.COV_DIR, `${Date.now()}-${Math.random().toString(36).slice(2)}.json`),
        JSON.stringify(await page.coverage.stopJSCoverage()),
      );
    expect(errors).toEqual([]);
  },
});
export { expect };
/** Opens the page (with an address after '#', if given) and waits for the first results. The tests reach every input
 *  and every panel: unless sections is 'one' (the page as it opens: the tests of the menus System setup and Plots to
 *  show), every section of the settings is shown, not only the one chosen, and every panel */
export async function open(page: Page, hash = '', sections: 'all' | 'one' = 'all') {
  await page.goto(PAGE + hash);
  await page.waitForFunction(() => (globalThis as unknown as { lastResult: unknown }).lastResult !== null);
  if (sections === 'all') {
    await page.addStyleTag({ content: '#settings .scard[hidden] { display: block !important; }' });
    await page.evaluate(() => {
      const g = globalThis as unknown as { S: { panels: string[] }; PANEL_IDS: string[]; update: () => void };
      g.S.panels = [...g.PANEL_IDS];
      g.update();
    });
  }
}
