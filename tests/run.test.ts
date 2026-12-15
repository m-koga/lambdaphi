// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The run of the settings (what the page draws): the path chosen for each kind of controller, an impulse on the
// reference through every path, the comparison with the model before linearization, and the errors of the texts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { runSettings } from '../src/ts/100-run.ts';
import { applyScenario, b64urlEncode, scenarioInHash } from '../src/ts/080-scenario.ts';

const settings = (o: Partial<Settings>): Settings => ({ ...defaultSettings(), ...o });
const IMPULSE = { input: 'impulse' as const, amp: 1, tEnd: 6 };
const largest = (rows: number[][], i: number) => Math.max(...rows.map(r => Math.abs(r[i])));

test('an impulse on the reference: state feedback, precompensation and the integrator, with and without an observer', () => {
  for (const control of ['statefb', 'precomp', 'integral'] as const) {
    const poles = control === 'integral' ? '-4, -5, -6' : '-4, -5',
      plain = runSettings(settings({ ...IMPULSE, control, poles })),
      // an observer that starts from the true state and knows the input: its estimate is the state
      seen = runSettings(settings({ ...IMPULSE, control, poles, observer: 'full', obsPoles: '-12, -15' })),
      reduced = runSettings(settings({ ...IMPULSE, control, poles, observer: 'reduced', obsPoles: '-12' }));
    assert.deepEqual(plain.errors, {}, control);
    assert.deepEqual(seen.errors, {}, control);
    assert.deepEqual(reduced.errors, {}, control);
    assert.ok(Math.abs(plain.sim!.response.x.at(-1)![0] - reduced.sim!.response.x.at(-1)![0]) < 1e-6, control);
    const a = plain.sim!.response,
      b = seen.sim!.response as typeof a & { xhat: number[][] };
    assert.equal(seen.sim!.withObs, true);
    // the impulse moves the state (or the integrator) at once, and the stable loop brings it back
    assert.ok(largest(a.x, 0) > 0.05, control);
    assert.ok(Math.abs(a.x.at(-1)![0]) < 1e-2, control);
    // the same response with the estimate fed back, and an estimate equal to the state
    const k = a.t.length - 1;
    assert.ok(Math.abs(a.x[k][0] - b.x.at(-1)![0]) < 1e-6, control);
    assert.ok(Math.max(...b.x.map((x, i) => Math.abs(x[0] - b.xhat[i][0]))) < 1e-6, control);
  }
});

test('the pendulum compared with the model before linearization, for each kind of controller', () => {
  const pend = { model: 'pendulum' as const, x0: '[0 0.05 0 0]', input: 'none' as const, tEnd: 5, compare: true };
  const cases: Partial<Settings>[] = [
    { control: 'statefb', poles: '-2, -3, -4, -5' },
    { control: 'statefb', poles: '-2, -3, -4, -5', observer: 'full', obsPoles: '-6, -7, -8, -9' },
    { control: 'integral', poles: '-2, -2.5, -3, -3.5, -4', input: 'step', amp: 0.1, track: 0 },
    { control: 'precomp', poles: '-2, -3, -4, -5', input: 'impulse', amp: 0.05, track: 0 },
    {
      control: 'statefb',
      poles: '-2, -3, -4, -5',
      sample: { ...defaultSettings().sample, on: true, T: 0.02 },
    },
  ];
  for (const c of cases) {
    const r = runSettings(settings({ ...pend, ...c })),
      what = JSON.stringify(c);
    assert.deepEqual(r.errors, {}, what);
    const lin = r.sim!.response,
      nl = r.sim!.nonlinear!;
    assert.ok(nl, what);
    // a small angle: the two models stay close, and both come to rest upright
    const gap = Math.max(...nl.x.map((x, i) => Math.abs(x[1] - lin.x[i][1])));
    assert.ok(gap < 0.01, `${what}: ${gap}`);
    assert.ok(Math.abs(nl.x.at(-1)![1]) < 0.01, what);
  }
  // without control the model before linearization falls (the comparison of Chapter 2)
  const free = runSettings(settings({ ...pend, x0: '[0 0.01 0 0]', tEnd: 2 }));
  assert.ok(largest(free.sim!.nonlinear!.x, 1) > 1);
});

test('the errors of the initial state, the initial estimate and the plant are reported, with no response', () => {
  const x0 = runSettings(settings({ x0: '[1 2 3]' }));
  assert.ok(x0.errors.x0);
  assert.equal(x0.sim, null);
  const xh = runSettings(
    settings({ control: 'statefb', poles: '-4, -5', observer: 'full', obsPoles: '-12, -15', xhat0: '[1]' }),
  );
  assert.ok(xh.errors.xhat0);
  const xh2 = runSettings(
    settings({ control: 'statefb', poles: '-4, -5', observer: 'full', obsPoles: '-12, -15', xhat0: '[1 2; 3 4]' }),
  );
  assert.ok(xh2.errors.xhat0);
  const plant = runSettings(
    settings({
      control: 'integral',
      poles: '-4, -5, -6',
      mismatch: true,
      plantParams: { ...defaultSettings().plantParams, dcmotor: { ...defaultSettings().plantParams.dcmotor, L: 0 } },
    }),
  );
  assert.ok(plant.errors.plant);
});

test('a link whose scenario cannot be read is no scenario; one of a newer format is refused', () => {
  assert.equal(scenarioInHash('#s=@@'), null);
  assert.equal(scenarioInHash('#lang=ja&s=' + b64urlEncode('{not json')), null);
  assert.equal(scenarioInHash('#lang=ja'), null);
  assert.throws(() => applyScenario({ format: 1e9 }, defaultSettings()));
  assert.throws(() => applyScenario(42, defaultSettings()));
});
