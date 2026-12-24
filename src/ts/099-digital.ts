// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Digital control: discretization and the controller at the sampling times =================
   - The zero-order hold (ZOH): with the input held over each period T, x[k + 1] = A_d x[k] + B_d u[k] exactly, with
     [A_d B_d; 0 I] = exp([A B; 0 0] T) (Chapter 12). An eigenvalue λ of A becomes e^{λT} of A_d.
   - The controller acts at the times kT: it measures y[k] (and the state, with no observer), computes u[k] and holds
     it until the next sample (or, with a delay of one sample, applies it at the next sample).
       state feedback   u[k] = −K e[k] + v[k]        e: the measured state x[k], or the estimate x̂[k]
       precompensation  u[k] = −K e[k] + N r[k]
       integrator       u[k] = −K e[k] − k_z z[k],   z[k + 1] = z[k] + T (r[k] − y[k])
       observer         x̂[k + 1] = A_d x̂[k] + B_d u[k] + L (y[k] − C x̂[k] − D u[k])   (full order, prediction)
   - The gains: designed in continuous time and used as they are (the observer poles p become e^{pT}), or designed
     for the discrete-time model, the poles written as z (pole placement, deadbeat with every pole at 0, discrete
     LQR with the cost Σ xᵀQx + uᵀRu, or K written).
   - The plant is simulated in continuous time between the samples (exactly for the linear model, by Runge–Kutta for
     the model before linearization), with the disturbance on its input. The measurements get the noise of the
     settings and are rounded to the step of the A/D conversion; with a feedthrough D, the measurement uses the
     input held just before the sample. */
import { type Complex, eig, expm, eye, type Mat, mul, mulVec, rows, solve, sub, zeros } from './030-matrix.ts';
import { asError, InputError, parseMatrix } from './040-parser.ts';
import { cleanPoly } from './055-poly.ts';
import { generatorOf, noiseSequence, signalAt } from './058-signals.ts';
import { type Control, type Design, traitsOf } from './059-kinds.ts';
import type { Settings, System } from './060-state.ts';
import { type Input, STEPS, SUBSTEPS } from './070-response.ts';
import { chosenTransfer } from './094-system-facts.ts';
import { type Lqr, dlqrOf, parseWeight } from './093-lqr.ts';
import { type GainErrors, parsePoles, placePoles } from './095-feedback.ts';
import { placeDual } from './096-observer.ts';
import { type Disturbance, saturate, type ServoResponse, servoOf, tracksOf } from './097-servo.ts';

/** The zero-order-hold discretization of (A, B) with the period T */
export function c2d(A: Mat, B: Mat, T: number): { Ad: Mat; Bd: Mat } {
  const n = rows(A),
    m = B[0]?.length ?? 0,
    F = zeros(n + m, n + m);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) F[i][j] = A[i][j] * T;
    for (let j = 0; j < m; j++) F[i][n + j] = B[i][j] * T;
  }
  const E = expm(F);
  return { Ad: E.slice(0, n).map(r => r.slice(0, n)), Bd: E.slice(0, n).map(r => r.slice(n)) };
}
/** The discrete-time model of a system (the same C and D) */
function discreteOf(sys: System, T: number): System {
  const { nonlinear: _f, ...rest } = sys,
    { Ad, Bd } = c2d(sys.A, sys.B, T);
  return { ...rest, A: Ad, B: Bd };
}
/** z = e^{sT}, and back s = ln(z) / T (null for z = 0) */
export const zOfS = (p: Complex, T: number): Complex => {
  const r = Math.exp(p.re * T);
  return { re: r * Math.cos(p.im * T), im: r * Math.sin(p.im * T) };
};
export const sOfZ = (z: Complex, T: number): Complex | null => {
  const r = Math.hypot(z.re, z.im);
  return r > 0 ? { re: Math.log(r) / T, im: Math.atan2(z.im, z.re) / T } : null;
};
/** The largest |z| of a list (the system is stable when it is below 1) */
export const radius = (zs: Complex[]): number => Math.max(0, ...zs.map(z => Math.hypot(z.re, z.im)));
/** The eigenvalues of the sampled A_d (e^(λT) of those of A) */
export const sampledEigs = (dig: Pick<Digital, 'sysd'>): Complex[] => eig(dig.sysd.A);
/** The pulse transfer function chosen in the settings (output i, input j), its coefficients as shown */
export function pulseTransfer(dig: Pick<Digital, 'sysd'>, st: Settings) {
  const { i, j, g } = chosenTransfer(dig.sysd, st);
  return { i, j, num: cleanPoly(g.num), den: cleanPoly(g.den) };
}

/** The digital controller of the settings */
export interface Digital {
  T: number;
  design: Design;
  delay: boolean;
  quant: number;
  /** the discrete-time model used by the controller */
  sysd: System;
  mode: Control;
  K: Mat | null;
  N: number | null;
  kz: number | null;
  track: number;
  /** the gain of the observer (full order, prediction form), null without */
  L: Mat | null;
  lqr: Lqr | null;
  /** the poles of the design as z (for a continuous design, e^{pT} of the poles written) */
  poles: Complex[] | null;
  obsPoles: Complex[] | null;
}
type DigitalErrors = GainErrors & { obsPoles?: InputError };

/** The augmented discrete-time system of the integrator: [x; z], z[k + 1] = z[k] − T y_track[k] (r left out) */
function augmentedD(sysd: System, track: number, T: number): System {
  const { A, B, C, D, n, m } = sysd,
    Aa = zeros(n + 1, n + 1),
    Ba = zeros(n + 1, m);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) Aa[i][j] = A[i][j];
    for (let j = 0; j < m; j++) Ba[i][j] = B[i][j];
  }
  for (let j = 0; j < n; j++) Aa[n][j] = -T * C[track][j];
  Aa[n][n] = 1;
  for (let j = 0; j < m; j++) Ba[n][j] = -T * D[track][j];
  return { ...sysd, A: Aa, B: Ba, n: n + 1, states: [...sysd.states, 'z'] };
}

/** The gain of a discrete-time system (the model or the augmented one) from the settings: placed at the poles z,
 *  written, or by discrete LQR; rows × cols checked when written */
function gainD(sysd: System, st: Settings): { K: Mat; poles: Complex[] | null; lqr: Lqr | null } {
  if (st.gainBy === 'poles') {
    const poles = parsePoles(st.poles);
    return { K: placePoles(sysd, poles), poles, lqr: null };
  }
  if (st.gainBy === 'lqr') {
    let Q: Mat;
    try {
      Q = parseWeight(st.Q, sysd.n, 'Q', false);
    } catch (e) {
      throw Object.assign(asError(e), { field: 'Q' });
    }
    let R: Mat;
    try {
      R = parseWeight(st.R, sysd.m, 'R', true);
    } catch (e) {
      throw Object.assign(asError(e), { field: 'R' });
    }
    try {
      const l = dlqrOf(sysd, Q, R);
      return { K: l.K, poles: null, lqr: l };
    } catch (e) {
      throw Object.assign(asError(e), { field: 'Q' });
    }
  }
  const K = parseMatrix(st.K);
  if (rows(K) !== sysd.m || (K[0]?.length ?? 0) !== sysd.n)
    throw new InputError('K must be {m} × {n} (inputs × states)', { m: sysd.m, n: sysd.n });
  return { K, poles: null, lqr: null };
}

/** The digital controller of the settings for the model sys, or null when not sampled */
export function digitalOf(sys: System, st: Settings): { dig: Digital | null; errors: DigitalErrors } | null {
  if (!st.sample.on) return null;
  const T = st.sample.T,
    sysd = discreteOf(sys, T),
    track = tracksOf(sys, st)[0],
    base: Digital = {
      T,
      design: st.sample.design,
      delay: st.sample.delay,
      quant: st.sample.quant,
      sysd,
      mode: st.control,
      K: null,
      N: null,
      kz: null,
      track,
      L: null,
      lqr: null,
      poles: null,
      obsPoles: null,
    },
    errors: DigitalErrors = {},
    field = st.gainBy === 'poles' ? 'poles' : st.gainBy === 'lqr' ? 'Q' : 'K';
  // the observer: full order only
  if (st.observer !== 'none') {
    try {
      if (st.observer !== 'full') throw new InputError('Digital control uses the full-order observer');
      const ps = parsePoles(st.obsPoles);
      if (ps.length !== sys.n) throw new InputError('Write {n} poles of the observer', { n: sys.n });
      const zs = st.sample.design === 'continuous' ? ps.map(p => zOfS(p, T)) : ps;
      base.L = placeDual(sysd.A, sysd.C, zs).L;
      base.obsPoles = zs;
    } catch (e) {
      errors.obsPoles = asError(e);
    }
  }
  if (st.control === 'none') return { dig: errors.obsPoles ? null : base, errors };
  if (st.sample.design === 'continuous') {
    const sv = servoOf(sys, st)!;
    if (!sv.servo) return { dig: null, errors: { ...errors, ...sv.errors } };
    const s = sv.servo;
    Object.assign(base, { K: s.K, N: s.N, kz: s.kz, lqr: sv.lqr, poles: sv.poles?.map(p => zOfS(p, T)) ?? null });
    return { dig: errors.obsPoles ? null : base, errors };
  }
  try {
    if (traitsOf(st.control).servo && (sys.m !== 1 || tracksOf(sys, st).length > 1))
      throw new InputError('With an observer or digital control, a servo system has one input and follows one output');
    if (traitsOf(st.control).integrator) {
      const g = gainD(augmentedD(sysd, track, T), st);
      Object.assign(base, { K: [g.K[0].slice(0, sys.n)], kz: g.K[0][sys.n], poles: g.poles, lqr: g.lqr });
    } else {
      const g = gainD(sysd, st);
      Object.assign(base, { K: g.K, poles: g.poles, lqr: g.lqr });
      if (traitsOf(st.control).precomp) {
        const dc = dcGainD(sysd, g.K, track);
        if (!(Math.abs(dc) > 1e-12))
          throw new InputError('The closed loop has no DC gain to the output followed: no N makes it follow');
        base.N = 1 / dc;
      }
    }
  } catch (e) {
    const f = (e as { field?: string }).field ?? field;
    return { dig: null, errors: { ...errors, [f]: asError(e) } };
  }
  return { dig: errors.obsPoles ? null : base, errors };
}

/** The DC gain of the discrete-time closed loop from r (through the input 1) to the output i:
 *  (C − DK)(I − A + BK)⁻¹B + D */
function dcGainD(sysd: System, K: Mat, i: number): number {
  const { A, B, C, D, n } = sysd,
    M = sub(eye(n), sub(A, mul(B, K)));
  let x: number[];
  try {
    x = solve(
      M,
      B.map(r => [r[0]]),
    ).map(r => r[0]);
  } catch {
    return NaN;
  }
  const c = C[i].map((cj, j) => cj - D[i].reduce((s, d, k) => s + d * K[k][j], 0));
  return c.reduce((s, cj, j) => s + cj * x[j], 0) + D[i][0];
}

/** The parts of the state of the sampled loop with no input: [x; x̂ (observer); z (integrator); u[k − 1] (delay)] */
function loopParts(dig: Digital) {
  const { n, m } = dig.sysd,
    no = dig.L ? n : 0,
    q = traitsOf(dig.mode).integrator ? 1 : 0,
    nd = dig.delay ? m : 0;
  return { n, m, no, q, nd, N: n + no + q + nd };
}
/** One step of the sampled loop with no reference, noise or disturbance, as a linear map (the plant exact at the
 *  samples, with a plant of its own) */
function loopStep(dig: Digital, plantD: System, s: number[]): number[] {
  const { n, m, no, q, nd } = loopParts(dig),
    { A, B } = plantD,
    { C, D } = dig.sysd,
    x = s.slice(0, n),
    xh = s.slice(n, n + no),
    z = q ? s[n + no] : 0,
    up = s.slice(n + no + q),
    e = no ? xh : x,
    K = dig.K ?? zeros(m, n),
    uc = K.map(row => -row.reduce((acc, k, j) => acc + k * e[j], 0) - (q ? dig.kz! * z : 0)),
    ua = nd ? up : uc,
    y = mulVec(C, x).map((v, i) => v + D[i].reduce((acc, d, j) => acc + d * ua[j], 0)),
    out = mulVec(A, x).map((v, i) => v + B[i].reduce((acc, b, j) => acc + b * ua[j], 0));
  if (no) {
    const { A: Ad, B: Bd } = dig.sysd,
      yh = mulVec(C, xh).map((v, i) => v + D[i].reduce((acc, d, j) => acc + d * ua[j], 0)),
      L = dig.L!;
    out.push(
      ...mulVec(Ad, xh).map(
        (v, i) =>
          v + Bd[i].reduce((acc, b, j) => acc + b * ua[j], 0) + L[i].reduce((acc, l, j) => acc + l * (y[j] - yh[j]), 0),
      ),
    );
  }
  if (q) out.push(z - dig.T * y[dig.track]);
  if (nd) out.push(...uc);
  return out;
}
/** The matrix of the sampled loop (its eigenvalues are the poles of the digital control system), with the plant
 *  plantD (the discretized plant; the model by default) */
function loopMatrixD(dig: Digital, plantD: System = dig.sysd): Mat {
  const { N } = loopParts(dig),
    cols = Array.from({ length: N }, (_, j) =>
      loopStep(
        dig,
        plantD,
        Array.from({ length: N }, (_, i) => (i === j ? 1 : 0)),
      ),
    );
  return Array.from({ length: N }, (_, i) => cols.map(c => c[i]));
}

// the joined plant over one substep h of the sampled loop: [x; w (the input held); generator of d] → e^{F h}
function heldStep(plant: System, d: Disturbance, dch: number, h: number) {
  const { A, B, n, m } = plant,
    gd = d.kind === 'none' ? { G: [] as Mat, g0: [] as number[] } : generatorOf({ kind: d.kind, freq: d.freq }),
    nd = gd.g0.length,
    NX = n + m + nd,
    F = zeros(NX, NX);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) F[i][j] = A[i][j];
    for (let j = 0; j < m; j++) F[i][n + j] = B[i][j];
    if (nd) F[i][n + m] = B[i][dch] * d.amp;
  }
  for (let i = 0; i < nd; i++) for (let j = 0; j < nd; j++) F[n + m + i][n + m + j] = gd.G[i][j];
  return { E: expm(F.map(row => row.map(v => v * h))), gd, nd };
}
// one substep h of the model before linearization f with the input w held (and the disturbance distAt on the input
// dch): the classical Runge–Kutta method in SUBSTEPS steps
function rk4Held(
  f: NonNullable<System['nonlinear']>,
  x0: number[],
  w: number[],
  distAt: (t: number) => number,
  dch: number,
  t: number,
  h: number,
): number[] {
  let x = x0;
  const hs = h / SUBSTEPS,
    fx = (xx: number[], tt: number) =>
      f(
        xx,
        w.map((v, j) => v + (j === dch ? distAt(tt) : 0)),
      );
  for (let s = 0; s < SUBSTEPS; s++) {
    const ts = t + s * hs,
      a1 = fx(x, ts),
      a2 = fx(
        x.map((v, j) => v + (hs / 2) * a1[j]),
        ts + hs / 2,
      ),
      a3 = fx(
        x.map((v, j) => v + (hs / 2) * a2[j]),
        ts + hs / 2,
      ),
      a4 = fx(
        x.map((v, j) => v + hs * a3[j]),
        ts + hs,
      );
    x = x.map((v, j) => v + (hs / 6) * (a1[j] + 2 * a2[j] + 2 * a3[j] + a4[j]));
  }
  return x;
}

// the observer of the digital controller over one sample: x̂[k + 1] = A_d x̂ + B_d u + L (y − C x̂ − D u), with the
// input u applied and the output ym measured (C and D: those of the plant simulated)
function observerStep(dig: Digital, C: Mat, D: Mat, xh: number[], u: number[], ym: number[]): number[] {
  const { A: Ad, B: Bd } = dig.sysd,
    L = dig.L!,
    yh = mulVec(C, xh).map((v, j) => v + D[j].reduce((acc, dd, l) => acc + dd * u[l], 0));
  return mulVec(Ad, xh).map(
    (v, j) =>
      v + Bd[j].reduce((acc, b, l) => acc + b * u[l], 0) + L[j].reduce((acc, ll, l) => acc + ll * (ym[l] - yh[l]), 0),
  );
}
// a time of the response of the digital control: the state, the input held, the output (with the disturbance dv on
// the input dch through D), the reference and the disturbance
function recordHeld(
  out: DigitalResponse,
  { C, D }: System,
  t: number,
  x: number[],
  w: number[],
  dv: number,
  dch: number,
  rv: number,
) {
  const wd = w.map((v, j) => v + (j === dch ? dv : 0));
  out.t.push(t);
  out.x.push(x.slice());
  out.u.push(w.slice());
  out.y.push(mulVec(C, x).map((v, j) => v + D[j].reduce((acc, dd, l) => acc + dd * wd[l], 0)));
  out.r.push(rv);
  out.d.push(dv);
}
/** The response of the sampled loop: the plant in continuous time (with nonlinear, the model before linearization),
 *  the controller at the samples. xhat holds the estimate of the last sample; ks lists the indices of the samples. */
export interface DigitalResponse extends ServoResponse {
  xhat: number[][] | null;
  ks: number[];
}
const refAt = (r: Input, t: number) => (r.kind === 'impulse' ? 0 : signalAt(r.kind, r.amp, r.freq, t));
export function simulateDigital(
  plant: System,
  dig: Digital,
  x0: number[],
  xh0: number[],
  r: Input,
  d: Disturbance,
  sd: number,
  tEnd: number,
  nonlinear = false,
  sat = Infinity,
): DigitalResponse {
  const { B, C, D, n, m, p } = plant,
    T = dig.T,
    samples = Math.max(1, Math.floor(tEnd / T + 1e-9)),
    nsub = Math.max(1, Math.min(40, Math.ceil(STEPS / samples))),
    h = T / nsub,
    total = Math.max(1, Math.round(tEnd / h)),
    ch = Math.min(Math.max(0, r.ch), m - 1),
    dch = Math.min(Math.max(0, d.ch), m - 1),
    q = traitsOf(dig.mode).integrator,
    K = dig.K ?? zeros(m, n),
    rIn = new Array<number>(m).fill(0),
    nu = noiseSequence(samples + 1, p, sd),
    round = (v: number) => (dig.quant > 0 ? dig.quant * Math.round(v / dig.quant) : v),
    k0 = d.kind === 'none' ? Infinity : Math.round(d.t0 / h),
    t0 = k0 * h,
    distAt = (t: number) => (t < t0 - 1e-12 ? 0 : signalAt(d.kind, d.amp, d.freq, t - t0));
  if (!traitsOf(dig.mode).servo) rIn[ch] = 1;
  if (traitsOf(dig.mode).precomp) rIn[0] = dig.N!;
  const { E, gd, nd } = heldStep(plant, d, dch, h),
    f = plant.nonlinear;
  let x = x0.slice(),
    w = new Array<number>(m).fill(0),
    g = new Array<number>(nd).fill(0),
    xh = dig.L ? xh0.slice() : null,
    z = 0,
    up = new Array<number>(m).fill(0);
  if (r.kind === 'impulse') x = x.map((v, i) => v + B[i].reduce((acc, b, j) => acc + b * rIn[j] * r.amp, 0));
  const out: DigitalResponse = { t: [], x: [], y: [], u: [], r: [], d: [], xhat: xh ? [] : null, ks: [] };
  for (let i = 0; i <= total; i++) {
    const t = i * h;
    if (i === k0) g = gd.g0.slice();
    if (!x.every(Number.isFinite)) break;
    if (i % nsub === 0) {
      // a sample: measure, compute, hold
      const k = i / nsub,
        rk = r.kind === 'impulse' ? 0 : refAt(r, t),
        wd = w.map((v, j) => v + (j === dch ? distAt(t) : 0)),
        ym = mulVec(C, x).map((v, j) => round(v + D[j].reduce((acc, dd, l) => acc + dd * wd[l], 0) + nu[k][j])),
        e = xh ?? x.map(round),
        // the input computed, saturated at ±sat (held, it stays within the limits)
        uc = K.map((row, j) =>
          saturate(-row.reduce((acc, kk, l) => acc + kk * e[l], 0) - (q ? dig.kz! * z : 0) + rIn[j] * rk, sat),
        ),
        ua = dig.delay ? up : uc;
      if (xh) {
        xh = observerStep(dig, C, D, xh, ua, ym);
        out.xhat!.push(e.slice());
      }
      if (q) z += T * (rk - ym[dig.track]);
      up = uc;
      w = ua.slice();
      out.ks.push(out.t.length);
    } else if (out.xhat) out.xhat.push(out.xhat.at(-1)!);
    recordHeld(out, plant, t, x, w, distAt(t), dch, r.kind === 'impulse' ? 0 : refAt(r, t));
    if (i === total) break;
    if (nonlinear && f) x = rk4Held(f, x, w, distAt, dch, t, h);
    else {
      const X = mulVec(E, [...x, ...w, ...g]);
      x = X.slice(0, n);
      g = X.slice(n + m);
    }
  }
  return out;
}

/** The poles of the digital control system with the model (and with the plant, when it differs) */
export const digitalPoles = (dig: Digital, plant: System | null = null): Complex[] =>
  eig(loopMatrixD(dig, plant ? discreteOf(plant, dig.T) : dig.sysd));
