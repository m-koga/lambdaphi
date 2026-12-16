// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Complex, eig } from '../src/ts/030-matrix.ts';
import { parseMatrix } from '../src/ts/040-parser.ts';
import { applySettings, defaultSettings, type Settings, systemOf } from '../src/ts/060-state.ts';
import { locusChange, locusOf, locusParams } from '../src/ts/114-locus.ts';

function settings(c: Partial<Settings>) {
  const st = defaultSettings();
  applySettings({ ...st, ...c }, st);
  return st;
}
const sorted = (ps: Complex[]) => ps.map(p => [p.re, p.im]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const near = (a: Complex[], b: Complex[], tol: number) =>
  sorted(a).every((p, i) => Math.hypot(p[0] - sorted(b)[i][0], p[1] - sorted(b)[i][1]) < tol);

test('the parameters offered: the gain with a control, the weight with LQR, the parameters of the model', () => {
  assert.deepEqual(
    locusParams(settings({ model: 'dcmotor' })).map(p => p.key),
    ['p:J', 'p:b', 'p:K', 'p:R', 'p:L'],
  );
  const fb = locusParams(settings({ model: 'dcmotor', control: 'statefb', poles: '-3, -4' })).map(p => p.key);
  assert.deepEqual(fb.slice(0, 1), ['gain']);
  const lqr = locusParams(settings({ model: 'dcmotor', control: 'statefb', gainBy: 'lqr', Q: '1 1', R: '1' })).map(
    p => p.key,
  );
  assert.deepEqual(lqr.slice(0, 2), ['gain', 'rho']);
  assert.deepEqual(locusParams(settings({ model: 'custom' })), []);
});

test('the gain K × k: the poles now at k = 1, the open loop as k goes to 0', () => {
  const st = settings({ model: 'dcmotor', control: 'statefb', poles: '-3, -4' }),
    l = locusOf(st, 'gain')!;
  assert.ok(
    near(
      l.now,
      [
        { re: -3, im: 0 },
        { re: -4, im: 0 },
      ],
      1e-6,
    ),
  );
  assert.equal(l.factors.length, 161);
  assert.ok(Math.abs(l.factors[80] - 1) < 1e-12);
  assert.ok(near(l.poles[80], l.now, 1e-6));
  assert.ok(near(l.poles[0], eig(systemOf(st).sys!.A), 0.1), 'k = 0.01: near the open loop');
  // the gain written for k = 2, and for an integral servo with the gains of the integrator
  const K = parseMatrix((locusChange(st, 'gain', 2) as { K: string }).K),
    K1 = parseMatrix((locusChange(st, 'gain', 1) as { K: string }).K);
  assert.ok(K[0].every((x, j) => Math.abs(x - 2 * K1[0][j]) < 1e-4 * Math.max(1, Math.abs(x))));
  const servo = settings({ model: 'dcmotor', control: 'integral', poles: '-3, -4, -5' });
  assert.equal(parseMatrix((locusChange(servo, 'gain', 1) as { K: string }).K)[0].length, 3);
});

test('the weight R × ρ: a smaller ρ (a cheaper input) moves the poles to the left (their sum); the weight written', () => {
  const st = settings({ model: 'dcmotor', control: 'statefb', gainBy: 'lqr', Q: '1 1', R: '1' }),
    l = locusOf(st, 'rho')!,
    sum = (ps: Complex[]) => ps.reduce((a, p) => a + p.re, 0);
  assert.ok(sum(l.poles[0]) < sum(l.poles[80]) && sum(l.poles[80]) < sum(l.poles[160]));
  assert.deepEqual(locusChange(st, 'rho', 0.5), { R: '[0.5]' });
});

test('a parameter of the model: the eigenvalues of A without control, the controller kept with one', () => {
  const st = settings({ model: 'dcmotor' }),
    l = locusOf(st, 'p:R')!,
    i = l.factors.findIndex(f => Math.abs(f - 10) < 1e-9),
    at10 = settings({
      model: 'dcmotor',
      params: { ...st.params, dcmotor: { ...st.params.dcmotor, R: st.params.dcmotor.R * 10 } },
    });
  assert.ok(near(l.poles[i], eig(systemOf(at10).sys!.A), 1e-9));
  assert.deepEqual(locusChange(st, 'p:R', 10), { sym: 'R', value: String(st.params.dcmotor.R * 10) });
  // with state feedback the poles now are those placed, and move when R changes
  const fb = settings({ model: 'dcmotor', control: 'statefb', poles: '-3, -4' }),
    lf = locusOf(fb, 'p:R')!;
  assert.ok(
    near(
      lf.now,
      [
        { re: -3, im: 0 },
        { re: -4, im: 0 },
      ],
      1e-6,
    ),
  );
  assert.ok(!near(lf.poles[160], lf.now, 0.1));
});
