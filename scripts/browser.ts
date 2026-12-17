// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The browser of the development scripts (screenshots, icons, timing), as scripts/browser.ts of SigmaOmega:
// CHROME_PATH, or /usr/bin/google-chrome when it exists, or Playwright's own Chromium. Playwright is loaded only when
// a browser is started.
import fs from 'node:fs';
import type { Browser } from '@playwright/test';

/** The Chrome to use, or undefined for Playwright's own Chromium */
export function chromePath(): string | undefined {
  return process.env.CHROME_PATH || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
}

/** Starts the browser (headless) */
export async function launchBrowser(): Promise<Browser> {
  const { chromium } = await import('@playwright/test');
  const chrome = chromePath();
  return chromium.launch(chrome ? { executablePath: chrome } : {});
}
