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
  for (const kind of ['eig', 'tf', 'co', 'place', 'observer', 'lqr', 'c2d']) {
    await chooseQuiz(page, kind);
    for (const [i, v] of (await answers(page)).entries()) await page.fill(`#quizIn${i}`, v);
    await page.click('#quizCheck');
    await expect(page.locator('#quizOut'), kind).toContainText('すべて正解');
  }
});
