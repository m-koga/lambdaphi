// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// State feedback: placing the poles, writing K, the errors, dragging a pole, and the feedback in a link
import { test, expect, open } from './fixtures.ts';

type Z = { re: number; im: number };
type Win = {
  lastResult: {
    K: number[][] | null;
    closedEigs: Z[] | null;
    maxU: number[];
    response: { x: number[][] };
  } | null;
  S: { poles: string; control: string };
};
const result = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (globalThis as unknown as Win).lastResult);
const round = (zs: Z[]) => zs.map(z => [Math.round(z.re * 1e6) / 1e6, Math.round(z.im * 1e6) / 1e6]);

test('pole placement for the DC motor: K = [5 2], the poles of the closed loop, the panel', async ({ page }) => {
  await open(page);
  await expect(page.locator('#fbPanel')).toBeHidden();
  await page.selectOption('#control', 'statefb');
  // turned on with nothing written: the poles -1, -2
  await expect(page.locator('#poles')).toHaveValue('-1, -2');
  await page.fill('#poles', '-4, -5');
  await expect(page.locator('#eigNote')).toContainText('赤い ×');
  const r = await result(page);
  expect(r!.K!.map(row => row.map(k => Math.round(k * 1e9) / 1e9))).toEqual([[5, 2]]);
  expect(round(r!.closedEigs!)).toEqual([
    [-4, 0],
    [-5, 0],
  ]);
  await expect(page.locator('#fbPanel')).toBeVisible();
  await expect(page.locator('#fbInfo')).toContainText('s2 + 9s + 20');
  // the gain written: the same closed loop
  await page.selectOption('#gainBy', 'gain');
  await page.fill('#gainK', '[5 2]');
  expect(round((await result(page))!.closedEigs!)).toEqual([
    [-4, 0],
    [-5, 0],
  ]);
});

test('the errors of the poles and of K are shown next to them and in the panel', async ({ page }) => {
  await open(page);
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-1+2j, -3');
  await expect(page.locator('#errPoles')).toHaveText('複素数の極には共役の極が要る：-1±2j と書けば両方になる');
  await expect(page.locator('#fbInfo .err')).toBeVisible();
  expect((await result(page))!.K).toBeNull();
  await page.fill('#poles', '-1±2j');
  await expect(page.locator('#errPoles')).toBeEmpty();
  await page.selectOption('#gainBy', 'gain');
  await page.fill('#gainK', '[1 2 3]');
  await expect(page.locator('#errK')).toHaveText('K は 1 × 2（入力 × 状態）にする');
  // a system that is not controllable: its fixed eigenvalue is named
  await page.selectOption('#model', 'custom');
  await page.fill('#matA', '[-1 0; 0 -2]');
  await page.fill('#matB', '[1; 0]');
  await page.selectOption('#gainBy', 'poles');
  await page.fill('#poles', '-3, -4');
  await expect(page.locator('#errPoles')).toHaveText(
    '可制御でない：固有値 -2 はどの K でも動かない。極の中にそのまま書く',
  );
  // with the fixed eigenvalue among the poles, the controllable part is placed
  await page.fill('#poles', '-3, -2');
  await expect(page.locator('#errPoles')).toBeEmpty();
  expect((await result(page))!.K).not.toBeNull();
});

test('the pendulum stands up from 0.2 rad, and a red × dragged to the left moves a pole', async ({ page }) => {
  await open(page);
  await page.selectOption('#model', 'pendulum');
  await page.fill('#x0', '[0 0.2 0 0]');
  await page.selectOption('#inputKind', 'none');
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-2, -3, -4, -5');
  await page.fill('#tEnd', '8');
  const r = await result(page);
  expect(Math.abs(r!.response.x.at(-1)![1])).toBeLessThan(1e-3);
  const before = r!.maxU[0];
  // the pole at -5, dragged to the left: a faster loop needs a larger input
  const canvas = page.locator('#eigPlot');
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!,
    at = await page.evaluate(() => {
      const c = document.getElementById('eigPlot')!,
        f = (
          globalThis as unknown as { frameOf: (c: Element) => { X: (x: number) => number; Y: (y: number) => number } }
        ).frameOf(c);
      return { x: f.X(-5), y: f.Y(0), left: f.X(-8) };
    });
  await page.mouse.move(box.x + at.x, box.y + at.y);
  await page.mouse.down();
  await page.mouse.move(box.x + (at.x + at.left) / 2, box.y + at.y, { steps: 3 });
  await page.mouse.move(box.x + at.left, box.y + at.y, { steps: 3 });
  await page.mouse.up();
  const poles = await page.inputValue('#poles'),
    last = Number(poles.split(',').at(-1));
  expect(poles.startsWith('-2, -3, -4, ')).toBe(true);
  expect(last).toBeLessThan(-6);
  expect((await result(page))!.maxU[0]).toBeGreaterThan(before);
});

test('the feedback is kept in a link and comes back from it', async ({ page }) => {
  await open(page);
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-3±3j');
  const hash = await page.evaluate(() => (globalThis as unknown as { linkHash: (l: string) => string }).linkHash('ja'));
  await open(page, hash);
  await expect(page.locator('#control')).toHaveValue('statefb');
  await expect(page.locator('#poles')).toHaveValue('-3±3j');
  expect(round((await result(page))!.closedEigs!)).toEqual([
    [-3, 3],
    [-3, -3],
  ]);
});
