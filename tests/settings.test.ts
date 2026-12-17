// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The changes of the settings (110-settings-changes.ts): each kind of setting read and written through its table, the
// values refused, and what a change fills in (poles, gains, weights, the poles moved between s and z)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { parsePoles } from '../src/ts/095-feedback.ts';
import {
  CHOICE_SETTINGS,
  discreteDesign,
  FLAG_SETTINGS,
  INDEX_SETTINGS,
  NUMBER_SETTINGS,
  setChoice,
  setFlag,
  setIndex,
  setNumber,
  setText,
} from '../src/ts/110-settings-changes.ts';
import { resetSettings, setModel, setParam, setTask, useMatrices } from '../src/ts/112-settings-actions.ts';

const fresh = (o: Partial<Settings> = {}): Settings => ({ ...defaultSettings(), ...o });
const poles = (text: string) => parsePoles(text).map(p => [p.re, p.im]);

test('every choice takes each of its names, and refuses any other value', () => {
  for (const [k, c] of Object.entries(CHOICE_SETTINGS)) {
    const key = k as keyof typeof CHOICE_SETTINGS;
    for (const v of Object.keys(c.names)) {
      const st = fresh();
      assert.equal(setChoice(key, v, st), true, `${k}: ${v}`);
      assert.equal(c.get(st), v, `${k}: ${v}`);
    }
    const st = fresh(),
      before = c.get(st);
    assert.equal(setChoice(key, 'nonsense', st), false, k);
    assert.equal(setChoice(key, 'toString', st), false, `${k}: a name of every object`);
    assert.equal(c.get(st), before, k);
  }
});

test('a new control fills in its poles, gain or weights, and fits the poles to the integrators', () => {
  const st = fresh();
  setChoice('control', 'statefb', st);
  assert.equal(st.poles, '-1, -2');
  setChoice('control', 'integral', st);
  assert.deepEqual(poles(st.poles), [
    [-1, 0],
    [-2, 0],
    [-3, 0],
  ]);
  setChoice('control', 'statefb', st);
  assert.equal(parsePoles(st.poles).length, 2);
  setChoice('gainBy', 'gain', st);
  assert.equal(st.K, '[0 0]');
  setChoice('gainBy', 'lqr', st);
  assert.deepEqual([st.Q, st.R], ['[1 1]', '1']);
  // a Q of one size too few is made to fit when the integrator is turned on; a Q written for the user is kept
  setChoice('control', 'integral', st);
  assert.equal(st.Q, '[1 1 1]');
  setText('Q', '[1 0; 0 2]', st);
  setText('poles', '-1, -2, -3, -4, -5', st);
  setChoice('control', 'precomp', st);
  assert.equal(st.Q, '[1 0; 0 2]');
  assert.equal(st.poles, '-1, -2, -3, -4, -5', 'a list two too long is left as it is');
});

test('the observer gets three times the real poles of the control, as many as its order', () => {
  const st = fresh({ control: 'statefb', poles: '-1, -2' });
  setChoice('observer', 'full', st);
  assert.deepEqual(poles(st.obsPoles), [
    [-3, 0],
    [-6, 0],
  ]);
  setChoice('observer', 'reduced', st);
  assert.equal(parsePoles(st.obsPoles).length, systemOf(st).sys!.n - systemOf(st).sys!.p);
  const none = fresh();
  setChoice('observer', 'full', none);
  assert.deepEqual(poles(none.obsPoles), [
    [-2, 0],
    [-4, 0],
  ]);
});

test('a change between the continuous and the discrete-time design moves the poles between s and z', () => {
  const st = fresh({ control: 'statefb', poles: '-1, -2', observer: 'full', obsPoles: '-3, -6' }),
    T = st.sample.T;
  setChoice('design', 'discrete', st);
  assert.equal(discreteDesign(st), false, 'not sampled: still continuous');
  assert.equal(st.poles, '-1, -2');
  setFlag('sampled', true, st);
  assert.equal(discreteDesign(st), true);
  assert.ok(Math.abs(parsePoles(st.poles)[0].re - Math.exp(-T)) < 1e-4);
  assert.ok(Math.abs(parsePoles(st.obsPoles)[1].re - Math.exp(-6 * T)) < 1e-4);
  setChoice('design', 'continuous', st);
  assert.deepEqual(poles(st.poles), [
    [-1, 0],
    [-2, 0],
  ]);
  // a text that cannot be read is left as it is
  setText('poles', '-1, x', st);
  setChoice('design', 'discrete', st);
  assert.equal(st.poles, '-1, x');
});

test('the weights of several inputs: 1, 2, … when none are written', () => {
  const st = fresh();
  assert.ok(setModel('fourtank', st));
  setChoice('placeBy', 'weights', st);
  assert.equal(st.weights, '[1 2]');
  setText('weights', '[3 1]', st);
  setChoice('placeBy', 'auto', st);
  setChoice('placeBy', 'weights', st);
  assert.equal(st.weights, '[3 1]');
});

test('the numbers: the texts each takes, and those refused', () => {
  const st = fresh();
  for (const [k, text, ok, v] of [
    ['amp', '-2', true, -2],
    ['amp', '', false, NaN],
    ['freq', '0', false, NaN],
    ['tEnd', '2e6', false, NaN],
    ['tEnd', '50', true, 50],
    ['overshoot', '', true, NaN],
    ['settling', '-1', true, NaN],
    ['umax', '3', true, 3],
    ['noise', '', true, 0],
    ['noise', '0.1', true, 0.1],
    ['distAmp', 'x', false, NaN],
    ['distT0', '-1', false, NaN],
    ['distFreq', '-1', false, NaN],
    ['distFreq', '0.5', true, 0.5],
    ['sampleT', '0', false, NaN],
    ['sampleT', '0.05', true, 0.05],
    ['quant', '-1', true, 0],
  ] as const) {
    const before = NUMBER_SETTINGS[k].get(st);
    assert.equal(setNumber(k, text, st), ok, `${k}: '${text}'`);
    assert.deepEqual(NUMBER_SETTINGS[k].get(st), ok ? v : before, `${k}: '${text}'`);
  }
});

test('the check boxes and the indices', () => {
  const st = fresh();
  for (const [k, f] of Object.entries(FLAG_SETTINGS)) {
    setFlag(k as keyof typeof FLAG_SETTINGS, true, st);
    assert.equal(f.get(st), true, k);
    setFlag(k as keyof typeof FLAG_SETTINGS, false, st);
    assert.equal(f.get(st), false, k);
  }
  for (const [k, e] of Object.entries(INDEX_SETTINGS)) {
    const key = k as keyof typeof INDEX_SETTINGS;
    assert.ok(setIndex(key, 1, st), k);
    assert.equal(e.get(st), 1, k);
    assert.equal(setIndex(key, 0.5, st), false, k);
    assert.equal(setIndex(key, -1, st), key === 'track', `${k}: −1 (all outputs) only for the outputs followed`);
  }
  // the plant starts equal to the model
  const p = fresh();
  setParam('R', '2', false, p);
  setFlag('mismatch', true, p);
  assert.equal(p.plantParams.dcmotor.R, 2);
  setParam('R', '3', true, p);
  assert.deepEqual([p.params.dcmotor.R, p.plantParams.dcmotor.R], [2, 3]);
  setParam('R', '', false, p);
  assert.ok(Number.isNaN(p.params.dcmotor.R));
  setParam('nonsense', '1', false, p);
  assert.ok(!('nonsense' in p.params.dcmotor));
});

test('the model, the matrices of the user, the task and the defaults', () => {
  const st = fresh();
  assert.equal(setModel('nonsense', st), false);
  assert.ok(setModel('fourtank', st));
  assert.equal(st.tEnd, 300);
  const { sys } = systemOf(st);
  useMatrices(sys!, st);
  assert.equal(st.model, 'custom');
  // written with 12 significant digits
  systemOf(st).sys!.A.forEach((r, i) =>
    r.forEach((x, j) => assert.ok(Math.abs(x - sys!.A[i][j]) <= 1e-11 * Math.abs(x))),
  );
  assert.ok(setTask('servo', 3, st));
  assert.deepEqual(st.task, { kind: 'servo', n: 3 });
  assert.equal(setTask('servo', 0, st), false);
  assert.equal(setTask('nonsense', 1, st), false);
  assert.deepEqual(st.task, { kind: 'servo', n: 3 });
  resetSettings(st);
  assert.deepEqual(st, defaultSettings());
});
