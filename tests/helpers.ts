// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// What the tests share: settings from the defaults with some changes, the results of running them, and the small
// systems many tests use (not a test file itself: node --test runs tests/*.test.ts)
import { defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { applySettings } from '../src/ts/063-settings-read.ts';
import { runSettings } from '../src/ts/100-run.ts';
import { resultOf } from '../src/ts/102-results.ts';

/** The settings: the defaults with these changes (checked as a scenario is) */
export function settingsWith(c: Partial<Settings>): Settings {
  const st = defaultSettings();
  applySettings({ ...st, ...c }, st);
  return st;
}
/** The settings with these changes and their results (the settings must have no error) */
export function runWith(c: Partial<Settings>) {
  const st = settingsWith(c);
  return { st, r: resultOf(runSettings(st), st)! };
}
/** ẍ + 3ẋ + 2x = u (eigenvalues −1, −2) as matrices, its output the position */
export const SECOND_ORDER = { model: 'custom' as const, A: '[0 1; -2 -3]', B: '[0; 1]', C: '[1 0]', D: '[0]' };
