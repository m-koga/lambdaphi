// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Complex, eig } from '../src/ts/030-matrix.ts';
import { type Settings } from '../src/ts/060-state.ts';
import { augmented } from '../src/ts/097-servo.ts';
import { controllerSystem } from '../src/ts/098-observer-loop.ts';
import { bodeKinds, bodeOf, frequencies, marginsOf } from '../src/ts/119-frequency.ts';
import { runWith as run, SECOND_ORDER as SECOND } from './helpers.ts';

// the value of a plot at ω (linear interpolation in log ω)
function valueAt(w: number[], v: number[], x: number) {
  const k = w.findIndex(u => u >= x);
  const f = (Math.log10(x) - Math.log10(w[k - 1])) / (Math.log10(w[k]) - Math.log10(w[k - 1]));
  return v[k - 1] + f * (v[k] - v[k - 1]);
}
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

test('the frequencies: log-spaced, two decades around the eigenvalues', () => {
  const w = frequencies([
    { re: -1, im: 0 },
    { re: -10, im: 0 },
  ]);
  assert.equal(w.length, 400);
  assert.ok(near(w[0], 0.01, 1e-12) && near(w.at(-1)!, 1000, 1e-9));
});

test('the Bode plot of a first-order plant 1/(s + 1): −3 dB and −45° at ω = 1, −20 dB/decade above', () => {
  const { st, r } = run({ model: 'custom', A: '[-1]', B: '[1]', C: '[1]', D: '[0]' }),
    b = bodeOf(r, st, 'plant')!;
  assert.ok(near(valueAt(b.w, b.mag, 1), -3.0103, 0.01));
  assert.ok(near(valueAt(b.w, b.phase, 1), -45, 0.1));
  assert.ok(near(valueAt(b.w, b.mag, 100) - valueAt(b.w, b.mag, 10), -20, 0.1));
  assert.ok(near(b.phase[0], 0, 1) && near(b.phase.at(-1)!, -90, 1));
  assert.equal(b.margins, null);
});

test('the margins of a loop read from its plot: K/(s(s+1)(s+2)) with K = 2', () => {
  // L(jω) = 2/(jω(jω+1)(jω+2)): the phase crossover at ω = √2 with |L| = 1/3 (GM = 9.54 dB)
  const w = frequencies(
      [
        { re: -1, im: 0 },
        { re: -2, im: 0 },
      ],
      2000,
    ),
    L = w.map(x => {
      const s = { re: 0, im: x },
        mulC = (a: Complex, b: Complex) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }),
        d = mulC(mulC(s, { re: 1, im: x }), { re: 2, im: x }),
        m2 = d.re * d.re + d.im * d.im;
      return { re: (2 * d.re) / m2, im: (-2 * d.im) / m2 };
    }),
    mag = L.map(z => 20 * Math.log10(Math.hypot(z.re, z.im))),
    phase = L.map(z => (Math.atan2(z.im, z.re) * 180) / Math.PI).map(p => (p > 0 ? p - 360 : p));
  const m = marginsOf(w, mag, phase);
  assert.ok(near(m.wpc, Math.SQRT2, 0.01), String(m.wpc));
  assert.ok(near(m.gm, 20 * Math.log10(3), 0.05), String(m.gm));
  assert.ok(m.pm > 0 && m.pm < 90 && m.wgc > 0.5 && m.wgc < 1.2);
});

// |1 + L(jω)| against the product of |jω − λ| of the closed loop over that of the open loop
function checkReturnDifference(r: ReturnType<typeof run>['r'], st: Settings, cl: Complex[], ol: Complex[]) {
  const b = bodeOf(r, st, 'loop')!;
  for (const k of [50, 150, 250, 350]) {
    const w = b.w[k],
      g = 10 ** (b.mag[k] / 20),
      ph = (b.phase[k] * Math.PI) / 180,
      got = Math.hypot(1 + g * Math.cos(ph), g * Math.sin(ph)),
      prod = (ps: Complex[]) => ps.reduce((p, z) => p * Math.hypot(z.re, w - z.im), 1),
      want = prod(cl) / prod(ol);
    assert.ok(Math.abs(got - want) < 1e-6 * (1 + want), `ω = ${w}: ${got} ≠ ${want}`);
  }
  return b;
}

test('the loop of a state feedback, of an integral servo and of an observer: 1 + L(s) has the poles of the closed loop', () => {
  const fb = run({ ...SECOND, control: 'statefb', gainBy: 'poles', poles: '-3, -4' });
  assert.deepEqual(bodeKinds(fb.r, fb.st), ['plant', 'closed', 'loop']);
  checkReturnDifference(fb.r, fb.st, fb.r.closedEigs!, fb.r.eigs);
  const it = run({ ...SECOND, control: 'integral', gainBy: 'poles', poles: '-2, -3, -4' });
  checkReturnDifference(it.r, it.st, it.r.closedEigs!, eig(augmented(it.r.sys, it.r.servo!.tracks).A));
  const ob = run({
    ...SECOND,
    control: 'statefb',
    gainBy: 'poles',
    poles: '-3, -4',
    observer: 'full',
    obsPoles: '-8, -9',
  });
  const ctrl = controllerSystem(ob.r.sys, ob.r.servo!, ob.r.obs!);
  checkReturnDifference(ob.r, ob.st, ob.r.loopEigs!, [...ob.r.eigs, ...eig(ctrl.A)]);
});

test('an LQR loop has a phase margin of at least 60°; the closed loop of a servo has 0 dB at low frequencies', () => {
  const { st, r } = run({ ...SECOND, control: 'statefb', gainBy: 'lqr', Q: '[100 0; 0 10]', R: '1' }),
    m = bodeOf(r, st, 'loop')!.margins!;
  assert.ok(m.pm >= 60 - 1e-6, String(m.pm));
  assert.ok(Number.isNaN(m.gm));
  const sv = run({ ...SECOND, control: 'precomp', gainBy: 'poles', poles: '-3, -4' }),
    c = bodeOf(sv.r, sv.st, 'closed')!;
  assert.ok(near(c.mag[0], 0, 1e-3), String(c.mag[0]));
});

test('marginsOf: given the loop, the crossings are exact between the points of the plot', () => {
  // L(s) = 2/(s(s + 1)(s + 2)) on a coarse grid of 40 points
  const L = (w: number) => {
      // 2 / (jω (jω + 1) (jω + 2))
      const re = -3 * w * w,
        im = w * (2 - w * w),
        d = re * re + im * im;
      return { re: (2 * re) / d, im: (-2 * im) / d };
    },
    w = Array.from({ length: 40 }, (_, k) => 10 ** (-1 + (2 * k) / 39)),
    g = w.map(L),
    mag = g.map(z => 20 * Math.log10(Math.hypot(z.re, z.im))),
    phase = g.map(z => (((Math.atan2(z.im, z.re) * 180) / Math.PI + 360) % 360) - 360),
    m = marginsOf(w, mag, phase, L);
  assert.ok(Math.abs(m.wpc - Math.SQRT2) < 1e-12 && Math.abs(m.gm - 20 * Math.log10(3)) < 1e-12, JSON.stringify(m));
  assert.ok(Math.abs(Math.hypot(L(m.wgc).re, L(m.wgc).im) - 1) < 1e-12);
});
