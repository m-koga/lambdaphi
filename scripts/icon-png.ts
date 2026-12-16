// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Makes the PNG icons from src/icon.svg (run again after changing it: npm run icon && npm run build), as SigmaOmega
//   src/icon-180.png           home screen of iOS (apple-touch-icon, put into the page by the build); full-bleed,
//                              because the phone rounds the corners itself
//   src/icon-512.png           a large icon with the rounded corners of the SVG and transparent corners (for a site or
//                              a release page)
// Uses CHROME_PATH, or /usr/bin/google-chrome when it exists, or Playwright's own Chromium.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const SRC = path.join(import.meta.dirname, '..', 'src');
const ICONS = [
  { file: 'icon-180.png', size: 180, full: true },
  { file: 'icon-512.png', size: 512, full: false },
];
// the SVG without its rounded corners
const fullBleed = (svg: string) => svg.replace(/(<rect width="64" height="64") rx="[\d.]+"/, '$1');

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ?? (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined),
});
const svg = fs.readFileSync(path.join(SRC, 'icon.svg'), 'utf8');
for (const { file, size, full } of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${(full ? fullBleed(svg) : svg).replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`,
  );
  await page.screenshot({
    path: path.join(SRC, file),
    clip: { x: 0, y: 0, width: size, height: size },
    omitBackground: !full,
  });
  await page.close();
  console.log(`${file} (${size} px)`);
}
await browser.close();
