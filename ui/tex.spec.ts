// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The formulas of the panels: shown as HTML without MathJax (the tests load nothing from the network), each with its
// TeX; typeset in place of the HTML when MathJax is there (a stand-in here), at once when typeset before
import { test, expect, open } from './fixtures.ts';

type Win = {
  MathJax: Record<string, unknown>;
  S: { poles: string };
  update: () => void;
  texReady: () => Promise<void>;
};

test('the formulas are HTML without MathJax, and carry their TeX', async ({ page }) => {
  await open(
    page,
    '#s=' +
      Buffer.from(JSON.stringify({ format: 1, model: 'msd', control: 'statefb', poles: '-2, -3' })).toString(
        'base64url',
      ),
  );
  const a = page.locator('#sysInfo .tex').first();
  await expect(a).toHaveAttribute('data-tex', /^A = \\begin\{bmatrix\}0 & 1 \\\\ /);
  await expect(a.locator('table')).toBeVisible();
  await expect(page.locator('#tfInfo .tex').first()).toHaveAttribute(
    'data-tex',
    /^G\(s\) = \\dfrac\{1\}\{s\^\{2\} \+ /,
  );
  await expect(page.locator('#fbPanel .tex').filter({ hasText: 's' }).last()).toHaveAttribute(
    'data-tex',
    's^{2} + 5s + 6',
  );
  await expect(page.locator('mjx-container')).toHaveCount(0);
});

test('with MathJax the formulas are typeset, the same ones again from the cache', async ({ page }) => {
  await open(page);
  // a stand-in of MathJax that counts what it typesets
  await page.evaluate(() => {
    const g = globalThis as unknown as Win & { typeset: number };
    g.typeset = 0;
    g.MathJax.tex2svgPromise = async (tex: string) => {
      g.typeset++;
      const el = document.createElement('mjx-container');
      el.textContent = tex;
      return el;
    };
    g.MathJax.svgStylesheet = () => Object.assign(document.createElement('style'), { id: 'MJX-SVG-styles' });
    g.update();
  });
  await page.evaluate(() => (globalThis as unknown as Win).texReady());
  const n = await page.locator('.tex').count();
  expect(n).toBeGreaterThan(3);
  await expect(page.locator('.tex > mjx-container')).toHaveCount(n);
  await expect(page.locator('#MJX-SVG-styles')).toHaveCount(1);
  await expect(page.locator('#sysInfo .tex mjx-container').first()).toHaveText(
    /^\\displaystyle A = \\begin\{bmatrix\}/,
  );
  const first = await page.evaluate(() => (globalThis as unknown as { typeset: number }).typeset);
  // drawn again with the same formulas: nothing new typeset, the panels show them at once
  await page.evaluate(() => (globalThis as unknown as Win).update());
  await expect(page.locator('.tex > mjx-container')).toHaveCount(n);
  expect(await page.evaluate(() => (globalThis as unknown as { typeset: number }).typeset)).toBe(first);
});
