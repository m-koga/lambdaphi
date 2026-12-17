// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

// a self-check exercise chosen in the menu Exercises
async function chooseQuiz(page: Page, kind: string) {
  await page.click('#designMenuBtn');
  await page.click(`#designMenuList [data-quiz="${kind}"]`);
}
// the true answers of the exercise shown, as the entries a student writes
const answers = (page: Page) =>
  page.evaluate(() => {
    const g = globalThis as unknown as {
      S: { quiz: { kind: string; n: number } };
      quizProblem: (k: string, n: number) => unknown;
      quizAnswers: (k: string, p: unknown) => { v: number | number[] }[];
    };
    return g.quizAnswers(g.S.quiz.kind, g.quizProblem(g.S.quiz.kind, g.S.quiz.n)).map(a => [a.v].flat().join(', '));
  });

test('a self-check exercise: chosen in the menu, checked, its answer and steps shown, the same for its number', async ({
  page,
}) => {
  await open(page, '', 'one');
  await expect(page.locator('#quizPanel')).toBeHidden();
  await chooseQuiz(page, 'eig');
  await expect(page.locator('#quizPanel')).toBeVisible();
  await expect(page.locator('#quizTitle')).toHaveText('自己採点の演習 1：固有値と安定性');
  await expect(page.locator('#designMenuList [data-quiz="eig"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#quizData')).toContainText('A =');
  // wrong entries, then the right ones
  await page.fill('#quizIn0', '100, 200');
  await page.click('#quizCheck');
  await expect(page.locator('#quizOut')).toContainText('2 問中');
  await expect(page.locator('#quizOut .ng').first()).toBeVisible();
  const right = await answers(page);
  for (const [i, v] of right.entries()) await page.fill(`#quizIn${i}`, v);
  await page.click('#quizCheck');
  await expect(page.locator('#quizOut')).toContainText('すべて正解');
  // the steps one at a time, then the button disabled
  await page.click('#quizStepsBtn');
  await expect(page.locator('#quizSteps li')).toHaveCount(1);
  await expect(page.locator('#quizStepsBtn')).toHaveText('次の手順');
  for (let i = 0; i < 3; i++) await page.click('#quizStepsBtn');
  await expect(page.locator('#quizSteps li')).toHaveCount(4);
  await expect(page.locator('#quizStepsBtn')).toBeDisabled();
  // another language: the entries kept, the result in it
  await page.selectOption('#langSel', 'en');
  await expect(page.locator('#quizTitle')).toHaveText('Self-check exercise 1: Eigenvalues and stability');
  await expect(page.locator('#quizIn0')).toHaveValue(right[0]);
  await expect(page.locator('#quizOut')).toContainText('All right');
  // another number: another problem, the entries emptied; back to 1: the same problem
  const data1 = await page.locator('#quizData').innerHTML();
  await page.fill('#quizN', '2');
  await page.press('#quizN', 'Enter');
  await expect(page.locator('#quizTitle')).toHaveText('Self-check exercise 2: Eigenvalues and stability');
  await expect(page.locator('#quizIn0')).toHaveValue('');
  await page.fill('#quizN', '1');
  await page.press('#quizN', 'Enter');
  expect(await page.locator('#quizData').innerHTML()).toBe(data1);
  // the answer shown
  await page.click('#quizShow');
  await expect(page.locator('#quizOut')).toContainText('Answer');
});

test('Try it in the simulator: the problem in the settings, the panel with the answer shown, the same gain', async ({
  page,
}) => {
  await open(page, '', 'one');
  await chooseQuiz(page, 'place');
  const [k1, k2] = await answers(page);
  await page.click('#quizUse');
  await expect(page.locator('#fbPanel')).toBeVisible();
  await expect(page.locator('#fbInfo')).toContainText(`${Number(Number(k1).toPrecision(4))}`);
  await expect(page.locator('#fbInfo')).toContainText(`${Number(Number(k2).toPrecision(4))}`);
  await expect(page.locator('#quizPanel')).toBeVisible();
  // a design task chosen: the exercise put away
  await page.click('#designMenuBtn');
  await page.click('#designMenuList [data-task="servo"]');
  await expect(page.locator('#quizPanel')).toBeHidden();
  await expect(page.locator('#taskPanel')).toBeVisible();
  // none: neither
  await page.click('#designMenuBtn');
  await page.click('#designMenuList [data-task="none"]');
  await expect(page.locator('#taskPanel')).toBeHidden();
  await expect(page.locator('#designMenuList [data-task="none"]')).toHaveAttribute('aria-checked', 'true');
});

test('every kind of exercise is answered right with its true values', async ({ page }) => {
  await open(page, '', 'one');
  for (const kind of [
    'lin',
    'expm',
    'eig',
    'tf',
    'spec2',
    'co',
    'place',
    'servo',
    'observer',
    'sep',
    'lqr',
    'c2d',
    'dstab',
    'deadbeat',
    'rga',
  ]) {
    await chooseQuiz(page, kind);
    for (const [i, v] of (await answers(page)).entries()) await page.fill(`#quizIn${i}`, v);
    await page.click('#quizCheck');
    await expect(page.locator('#quizOut'), kind).toContainText('すべて正解');
  }
});

test('the new kinds: their data, their steps to the end, and the problem in the simulator with its panel', async ({
  page,
}) => {
  await open(page, '', 'one');
  const panels: Record<string, string> = {
    lin: '#sysPanel',
    expm: '#timePanel',
    spec2: '#tfPanel',
    servo: '#fbPanel',
    sep: '#eigPanel',
    dstab: '#dtPanel',
    deadbeat: '#fbPanel',
    rga: '#tfPanel',
  };
  for (const [kind, panel] of Object.entries(panels)) {
    await chooseQuiz(page, kind);
    await expect(page.locator('#quizData'), kind).not.toBeEmpty();
    while (await page.locator('#quizStepsBtn').isEnabled()) await page.click('#quizStepsBtn');
    expect(await page.locator('#quizSteps li').count(), kind).toBeGreaterThanOrEqual(3);
    await expect(page.locator('#quizSteps'), kind).not.toContainText('{');
    await page.click('#quizUse');
    await expect(page.locator(panel), kind).toBeVisible();
    await expect(page.locator('.err:visible'), kind).toHaveCount(0);
  }
  // the statement in words: no coefficient 1 written, the equilibrium named
  await chooseQuiz(page, 'lin');
  await expect(page.locator('#quizData')).toContainText('平衡点 x =');
  await expect(page.locator('#quizData')).not.toContainText(' 1 sin');
  // the gains of the loop with an observer are part of the data
  await chooseQuiz(page, 'sep');
  await expect(page.locator('#quizData .tex')).toHaveCount(5);
});

test('the menu Exercises stays inside a small window: its topics in columns, the rest scrolled to', async ({
  page,
}) => {
  for (const [width, height] of [
    [1000, 420],
    [390, 600],
  ]) {
    await page.setViewportSize({ width, height });
    await open(page, '', 'one');
    await page.click('#designMenuBtn');
    const list = page.locator('#designMenuList');
    await expect(list).toBeVisible();
    const box = (await list.boundingBox())!;
    expect(box.y + box.height, `${width}×${height}`).toBeLessThanOrEqual(height);
    expect(box.x + box.width, `${width}×${height}`).toBeLessThanOrEqual(width);
    expect(box.x).toBeGreaterThanOrEqual(0);
    // the last item can be reached and chosen
    const last = page.locator('#designMenuList [data-task="digital"]');
    await last.scrollIntoViewIfNeeded();
    await last.click();
    await expect(page.locator('#taskPanel')).toBeVisible();
    await page.click('#designMenuBtn');
    await page.click('#designMenuList [data-task="none"]');
  }
});

test('the panel of an exercise chosen is shown at the top of the views on the right, above the block diagram', async ({
  page,
}) => {
  await open(page, '', 'one');
  const rows = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('main > .views > .prow')]
        .map(r => [...r.children].filter(c => !(c as HTMLElement).hidden).map(c => c.id))
        .filter(r => r.length),
    );
  await chooseQuiz(page, 'eig');
  await expect.poll(async () => (await rows())[0]).toEqual(['quizPanel']);
  await expect(page.locator('#quizPanel')).toBeInViewport();
  // moved down by ⠿ (arrow keys): it stays there for the same exercise (another number)
  await page.locator('#quizPanel .grip').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  expect((await rows())[0]).not.toEqual(['quizPanel']);
  await page.fill('#quizN', '2');
  await page.press('#quizN', 'Enter');
  await page.waitForTimeout(200);
  expect((await rows())[0]).not.toEqual(['quizPanel']);
  // another exercise: at the top again; a design task: its panel at the top, the self-check panel hidden
  await chooseQuiz(page, 'tf');
  await expect.poll(async () => (await rows())[0]).toEqual(['quizPanel']);
  // from under the settings panel too
  await page.click('#quizPanel .pside-in');
  await page.click('#designMenuBtn');
  await page.click('#designMenuList [data-task="servo"]');
  await expect.poll(async () => (await rows())[0]).toEqual(['taskPanel']);
});
