// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The four-tank system: its operating point, the linearized model against the Jacobian of the equations before
// linearization, the transfer function matrix and its relative gain γ1γ2 / (γ1 + γ2 − 1), and its integral servo
// following both levels
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inv } from '../src/ts/030-matrix.ts';
import { MODELS } from '../src/ts/050-models.ts';
import { defaultSettings } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { transferFunction } from '../src/ts/090-analysis.ts';
import { servoOf, simulateServo } from '../src/ts/097-servo.ts';

const close = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * (1 + Math.abs(b));
const st = { ...defaultSettings(), model: 'fourtank' as const },
  sys = systemOf(st).sys!,
  p = st.params.fourtank;

test('the operating point is an equilibrium, and the model is the Jacobian there', () => {
  const f = sys.nonlinear!;
  f([0, 0, 0, 0], [0, 0]).forEach(v => assert.ok(Math.abs(v) < 1e-12));
  const e = 1e-6;
  for (let j = 0; j < 4; j++) {
    const x = [0, 0, 0, 0];
    x[j] = e;
    const fp = f(x, [0, 0]);
    x[j] = -e;
    const fm = f(x, [0, 0]);
    for (let i = 0; i < 4; i++) assert.ok(close((fp[i] - fm[i]) / (2 * e), sys.A[i][j], 1e-5), `A ${i} ${j}`);
  }
  for (let j = 0; j < 2; j++) {
    const u = [0, 0];
    u[j] = 1;
    const fu = f([0, 0, 0, 0], u);
    for (let i = 0; i < 4; i++) assert.ok(close(fu[i], sys.B[i][j], 1e-9), `B ${i} ${j}`);
  }
  // the levels: tank 3 above tank 1 gets (1 − γ2) k v0, tank 1 gets γ1 k v0 and the flow of tank 3
  const h = MODELS.fourtank.operating(p),
    c = p.a * Math.sqrt(2 * p.g);
  assert.ok(close(c * Math.sqrt(h[0]), (p['γ1'] + 1 - p['γ2']) * p.k * p.v0));
  assert.ok(close(c * Math.sqrt(h[2]), (1 - p['γ2']) * p.k * p.v0));
});

test('the relative gain of the four-tank system is γ1γ2 / (γ1 + γ2 − 1)', () => {
  const G0 = [0, 1].map(i => [0, 1].map(j => transferFunction(sys, i, j).dcGain)),
    Gi = inv(G0),
    g1 = p['γ1'],
    g2 = p['γ2'];
  assert.ok(close(G0[0][0] * Gi[0][0], (g1 * g2) / (g1 + g2 - 1)));
});

test('an integral servo by LQR follows a step of h1 with h2 back at 0, also before linearization', () => {
  const s = servoOf(sys, {
    ...st,
    control: 'integral',
    track: -1,
    gainBy: 'lqr',
    Q: '[1 1 1 1 1 1]',
    R: '[1 1]',
  })!.servo!;
  for (const nl of [false, true]) {
    const r = simulateServo(
      sys,
      s,
      [0, 0, 0, 0],
      { kind: 'step', amp: 1, freq: 1, ch: 0 },
      { kind: 'none', amp: 0, t0: 0, freq: 1, ch: 0 },
      300,
      500,
      nl,
    );
    assert.ok(Math.abs(r.y.at(-1)![0] - 1) < 1e-3 && Math.abs(r.y.at(-1)![1]) < 1e-3, String(nl));
  }
});
