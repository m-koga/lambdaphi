// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

// the place on the page of a pole of the locus at the factor of index i (the plot drawn on #locusPlot)
const pointOf = (page: Page, key: string, i: number) =>
  page.evaluate(
    ([key, i]) => {
      const g = globalThis as unknown as {
        S: unknown;
        locusOf: (st: unknown, k: string) => { poles: { re: number; im: number }[][]; factors: number[] };
        frameOf: (c: HTMLCanvasElement) => { X: (x: number) => number; Y: (y: number) => number };
      };
      const c = document.getElementById('locusPlot') as HTMLCanvasElement,
        l = g.locusOf(g.S, key as string),
        p = l.poles[i as number].find(z => Math.abs(z.im) < 1e-9) ?? l.poles[i as number][0],
        f = g.frameOf(c),
        r = c.getBoundingClientRect();
      return { x: r.left + f.X(p.re), y: r.top + f.Y(p.im), factor: l.factors[i as number] };
    },
    [key, i] as const,
  );

test('the pole locus: the parameters of the settings, the value pointed at, and a click that puts it in', async ({
  page,
}) => {
  await open(page, '', 'one');
  await page.click('#analysisMenuBtn');
  await page.click('#analysisMenuList [data-panel="locusPanel"]');
  await page.keyboard.press('Escape');
  // without control: the parameters of the model
  await expect(page.locator('#locusParam option')).toHaveCount(5);
  await expect(page.locator('#locusInfo')).toContainText('今');
  // state feedback: the gain offered too (the parameter chosen kept until another is chosen)
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="controller"]');
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-3, -4');
  await page.press('#poles', 'Enter');
  await expect(page.locator('#locusParam')).toHaveValue('p:J');
  await page.selectOption('#locusParam', 'gain');
  await page.locator('#locusPlot').scrollIntoViewIfNeeded();
  const pt = await pointOf(page, 'gain', 120);
  await page.mouse.move(pt.x, pt.y);
  await expect(page.locator('#locusInfo')).toContainText('k = ');
  await page.mouse.click(pt.x, pt.y);
  const st = await page.evaluate(() => (globalThis as unknown as { S: { gainBy: string; K: string } }).S);
  expect(st.gainBy).toBe('gain');
  expect(st.K).toMatch(/^\[/);
  // a parameter of the model chosen and clicked: the parameter changed
  await page.selectOption('#locusParam', 'p:R');
  await page.locator('#locusPlot').scrollIntoViewIfNeeded();
  const q = await pointOf(page, 'p:R', 140);
  await page.mouse.click(q.x, q.y);
  const R = await page.evaluate(
    () => (globalThis as unknown as { S: { params: { dcmotor: { R: number } } } }).S.params.dcmotor.R,
  );
  expect(R).not.toBe(2);
});
