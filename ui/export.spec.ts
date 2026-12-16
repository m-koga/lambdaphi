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
