// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The saturation of the input (each |u_i| at most sat): against an analytical solution, the same as no saturation
// with a limit never reached, and within the limits in every path (state feedback, servo, observer, digital control)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, type Settings, type System } from '../src/ts/060-state.ts';
import { applySettings } from '../src/ts/063-settings-read.ts';
import { simulateServo } from '../src/ts/097-servo.ts';
import { runSettings } from '../src/ts/100-run.ts';

const first: System = {
  A: [[-1]],
  B: [[1]],
  C: [[1]],
  D: [[0]],
  n: 1,
  m: 1,
  p: 1,
  states: ['x'],
  inputs: ['u'],
  outputs: ['y'],
} as unknown as System;
const none = { kind: 'none' as const, amp: 0, t0: 0, freq: 0, ch: 0 };
const maxU = (u: number[][]) => Math.max(...u.map(r => Math.max(...r.map(Math.abs))));
const settings = (o: Partial<Settings>) => {
  const st = defaultSettings();
  applySettings({ ...st, ...o }, st);
  return st;
};

test('a step of 2 into dx/dt = −x + u saturated at 1: x = 1 − e^{−t}', () => {
  const r = simulateServo(first, null, [0], { kind: 'step', amp: 2, freq: 1, ch: 0 }, none, 3, 300, false, 1);
  assert.equal(maxU(r.u), 1);
  r.t.forEach((t, k) => assert.ok(Math.abs(r.x[k][0] - (1 - Math.exp(-t))) < 1e-9, `t = ${t}`));
  // a limit never reached: the same as no saturation (the exact solution of the linear system)
  const a = simulateServo(first, null, [0], { kind: 'step', amp: 2, freq: 1, ch: 0 }, none, 3, 300, false, 10),
    b = simulateServo(first, null, [0], { kind: 'step', amp: 2, freq: 1, ch: 0 }, none, 3, 300);
  a.x.forEach((x, k) => assert.ok(Math.abs(x[0] - b.x[k][0]) < 1e-9));
});

test('every path keeps the input within the limits, and a limit never reached changes nothing', () => {
  const cases: Partial<Settings>[] = [
    { control: 'statefb', poles: '-10, -12', input: 'none', x0: '[1; 0]' },
    { control: 'integral', poles: '-6, -7, -8', amp: 2 },
    { control: 'statefb', poles: '-10, -12', observer: 'full', obsPoles: '-20, -24', x0: '[1; 0]', input: 'none' },
    { control: 'integral', poles: '-6, -7, -8', observer: 'reduced', obsPoles: '-20', amp: 2, noise: 0.01 },
    {
      control: 'precomp',
      poles: '-6, -7',
      sample: { on: true, T: 0.05, design: 'continuous', delay: false, quant: 0 },
    },
  ];
  for (const c of cases) {
    const free = runSettings(settings(c)).sim!.response,
      limit = 0.3 * maxU(free.u),
      held = runSettings(settings({ ...c, sat: { on: true, max: limit } })).sim!.response,
      wide = runSettings(settings({ ...c, sat: { on: true, max: 1e6 } })).sim!.response;
    assert.ok(maxU(held.u) <= limit + 1e-12, JSON.stringify(c));
    assert.ok(maxU(held.u) > 0.99 * limit, 'the limit is reached');
    // the stepped simulation of a limit never reached agrees with the exact one
    wide.x.forEach((x, k) =>
      x.forEach((v, i) => assert.ok(Math.abs(v - free.x[k][i]) < 1e-6 * (1 + Math.abs(v)), `${JSON.stringify(c)}`)),
    );
  }
});

test('the saturation settings are read and kept', () => {
  const st = settings({ sat: { on: true, max: 2.5 } });
  assert.deepEqual(st.sat, { on: true, max: 2.5 });
  applySettings({ sat: { on: 'yes', max: -1 } }, st);
  assert.deepEqual(st.sat, { on: false, max: 1 }, 'the defaults for values that are not valid');
});
