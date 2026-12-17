// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The page: models, matrices and their errors, the input, the language, links and the textbook's channel
import { test, expect, open } from './fixtures.ts';

type Win = {
  lastResult: { eigs: { re: number; im: number }[]; response: { y: number[][] }; sys: { n: number } } | null;
};
const result = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (globalThis as unknown as Win).lastResult);

test('starts with the DC motor, in Japanese, with its eigenvalues', async ({ page }) => {
  await open(page);
  await expect(page.locator('#eigPanel h2')).toHaveText('極と零点');
  const r = await result(page);
  expect(r!.eigs.map(e => Math.round(e.re * 1e6) / 1e6)).toEqual([-2, -3]);
  await expect(page.locator('#eigInfo .verdict')).toHaveClass(/stable/);
});

test('the pendulum is unstable; its matrices can be edited', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'pendulum');
  await expect(page.locator('#eigInfo .verdict')).toHaveClass(/unstable/);
  await page.click('#toMatrices');
  await expect(page.locator('#model')).toHaveValue('custom');
  await expect(page.locator('#matA')).toHaveValue('[0 0 1 0; 0 0 0 1; 0 -0.98 0 0; 0 21.56 0 0]');
  expect((await result(page))!.sys.n).toBe(4);
});

test('errors of the matrices are shown, and the views follow the corrected text', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'custom');
  await page.fill('#matA', '[0 1; -2]');
  await expect(page.locator('#errA')).toHaveText('各行の要素の数をそろえてください');
  expect(await result(page)).toBeNull();
  await page.fill('#matA', '[0 1; -5 -2]');
  await expect(page.locator('#errA')).toBeEmpty();
  const r = await result(page);
  expect(r!.eigs.map(e => [Math.round(e.re * 1e9) / 1e9, Math.round(e.im * 1e9) / 1e9])).toEqual([
    [-1, 2],
    [-1, -2],
  ]);
});

test('the input rows follow the kind of input', async ({ page }) => {
  await open(page);
  await expect(page.locator('#freqRow')).toBeHidden();
  await expect(page.locator('#chRow')).toBeHidden();
  await page.selectOption('#inputKind', 'sine');
  await expect(page.locator('#freqRow')).toBeVisible();
  await page.selectOption('#inputKind', 'none');
  await expect(page.locator('#ampRow')).toBeHidden();
  expect((await result(page))!.response.y.every(v => v[0] === 0)).toBe(true);
});

test('English, and a link that opens a scenario', async ({ page }) => {
  await open(page);
  await page.selectOption('#langSel', 'en');
  await expect(page.locator('#eigPanel h2')).toHaveText('Poles and zeros');
  await page.selectOption('#model', 'msd');
  const hash = await page.evaluate(() => (globalThis as any).linkHash('en'));
  await page.goto('about:blank');
  await open(page, hash);
  await expect(page.locator('#model')).toHaveValue('msd');
  await expect(page.locator('#eigPanel h2')).toHaveText('Poles and zeros');
});

test('a running page opens a link sent on the channel of the textbook', async ({ page }) => {
  await open(page);
  const hash = await page.evaluate(() =>
    (globalThis as any).linkHash('ja', { ...(globalThis as any).S, model: 'msd' }),
  );
  // as the textbook does (tools/web/so-open.js): ask who is open ('ping'), then send the address to the answer
  await page.evaluate(
    h =>
      new Promise<void>(done => {
        const ch = new BroadcastChannel('lambdaphi');
        ch.onmessage = e => {
          if (e.data.type !== 'pong') return;
          ch.postMessage({ type: 'open', tab: e.data.tab, hash: h.slice(1) });
          done();
        };
        ch.postMessage({ type: 'ping', id: 'test' });
      }),
    hash,
  );
  await expect(page.locator('#model')).toHaveValue('msd');
});

test('the pendulum before linearization: the comparison, the motion and the phase plane', async ({ page }) => {
  await open(page);
  await expect(page.locator('#compareRow')).toBeHidden();
  await page.selectOption('#model', 'pendulum');
  await expect(page.locator('#compareRow')).toBeVisible();
  await page.fill('#x0', '[0; 0.3; 0; 0]');
  await page.selectOption('#inputKind', 'none');
  await page.check('#compare');
  await expect(page.locator('#timeLegend')).toContainText('θ（線形化する前）');
  type R = { lastResult: { response: { x: number[][] }; nonlinear: { x: number[][] } | null } };
  const r = await page.evaluate(() => (globalThis as unknown as R).lastResult);
  expect(r.nonlinear).not.toBeNull();
  expect(r.nonlinear!.x.length).toBe(r.response.x.length);
  // the linear model runs far away (about 1e9 m): the scene stays quick to draw
  const ms = await page.evaluate(() => {
    const t = performance.now();
    (globalThis as unknown as { update: () => void }).update();
    return performance.now() - t;
  });
  expect(ms).toBeLessThan(500);
  // the motion: the slider moves the time
  await expect(page.locator('#motionPanel')).toBeVisible();
  await page.locator('#tSlider').fill('250');
  await expect(page.locator('#tNow')).toHaveText('t = 2.5 s');
  // the phase plane: two states of four, without the field of a system of two states
  await page.selectOption('#phaseY', '3');
  await expect(page.locator('#phaseNote')).toHaveText('× は初期状態です。');
});

test('the motion plays, and is hidden for the matrices of the user', async ({ page }) => {
  await open(page);
  await page.fill('#tEnd', '0.5');
  await page.click('#play');
  await expect(page.locator('#play')).toHaveText('一時停止');
  await expect(page.locator('#play')).toHaveText('再生', { timeout: 5000 });
  await expect(page.locator('#tSlider')).toHaveValue('500');
  await page.selectOption('#model', 'custom');
  await expect(page.locator('#motionPanel')).toBeHidden();
  await page.fill('#matA', '[-1]');
  await page.fill('#matB', '[1]');
  await page.fill('#matC', '[1]');
  await expect(page.locator('#phasePanel')).toBeHidden();
});

test('the transfer function and its measures, controllability and the canonical forms', async ({ page }) => {
  await open(page);
  // the DC motor: 2/(s² + 5s + 6), gain 1/3
  await expect(page.locator('#tfInfo .tf')).toContainText('s2 + 5s + 6');
  // only the transfer function in its panel; its zeros (none) listed in the panel Poles and zeros, without the gain
  // or the measures of the step response
  await expect(page.locator('#pzInfo')).toContainText('なし');
  for (const id of ['#tfInfo', '#pzInfo', '#eigInfo']) await expect(page.locator(id)).not.toContainText('0.3333');
  await expect(page.locator('#eigNote')).toHaveText('');
  await expect(page.locator('#coInfo')).toContainText('可制御');
  // the controllable canonical form as the user's matrices
  await page.click('#coInfo button[data-form="controllable"]');
  await expect(page.locator('#model')).toHaveValue('custom');
  await expect(page.locator('#matA')).toHaveValue('[0 1; -6 -5]');
  await expect(page.locator('#matC')).toHaveValue('[2 0]');
});

test('a transfer function entered as N(s)/D(s), with a pole and a zero that cancel', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'tf');
  await expect(page.locator('#tfBox')).toBeVisible();
  await page.fill('#tfNum', '[1 1]');
  await page.fill('#tfDen', '[1 3 2]');
  await expect(page.locator('#coInfo')).toContainText('可観測でない');
  await expect(page.locator('#pzInfo')).toContainText('極と零点が同じ位置にあります');
  await page.fill('#tfNum', '[1 0 0 0]');
  await expect(page.locator('#errNum')).toHaveText('分子の次数は分母の次数以下にしてください');
  await expect(page.locator('#tfPanel')).toBeHidden();
});

test('the transfer function from the force to the angle of the pendulum', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'pendulum');
  await expect(page.locator('#tfOutRow')).toBeVisible();
  await expect(page.locator('#tfInRow')).toBeHidden();
  await page.selectOption('#tfOut', '1');
  await expect(page.locator('#tfInfo .tf')).toContainText('−2s2');
  // its two zeros at 0 listed as the eigenvalues are, and drawn with them (the note of ○); no infinite G(0)
  await expect(page.locator('#pzInfo tr')).toHaveCount(3);
  await expect(page.locator('#pzInfo caption')).toHaveText('零点(○)');
  await expect(page.locator('#eigInfo caption')).toHaveText('極(×)');
  // the real and imaginary parts only
  await expect(page.locator('#pzInfo tr').nth(1).locator('td')).toHaveCount(2);
  await expect(page.locator('#pzInfo')).not.toContainText('G(0)');
  await expect(page.locator('#eigNote')).toContainText('○：伝達関数の区画で選んだ伝達関数の零点');
});
