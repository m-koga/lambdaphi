// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPEC_KEYS, SPEC_KINDS } from '../src/ts/054-spec-kinds.ts';
import { defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { applySettings } from '../src/ts/063-settings-read.ts';
import { specChecks, specLimits } from '../src/ts/109-specs.ts';

const timeGuides = (r: Parameters<typeof specLimits>[0], st: Settings) => specLimits(r, st).guides;
import { NUMBER_SETTINGS, setNumber } from '../src/ts/110-settings-changes.ts';
import { runWith as run, settingsWith, SECOND_ORDER } from './helpers.ts';

const NONE = { overshoot: NaN, rise: NaN, settling: NaN, error: NaN, umax: NaN, zeta: NaN, sigma: NaN };
// the matrices of a second-order system ẍ + 2ζωn ẋ + ωn² x = ωn² u, ζ = 0.3, ωn = 2
const SECOND = { model: 'custom' as const, A: '[0 1; -4 -1.2]', B: '[0; 4]', C: '[1 0]', D: '[0]' };

test('no specification set: nothing checked', () => {
  const { st, r } = run({ ...SECOND, input: 'step' });
  assert.deepEqual(specChecks(r, st), []);
  assert.deepEqual(timeGuides(r, st), []);
});

test('the step response and the poles of a second-order system against the formulas', () => {
  const { st, r } = run({
    ...SECOND,
    input: 'step',
    spec: { ...NONE, overshoot: 50, rise: 0.1, settling: 10, error: 1, zeta: 0.25, sigma: 1 },
  });
  const c = Object.fromEntries(specChecks(r, st).map(x => [x.key, x]));
  // the overshoot e^(−πζ/√(1−ζ²)) = 37.2 %; the poles −0.6 ± j1.908: ζ = 0.3, σ = 0.6
  assert.ok(Math.abs(c.overshoot.value - 100 * Math.exp((-Math.PI * 0.3) / Math.sqrt(1 - 0.09))) < 0.2);
  assert.equal(c.overshoot.ok, true);
  assert.equal(c.rise.ok, false, 'a rise time of about 0.6 s, above 0.1 s');
  assert.equal(c.settling.ok, true);
  assert.ok(Number.isNaN(c.error.value), 'no reference: the error is not measured');
  assert.equal(c.error.ok, false);
  assert.ok(Math.abs(c.zeta.value - 0.3) < 1e-9);
  assert.equal(c.zeta.ok, true);
  assert.ok(Math.abs(c.sigma.value - 0.6) < 1e-9);
  assert.equal(c.sigma.ok, false);
  assert.deepEqual(specLimits(r, st).region, { zeta: 0.25, sigma: 1 });
  // the step response of the closed loop when there is a control: faster poles meet σ
  const fb = run({
    ...SECOND,
    input: 'step',
    control: 'statefb',
    poles: '-3, -4',
    spec: { ...NONE, sigma: 1, zeta: 0.9 },
  });
  assert.ok(specChecks(fb.r, fb.st).every(x => x.ok));
});

test('a servo system: its measures on the output followed, and the limits drawn on its time response', () => {
  const { st, r } = run({
    ...SECOND,
    input: 'step',
    control: 'integral',
    poles: '-2, -2.5, -3',
    tEnd: 8,
    spec: { ...NONE, overshoot: 5, settling: 4, error: 0.01, umax: 100 },
  });
  const m = r.measures!,
    c = Object.fromEntries(specChecks(r, st).map(x => [x.key, x]));
  assert.equal(c.overshoot.value, m.overshoot);
  assert.equal(c.settling.value, m.settling);
  assert.ok(c.error.value < 0.01 && c.error.ok);
  assert.equal(c.umax.value, Math.max(...r.maxU));
  const g = timeGuides(r, st);
  assert.ok(Math.abs(g[0].y! - m.final * 1.05) < 1e-12);
  assert.deepEqual(g[1], { x: 4 });
});

test('digital control: the poles of the loop mapped back to s', () => {
  const { st, r } = run({
    ...SECOND,
    input: 'step',
    control: 'statefb',
    poles: '-3, -4',
    sample: { on: true, T: 0.05, design: 'continuous', delay: false, quant: 0 },
    spec: { ...NONE, sigma: 2.5 },
  });
  const c = specChecks(r, st)[0];
  assert.ok(c.value > 2 && c.value < 3.5, String(c.value));
});

test('the limits of the specifications: blank or not positive is not checked, ζ at most 1', () => {
  const st = defaultSettings();
  assert.equal(setNumber('zeta', '0.7', st), true);
  assert.equal(st.spec.zeta, 0.7);
  assert.equal(setNumber('zeta', '1.5', st), false);
  assert.equal(st.spec.zeta, 0.7);
  setNumber('zeta', '', st);
  assert.ok(Number.isNaN(st.spec.zeta));
  for (const k of ['rise', 'specError', 'sigma'] as const) {
    setNumber(k, '2', st);
    assert.equal(NUMBER_SETTINGS[k].get(st), 2);
    setNumber(k, '-1', st);
    assert.ok(Number.isNaN(NUMBER_SETTINGS[k].get(st)));
  }
  // a scenario keeps what is valid
  const next = defaultSettings();
  applySettings({ spec: { zeta: 2, sigma: 1, rise: -1 } }, next);
  assert.ok(Number.isNaN(next.spec.zeta) && Number.isNaN(next.spec.rise));
  assert.equal(next.spec.sigma, 1);
});

test('every specification of the table has its setting, its limit read from a scenario and its measure', () => {
  const { st, r } = run({ ...SECOND_ORDER, control: 'precomp', gainBy: 'poles', poles: '-3, -4' });
  for (const k of SPEC_KEYS) {
    const setting = SPEC_KINDS[k].setting;
    assert.equal(setNumber(setting, '0.5', st), true, k);
    assert.equal(st.spec[k], 0.5, k);
    assert.equal(NUMBER_SETTINGS[setting].get(st), 0.5, k);
  }
  const checks = specChecks(r, st);
  assert.deepEqual(
    checks.map(c => c.key),
    SPEC_KEYS,
  );
  assert.ok(checks.every(c => Number.isFinite(c.value)));
  const back = settingsWith({ spec: { ...st.spec, zeta: 2 } });
  assert.ok(Number.isNaN(back.spec.zeta), 'ζ above its largest value is refused');
});
