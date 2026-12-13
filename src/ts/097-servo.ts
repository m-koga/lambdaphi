// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Servo systems, disturbances and a plant that differs from the model (Chapter 8) =================
   - A servo system makes the output `track` follow the reference r (the input set in the settings):
     · precompensation: u = −K x + N r, with N = 1 / G_cl(0) the inverse of the DC gain of the closed loop from v to
       that output, so that a constant r is followed exactly when the model is right;
     · an integrator added: z = ∫ (r − y) dt, u = −K x − k_z z (the gain of the integrator k_I = −k_z), designed by
       pole placement for the augmented system [A 0; −c 0], [B; −d] (n + 1 poles); a constant disturbance or error of
       the model leaves no steady-state error while the closed loop is stable.
   - The disturbance d (a step or a sine from the time t0, rounded to the time step) is added to the input of the plant.
   - The plant simulated may have parameters of its own, while K, N and k_z are designed with the model.
   - The response is exact: the plant, the integrator and the generators of r and d make one linear system with no
     input, z(t + h) = e^{Fh} z(t) (as in 070-response.ts); d starts by setting its generator at t0. The model
     before linearization is integrated by the Runge–Kutta method. The input recorded is the output of the
     controller u (the plant receives u + d). */
import { type Complex, eig, expm, type Mat, mul, mulVec, scale, solve, sub, zeros } from './030-matrix.ts';
import { InputError, parseMatrix } from './040-parser.ts';
import type { Control, DistKind, Settings, System } from './060-state.ts';
import { generatorOf, type Input, type Response, STEPS, SUBSTEPS } from './070-response.ts';
import type { Lqr } from './093-lqr.ts';
import { feedbackOf, type GainErrors, lqrOfSettings, parsePoles, placePoles } from './095-feedback.ts';

export interface Disturbance {
  kind: DistKind;
  amp: number;
  t0: number;
  freq: number;
  ch: number;
}
/** A controller around the plant: none (the input set is the input), a state feedback u = −K x + v, or a servo */
export interface Servo {
  mode: Control;
  K: Mat | null;
  /** precompensation: u = −K x + N r */
  N: number | null;
  /** integrator: u = −K x − kz z, z = ∫ (r − y_track) dt */
  kz: number | null;
  track: number;
}
/** The response of a servo system: also the reference r and the disturbance d at each time */
export interface ServoResponse extends Response {
  r: number[];
  d: number[];
}

/** The augmented system of the integral servo: states [x; z], dz/dt = r − y_track (the input r left out) */
export function augmented(sys: System, track: number): System {
  const { A, B, C, D, n, m } = sys,
    c = C[track],
    d = D[track],
    Ae = zeros(n + 1, n + 1),
    Be = zeros(n + 1, m);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) Ae[i][j] = A[i][j];
    for (let j = 0; j < m; j++) Be[i][j] = B[i][j];
  }
  for (let j = 0; j < n; j++) Ae[n][j] = -c[j];
  for (let j = 0; j < m; j++) Be[n][j] = -d[j];
  return {
    ...sys,
    A: Ae,
    B: Be,
    C: [...C.map(r => [...r, 0])],
    n: n + 1,
    states: [...sys.states, 'z'],
    nonlinear: undefined,
  };
}

/** The DC gain of the closed loop dx/dt = (A − BK) x + B v from v_j to the output i, or NaN if A − BK is singular */
export function closedDcGain(sys: System, K: Mat, i: number, j = 0): number {
  const Acl = sub(sys.A, mul(sys.B, K)),
    Ccl = sub(sys.C, mul(sys.D, K));
  try {
    const x = solve(
      Acl,
      sys.B.map(r => [-r[j]]),
    );
    return Ccl[i].reduce((s, c, k) => s + c * x[k][0], 0) + sys.D[i][j];
  } catch {
    return NaN;
  }
}

/** The controller of the settings for the model sys: its gains, the poles asked for, and the errors of the texts
 *  (poles or K). null with no control. */
export function servoOf(
  sys: System,
  st: Settings,
): { servo: Servo | null; poles: Complex[] | null; lqr: Lqr | null; errors: GainErrors } | null {
  if (st.control === 'none') return null;
  const track = Math.min(st.track, sys.p - 1),
    field = st.gainBy === 'poles' ? 'poles' : st.gainBy === 'lqr' ? 'Q' : 'K',
    fail = (e: unknown) => ({
      servo: null,
      poles: null,
      lqr: null,
      errors: { [field]: e instanceof InputError ? e : new InputError(String(e)) },
    });
  if (st.control !== 'statefb' && sys.m !== 1)
    return fail(new InputError('Servo systems for several inputs come in a later version'));
  if (st.control === 'integral') {
    const aug = augmented(sys, track);
    if (st.gainBy === 'lqr') {
      // the weights of the augmented system: Q is (n + 1) × (n + 1), the last for the integral of the error
      const l = lqrOfSettings(aug, st);
      if (!l.lqr) return { servo: null, poles: null, lqr: null, errors: l.errors };
      const Ke = l.lqr.K;
      return {
        servo: { mode: 'integral', K: [Ke[0].slice(0, sys.n)], N: null, kz: Ke[0][sys.n], track },
        poles: null,
        lqr: l.lqr,
        errors: {},
      };
    }
    try {
      let Ke: Mat,
        poles: Complex[] | null = null;
      if (st.gainBy === 'poles') {
        poles = parsePoles(st.poles);
        Ke = placePoles(aug, poles);
      } else {
        Ke = parseMatrix(st.K);
        if (Ke.length !== 1 || Ke[0].length !== sys.n + 1)
          throw new InputError('K must be 1 × {n}: the gains of the states and of the integrator', { n: sys.n + 1 });
      }
      return {
        servo: { mode: 'integral', K: [Ke[0].slice(0, sys.n)], N: null, kz: Ke[0][sys.n], track },
        poles,
        lqr: null,
        errors: {},
      };
    } catch (e) {
      return fail(e);
    }
  }
  // K of the state feedback, from the poles or written
  const fb = feedbackOf(sys, { ...st, control: 'statefb' })!;
  if (!fb.K) return { servo: null, poles: fb.poles, lqr: null, errors: fb.errors };
  if (st.control === 'statefb')
    return {
      servo: { mode: 'statefb', K: fb.K, N: null, kz: null, track },
      poles: fb.poles,
      lqr: fb.lqr,
      errors: {},
    };
  const g = closedDcGain(sys, fb.K, track);
  if (!(Math.abs(g) > 1e-12))
    return fail(new InputError('The closed loop has no DC gain to the output followed: no N makes it follow'));
  return {
    servo: { mode: 'precomp', K: fb.K, N: 1 / g, kz: null, track },
    poles: fb.poles,
    lqr: fb.lqr,
    errors: {},
  };
}

/** The poles of the closed loop of a controller with the model: eig(A − BK), or of the augmented system */
export function servoPoles(sys: System, s: Servo): Complex[] {
  if (!s.K) return eig(sys.A);
  if (s.mode !== 'integral') return eig(sub(sys.A, mul(sys.B, s.K)));
  const aug = augmented(sys, s.track);
  return eig(sub(aug.A, mul(aug.B, [[...s.K[0], s.kz!]])));
}

// the value of the reference (or of the input v) and of the disturbance at the time t (t0 already rounded)
const refAt = (r: Input, t: number) =>
  r.kind === 'step' ? r.amp : r.kind === 'ramp' ? r.amp * t : r.kind === 'sine' ? r.amp * Math.sin(r.freq * t) : 0;
const distAt = (d: Disturbance, t: number) =>
  t < d.t0 - 1e-12 ? 0 : d.kind === 'step' ? d.amp : d.kind === 'sine' ? d.amp * Math.sin(d.freq * (t - d.t0)) : 0;

/** The response of the plant with the controller (null: none) from the initial state x0, to the reference r (the
 *  input v without a servo) and the disturbance d, over 0 ≤ t ≤ tEnd at N + 1 times; with nonlinear, the model
 *  before linearization of the plant */
export function simulateServo(
  plant: System,
  s: Servo | null,
  x0: number[],
  r: Input,
  d: Disturbance,
  tEnd: number,
  N: number = STEPS,
  nonlinear = false,
): ServoResponse {
  const { A, B, C, D, n, m } = plant,
    h = tEnd / N,
    mode = s?.mode ?? 'none',
    q = mode === 'integral' ? 1 : 0,
    ch = Math.min(Math.max(0, r.ch), m - 1),
    dch = Math.min(Math.max(0, d.ch), m - 1),
    track = s ? Math.min(s.track, plant.p - 1) : 0,
    K = s?.K ?? zeros(m, n),
    k0 = d.kind === 'none' ? Infinity : Math.round(d.t0 / h),
    dist: Disturbance = { ...d, t0: k0 * h };
  // how the reference enters: on the input ch (v) or through N; and the controller u = −K x − kz z + (that) r
  const rIn = new Array<number>(m).fill(0);
  if (mode === 'none' || mode === 'statefb') rIn[ch] = 1;
  if (mode === 'precomp') rIn[0] = s!.N!;
  const ctrl = (x: number[], z: number, rv: number) =>
    K.map((row, i) => -row.reduce((acc, k, j) => acc + k * x[j], 0) - (q ? s!.kz! * z : 0) + rIn[i] * rv);
  const out: ServoResponse = { t: [], x: [], y: [], u: [], r: [], d: [] };
  const record = (t: number, x: number[], z: number, rv: number, dv: number) => {
    const u = ctrl(x, z, rv),
      w = u.map((v, i) => v + (i === dch ? dv : 0));
    out.t.push(t);
    out.x.push(x);
    out.u.push(u);
    out.y.push(mulVec(C, x).map((v, i) => v + D[i].reduce((acc, dd, j) => acc + dd * w[j], 0)));
    out.r.push(rv);
    out.d.push(dv);
  };
  // an impulse on r: the jump of the state it causes (on x through B, or on the integrator)
  const jump = (x: number[], z: number): [number[], number] => {
    if (r.kind !== 'impulse') return [x, z];
    if (q) return [x, z + r.amp];
    const b = rIn.map(v => v * r.amp);
    if (nonlinear && plant.nonlinear) {
      const f1 = plant.nonlinear(x, b),
        f0 = plant.nonlinear(x, new Array<number>(m).fill(0));
      return [x.map((v, i) => v + f1[i] - f0[i]), z];
    }
    return [x.map((v, i) => v + B[i].reduce((acc, bb, j) => acc + bb * b[j], 0)), z];
  };
  if (nonlinear && plant.nonlinear) {
    const f = plant.nonlinear,
      hs = h / SUBSTEPS,
      deriv = (x: number[], z: number, t: number): [number[], number] => {
        const rv = refAt(r, t),
          dv = distAt(dist, t),
          w = ctrl(x, z, rv).map((v, i) => v + (i === dch ? dv : 0)),
          y = C[track].reduce((acc, c, j) => acc + c * x[j], 0) + D[track].reduce((acc, dd, j) => acc + dd * w[j], 0);
        return [f(x, w), rv - y];
      };
    let [x, z] = jump(x0.slice(), 0);
    for (let k = 0; k <= N; k++) {
      const t = k * h;
      if (!x.every(Number.isFinite) || !Number.isFinite(z)) break;
      record(t, x, z, refAt(r, t), distAt(dist, t));
      for (let j = 0; j < SUBSTEPS && k < N; j++) {
        const ts = t + j * hs,
          [a1, b1] = deriv(x, z, ts),
          [a2, b2] = deriv(
            x.map((v, i) => v + (hs / 2) * a1[i]),
            z + (hs / 2) * b1,
            ts + hs / 2,
          ),
          [a3, b3] = deriv(
            x.map((v, i) => v + (hs / 2) * a2[i]),
            z + (hs / 2) * b2,
            ts + hs / 2,
          ),
          [a4, b4] = deriv(
            x.map((v, i) => v + hs * a3[i]),
            z + hs * b3,
            ts + hs,
          );
        x = x.map((v, i) => v + (hs / 6) * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i]));
        z += (hs / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
      }
    }
    return out;
  }
  // the joined linear system: X = [x; z; generator of r; generator of d]
  const gr = r.kind === 'impulse' ? { G: [], g0: [] } : generatorOf(r),
    gd = d.kind === 'none' ? { G: [], g0: [] } : generatorOf({ kind: d.kind, freq: d.freq }),
    nr = gr.g0.length,
    nd = gd.g0.length,
    iz = n,
    ir = n + q,
    id = n + q + nr,
    NX = id + nd,
    // the input of the plant as a row of coefficients of X for each input: w = Wu X
    Wu = zeros(m, NX);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) Wu[i][j] = -K[i][j];
    if (q) Wu[i][iz] = -s!.kz!;
    if (nr) Wu[i][ir] = rIn[i] * r.amp;
    if (nd && i === dch) Wu[i][id] = d.amp;
  }
  const F = zeros(NX, NX);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) F[i][j] = A[i][j];
    for (let k = 0; k < m; k++) for (let j = 0; j < NX; j++) F[i][j] += B[i][k] * Wu[k][j];
  }
  if (q) {
    // dz/dt = r − (c x + d_row w)
    if (nr) F[iz][ir] += r.amp;
    for (let j = 0; j < n; j++) F[iz][j] -= C[track][j];
    for (let k = 0; k < m; k++) for (let j = 0; j < NX; j++) F[iz][j] -= D[track][k] * Wu[k][j];
  }
  for (let i = 0; i < nr; i++) for (let j = 0; j < nr; j++) F[ir + i][ir + j] = gr.G[i][j];
  for (let i = 0; i < nd; i++) for (let j = 0; j < nd; j++) F[id + i][id + j] = gd.G[i][j];
  const E = expm(scale(F, h)),
    [xj, zj] = jump(x0.slice(), 0);
  let X = [...xj, ...(q ? [zj] : []), ...gr.g0, ...new Array<number>(nd).fill(0)];
  for (let k = 0; k <= N; k++) {
    if (k === k0) for (let i = 0; i < nd; i++) X[id + i] = gd.g0[i];
    const x = X.slice(0, n),
      rv = nr ? r.amp * X[ir] : 0,
      dv = nd ? d.amp * X[id] : 0;
    record(k * h, x, q ? X[iz] : 0, rv, dv);
    X = mulVec(E, X);
  }
  return out;
}

/** Measures of the response of the output i in a servo system, before the time until (a disturbance): its final
 *  value, the steady-state error r − y at the end, the overshoot (% of the final value), the rise time (10–90 %)
 *  and the settling time (±2 % of the final value), and the largest |u| of each input */
export interface ServoMeasures {
  final: number;
  error: number;
  overshoot: number;
  rise: number;
  settling: number;
  maxU: number[];
}
export function servoMeasures(res: ServoResponse, i: number, until = Infinity): ServoMeasures {
  // only the part of the response before the time until (the start of a disturbance)
  const k1 = res.t.findIndex(t => t >= until - 1e-12),
    end = k1 > 1 ? k1 : res.t.length,
    y = res.y.slice(0, end).map(v => v[i]),
    t = res.t.slice(0, end),
    final = y.at(-1)!,
    maxU = res.u[0].map((_, j) => Math.max(...res.u.slice(0, end).map(u => Math.abs(u[j])))),
    base = { final, error: res.r[end - 1] - final, maxU };
  if (!(Math.abs(final) > 1e-12)) return { ...base, overshoot: NaN, rise: NaN, settling: NaN };
  const s = y.map(v => v / final),
    reach = (v: number) => {
      const k = s.findIndex(z => z >= v);
      return k <= 0 ? 0 : t[k - 1] + ((v - s[k - 1]) / (s[k] - s[k - 1])) * (t[k] - t[k - 1]);
    };
  let last = -1;
  s.forEach((v, k) => (Math.abs(v - 1) > 0.02 ? (last = k) : 0));
  return {
    ...base,
    overshoot: Math.max(0, (Math.max(...s) - 1) * 100),
    rise: reach(0.9) - reach(0.1),
    // NaN when it has not settled by the end
    settling: last < 0 ? 0 : last >= t.length - 2 ? NaN : t[last + 1],
  };
}
