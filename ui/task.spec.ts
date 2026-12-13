// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Design tasks: starting a task sets the plant and the conditions, the panel grades every change, the reference
// design meets the task, a changed plant is found, and the task is kept in a link
import { test, expect, open } from './fixtures.ts';

type Win = { S: { model: string; control: string; task: { kind: string; n: number } } };
const settings = (page: import('@playwright/test').Page) => page.evaluate(() => (globalThis as unknown as Win).S);

test('a task of the integral servo: start, design by hand, the reference design', async ({ page }) => {
  await open(page);
  await expect(page.locator('#taskPanel')).toBeHidden();
  await expect(page.locator('#taskBox')).toBeHidden();
  await page.selectOption('#taskKind', 'servo');
  await expect(page.locator('#taskBox')).toBeVisible();
  await page.fill('#taskN', '2');
  await page.press('#taskN', 'Enter');
  await page.click('#taskStart');
  await expect(page.locator('#taskTitle')).toHaveText('設計課題 2：DC モーターの積分型サーボ系');
  await expect(page.locator('#taskVerdict')).toHaveText('まだ満たしていない項目がある．');
  const s = await settings(page);
  expect(s.model).toBe('dcmotor');
  expect(s.control).toBe('none');
  // an integral servo with slow poles: the structure is right, the settling time is not
  await page.selectOption('#control', 'integral');
  await page.fill('#poles', '-0.5, -0.6, -0.7');
  await expect(page.locator('#taskInfo tr').nth(1)).toContainText('✓');
  await expect(page.locator('#taskVerdict')).toHaveText('まだ満たしていない項目がある．');
  // the reference design meets every specification
  await page.click('#taskRef');
  await expect(page.locator('#taskVerdict')).toHaveText('構成と仕様をすべて満たしている．');
  await expect(page.locator('#taskInfo b.ng')).toHaveCount(0);
  // a change of the plant is found
  await page.locator('#paramBox input').first().fill('9');
  await expect(page.locator('#taskInfo .err')).toContainText('制御対象または課題の条件が変わっている');
  await page.click('#taskStart');
  await expect(page.locator('#taskInfo .err')).toHaveCount(0);
});

test('the pendulum is graded on the model before linearization too; the task is kept in a link', async ({ page }) => {
  await open(page);
  await page.selectOption('#taskKind', 'pendulum');
  await page.click('#taskRef');
  await expect(page.locator('#taskInfo')).toContainText('線形化する前');
  await expect(page.locator('#taskVerdict')).toHaveText('構成と仕様をすべて満たしている．');
  const hash = await page.evaluate(() => {
    const g = globalThis as unknown as { linkHash: (l: string) => string };
    return g.linkHash('en');
  });
  await open(page, hash);
  await expect(page.locator('#taskTitle')).toHaveText('Design task 1: Cart inverted pendulum (integral servo)');
  expect((await settings(page)).task).toEqual({ kind: 'pendulum', n: 1 });
  await page.selectOption('#taskKind', 'none');
  await expect(page.locator('#taskPanel')).toBeHidden();
});
