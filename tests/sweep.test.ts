// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applySettings, defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { parseSweep, sweepDefaults, sweepNow, sweepOf } from '../src/ts/117-sweep.ts';

// settings from the defaults with these changes
function settings(c: Partial<Settings>) {
  const st = defaultSettings();
  applySettings({ ...st, ...c }, st);
  return st;
}
const SECOND = { model: 'custom' as const, A: '[0 1; -2 -3]', B: '[0; 1]', C: '[1 0]', D: '[0]' };

test('the values of a sweep: written with commas or spaces, different, at most 8, a factor positive', () => {
  assert.deepEqual(parseSweep('1, 2 2; 3，4', 'gain'), [1, 2, 3, 4]);
  assert.deepEqual(parseSweep('-1, 0, 0.5', 'gain'), [0.5]);
  assert.deepEqual(parseSweep('-1, 0, 0.5', 'p:R'), [-1, 0, 0.5]);
  assert.equal(parseSweep('1 2 3 4 5 6 7 8 9 10', 'rho').length, 8);
  assert.deepEqual(sweepDefaults(settings({}), 'gain'), [0.5, 1, 2, 4]);
});

test('a parameter of the model swept: its value in each run, and the settings themselves unchanged', () => {
  const st = settings({}),
    sym = Object.keys(st.params[st.model])[0],
    v = sweepNow(st, `p:${sym}`),
    rows = sweepOf(st, `p:${sym}`, [v, 2 * v]);
  assert.equal(rows.length, 2);
  assert.ok(rows.every(w => w.r && w.poles && w.stable));
  assert.equal(st.params[st.model][sym], v);
  assert.notDeepEqual(rows[0].poles, rows[1].poles);
});

test('the gain swept: K × k changes the poles of the closed loop as eig(A − k BK)', () => {
  const st = settings({ ...SECOND, control: 'statefb', gainBy: 'poles', poles: '-4, -5' }),
    [one, two] = sweepOf(st, 'gain', [1, 2]);
  const re = (w: typeof one) => w.poles!.map(p => p.re).sort((a, b) => a - b);
  assert.ok(Math.abs(re(one)[0] + 5) < 1e-6 && Math.abs(re(one)[1] + 4) < 1e-6);
  // K = [18 6] for the poles −4, −5; twice: s² + 15 s + 38
  const sum = re(two)[0] + re(two)[1];
  assert.ok(Math.abs(sum + 15) < 1e-6, String(sum));
  assert.equal(one.stable, 'stable');
  assert.deepEqual(one.change && 'K' in one.change, true);
});

test('the specifications checked for each value, and an unstable value marked', () => {
  const st = settings({ ...SECOND, A: '[0 1; 2 -1]', control: 'statefb', gainBy: 'poles', poles: '-2, -3' });
  st.spec.overshoot = 5;
  const rows = sweepOf(st, 'gain', [0.1, 1]);
  assert.equal(rows[0].stable, 'unstable');
  assert.equal(rows[1].stable, 'stable');
  assert.equal(rows[1].specs, true);
});
