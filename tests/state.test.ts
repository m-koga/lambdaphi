// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The settings, the example models, the system of the settings, scenarios and links
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../src/ts/050-models.ts';
import { defaultSettings } from '../src/ts/060-state.ts';
import { initialState, systemOf } from '../src/ts/062-system-of.ts';
import { applySettings } from '../src/ts/063-settings-read.ts';
import { fmt, fmtComplex } from '../src/ts/045-format.ts';
import {
  b64urlDecode,
  b64urlEncode,
  linkHash,
  scenarioInHash,
  scenarioOf,
  applyScenario,
} from '../src/ts/080-scenario.ts';

test('every model: its parameters, what each state is, and matrices of matching sizes', () => {
  for (const [k, m] of Object.entries(MODELS)) {
    const st = { ...defaultSettings(), model: k as keyof typeof MODELS },
      { sys, errors } = systemOf(st);
    assert.deepEqual(errors, {}, k);
    assert.ok(sys, k);
    assert.equal(new Set(m.params.map(p => p.sym)).size, m.params.length, `${k}: two parameters with one symbol`);
    assert.equal(sys.states.length, sys.n);
    assert.equal(m.stateInfo.length, sys.n, `${k}: a description for each state`);
    assert.ok(
      m.stateInfo.every(i => i.name && i.unit),
      k,
    );
    assert.equal(sys.inputs.length, sys.m);
    assert.equal(sys.outputs.length, sys.p);
    assert.ok(sys.B.every(r => r.length === sys.m) && sys.C.every(r => r.length === sys.n));
    assert.ok(sys.D.length === sys.p && sys.D.every(r => r.length === sys.m));
  }
});

test('the matrices written by the user, and their errors', () => {
  const st = { ...defaultSettings(), model: 'custom' as const };
  let r = systemOf({ ...st, A: '[0 1; -2 -3]', B: '[0; 1]', C: '', D: '' });
  assert.equal(r.sys?.p, 2);
  assert.deepEqual(r.sys?.D, [[0], [0]]);
  r = systemOf({ ...st, A: '[1 2]' });
  assert.match(r.errors.A!.message, /square/);
  r = systemOf({ ...st, A: '[0 1; -2 -3]', B: '[1]', C: '[1 0 0]', D: '' });
  assert.ok(r.errors.B && r.errors.C);
  r = systemOf({ ...st, A: '[0 1; -2 -3]', B: '[0; 1]', C: '[1 0]', D: '[1 2]' });
  assert.match(r.errors.D!.message, /D must be/);
  const p = defaultSettings();
  p.params.dcmotor.L = 0;
  assert.ok(systemOf(p).errors.param);
});

test('the initial state', () => {
  const st = defaultSettings();
  assert.deepEqual(initialState(2, { ...st, x0: '' }), [0, 0]);
  assert.deepEqual(initialState(2, { ...st, x0: '[1; 2]' }), [1, 2]);
  assert.deepEqual(initialState(2, { ...st, x0: '[1 2]' }), [1, 2]);
  assert.throws(
    () => initialState(3, { ...st, x0: '[1 2]' }),
    (e: { vars?: { n?: number } }) => e.vars?.n === 3,
  );
});

test('scenarios and links keep the settings; wrong fields are left out', () => {
  const st = defaultSettings();
  st.model = 'pendulum';
  st.params.pendulum.l = 1;
  st.x0 = '[0; 0.1; 0; 0]';
  st.input = 'sine';
  st.plot.u = true;
  st.control = 'integral';
  st.track = 1;
  st.gainBy = 'lqr';
  st.Q = '[1 10 1 1 5]';
  st.R = '0.5';
  st.dist = { kind: 'step', amp: -0.5, t0: 2, freq: 1, ch: 0 };
  st.mismatch = true;
  st.plantParams.pendulum.m = 0.12;
  st.spec.overshoot = 10;
  st.observer = 'reduced';
  st.obsPoles = '-6, -7';
  st.xhat0 = '[0 0.05 0 0]';
  st.noise = 0.001;
  st.sample = { on: true, T: 0.05, design: 'discrete', delay: true, quant: 0.01 };
  const back = defaultSettings();
  applyScenario(scenarioInHash(linkHash('ja', st)), back);
  assert.deepEqual(back, st);
  const odd = defaultSettings();
  applySettings(
    {
      model: 'nothing',
      tEnd: -1,
      params: { dcmotor: { J: 'x', R: 3 } },
      input: 'parabola',
      dist: { kind: 'ramp', t0: -1 },
      spec: { umax: -2 },
    },
    odd,
  );
  assert.equal(odd.model, 'dcmotor');
  assert.equal(odd.tEnd, 5);
  assert.equal(odd.params.dcmotor.J, 1);
  assert.equal(odd.params.dcmotor.R, 3);
  assert.equal(odd.input, 'step');
  assert.deepEqual(odd.dist, defaultSettings().dist);
  assert.ok(Number.isNaN(odd.spec.umax));
  assert.throws(() => applyScenario({ model: 'msd' }, odd), /not a scenario/);
  assert.equal(scenarioOf('a', st).name, 'a');
  assert.equal(b64urlDecode(b64urlEncode('θ̇ 日本語')), 'θ̇ 日本語');
});

test('numbers on the page', () => {
  assert.equal(fmt(-2), '-2');
  assert.equal(fmt(4.643274706), '4.643');
  assert.equal(fmt(1e-15), '0');
  assert.equal(fmt(123456), '1.235e+5');
  assert.equal(fmtComplex(-1, 2), '-1 + 2j');
  assert.equal(fmtComplex(-1, -2), '-1 − 2j');
});

test('a system written as a transfer function, and its errors', () => {
  const st = { ...defaultSettings(), model: 'tf' as const };
  let r = systemOf({ ...st, num: '[1 1]', den: '[1 3 2]' });
  assert.equal(r.sys?.n, 2);
  assert.deepEqual(r.sys?.A, [
    [0, 1],
    [-2, -3],
  ]);
  r = systemOf({ ...st, num: '[1 1]', den: '[1 3 2]', realization: 'observable' });
  assert.deepEqual(r.sys?.C, [[0, 1]]);
  assert.match(systemOf({ ...st, num: '[1 0 0 0]', den: '[1 3 2]' }).errors.num!.message, /higher degree/);
  assert.match(systemOf({ ...st, den: '[2]' }).errors.den!.message, /degree 1/);
  assert.match(systemOf({ ...st, den: '[1; 2]' }).errors.den!.message, /one row/);
});
