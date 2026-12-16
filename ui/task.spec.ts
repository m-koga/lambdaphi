// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Design tasks: starting a task sets the plant and the conditions, the panel grades every change, the reference
// design meets the task, a changed plant is found, and the task is kept in a link
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

// a design task chosen in the menu Controller design (none: no task)
async function chooseTask(page: Page, kind: string) {
  await page.click('#designMenuBtn');
  await page.click(`#designMenuList [data-task="${kind}"]`);
}

type Win = { S: { model: string; control: string; task: { kind: string; n: number } } };
const settings = (page: import('@playwright/test').Page) => page.evaluate(() => (globalThis as unknown as Win).S);

test('a task of the integral servo: start, design by hand, the reference design', async ({ page }) => {
  await open(page);
  await expect(page.locator('#taskPanel')).toBeHidden();
  await page.selectOption('#control', 'statefb');
  await expect(page.locator('#designMenuBtn .mb-full')).toHaveText('演習');
  await page.click('#designMenuBtn');
  await expect(page.locator('#designMenuList [role="menuitemradio"]')).toHaveText([
    '平衡点のまわりの線形化',
    '行列指数関数と零入力応答',
    '固有値と安定性',
    '状態方程式の伝達関数',
    '2 次系の応答の仕様',
    '可制御性と可観測性',
    '状態フィードバックによる極配置',
    '積分型サーボ系のゲイン',
    'オブザーバのゲイン',
    'オブザーバを使う閉ループの極',
    '1 次系の最適制御（LQR）',
    '零次ホールドによる離散化',
    '離散時間系の安定性',
    '有限整定制御',
    '相対ゲイン行列',
    'DC モーターの積分型サーボ系',
    'オブザーバを使う状態フィードバック',
    '台車型倒立振子（積分型サーボ系）',
    'DC モーターのディジタル制御',
    'なし（演習をしない）',
  ]);
  // the topics numbered in the order of the chapters
  await expect(page.locator('#designMenuList .menu-head').first()).toHaveText('モデルと状態方程式の解');
  await expect(page.locator('#designMenuList .menu-head')).toHaveCount(9);
  // a task chosen is started at once: the plant and the conditions of task 1 set, the control removed
  await page.click('#designMenuList [data-task="servo"]');
  await expect(page.locator('#taskPanel')).toBeVisible();
  await expect(page.locator('#taskTitle')).toHaveText('設計課題 1：DC モーターの積分型サーボ系');
  await expect(page.locator('#taskInfo .err')).toHaveCount(0);
  await expect(page.locator('#designMenuList [data-task="servo"]')).toHaveAttribute('aria-checked', 'true');
  const first = await page.evaluate(() => JSON.stringify((globalThis as unknown as { S: object }).S));
  expect(JSON.parse(first).control).toBe('none');
  // another number sets the plant and the conditions of its own
  await page.fill('#taskN', '2');
  await page.press('#taskN', 'Enter');
  await expect(page.locator('#taskInfo .err')).toHaveCount(0);
  const second = await page.evaluate(() =>
    JSON.stringify((globalThis as unknown as { S: { params: object } }).S.params),
  );
  expect(second).not.toBe(JSON.stringify(JSON.parse(first).params));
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
  await chooseTask(page, 'pendulum');
  expect((await settings(page)).model).toBe('pendulum');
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
  await chooseTask(page, 'none');
  await expect(page.locator('#taskPanel')).toBeHidden();
});
