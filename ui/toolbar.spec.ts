// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The toolbar: the link copied (or put in the address bar), the settings saved to a file and opened again, a file
// or a link that cannot be opened, and the reset; the address followed while the page runs; the language of a
// browser the page has no translation for
import fs from 'node:fs';
import { test, expect, open } from './fixtures.ts';

type Win = { S: { model: string; poles: string }; linkHash: (lang: string) => string };

test('copy link: the address holds the settings, and the clipboard or the address bar has the link', async ({
  page,
  context,
}) => {
  await open(page);
  await page.selectOption('#model', 'msd');
  // the clipboard allowed: the link is copied
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.click('#copyLink');
  await expect(page.locator('#toast')).toHaveText('リンクをコピーしました');
  expect(page.url()).toContain('#lang=ja&s=');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('#lang=ja&s=');
  // the clipboard refused: the link is still in the address bar
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('refused')) },
      configurable: true,
    });
  });
  await page.click('#copyLink');
  await expect(page.locator('#toast')).toHaveText('リンクをアドレス欄に入れました');
});

test('the settings saved to a file open again; a broken file is refused; reset goes back to the start', async ({
  page,
}, info) => {
  await open(page);
  await page.selectOption('#model', 'pendulum');
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-2, -3, -4, -5');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#saveFile')]);
  expect(download.suggestedFilename()).toBe('lambdaphi.json');
  const file = info.outputPath('lambdaphi.json');
  await download.saveAs(file);
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(saved.format).toBeGreaterThan(0);
  expect(saved.model).toBe('pendulum');
  // reset: the DC motor, no control
  await page.click('#reset');
  await expect(page.locator('#model')).toHaveValue('dcmotor');
  await expect(page.locator('#control')).toHaveValue('none');
  // open the file: the pendulum and its poles again
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#openFile')]);
  await chooser.setFiles(file);
  await expect(page.locator('#model')).toHaveValue('pendulum');
  await expect(page.locator('#poles')).toHaveValue('-2, -3, -4, -5');
  // a file that is not a scenario
  const bad = info.outputPath('bad.json');
  fs.writeFileSync(bad, '{"not": "a scenario"');
  await page.setInputFiles('#fileInput', bad);
  await expect(page.locator('#toast')).toHaveText('このファイルは開けません');
  await expect(page.locator('#model')).toHaveValue('pendulum');
});

test('a link of a newer format cannot be opened; a change of the address opens its settings', async ({ page }) => {
  const newer = Buffer.from(JSON.stringify({ format: 1e9 })).toString('base64url');
  await open(page, `#lang=ja&s=${newer}`);
  await expect(page.locator('#toast')).toHaveText('このリンクは開けません');
  await expect(page.locator('#model')).toHaveValue('dcmotor');
  // the address changed while the page runs (as by the back button)
  const hash = await page.evaluate(() => {
    const w = globalThis as unknown as Win;
    w.S.model = 'msd';
    const h = w.linkHash('ja');
    w.S.model = 'dcmotor';
    return h;
  });
  await page.evaluate(h => (location.hash = h), hash);
  await expect(page.locator('#model')).toHaveValue('msd');
});

test('a resized window draws the views again at their new size', async ({ page }) => {
  await open(page);
  const width = () => page.evaluate(() => (document.getElementById('timePlot') as HTMLCanvasElement).width);
  const before = await width();
  await page.setViewportSize({ width: 900, height: 900 });
  await expect.poll(width).not.toBe(before);
});

test.describe('a browser in a language the page does not have', () => {
  test.use({ locale: 'fr-FR' });
  test('the page starts in English', async ({ page }) => {
    await open(page);
    await expect(page.locator('#langSel')).toHaveValue('en');
    await expect(page.locator('#eigPanel h2')).toHaveText('Eigenvalues of A');
  });
});
