// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The cases of the evaluation of the numerical accuracy (ACCURACY.md): each computation of LambdaPhi compared with an
// exact solution (closed forms, known spectra, analytic responses) or with an independent reference computed far more
// accurately. scripts/accuracy.ts prints the tables, tests/accuracy.test.ts checks their bounds.
import { type Complex, eig, eigenvector, expm, inv, type Mat, mul, mulVec, scale, sub } from '../src/ts/030-matrix.ts';
import { uniformOf } from '../src/ts/058-signals.ts';
import { defaultSettings, type Settings, type System } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { applySettings } from '../src/ts/063-settings-read.ts';
import { type Input, simulate, simulateNonlinear } from '../src/ts/070-response.ts';
import { stepMeasures, transferFunction } from '../src/ts/090-analysis.ts';
import { care, lqrOf } from '../src/ts/093-lqr.ts';
import { placePoles } from '../src/ts/095-feedback.ts';
import { placeDual } from '../src/ts/096-observer.ts';
import { c2d } from '../src/ts/099-digital.ts';
import { runSettings } from '../src/ts/100-run.ts';
import { resultOf } from '../src/ts/102-results.ts';
import { modeMotion, modesOf } from '../src/ts/116-modes.ts';
import { bodeOf } from '../src/ts/119-frequency.ts';

/** A system from its matrices (the names do not matter here) */
export function sysOf(A: Mat, B: Mat, C: Mat, D: Mat = C.map(() => B[0].map(() => 0))): System {
  return {
    A,
    B,
    C,
    D,
    n: A.length,
    m: B[0].length,
    p: C.length,
    states: A.map((_, i) => `x${i + 1}`),
    inputs: B[0].map((_, j) => `u${j + 1}`),
    outputs: C.map((_, i) => `y${i + 1}`),
  };
}
const maxAbs = (M: number[][]) => Math.max(...M.flat().map(Math.abs));
/** The largest error of a matrix relative to the largest element of the reference */
export const matError = (M: Mat, R: Mat) => maxAbs(sub(M, R)) / maxAbs(R);
// the largest distance between two lists of complex numbers paired greedily, relative to max(1, |reference|) (or
// to |reference| itself, rel: for poles much smaller than 1)
export function spectrumError(got: Complex[], want: Complex[], rel = false): number {
  const left = [...got];
  let worst = 0;
  for (const w of want) {
    let k = 0;
    left.forEach((g, i) => {
      if (Math.hypot(g.re - w.re, g.im - w.im) < Math.hypot(left[k].re - w.re, left[k].im - w.im)) k = i;
    });
    const size = rel ? Math.hypot(w.re, w.im) : Math.max(1, Math.hypot(w.re, w.im));
    worst = Math.max(worst, Math.hypot(left[k].re - w.re, left[k].im - w.im) / size);
    left.splice(k, 1);
  }
  return worst;
}
const c = (re: number, im = 0): Complex => ({ re, im });
// a random matrix with a seed (entries in [−1, 1)) and a well-conditioned random similarity
function randomMat(n: number, seed: number): Mat {
  const u = uniformOf(seed);
  return Array.from({ length: n }, () => Array.from({ length: n }, () => 2 * u() - 1));
}
const similar = (D: Mat, seed: number) => {
  const T = randomMat(D.length, seed).map((r, i) => r.map((x, j) => x + (i === j ? 3 : 0)));
  return mul(mul(T, D), inv(T));
};
// the real block matrix of a list of eigenvalues (2 × 2 blocks [σ ω; −ω σ] for the pairs, given once)
function blocks(ls: Complex[]): Mat {
  const n = ls.reduce((s, l) => s + (l.im ? 2 : 1), 0),
    M = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let k = 0;
  for (const l of ls) {
    M[k][k] = l.re;
    if (l.im) {
      M[k][k + 1] = l.im;
      M[k + 1][k] = -l.im;
      M[k + 1][k + 1] = l.re;
      k++;
    }
    k++;
  }
  return M;
}
const withConj = (ls: Complex[]) => ls.flatMap(l => (l.im ? [l, c(l.re, -l.im)] : [l]));

/* ---------------- the matrix exponential ---------------- */
export const EXPM_CASES: { name: string; A: Mat; t: number; exact: Mat }[] = [
  {
    name: 'A = [0 1; −2 −3], t = 1',
    A: [
      [0, 1],
      [-2, -3],
    ],
    t: 1,
    exact: (() => {
      const a = Math.exp(-1),
        b = Math.exp(-2);
      return [
        [2 * a - b, a - b],
        [-2 * a + 2 * b, -a + 2 * b],
      ];
    })(),
  },
  {
    name: 'rotation ω = 50, t = 1',
    A: [
      [0, 50],
      [-50, 0],
    ],
    t: 1,
    exact: [
      [Math.cos(50), Math.sin(50)],
      [-Math.sin(50), Math.cos(50)],
    ],
  },
  {
    name: 'Jordan block λ = −2, t = 3',
    A: [
      [-2, 1],
      [0, -2],
    ],
    t: 3,
    exact: [
      [Math.exp(-6), 3 * Math.exp(-6)],
      [0, Math.exp(-6)],
    ],
  },
  {
    name: 'stiff: eigenvalues −1 and −1000, t = 0.5',
    A: [
      [-1, 1],
      [0, -1000],
    ],
    t: 0.5,
    exact: [
      [Math.exp(-0.5), (Math.exp(-0.5) - Math.exp(-500)) / 999],
      [0, Math.exp(-500)],
    ],
  },
];
export const expmError = (k: (typeof EXPM_CASES)[number]) => matError(expm(scale(k.A, k.t)), k.exact);

/* ---------------- the time response ---------------- */
const second = (zeta: number, wn: number) =>
  sysOf(
    [
      [0, 1],
      [-wn * wn, -2 * zeta * wn],
    ],
    [[0], [wn * wn]],
    [[1, 0]],
  );
const step2 = (zeta: number, wn: number) => (t: number) => {
  const wd = wn * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t));
};
const input = (kind: Input['kind'], freq = 1): Input => ({ kind, amp: 1, freq, ch: 0 });
const first = sysOf([[-1]], [[1]], [[1]]);
export const TIME_CASES: {
  name: string;
  sys: System;
  x0: number[];
  u: Input;
  tEnd: number;
  exact: (t: number) => number;
}[] = [
  { name: '1/(s + 1), step', sys: first, x0: [0], u: input('step'), tEnd: 5, exact: t => 1 - Math.exp(-t) },
  { name: '1/(s + 1), impulse', sys: first, x0: [0], u: input('impulse'), tEnd: 5, exact: t => Math.exp(-t) },
  {
    name: '1/(s + 1), sine ω = 3',
    sys: first,
    x0: [0],
    u: input('sine', 3),
    tEnd: 10,
    exact: t => (Math.sin(3 * t) - 3 * Math.cos(3 * t) + 3 * Math.exp(-t)) / 10,
  },
  {
    name: 'second order ζ = 0.5, ωn = 2, step',
    sys: second(0.5, 2),
    x0: [0, 0],
    u: input('step'),
    tEnd: 8,
    exact: step2(0.5, 2),
  },
  {
    name: 'second order ζ = 0.05, ωn = 2, step',
    sys: second(0.05, 2),
    x0: [0, 0],
    u: input('step'),
    tEnd: 30,
    exact: step2(0.05, 2),
  },
  {
    name: 'double integrator, ramp',
    sys: sysOf(
      [
        [0, 1],
        [0, 0],
      ],
      [[0], [1]],
      [[1, 0]],
    ),
    x0: [0, 0],
    u: input('ramp'),
    tEnd: 4,
    exact: t => t ** 3 / 6,
  },
  {
    name: 'oscillator ω = 2 from x(0) = [1; 0]',
    sys: sysOf(
      [
        [0, 1],
        [-4, 0],
      ],
      [[0], [1]],
      [[1, 0]],
    ),
    x0: [1, 0],
    u: input('none'),
    tEnd: 20,
    exact: t => Math.cos(2 * t),
  },
];
/** The largest error of the response, relative to the largest |y| */
export function timeError(k: (typeof TIME_CASES)[number]): number {
  const r = simulate(k.sys, k.x0, k.u, k.tEnd),
    ref = r.t.map(k.exact);
  return Math.max(...r.y.map((y, i) => Math.abs(y[0] - ref[i]))) / Math.max(...ref.map(Math.abs));
}

/* ---------------- the eigenvalues ---------------- */
const companion = (roots: Complex[]) => {
  // the coefficients of the polynomial with these roots, highest first
  let p: Complex[] = [c(1)];
  for (const r of roots) {
    const q = [...p, c(0)];
    for (let i = 1; i < q.length; i++) {
      q[i] = {
        re: q[i].re - (r.re * p[i - 1].re - r.im * p[i - 1].im),
        im: q[i].im - (r.re * p[i - 1].im + r.im * p[i - 1].re),
      };
    }
    p = q;
  }
  const n = roots.length,
    A = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i + 1 < n; i++) A[i][i + 1] = 1;
  for (let j = 0; j < n; j++) A[n - 1][j] = -p[n - j].re;
  return A;
};
const R6 = [-1, -2, -3, -4, -5, -6].map(x => c(x));
export const EIG_CASES: { name: string; A: Mat; exact: Complex[] }[] = [
  {
    name: 'similar to diag: −0.1, −1, −2 ± 3j, −5',
    A: similar(blocks([c(-0.1), c(-1), c(-2, 3), c(-5)]), 7),
    exact: withConj([c(-0.1), c(-1), c(-2, 3), c(-5)]),
  },
  { name: 'companion matrix of the roots −1, …, −6', A: companion(R6), exact: R6 },
  {
    name: 'random 8 × 8 of known spectrum',
    A: similar(blocks([c(-0.5), c(-1, 1), c(-2, 5), c(-3), c(-4), c(-10, 2)]), 11),
    exact: withConj([c(-0.5), c(-1, 1), c(-2, 5), c(-3), c(-4), c(-10, 2)]),
  },
  {
    name: 'double eigenvalue −2 (Jordan block)',
    A: similar(
      [
        [-2, 1],
        [0, -2],
      ],
      3,
    ),
    exact: [c(-2), c(-2)],
  },
  {
    name: 'triple eigenvalue −1 (Jordan block)',
    A: similar(
      [
        [-1, 1, 0],
        [0, -1, 1],
        [0, 0, -1],
      ],
      5,
    ),
    exact: [c(-1), c(-1), c(-1)],
  },
];
export const eigError = (k: (typeof EIG_CASES)[number]) => spectrumError(eig(k.A), k.exact);

/* ---------------- the transfer function ---------------- */
// (s + 3)/((s + 1)(s + 2)(s + 4)) = (s + 3)/(s³ + 7s² + 14s + 8) in a random state basis
export function tfError(): { coef: number; zero: number; dc: number } {
  const A0 = [
      [0, 1, 0],
      [0, 0, 1],
      [-8, -14, -7],
    ],
    T = randomMat(3, 13).map((r, i) => r.map((x, j) => x + (i === j ? 3 : 0))),
    Ti = inv(T),
    sys = sysOf(
      mul(mul(T, A0), Ti),
      mulVec(T, [0, 0, 1]).map(v => [v]),
      mul([[3, 1, 0]], Ti),
    ),
    g = transferFunction(sys, 0, 0),
    k = g.den[0],
    num = g.num.map(x => x / k),
    den = g.den.map(x => x / k),
    want = { num: [1, 3], den: [1, 7, 14, 8] };
  const coef = Math.max(
    ...num.map((x, i) => Math.abs(x - want.num[i]) / 3),
    ...den.map((x, i) => Math.abs(x - want.den[i]) / 14),
  );
  return { coef, zero: spectrumError(g.zeros, [c(-3)]), dc: Math.abs(g.dcGain - 3 / 8) / (3 / 8) };
}

/* ---------------- the measures of the step response ---------------- */
// a time where f changes sign in [a, b], by bisection
const bisect = (f: (t: number) => number, a: number, b: number) => {
  for (let i = 0; i < 200; i++) {
    const m = (a + b) / 2;
    if (Math.sign(f(m)) === Math.sign(f(a))) a = m;
    else b = m;
  }
  return (a + b) / 2;
};
/** The exact measures of ωn²/(s² + 2ζωn s + ωn²): overshoot (%), peak time, rise time (10–90 %), settling time (2 %) */
export function exactMeasures(zeta: number, wn: number) {
  const y = step2(zeta, wn),
    wd = wn * Math.sqrt(1 - zeta * zeta),
    over = 100 * Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)),
    peak = Math.PI / wd,
    t10 = bisect(t => y(t) - 0.1, 0, peak),
    t90 = bisect(t => y(t) - 0.9, 0, peak);
  // the last time |y − 1| = 0.02: the last crossing found on a fine grid, then refined
  const tEnd = 12 / (zeta * wn);
  let last = 0;
  const n = 200000;
  for (let i = n; i > 0; i--) {
    const t = (tEnd * i) / n;
    if (Math.abs(y(t) - 1) > 0.02) {
      last = bisect(s => Math.abs(y(s) - 1) - 0.02, t, t + tEnd / n);
      break;
    }
  }
  return { overshoot: over, peak, rise: t90 - t10, settling: last };
}
export const MEASURE_CASES = [0.2, 0.5, 0.7, 0.9].map(zeta => ({ name: `ζ = ${zeta}, ωn = 1`, zeta }));
export function measureError(k: (typeof MEASURE_CASES)[number]) {
  const sys = second(k.zeta, 1),
    m = stepMeasures(sys, eig(sys.A), 0, 0)!,
    e = exactMeasures(k.zeta, 1);
  return {
    overshoot: Math.abs(m.overshoot - e.overshoot),
    peak: Math.abs(m.peakTime - e.peak) / e.peak,
    rise: Math.abs(m.rise - e.rise) / e.rise,
    settling: Math.abs(m.settling - e.settling) / e.settling,
  };
}

/* ---------------- the designs ---------------- */
const settingsOf = (c: Partial<Settings>) => {
  const st = defaultSettings();
  applySettings({ ...st, ...c }, st);
  return st;
};
const modelSys = (model: Settings['model']) => systemOf(settingsOf({ model })).sys!;
export const PLACE_CASES: { name: string; sys: System; poles: Complex[] }[] = [
  {
    name: 'double integrator → −1 ± j',
    sys: sysOf(
      [
        [0, 1],
        [0, 0],
      ],
      [[0], [1]],
      [[1, 0]],
    ),
    poles: [c(-1, 1), c(-1, -1)],
  },
  { name: 'DC motor → −5, −6', sys: modelSys('dcmotor'), poles: [c(-5), c(-6)] },
  {
    name: 'cart inverted pendulum → −2, −3, −4, −5',
    sys: modelSys('pendulum'),
    poles: [-2, -3, -4, -5].map(x => c(x)),
  },
  {
    name: 'cart inverted pendulum → −1 ± j, −2 ± 2j',
    sys: modelSys('pendulum'),
    poles: [c(-1, 1), c(-1, -1), c(-2, 2), c(-2, -2)],
  },
  {
    name: 'four-tank system (2 inputs) → −0.05, −0.06, −0.07, −0.08',
    sys: modelSys('fourtank'),
    poles: [-0.05, -0.06, -0.07, -0.08].map(x => c(x)),
  },
];
export function placeError(k: (typeof PLACE_CASES)[number]) {
  const K = placePoles(k.sys, k.poles);
  return spectrumError(eig(sub(k.sys.A, mul(k.sys.B, K))), k.poles, true);
}
export function observerError() {
  const sys = modelSys('pendulum'),
    poles = [-6, -7, -8, -9].map(x => c(x)),
    { L } = placeDual(sys.A, sys.C, poles);
  return spectrumError(eig(sub(sys.A, mul(L, sys.C))), poles, true);
}
/** The LQR against closed forms (scalar; double integrator with Q = I, R = 1: P = [√3 1; 1 √3], K = [1 √3]) and the
 *  residual of the Riccati equation of the cart inverted pendulum */
export function lqrErrors() {
  const scalar = care([[1]], [[1]], [[1]], [[1]])[0][0],
    di = lqrOf(
      {
        A: [
          [0, 1],
          [0, 0],
        ],
        B: [[0], [1]],
      },
      [
        [1, 0],
        [0, 1],
      ],
      [[1]],
    ),
    s3 = Math.sqrt(3),
    pend = modelSys('pendulum'),
    Q = pend.A.map((r, i) => r.map((_, j) => (i === j ? 1 : 0))),
    P = care(pend.A, pend.B, Q, [[1]]),
    At = pend.A[0].map((_, j) => pend.A.map(r => r[j])),
    PB = mul(P, pend.B),
    res = sub(
      sub(
        mul(At, P),
        scale(
          mul(
            PB,
            PB[0].map((_, j) => PB.map(r => r[j])),
          ),
          1,
        ),
      ),
      scale(mul(P, pend.A), -1),
    ).map((r, i) => r.map((x, j) => x + Q[i][j]));
  return {
    scalar: Math.abs(scalar - (1 + Math.SQRT2)) / (1 + Math.SQRT2),
    double: Math.max(
      matError(di.P, [
        [s3, 1],
        [1, s3],
      ]),
      matError(di.K, [[1, s3]]),
    ),
    riccati: maxAbs(res) / maxAbs(P),
  };
}
/** The zero-order hold against closed forms: the double integrator and 1/(s + 2), T = 0.1 */
export function c2dError() {
  const T = 0.1,
    di = c2d(
      [
        [0, 1],
        [0, 0],
      ],
      [[0], [1]],
      T,
    ),
    f = c2d([[-2]], [[1]], T);
  return Math.max(
    matError(di.Ad, [
      [1, T],
      [0, 1],
    ]),
    matError(di.Bd, [[(T * T) / 2], [T]]),
    matError(f.Ad, [[Math.exp(-2 * T)]]),
    matError(f.Bd, [[(1 - Math.exp(-2 * T)) / 2]]),
  );
}

/* ---------------- the frequency response ---------------- */
const resultFor = (c: Partial<Settings>) => {
  const st = settingsOf(c);
  return { st, r: resultOf(runSettings(st), st)! };
};
/** The Bode plot of ωn²/(s² + 2ζωn s + ωn²) (ζ = 0.1, ωn = 2) against the closed form: the largest errors in dB and degrees */
export function bodeError() {
  const { st, r } = resultFor({ model: 'custom', A: '[0 1; -4 -0.4]', B: '[0; 4]', C: '[1 0]', D: '[0]' }),
    b = bodeOf(r, st, 'plant')!;
  let mag = 0,
    ph = 0;
  b.w.forEach((w, k) => {
    const re = 4 - w * w,
      im = 0.4 * w,
      m = 20 * Math.log10(4 / Math.hypot(re, im)),
      p = (-Math.atan2(im, re) * 180) / Math.PI;
    mag = Math.max(mag, Math.abs(b.mag[k] - m));
    ph = Math.max(ph, Math.abs(b.phase[k] - p));
  });
  return { mag, phase: ph };
}
/** The margins of the loop L(s) = 2/(s(s + 1)(s + 2)) (a state feedback K = [2 0 0] of the controllable canonical form)
 *  against the exact ones: GM = 20 log10 3 at ω = √2, the PM at the root of |L(jω)| = 1 */
export function marginError() {
  const { st, r } = resultFor({
      model: 'custom',
      A: '[0 1 0; 0 0 1; 0 -2 -3]',
      B: '[0; 0; 1]',
      C: '[1 0 0]',
      D: '[0]',
      control: 'statefb',
      gainBy: 'gain',
      K: '[2 0 0]',
    }),
    m = bodeOf(r, st, 'loop')!.margins!,
    wgc = bisect(w => w * Math.sqrt((w * w + 1) * (w * w + 4)) - 2, 0.1, 2),
    pm = 90 - ((Math.atan(wgc) + Math.atan(wgc / 2)) * 180) / Math.PI;
  return {
    gm: Math.abs(m.gm - 20 * Math.log10(3)),
    wpc: Math.abs(m.wpc - Math.SQRT2) / Math.SQRT2,
    pm: Math.abs(m.pm - pm),
    wgc: Math.abs(m.wgc - wgc) / wgc,
  };
}

/* ---------------- the modes and the model before linearization ---------------- */
/** The sum of the modes against e^{At} x(0): a random 7 × 7 system with real and complex modes */
export function modesError() {
  const A = similar(blocks([c(-0.3), c(-1, 2), c(-2), c(-0.5, 0.7), c(-4)]), 17),
    x0 = [1, -0.5, 0.3, 0.8, -1, 0.2, 0.6],
    d = modesOf(A, x0);
  if (!d.ok) return Infinity;
  let worst = 0;
  for (const t of [0, 0.5, 1, 2, 5]) {
    const want = mulVec(expm(scale(A, t)), x0),
      got = want.map((_, i) => d.modes.reduce((s, m) => s + modeMotion(m, [t])[0][i], 0));
    worst = Math.max(worst, Math.max(...got.map((g, i) => Math.abs(g - want[i]))) / Math.max(...want.map(Math.abs)));
  }
  return worst;
}
/** The response of the cart inverted pendulum before linearization (Runge–Kutta, 20 steps an interval) against the
 *  same computation with 16 times as many steps, from θ(0) = 0.2 rad over 1.5 s */
export function nonlinearError() {
  const sys = modelSys('pendulum'),
    f = sys.nonlinear!,
    u = input('none'),
    a = simulateNonlinear(sys, f, [0, 0.2, 0, 0], u, 1.5, 500),
    b = simulateNonlinear(sys, f, [0, 0.2, 0, 0], u, 1.5, 8000);
  let worst = 0,
    big = 0;
  a.x.forEach((x, k) => {
    const ref = b.x[16 * k];
    big = Math.max(big, Math.abs(ref[1]));
    worst = Math.max(worst, Math.abs(x[1] - ref[1]));
  });
  return worst / big;
}
/** An eigenvector against the exact one: of −1 for [0 1; −2 −3] (along [1; −1]) */
export function eigenvectorError() {
  const v = eigenvector(
    [
      [0, 1],
      [-2, -3],
    ],
    -1,
  );
  return Math.abs(v[0] + v[1]) / Math.hypot(...v);
}
