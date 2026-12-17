// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, type System } from '../src/ts/060-state.ts';
import { applySettings } from '../src/ts/063-settings-read.ts';
import { stepMeasures } from '../src/ts/090-analysis.ts';
import { approxStep, designPoles, dominantOf, fromSpecs, holds, predicted } from '../src/ts/113-dominant.ts';

const c = (re: number, im = 0) => ({ re, im });
// the standard second-order system ωn²/(s² + 2ζωn s + ωn²) as a state equation, and its poles
function second(zeta: number, wn: number) {
  const sys = {
      A: [
        [0, 1],
        [-wn * wn, -2 * zeta * wn],
      ],
      B: [[0], [wn * wn]],
      C: [[1, 0]],
      D: [[0]],
      n: 2,
      m: 1,
      p: 1,
    } as unknown as System,
    wd = wn * Math.sqrt(1 - zeta * zeta);
  return { sys, poles: [c(-zeta * wn, wd), c(-zeta * wn, -wd)] };
}

test('the dominant poles: the pair or the real pole nearest the axis, and how far the next one is', () => {
  const d = dominantOf([c(-10), c(-1, 2), c(-1, -2), c(-20)])!;
  assert.equal(d.pair, true);
  assert.ok(Math.abs(d.zeta - 1 / Math.sqrt(5)) < 1e-12 && Math.abs(d.wn - Math.sqrt(5)) < 1e-12);
  assert.equal(d.ratio, 10);
  assert.equal(holds(d.ratio), 'good');
  const r = dominantOf([c(-2), c(-3, 1), c(-3, -1)])!;
  assert.equal(r.pair, false);
  assert.equal(r.sigma, 2);
  assert.equal(r.ratio, 1.5);
  assert.equal(holds(r.ratio), 'no');
  assert.equal(holds(3), 'rough');
  assert.equal(dominantOf([c(-1), c(0.5)]), null, 'not stable');
  assert.equal(dominantOf([c(-1, 1), c(-1, -1)])!.ratio, Infinity);
});

test('the formulas against the exact step response of the second-order system', () => {
  for (const zeta of [0.2, 0.4, 0.6, 0.8]) {
    const { sys, poles } = second(zeta, 3),
      d = dominantOf(poles)!,
      p = predicted(d),
      s = stepMeasures(sys, poles, 0, 0)!;
    assert.ok(Math.abs(p.overshoot - s.overshoot) < 0.05, `overshoot ${zeta}`);
    assert.ok(Math.abs(p.peak - s.peakTime) < 0.01, `peak ${zeta}`);
    assert.ok(Math.abs(p.rise - s.rise) / s.rise < 0.01, `rise ${zeta}`);
    // 4/(ζωn): the envelope, a bound within some 30 % of the settling time
    assert.ok(Math.abs(p.settling - s.settling) / s.settling < 0.35, `settling ${zeta}`);
    // the curve itself
    const y = approxStep(d, s.t);
    assert.ok(Math.max(...y.map((v, k) => Math.abs(v - s.y[k] / s.final))) < 1e-3, `curve ${zeta}`);
  }
  // a first-order system
  const p = predicted({ pair: false, zeta: 1, wn: 2, sigma: 2 });
  assert.equal(p.settling, 2);
  assert.ok(Math.abs(p.rise - Math.log(9) / 2) < 1e-12);
});

test('ζ and ωn from the overshoot and the settling time: the formulas the other way round', () => {
  const z = fromSpecs(10, 2)!,
    p = predicted({ pair: true, zeta: z.zeta, wn: z.wn, sigma: z.zeta * z.wn });
  assert.ok(Math.abs(p.overshoot - 10) < 1e-9 && Math.abs(p.settling - 2) < 1e-9);
  assert.ok(Math.abs(z.zeta - 0.5912) < 1e-4);
  assert.equal(fromSpecs(NaN, 2), null);
  assert.equal(fromSpecs(0, 2), null);
});

test('the poles to place: the pair, the others from 5 times farther, as many as the control needs', () => {
  const st = defaultSettings();
  applySettings({ model: 'custom', A: '[0 1 0; 0 0 1; -1 -2 -3]', B: '[0; 0; 1]', C: '[1 0 0]', D: '[0]' }, st);
  const ps = designPoles(0.5, 2, st)!;
  assert.equal(ps.length, 3);
  assert.ok(Math.abs(ps[0].re + 1) < 1e-12 && Math.abs(ps[0].im - Math.sqrt(3)) < 1e-12);
  assert.ok(Math.abs(ps[2].re + 5) < 1e-12);
  st.control = 'integral';
  assert.equal(designPoles(0.5, 2, st)!.length, 4);
  // a design of the discrete-time model: the poles as z = e^{sT}
  st.control = 'statefb';
  st.sample = { ...st.sample, on: true, T: 0.1, design: 'discrete' };
  const z = designPoles(0.5, 2, st)!;
  assert.ok(Math.abs(Math.hypot(z[0].re, z[0].im) - Math.exp(-0.1)) < 1e-12);
  assert.equal(designPoles(1.2, 2, st), null);
});
