// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The layout of the panels (490-panel-layout.ts): a panel dragged by ⠿ beside another or into a row of its own, moved
// with the arrow keys; the height of a drawing, the widths of panels side by side and the width of the settings
// changed (drag, keys, double-click back), Esc stopping a drag; the layout kept after a reload and reset
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

// the rows of panels on the page, as 'a b | c'
const rows = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main > .views > .prow')]
      .map(r => [...r.children].map(c => c.id).join(' '))
      .join(' | '),
  );
const box = async (page: Page, sel: string) => (await page.locator(sel).boundingBox())!;
// a drag from the middle of an element to a point
async function drag(page: Page, sel: string, x: number, y: number, finish = true) {
  const b = await box(page, sel);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 6 });
  if (finish) await page.mouse.up();
}

test('a panel moves by ⠿: beside another, into a row of its own, with the arrow keys; Esc stops a drag', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 2600 });
  await open(page);
  expect(await rows(page)).toMatch(
    /^blockPanel \| taskPanel \| quizPanel \| timePanel \| motionPanel \| phasePanel eigPanel \| modePanel \| bodePanel \| coPanel/,
  );
  await expect(page.locator('#eigPanel .grip')).toHaveAttribute('title', '区画を動かす（ドラッグ、または矢印キー）');
  // the eigenvalues to the right half of the time response: beside it
  const t = await box(page, '#timePanel');
  await drag(page, '#eigPanel .grip', t.x + t.width - 40, t.y + t.height / 2);
  expect(await rows(page)).toMatch(
    /^blockPanel \| taskPanel \| quizPanel \| timePanel eigPanel \| motionPanel \| phasePanel \| modePanel \| bodePanel \| coPanel/,
  );
  const [wt, we] = [(await box(page, '#timePanel')).width, (await box(page, '#eigPanel')).width];
  expect(Math.abs(we / wt - 1)).toBeLessThan(0.05);
  // the phase plane to the top edge of the motion: a row of its own above it
  const m = await box(page, '#motionPanel');
  await drag(page, '#phasePanel .grip', m.x + 200, m.y + 5);
  expect(await rows(page)).toMatch(
    /^blockPanel \| taskPanel \| quizPanel \| timePanel eigPanel \| phasePanel \| motionPanel \| modePanel \| bodePanel \| coPanel/,
  );
  // the arrow keys: the eigenvalues to the left of the time response, then down into the row of the phase plane
  await page.locator('#eigPanel .grip').focus();
  await page.keyboard.press('ArrowLeft');
  expect(await rows(page)).toMatch(/\| eigPanel timePanel \|/);
  await page.keyboard.press('ArrowDown');
  expect(await rows(page)).toMatch(/\| timePanel \| phasePanel eigPanel \| motionPanel/);
  await expect(page.locator('#eigPanel .grip')).toBeFocused();
  // Esc: the panel stays where it was
  const before = await rows(page);
  await drag(page, '#motionPanel .grip', t.x + 50, t.y + 50, false);
  await expect(page.locator('.dropmark')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await rows(page)).toBe(before);
  await expect(page.locator('.dropmark')).toHaveCount(0);
});

test('the height of a drawing, the widths side by side and the width of the settings; kept, and reset', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 2600 });
  await open(page);
  // the bottom edge of the time response: 100 px taller, the plot drawn again at its new size
  const h0 = (await box(page, '#timePlot')).height,
    w0 = await page.evaluate(() => (document.getElementById('timePlot') as HTMLCanvasElement).height);
  const e = await box(page, '#timePanel .hgrip');
  await drag(page, '#timePanel .hgrip', e.x + 300, e.y + e.height / 2 + 100);
  expect(Math.abs((await box(page, '#timePlot')).height - h0 - 100)).toBeLessThan(2);
  expect(await page.evaluate(() => (document.getElementById('timePlot') as HTMLCanvasElement).height)).toBeGreaterThan(
    w0,
  );
  await page.locator('#timePanel .hgrip').focus();
  await page.keyboard.press('ArrowUp');
  expect(Math.abs((await box(page, '#timePlot')).height - h0 - 90)).toBeLessThan(2);
  // the border between the phase plane and the eigenvalues: shown only between panels side by side
  await expect(page.locator('#timePanel .wgrip')).toBeHidden();
  await expect(page.locator('#phasePanel .wgrip')).toBeVisible();
  await expect(page.locator('#eigPanel .wgrip')).toBeHidden();
  const p0 = (await box(page, '#phasePanel')).width;
  const b = await box(page, '#phasePanel .wgrip');
  await drag(page, '#phasePanel .wgrip', b.x + b.width / 2 + 120, b.y + 100);
  expect(Math.abs((await box(page, '#phasePanel')).width - p0 - 120)).toBeLessThan(3);
  await page.dblclick('#phasePanel .wgrip');
  expect(Math.abs((await box(page, '#phasePanel')).width - p0)).toBeLessThan(2);
  // the right edge of the settings: wider, by the keys too
  const s0 = (await box(page, '#settings')).width;
  const s = await box(page, '#settings .sgrip');
  await drag(page, '#settings .sgrip', s.x + s.width / 2 + 60, s.y + 300);
  expect(Math.abs((await box(page, '#settings')).width - s0 - 60)).toBeLessThan(2);
  await page.locator('#settings .sgrip').focus();
  await page.keyboard.press('ArrowLeft');
  expect(Math.abs((await box(page, '#settings')).width - s0 - 50)).toBeLessThan(2);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  expect(Math.abs((await box(page, '#settings')).width - s0 - 70)).toBeLessThan(2);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  // kept in the browser: the same after a reload
  const t = await box(page, '#timePanel');
  await drag(page, '#motionPanel .grip', t.x + t.width - 30, t.y + t.height / 2);
  const kept = await rows(page);
  await page.reload();
  await page.waitForFunction(() => (globalThis as unknown as { lastResult: unknown }).lastResult !== null);
  expect(await rows(page)).toBe(kept);
  expect(Math.abs((await box(page, '#settings')).width - s0 - 50)).toBeLessThan(2);
  expect(Math.abs((await box(page, '#timePlot')).height - h0 - 90)).toBeLessThan(2);
  // reset in the menu View settings: the first layout and sizes, the menu closed
  await page.click('#viewMenuBtn');
  // (and Reopen the separate windows, hidden while there are none)
  await expect(page.locator('#viewMenuList [role="menuitem"]')).toHaveText([
    '1 列',
    '2 列',
    '横一列',
    '配置を元に戻す',
    '別のウィンドウを開き直す',
  ]);
  await expect(page.locator('#reopenWindows')).toBeHidden();
  await page.click('#resetLayout');
  await expect(page.locator('#viewMenuList')).toBeHidden();
  expect(await rows(page)).toMatch(
    /^blockPanel \| taskPanel \| quizPanel \| timePanel \| motionPanel \| phasePanel eigPanel \| modePanel \| bodePanel \| coPanel/,
  );
  expect(Math.abs((await box(page, '#settings')).width - s0)).toBeLessThan(2);
  expect(Math.abs((await box(page, '#timePlot')).height - h0)).toBeLessThan(2);
  await page.dblclick('#timePanel .hgrip');
});

test('the menus Plots to show and Analysis and design: the time response, the block diagram and the state equation at first; kept in a link', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 2600 });
  await open(page, '', 'one');
  const shown = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('main > .views section.card')]
        .filter(c => c.offsetParent !== null)
        .map(c => c.id),
    );
  expect(await shown()).toEqual(['blockPanel', 'timePanel', 'sysPanel']);
  await page.click('#plotMenuBtn');
  const items = page.locator('#plotMenuList [role="menuitemcheckbox"]');
  await expect(items).toHaveText([
    'ブロック線図',
    '状態方程式',
    '伝達関数',
    '時間応答',
    '周波数応答（ボード線図）',
    '位相面',
    'アニメーション',
    'パラメータを変えたときの極の軌跡',
  ]);
  await expect(page.locator('#plotMenuList [aria-checked="true"]')).toHaveCount(3);
  // the motion checked: shown, the list still open
  await page.click('#plotMenuList [data-panel="motionPanel"]');
  await expect(page.locator('#plotMenuList')).toBeVisible();
  await page.keyboard.press('Escape');
  // the panels of analysis and design are chosen in their own menu
  await page.click('#analysisMenuBtn');
  await expect(page.locator('#analysisMenuList [role="menuitemcheckbox"]')).toHaveText([
    '極と零点',
    'モード（固有モード）への分解',
    '可制御性と可観測性',
    '状態フィードバック',
    'オブザーバ',
    'ディジタル制御',
    '設計仕様',
    '代表極による 2 次系近似',
    'パラメータの掃引',
    '座標変換 x = Tz',
    'リアプノフ関数 V(x) = xᵀPx',
    '計算の途中（手計算）',
  ]);
  await page.click('#analysisMenuList [data-panel="eigPanel"]');
  await expect(page.locator('#analysisMenuList [data-panel="eigPanel"]')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  expect(await shown()).toEqual(['blockPanel', 'timePanel', 'motionPanel', 'eigPanel', 'sysPanel']);
  expect((await box(page, '#eigPlot')).width).toBeGreaterThan(100);
  // the time response unchecked: hidden; the eigenvalues alone in their row (no border beside them)
  await page.click('#plotMenuBtn');
  await page.click('#plotMenuList [data-panel="timePanel"]');
  await expect(page.locator('#timePanel')).toBeHidden();
  await expect(page.locator('#eigPanel .wgrip')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#plotMenuList')).toBeHidden();
  // in a link: the same panels
  const hash = await page.evaluate(() => (globalThis as unknown as { linkHash: (l: string) => string }).linkHash('ja'));
  await open(page, hash.startsWith('#') ? hash : '#' + hash, 'one');
  expect(await shown()).toEqual(['blockPanel', 'motionPanel', 'eigPanel', 'sysPanel']);
  // reset to defaults: the first panels
  await page.click('#fileMenuBtn');
  await page.click('#reset');
  expect(await shown()).toEqual(['blockPanel', 'timePanel', 'sysPanel']);
});

test('the settings panel as in SigmaOmega: folded by ≪, shown by ≫ or a section chosen, widened by ⇔; kept', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await open(page, '', 'one');
  const w0 = (await box(page, '#settings')).width;
  // folded: only the narrow button, the views wider
  const views0 = (await box(page, 'main > .views')).width;
  await page.click('#sideHide');
  await expect(page.locator('#settings')).toBeHidden();
  await expect(page.locator('#sideOpen')).toBeVisible();
  expect((await box(page, 'main > .views')).width).toBeGreaterThan(views0 + 200);
  // kept in the browser
  await page.reload();
  await expect(page.locator('#settings')).toBeHidden();
  // ≫ shows it again
  await page.click('#sideOpen');
  await expect(page.locator('#settings')).toBeVisible();
  // a section chosen in the menu System setup shows the folded panel
  await page.click('#sideHide');
  await page.click('#sysMenuBtn');
  await page.click('#sysMenuList [data-card="controller"]');
  await expect(page.locator('#settings')).toBeVisible();
  await expect(page.locator('#control')).toBeVisible();
  // ⇔: half the window, pressed; again: the first width
  await page.click('#sideWide');
  await expect(page.locator('#sideWide')).toHaveAttribute('aria-pressed', 'true');
  expect(Math.abs((await box(page, '#settings')).width - 700)).toBeLessThan(2);
  await page.click('#sideWide');
  await expect(page.locator('#sideWide')).toHaveAttribute('aria-pressed', 'false');
  expect(Math.abs((await box(page, '#settings')).width - w0)).toBeLessThan(2);
  // reset the layout: unfolded, at the first width
  await page.click('#sideHide');
  await page.click('#viewMenuBtn');
  await page.click('#resetLayout');
  await expect(page.locator('#settings')).toBeVisible();
});

test('the smallest width of each panel: a border stops there, and a narrow window keeps it', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1600 });
  await open(page);
  // the time response beside the block diagram, its border dragged far to the left
  await page.locator('#timePanel .grip').focus();
  // (up past the rows of the design task and of the self-check exercise, hidden)
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  expect(await rows(page)).toMatch(/^blockPanel timePanel \|/);
  const b = await box(page, '#blockPanel .wgrip');
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(0, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  // the block diagram at its own smallest width (260 px), not narrower
  expect(Math.abs((await box(page, '#blockPanel')).width - 260)).toBeLessThan(3);
  // and dragged far to the right: the time response at its smallest (220 px, widened by its title row, which keeps
  // clear of the buttons ⧉, ⇤ and ×: about 250 px, as wide as the names of the row in the language of the page)
  const c = await box(page, '#blockPanel .wgrip');
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.down();
  await page.mouse.move(1399, c.y + c.height / 2, { steps: 8 });
  await page.mouse.up();
  const least = await page.$eval('#timePanel', el => {
    const e = el as HTMLElement,
      w = e.style.width;
    e.style.width = 'min-content';
    const m = e.getBoundingClientRect().width;
    e.style.width = w;
    return m;
  });
  expect(least).toBeGreaterThan(240);
  expect(Math.abs((await box(page, '#timePanel')).width - Math.max(220, least))).toBeLessThan(3);
});

test('every panel has a height: the block diagram drawn taller, the state equation scrolled within its own', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1400 });
  await open(page, '', 'one');
  const dragDown = async (sel: string, dy: number) => {
    const e = await box(page, sel);
    await page.mouse.move(e.x + e.width / 2, e.y + e.height / 2);
    await page.mouse.down();
    await page.mouse.move(e.x + e.width / 2, e.y + e.height / 2 + dy, { steps: 5 });
    await page.mouse.up();
  };
  const d0 = await box(page, '#blockBox svg');
  await dragDown('#blockPanel .hgrip', 120);
  const d1 = await box(page, '#blockBox svg');
  expect(d1.height).toBeGreaterThan(d0.height + 60);
  expect(d1.width).toBeGreaterThan(d0.width);
  // the state equation taller, then shorter than its content: scrolled
  const s0 = await box(page, '#sysPanel .pbody');
  await dragDown('#sysPanel .hgrip', 200 - s0.height);
  expect(Math.round((await box(page, '#sysPanel .pbody')).height)).toBe(200);
  await page.$eval('#sysInfo', el => ((el as HTMLElement).style.height = '400px'));
  expect(await page.$eval('#sysPanel .pbody', el => el.scrollHeight > el.clientHeight)).toBe(true);
  await page.$eval('#sysInfo', el => ((el as HTMLElement).style.height = ''));
  // a double-click: back to its own height
  await page.dblclick('#sysPanel .hgrip');
  expect(Math.abs((await box(page, '#sysPanel .pbody')).height - s0.height)).toBeLessThan(2);
});

test('panels side by side in a narrow window, one above the other only when their smallest widths do not fit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 1400 });
  await open(page, '', 'one');
  const t = await box(page, '#timePanel');
  const g = await box(page, '#sysPanel .grip');
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(t.x + t.width - 40, t.y + t.height / 2, { steps: 8 });
  await page.mouse.up();
  expect(await rows(page)).toMatch(/\| timePanel sysPanel \|/);
  const [a, b] = [await box(page, '#timePanel'), await box(page, '#sysPanel')];
  expect(Math.abs(a.y - b.y)).toBeLessThan(2);
  expect(b.x).toBeGreaterThan(a.x + a.width);
  // too narrow for both: one above the other
  await page.setViewportSize({ width: 380, height: 1400 });
  await expect(page.locator('#timePanel').locator('xpath=..')).toHaveClass(/stack/);
  const [c, d] = [await box(page, '#timePanel'), await box(page, '#sysPanel')];
  expect(d.y).toBeGreaterThan(c.y + c.height);
  // wide again: side by side
  await page.setViewportSize({ width: 1000, height: 1400 });
  await expect(page.locator('#timePanel').locator('xpath=..')).not.toHaveClass(/stack/);
});

test('every panel has its view registered (411-panel-views.ts)', async ({ page }) => {
  await open(page, '', 'one');
  expect(await page.evaluate(() => (globalThis as unknown as { missingViews: () => string[] }).missingViews())).toEqual(
    [],
  );
});

test('a panel under the settings panel, as in SigmaOmega: ⇤ or a drag onto it, ⇥ or a drag back; the views keep one', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page, '', 'one');
  const under = () => page.evaluate(() => [...document.querySelectorAll('#underSettings > section')].map(c => c.id));
  // ⇤: under the settings, at their width; only ⇥ shown there
  await page.click('#sysPanel .pside-in');
  expect(await under()).toEqual(['sysPanel']);
  const s = await box(page, '#settings');
  const p = await box(page, '#sysPanel');
  expect(Math.abs(p.width - s.width)).toBeLessThan(2);
  expect(p.y).toBeGreaterThan(s.y + s.height);
  await expect(page.locator('#sysPanel .pside-in')).toBeHidden();
  await expect(page.locator('#sysPanel .pside-out')).toBeVisible();
  // dragging ⠿ of the time response onto the settings: under it, before the state equation
  await drag(page, '#timePanel .grip', s.x + 100, s.y + s.height / 2);
  expect(await under()).toEqual(['timePanel', 'sysPanel']);
  // the time response drawn at the width of the settings
  expect((await box(page, '#timePanel canvas.plot')).width).toBeLessThan(s.width);
  // the block diagram is the last panel in the views: it cannot leave them
  await expect(page.locator('#blockPanel .pside-in')).toBeDisabled();
  // the arrow keys order them; kept after a reload
  await page.focus('#timePanel .grip');
  await page.keyboard.press('ArrowDown');
  expect(await under()).toEqual(['sysPanel', 'timePanel']);
  await page.reload();
  expect(await under()).toEqual(['sysPanel', 'timePanel']);
  // hidden with the folded settings panel
  await page.click('#sideHide');
  await expect(page.locator('#sysPanel')).toBeHidden();
  await page.click('#sideOpen');
  // ⇥: back to its place in the views; a drag into the views too
  await page.click('#sysPanel .pside-out');
  expect(await under()).toEqual(['timePanel']);
  expect(await rows(page)).toContain('sysPanel');
  const v = await box(page, '#blockPanel');
  await drag(page, '#timePanel .grip', v.x + v.width / 2, v.y + v.height + 6);
  expect(await under()).toEqual([]);
  await expect(page.locator('#underSettings')).toBeHidden();
});
