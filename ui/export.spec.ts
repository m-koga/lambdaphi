// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { readFile } from 'node:fs/promises';
import { test, expect, open } from './fixtures.ts';
import type { Page } from '@playwright/test';

// the file saved by an item of the menu File, and its text
async function exported(page: Page, kind: string) {
  await page.click('#fileMenuBtn');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click(`[data-export="${kind}"]`)]);
  return { name: dl.suggestedFilename(), text: await readFile((await dl.path())!, 'utf8') };
}

test('the results exported from the menu File: the time response, the poles, the matrices, and a plot as PNG', async ({
  page,
}) => {
  await open(page, '', 'one');
  const time = await exported(page, 'time');
  expect(time.name).toBe('lambdaphi_time_response.csv');
  expect(time.text.split('\r\n')[0]).toMatch(/^\ufefft,x:/);
  const poles = await exported(page, 'poles');
  expect(poles.text.split('\r\n')[0]).toContain('種類');
  const m = await exported(page, 'matlab');
  expect(m.name).toBe('lambdaphi_matrices.m');
  expect(m.text).toMatch(/^A = \[/m);
  const py = await exported(page, 'python');
  expect(py.text).toMatch(/^import numpy as np$/m);
  // the button PNG appears on the plot under the pointer and saves it
  const plot = page.locator('#timePlot');
  const box = (await plot.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('#plotTools [data-z="png"]')).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#plotTools [data-z="png"]')]);
  expect(dl.suggestedFilename()).toBe('lambdaphi_time_response.png');
  const png = await readFile((await dl.path())!);
  expect([...png.subarray(1, 4)].map(c => String.fromCharCode(c)).join('')).toBe('PNG');
});

test('the frequency response as CSV and the block diagram as PNG and SVG, from the menu File', async ({ page }) => {
  await open(page, '', 'one');
  const bode = await exported(page, 'bode');
  expect(bode.name).toBe('lambdaphi_frequency_response.csv');
  const lines = bode.text
    .replace(/^\ufeff/, '')
    .trim()
    .split('\r\n');
  expect(lines[0]).toBe('omega (rad/s),gain (dB),phase (deg)');
  expect(lines.length).toBeGreaterThan(50);
  const svg = await exported(page, 'blockSvg');
  expect(svg.name).toBe('lambdaphi_block_diagram.svg');
  expect(svg.text).toMatch(/^<svg width="\d+" height="\d+" viewBox=/);
  expect(svg.text).not.toContain('dg-go');
  await page.click('#fileMenuBtn');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-export="blockPng"]')]);
  expect(dl.suggestedFilename()).toBe('lambdaphi_block_diagram.png');
  const png = await readFile((await dl.path())!);
  expect([...png.subarray(1, 4)].map(c => String.fromCharCode(c)).join('')).toBe('PNG');
  // twice the size of the drawing
  expect(png.readUInt32BE(16)).toBeGreaterThan(500);
});

test('the menus: the frequency response and the pole locus in Plots to show; the exercises only in Exercises', async ({
  page,
}) => {
  await open(page);
  const items = (m: string) =>
    page.locator(`#${m}List [data-panel]`).evaluateAll(es => es.map(e => e.getAttribute('data-panel')));
  const plots = await items('plotMenu'),
    analysis = await items('analysisMenu');
  expect(plots).toContain('bodePanel');
  expect(plots).toContain('locusPanel');
  expect(plots).not.toContain('taskPanel');
  expect(plots).not.toContain('quizPanel');
  expect(analysis).not.toContain('bodePanel');
  expect(analysis).not.toContain('locusPanel');
  await page.click('#plotMenuBtn');
  await expect(page.locator('#plotMenuList [data-panel="locusPanel"]')).toHaveText('パラメータを変えたときの極の軌跡');
});
