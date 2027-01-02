// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The common setup of the browser tests: the built page (index.html) opened from the disk, an empty storage, and a
// failure on any error of the page; with COV_DIR set (npm run coverage), the JavaScript coverage of each test is
// written there (also before each reload or navigation, which would lose it)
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
    const dir = process.env.COV_DIR;
    if (dir) {
      await page.coverage.startJSCoverage({ resetOnNavigation: false });
      // the coverage of a page is lost when it is left: written before each reload or navigation, then measured again
      const reload = page.reload.bind(page),
        goto = page.goto.bind(page);
      page.reload = async o => {
        await writeCoverage(page, dir, true);
        return reload(o);
      };
      page.goto = async (u, o) => {
        await writeCoverage(page, dir, true);
        return goto(u, o);
      };
    }
    await use(page);
    if (dir) await writeCoverage(page, dir, false);
    expect(errors).toEqual([]);
  },
});
export { expect };
// writes the JavaScript coverage of the page so far (COV_DIR), and measures it again if again
async function writeCoverage(page: Page, dir: string, again: boolean) {
  fs.writeFileSync(
    path.join(dir, `${Date.now()}-${Math.random().toString(36).slice(2)}.json`),
    JSON.stringify(await page.coverage.stopJSCoverage()),
  );
  if (again) await page.coverage.startJSCoverage({ resetOnNavigation: false });
}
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
