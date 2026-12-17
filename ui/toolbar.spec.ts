// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The toolbar: the menu File (its items, in order), the link copied (or put in the address bar), the settings saved to a file and opened again, a file
// or a link that cannot be opened, and the reset; the address followed while the page runs; the language of a
// browser the page has no translation for
import fs from 'node:fs';
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

// an item of the menu File: the menu opened, then the item chosen
async function fileItem(page: Page, id: string) {
  await page.click('#fileMenuBtn');
  await page.click(`#${id}`);
}

test('the menu File: open a file, save to a file, copy the link, reset to defaults, export the results; closed after a choice', async ({
  page,
}) => {
  await open(page);
  await expect(page.locator('#fileMenuList')).toBeHidden();
  await page.click('#fileMenuBtn');
  await expect(page.locator('#fileMenuBtn')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#fileMenuList [role="menuitem"]')).toHaveText([
    'ファイルを開く',
    'ファイルに保存',
    'リンクをコピー',
    '例題の名前と課題文',
    '比較・リセット',
    '初期値に戻す',
    '時間応答（CSV）',
    '固有値と極（CSV）',
    '周波数応答（CSV）',
    'ブロック線図（PNG）',
    'ブロック線図（SVG）',
    '行列（MATLAB/Octave）',
    '行列（Python/NumPy）',
  ]);
  await expect(page.locator('#openFile')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('[data-export="python"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#fileMenuList')).toBeHidden();
  await expect(page.locator('#fileMenuBtn')).toBeFocused();
  // a choice closes it
  await page.selectOption('#model', 'msd');
  await fileItem(page, 'reset');
  await expect(page.locator('#fileMenuList')).toBeHidden();
  await expect(page.locator('#model')).toHaveValue('dcmotor');
});

type Win = { S: { model: string; poles: string }; linkHash: (lang: string) => string };

test('copy link: the address holds the settings, and the clipboard or the address bar has the link', async ({
  page,
  context,
}) => {
  await open(page);
  await page.selectOption('#model', 'msd');
  // the clipboard allowed: the link is copied
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await fileItem(page, 'copyLink');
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
  await fileItem(page, 'copyLink');
  await expect(page.locator('#toast')).toHaveText('リンクをアドレス欄に入れました');
});

test('the settings saved to a file open again; a broken file is refused; reset goes back to the start', async ({
  page,
}, info) => {
  await open(page);
  await page.selectOption('#model', 'pendulum');
  await page.selectOption('#control', 'statefb');
  await page.fill('#poles', '-2, -3, -4, -5');
  const [download] = await Promise.all([page.waitForEvent('download'), fileItem(page, 'saveFile')]);
  expect(download.suggestedFilename()).toBe('lambdaphi.json');
  const file = info.outputPath('lambdaphi.json');
  await download.saveAs(file);
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(saved.format).toBeGreaterThan(0);
  expect(saved.model).toBe('pendulum');
  // reset: the DC motor, no control
  await fileItem(page, 'reset');
  await expect(page.locator('#model')).toHaveValue('dcmotor');
  await expect(page.locator('#control')).toHaveValue('none');
  // open the file: the pendulum and its poles again
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), fileItem(page, 'openFile')]);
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
    await expect(page.locator('#eigPanel h2')).toHaveText('Poles and zeros');
  });
});

test.describe('in the artifact viewer of claude.ai (window.claude)', () => {
  // a stand-in for the viewer: its capability 'downloads' records the file, declines it, or is not offered
  const viewer = (page: import('@playwright/test').Page, how: 'save' | 'decline' | 'none') =>
    page.addInitScript(h => {
      const w = globalThis as unknown as { claude: unknown; saved: unknown[] };
      w.saved = [];
      w.claude = {
        use: async (name: string) =>
          name !== 'downloads' || h === 'none'
            ? null
            : {
                save: async (r: { filename: string; data: string }) => {
                  if (h === 'decline') throw { code: 'declined', message: 'no' };
                  w.saved.push(r);
                  return { status: 'saved' };
                },
              },
      };
    }, how);
  const saved = (page: import('@playwright/test').Page) =>
    page.evaluate(() => (globalThis as unknown as { saved: { filename: string; data: string }[] }).saved);

  test('the settings are saved through the viewer, not downloaded by the page', async ({ page }) => {
    await viewer(page, 'save');
    await open(page);
    await page.selectOption('#model', 'msd');
    let downloaded = false;
    page.on('download', () => (downloaded = true));
    await fileItem(page, 'saveFile');
    await expect.poll(async () => (await saved(page)).length).toBe(1);
    const [file] = await saved(page);
    expect(file.filename).toBe('lambdaphi.json');
    expect(JSON.parse(file.data).model).toBe('msd');
    expect(downloaded).toBe(false);
  });

  test('a save the viewer declines says nothing; a viewer with no saving says so', async ({ page }) => {
    await viewer(page, 'decline');
    await open(page);
    await fileItem(page, 'saveFile');
    await page.waitForTimeout(300);
    await expect(page.locator('#toast')).not.toHaveClass(/on/);
    await viewer(page, 'none');
    await open(page);
    await fileItem(page, 'saveFile');
    await expect(page.locator('#toast')).toHaveText('ここではファイルを保存できません');
  });
});

test('the menu bar as in SigmaOmega: its order, the icons when they fit, else the names, else the short names', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 700 });
  await open(page);
  const ids = await page.locator('.toolbar > .menu > button').evaluateAll(bs => bs.map(b => b.id));
  expect(ids).toEqual(['fileMenuBtn', 'plotMenuBtn', 'sysMenuBtn', 'analysisMenuBtn', 'designMenuBtn', 'viewMenuBtn']);
  const icon = page.locator('#plotMenuBtn .mb-ic'),
    full = page.locator('#plotMenuBtn .mb-full');
  await expect(icon).toBeVisible();
  await expect(full).toBeVisible();
  // narrower: the icons go first, then the long names; the bar stays one line
  await page.setViewportSize({ width: 850, height: 700 });
  await page.selectOption('#langSel', 'en');
  await expect(icon).toBeHidden();
  await expect(full).toBeVisible();
  await page.setViewportSize({ width: 780, height: 700 });
  await expect(full).toBeHidden();
  await expect(page.locator('#plotMenuBtn .mb-short')).toBeVisible();
  const tops = await page.locator('.toolbar > *').evaluateAll(es => es.map(e => (e as HTMLElement).offsetTop));
  expect(new Set(tops).size).toBe(1);
  // wide again: the icons back
  await page.setViewportSize({ width: 1400, height: 700 });
  await expect(icon).toBeVisible();
});

test('a physical model says what each of its states is', async ({ page }) => {
  await open(page);
  await expect(page.locator('#stateBox tr')).toHaveCount(2);
  await expect(page.locator('#stateBox')).toContainText('軸の角速度');
  await expect(page.locator('#stateBox tr').first()).toContainText('rad/s');
  await page.selectOption('#model', 'pendulum');
  await expect(page.locator('#stateBox tr')).toHaveCount(4);
  await expect(page.locator('#stateBox')).toContainText('振子の直立からの角度');
  await page.selectOption('#model', 'custom');
  await expect(page.locator('#stateBox')).toBeEmpty();
});
