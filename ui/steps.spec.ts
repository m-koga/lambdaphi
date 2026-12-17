// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';

test('the calculation steps: chosen in the panel, pole placement offered once its poles are written, and its K the panel’s', async ({
  page,
}) => {
  await open(page, '', 'one');
  await page.click('#analysisMenuBtn');
  await page.click('#analysisMenuList [data-panel="stepsPanel"]');
  await page.keyboard.press('Escape');
  await expect(page.locator('#stepsPanel')).toBeVisible();
  // the characteristic polynomial of the DC motor at first, with its eigenvalues and the verdict of stability
  await expect(page.locator('#stepsKind')).toHaveValue('charpoly');
  await expect(page.locator('#stepsBody li')).toHaveCount(6);
  await expect(page.locator('#stepsBody')).toContainText('漸近安定');
  // the controllability matrix: its rank and the verdict
  await page.selectOption('#stepsKind', 'ctrb');
  await expect(page.locator('#stepsBody')).toContainText('可制御である');
  await expect(page.locator('#stepsBody sub').first()).toHaveText('c');
  // without control no pole placement; with a state feedback by its poles, the steps end with the check
  expect(await page.locator('#stepsKind option[value="place"]').count()).toBe(0);
  await page.evaluate(() => {
    const g = globalThis as unknown as { S: Record<string, unknown>; update: () => void };
    Object.assign(g.S, { control: 'statefb', gainBy: 'poles', poles: '-4, -5' });
    g.update();
  });
  await page.selectOption('#stepsKind', 'place');
  await expect(page.locator('#stepsBody')).toContainText('A − BK の特性多項式');
  const K = await page.evaluate(() =>
    (globalThis as unknown as { lastResult: { K: number[][] } }).lastResult.K[0].map(x => Number(x.toPrecision(4))),
  );
  const row = page.locator('#stepsBody li').nth(5).locator('table').last().locator('td');
  await expect(row).toHaveText(K.map(String));
  // the choice is kept while the settings change; a choice the settings no longer allow falls back
  await page.evaluate(() => {
    const g = globalThis as unknown as { S: Record<string, unknown>; update: () => void };
    g.S.control = 'none';
    g.update();
  });
  await expect(page.locator('#stepsKind')).toHaveValue('charpoly');
});
