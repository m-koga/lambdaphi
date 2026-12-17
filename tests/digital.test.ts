// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Digital control: the zero-order-hold discretization against hand results, the response at the samples, deadbeat
// control, the poles of the sampled loop (design, separation, delay), the integrator, the settings, and the update
// equations written as Python and C programs run against the simulation
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { eig } from '../src/ts/030-matrix.ts';
import { defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { simulate } from '../src/ts/070-response.ts';
import { c2d, digitalOf, digitalPoles, radius, simulateDigital, sOfZ, zOfS } from '../src/ts/099-digital.ts';
import { controllerCode } from '../src/ts/101-controller-code.ts';
import { runWith } from './helpers.ts';

const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * (1 + Math.abs(b));
const NO_D = { kind: 'none', amp: 0, t0: 0, freq: 1, ch: 0 } as const;
const settings = (over: Partial<Omit<Settings, 'sample'>> & { sample?: Partial<Settings['sample']> }): Settings => {
  const st = defaultSettings();
  const { sample, ...rest } = over;
  Object.assign(st, rest);
  st.sample = { ...st.sample, on: true, ...(sample ?? {}) };
  return st;
};
const sorted = (zs: { re: number; im: number }[]) =>
  zs
    .map(z => [Math.round(z.re * 1e7) / 1e7, Math.round(Math.abs(z.im) * 1e7) / 1e7])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

test('zero-order hold of a first-order system: a_d = e^{aT}, b_d = (e^{aT} − 1) b / a', () => {
  const { Ad, Bd } = c2d([[-2]], [[3]], 0.1);
  assert.ok(close(Ad[0][0], Math.exp(-0.2)));
  assert.ok(close(Bd[0][0], ((Math.exp(-0.2) - 1) * 3) / -2));
});

test('the eigenvalues of A_d are e^{λT}; s and z map back and forth', () => {
  const sys = systemOf(defaultSettings()).sys!,
    T = 0.2,
    { Ad } = c2d(sys.A, sys.B, T);
  assert.deepEqual(sorted(eig(Ad)), sorted(eig(sys.A).map(l => zOfS(l, T))));
  const z = zOfS({ re: -1, im: 3 }, 0.1),
    s = sOfZ(z, 0.1)!;
  assert.ok(close(s.re, -1) && close(s.im, 3));
});

test('open loop: the sampled step response equals the continuous one (the input held is the same)', () => {
  const st = settings({ input: 'step', tEnd: 2, sample: { T: 0.1 } }),
    sys = systemOf(st).sys!,
    dig = digitalOf(sys, st)!.dig!,
    rd = simulateDigital(sys, dig, [0, 0], [0, 0], { kind: 'step', amp: 1, freq: 1, ch: 0 }, NO_D, 0, 2),
    rc = simulate(sys, [0, 0], { kind: 'step', amp: 1, freq: 1, ch: 0 }, 2, 20);
  rd.ks.forEach((i, k) => assert.ok(close(rd.x[i][0], rc.x[k][0], 1e-9) && close(rd.t[i], rc.t[k])));
  // a sine is held: the input is a staircase
  const rs = simulateDigital(sys, dig, [0, 0], [0, 0], { kind: 'sine', amp: 1, freq: 2, ch: 0 }, NO_D, 0, 2);
  assert.equal(rs.u[rs.ks[3] + 1][0], rs.u[rs.ks[3]][0]);
});

test('deadbeat: every pole at z = 0 brings the DC motor to 0 in two samples', () => {
  const st = settings({
      x0: '[1; 0]',
      input: 'none',
      control: 'statefb',
      gainBy: 'poles',
      poles: '0, 0',
      sample: { T: 0.1, design: 'discrete' },
    }),
    sys = systemOf(st).sys!,
    dig = digitalOf(sys, st)!.dig!,
    r = simulateDigital(sys, dig, [1, 0], [0, 0], { kind: 'none', amp: 0, freq: 1, ch: 0 }, NO_D, 0, 1);
  assert.ok(Math.max(...r.x[r.ks[2]].map(Math.abs)) < 1e-9);
  assert.ok(radius(digitalPoles(dig)) < 1e-6);
});

test('the poles of the sampled loop: placed poles z, e^{pT} of a continuous design for a small T, separation', () => {
  const base = { x0: '[1; 0]', input: 'none' as const, control: 'statefb' as const, gainBy: 'poles' as const };
  const d = digitalOf(
    systemOf(defaultSettings()).sys!,
    settings({ ...base, poles: '0.5, 0.6', sample: { T: 0.1, design: 'discrete' } }),
  )!.dig!;
  assert.deepEqual(
    sorted(digitalPoles(d)),
    sorted([
      { re: 0.5, im: 0 },
      { re: 0.6, im: 0 },
    ]),
  );
  const c = digitalOf(
    systemOf(defaultSettings()).sys!,
    settings({ ...base, poles: '-4, -5', sample: { T: 0.001, design: 'continuous' } }),
  )!.dig!;
  sorted(digitalPoles(c)).forEach((z, i) => assert.ok(close(z[0], Math.exp([-5, -4][i] * 0.001), 1e-5)));
  // with an observer: the poles of the control and of the observer
  const o = digitalOf(
    systemOf(defaultSettings()).sys!,
    settings({
      ...base,
      poles: '0.5, 0.6',
      observer: 'full',
      obsPoles: '0.1, 0.2',
      sample: { T: 0.1, design: 'discrete' },
    }),
  )!.dig!;
  assert.deepEqual(sorted(digitalPoles(o)), sorted([0.1, 0.2, 0.5, 0.6].map(re => ({ re, im: 0 }))));
  // a delay of one sample adds one pole per input
  const dl = digitalOf(
    systemOf(defaultSettings()).sys!,
    settings({ ...base, poles: '0.5, 0.6', sample: { T: 0.1, design: 'discrete', delay: true } }),
  )!.dig!;
  assert.equal(digitalPoles(dl).length, 3);
});

test('a large period makes the continuous design unstable', () => {
  const st = settings({
      x0: '[1; 0]',
      input: 'none',
      control: 'statefb',
      gainBy: 'poles',
      poles: '-16, -20',
      sample: { T: 0.3 },
    }),
    dig = digitalOf(systemOf(st).sys!, st)!.dig!;
  assert.ok(radius(digitalPoles(dig)) > 1);
});

test('the discrete integrator follows a step with no error, also with a disturbance; discrete LQR', () => {
  for (const gainBy of ['poles', 'lqr'] as const) {
    const st = settings({
        control: 'integral',
        gainBy,
        poles: '0.6, 0.7, 0.8',
        Q: '[1 1 100]',
        R: '1',
        input: 'step',
        tEnd: 10,
        sample: { T: 0.1, design: 'discrete' },
      }),
      sys = systemOf(st).sys!,
      dig = digitalOf(sys, st)!.dig!,
      r = simulateDigital(
        sys,
        dig,
        [0, 0],
        [0, 0],
        { kind: 'step', amp: 1, freq: 1, ch: 0 },
        { kind: 'step', amp: 0.5, t0: 3, freq: 1, ch: 0 },
        0,
        10,
      );
    assert.ok(Math.abs(1 - r.y.at(-1)![0]) < 1e-4, gainBy);
    assert.ok(radius(digitalPoles(dig)) < 1);
  }
});

test('errors: the reduced-order observer, the poles of the observer, a wrong K', () => {
  const sys = systemOf(defaultSettings()).sys!;
  assert.ok(digitalOf(sys, settings({ observer: 'reduced', obsPoles: '-5' }))!.errors.obsPoles);
  assert.ok(digitalOf(sys, settings({ observer: 'full', obsPoles: '-5' }))!.errors.obsPoles);
  assert.ok(
    digitalOf(sys, settings({ control: 'statefb', gainBy: 'gain', K: '[1]', sample: { design: 'discrete' } }))!.errors
      .K,
  );
  assert.equal(digitalOf(sys, defaultSettings()), null);
});

test('discrete precompensation: N = 1/(DC gain of the sampled loop) makes the output follow a step', () => {
  for (const design of ['continuous', 'discrete'] as const) {
    const st = settings({
        control: 'precomp',
        poles: design === 'discrete' ? '0.6, 0.7' : '-4, -5',
        input: 'step',
        tEnd: 8,
        sample: { T: 0.1, design },
      }),
      sys = systemOf(st).sys!,
      dig = digitalOf(sys, st)!.dig!,
      r = simulateDigital(sys, dig, [0, 0], [0, 0], { kind: 'step', amp: 1, freq: 1, ch: 0 }, NO_D, 0, 8);
    assert.ok(Number.isFinite(dig.N!), design);
    assert.ok(Math.abs(1 - r.y.at(-1)![0]) < 1e-6, design);
  }
});

test('errors of the discrete LQR: Q and R of wrong sizes, and no stabilizing solution', () => {
  const sys = systemOf(defaultSettings()).sys!,
    lqr = (Q: string, R: string) =>
      digitalOf(sys, settings({ control: 'statefb', gainBy: 'lqr', Q, R, sample: { design: 'discrete' } }))!.errors;
  assert.ok(lqr('[1 1 1]', '1').Q);
  assert.ok(lqr('[1 1]', '[1 1]').R);
  assert.equal(Object.keys(lqr('[1 1]', '1')).length, 0);
  // the pendulum seen only through the position of the cart in Q: its unstable mode is not seen if Q weights
  // nothing at all; a matrix that is not positive semidefinite is refused as well
  const pend = systemOf({ ...defaultSettings(), model: 'pendulum' }).sys!;
  assert.ok(
    digitalOf(
      pend,
      settings({
        model: 'pendulum',
        control: 'statefb',
        gainBy: 'lqr',
        Q: '[0 0 0 0]',
        R: '1',
        sample: { design: 'discrete' },
      }),
    )!.errors.Q,
  );
});

test('the pendulum with a discrete LQR: the model before linearization stays close to the linear one', () => {
  const st = settings({
      model: 'pendulum',
      x0: '[0 0.1 0 0]',
      input: 'none',
      control: 'statefb',
      gainBy: 'lqr',
      Q: '[10 100 1 1]',
      R: '1',
      tEnd: 6,
      sample: { T: 0.05, design: 'discrete' },
    }),
    sys = systemOf(st).sys!,
    dig = digitalOf(sys, st)!.dig!,
    none = { kind: 'none' as const, amp: 0, freq: 1, ch: 0 },
    lin = simulateDigital(sys, dig, [0, 0.1, 0, 0], [0, 0, 0, 0], none, NO_D, 0, 6),
    nl = simulateDigital(sys, dig, [0, 0.1, 0, 0], [0, 0, 0, 0], none, NO_D, 0, 6, true);
  assert.equal(nl.t.length, lin.t.length);
  const gap = Math.max(...nl.x.map((x, i) => Math.abs(x[1] - lin.x[i][1])));
  assert.ok(gap < 0.01, String(gap));
  assert.ok(Math.abs(nl.x.at(-1)![1]) < 1e-3);
});

// the controller of the settings run as a program against the samples of the simulation
const runCode = (lang: 'python' | 'c', st: Settings): void => {
  const sys = systemOf(st).sys!,
    dig = digitalOf(sys, st)!.dig!,
    r = simulateDigital(sys, dig, [1, 0], [0, 0], { kind: 'step', amp: 1, freq: 1, ch: 0 }, NO_D, 0, 2),
    obs = !!dig.L,
    meas = r.ks.map(i => (obs ? r.y[i] : r.x[i])),
    want = r.ks.map(i => r.u[i][0]),
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-code-')),
    code = controllerCode(dig, lang, sys);
  let got: number[];
  if (lang === 'python') {
    fs.writeFileSync(
      path.join(dir, 'c.py'),
      `${code}\nc = Controller()\nfor m in ${JSON.stringify(meas)}:\n    print(repr(c.step(m, 1.0)[0]))\n`,
    );
    got = execFileSync('python3', [path.join(dir, 'c.py')])
      .toString()
      .trim()
      .split('\n')
      .map(Number);
  } else {
    fs.writeFileSync(
      path.join(dir, 'c.c'),
      `#include <stdio.h>\n${code}\nint main(void) {\n  static const double m[][${meas[0].length}] = {${meas
        .map(v => '{' + v.join(', ') + '}')
        .join(
          ', ',
        )}};\n  double u[NU];\n  for (unsigned k = 0; k < sizeof m / sizeof m[0]; k++) { step(m[k], 1.0, u); printf("%.17g\\n", u[0]); }\n  return 0;\n}\n`,
    );
    execFileSync('gcc', ['-std=c99', '-Wall', '-Werror', '-o', path.join(dir, 'c'), path.join(dir, 'c.c')]);
    got = execFileSync(path.join(dir, 'c')).toString().trim().split('\n').map(Number);
  }
  fs.rmSync(dir, { recursive: true });
  assert.equal(got.length, want.length);
  got.forEach((g, k) => assert.ok(close(g, want[k], 1e-7), `${lang} sample ${k}: ${g} vs ${want[k]}`));
};
const has = (cmd: string) => {
  try {
    execFileSync(cmd, ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};
const CASES = [
  settings({ control: 'integral', gainBy: 'poles', poles: '0.6, 0.7, 0.8', sample: { T: 0.1, design: 'discrete' } }),
  settings({
    control: 'precomp',
    gainBy: 'poles',
    poles: '-4, -5',
    observer: 'full',
    obsPoles: '-8, -10',
    sample: { T: 0.1, delay: true },
  }),
];
for (const lang of ['python', 'c'] as const)
  test(
    `the update equations as ${lang === 'c' ? 'C' : 'Python'} give the inputs of the simulation`,
    {
      skip: !has(lang === 'c' ? 'gcc' : 'python3'),
    },
    () => CASES.forEach(st => runCode(lang, st)),
  );

test('an impulse with digital control: the state jumps by B at t = 0, then the sampled control brings it back to 0', () => {
  const { r } = runWith({
    control: 'statefb',
    poles: '-3, -4',
    input: 'impulse',
    sample: { on: true, T: 0.1, design: 'continuous', delay: false, quant: 0 },
  });
  const B = r.sys.B;
  // just after t = 0 the state is near B (the jump), not 0
  assert.ok(Math.hypot(...r.response.x[1]) > 0.5 * Math.hypot(...B.map(b => b[0])));
  assert.ok(Math.hypot(...r.response.x.at(-1)!) < 1e-4);
});
