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
import {
  affine,
  type Complex,
  eig,
  expm,
  eye,
  type Mat,
  mul,
  mulVec,
  scale,
  solve,
  sub,
  transpose,
  zeros,
} from './030-matrix.ts';
import { asError, InputError, parseMatrix } from './040-parser.ts';
import { type DistKind, generatorOf, signalAt } from './058-signals.ts';
import { type Control, traitsOf } from './059-kinds.ts';
import type { Settings, System } from './060-state.ts';
import { type Input, type Response, STEPS, SUBSTEPS } from './070-response.ts';
import { rootIn } from './085-root.ts';
import type { Lqr } from './093-lqr.ts';
import { feedbackOf, type GainErrors, lqrOfSettings, parsePoles, placeGain, weightsOf } from './095-feedback.ts';

export interface Disturbance {
  kind: DistKind;
  amp: number;
  t0: number;
  freq: number;
  ch: number;
}
/** A controller around the plant: none (the input set is the input), a state feedback u = −K x + v, or a servo
 *  that makes the outputs `tracks` follow their references. The reference set in the settings goes to the output
 *  tracks[ref] (the others are 0). */
export interface Servo {
  mode: Control;
  K: Mat | null;
  /** the outputs followed, and which of them gets the reference */
  tracks: number[];
  ref: number;
  /** precompensation: u = −K x + Nm r (Nm: m × q) */
  Nm: Mat | null;
  /** integrator: u = −K x − Kz z, dz/dt = r − y_tracks (Kz: m × q) */
  Kz: Mat | null;
  /** with one input and one output followed: Nm and Kz as numbers, and the output that gets the reference */
  N: number | null;
  kz: number | null;
  track: number;
}
/** The response of a servo system: also the reference r and the disturbance d at each time */
export interface ServoResponse extends Response {
  r: number[];
  d: number[];
}
/** A servo from its parts (the numbers N, kz and track filled in) */
export function makeServo(
  mode: Control,
  K: Mat | null,
  tracks: number[],
  ref: number,
  Nm: Mat | null = null,
  Kz: Mat | null = null,
): Servo {
  return {
    mode,
    K,
    tracks,
    ref,
    Nm,
    Kz,
    N: Nm ? Nm[0][ref] : null,
    kz: Kz ? Kz[0][ref] : null,
    track: tracks[ref],
  };
}

/** The augmented system of the integral servo: states [x; z], dz/dt = r − y_tracks (the input r left out) */
export function augmented(sys: System, track: number | number[]): System {
  const tracks = typeof track === 'number' ? [track] : track,
    { A, B, C, D, n, m } = sys,
    q = tracks.length,
    Ae = zeros(n + q, n + q),
    Be = zeros(n + q, m);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) Ae[i][j] = A[i][j];
    for (let j = 0; j < m; j++) Be[i][j] = B[i][j];
  }
  tracks.forEach((t, l) => {
    for (let j = 0; j < n; j++) Ae[n + l][j] = -C[t][j];
    for (let j = 0; j < m; j++) Be[n + l][j] = -D[t][j];
  });
  return {
    ...sys,
    A: Ae,
    B: Be,
    C: [...C.map(r => [...r, ...new Array<number>(q).fill(0)])],
    n: n + q,
    states: [...sys.states, ...tracks.map((_, l) => (q > 1 ? `z${l + 1}` : 'z'))],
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

/** The outputs a servo follows: the one chosen, or all (track −1) */
export const tracksOf = (sys: Pick<System, 'p'>, st: Pick<Settings, 'track'>): number[] =>
  st.track < 0 && sys.p > 1 ? Array.from({ length: sys.p }, (_, i) => i) : [Math.min(Math.max(0, st.track), sys.p - 1)];

/** The controller of the settings for the model sys: its gains, the poles asked for, and the errors of the texts
 *  (poles or K). null with no control. */
export function servoOf(
  sys: System,
  st: Settings,
): { servo: Servo | null; poles: Complex[] | null; lqr: Lqr | null; g?: number[] | null; errors: GainErrors } | null {
  if (st.control === 'none') return null;
  const tracks = tracksOf(sys, st),
    q = tracks.length,
    ref = q > 1 ? Math.min(Math.max(0, st.ch), q - 1) : 0,
    field = st.gainBy === 'poles' ? 'poles' : st.gainBy === 'lqr' ? 'Q' : 'K',
    fail = (e: unknown) => ({
      servo: null,
      poles: null,
      lqr: null,
      errors: { [field]: asError(e) },
    });
  if (traitsOf(st.control).servo && (sys.m > 1 || q > 1) && (st.observer !== 'none' || st.sample.on))
    return fail(
      new InputError('With an observer or digital control, a servo system has one input and follows one output'),
    );
  if (traitsOf(st.control).integrator) {
    if (q > sys.m) return fail(new InputError('An integral servo follows no more outputs than it has inputs'));
    const aug = augmented(sys, tracks),
      split = (Ke: Mat) =>
        makeServo(
          'integral',
          Ke.map(r => r.slice(0, sys.n)),
          tracks,
          ref,
          null,
          Ke.map(r => r.slice(sys.n)),
        );
    if (st.gainBy === 'lqr') {
      // the weights of the augmented system: Q is (n + q) × (n + q), the last for the integrals of the errors
      const l = lqrOfSettings(aug, st);
      if (!l.lqr) return { servo: null, poles: null, lqr: null, errors: l.errors };
      return { servo: split(l.lqr.K), poles: null, lqr: l.lqr, errors: {} };
    }
    try {
      let Ke: Mat,
        g: number[] | null = null,
        poles: Complex[] | null = null;
      if (st.gainBy === 'poles') {
        poles = parsePoles(st.poles);
        ({ K: Ke, g } = placeGain(aug, poles, weightsOf(aug, st)));
      } else {
        Ke = parseMatrix(st.K);
        if (Ke.length !== sys.m || Ke[0].length !== sys.n + q)
          throw q === 1 && sys.m === 1
            ? new InputError('K must be 1 × {n}: the gains of the states and of the integrator', { n: sys.n + 1 })
            : new InputError('K must be {m} × {n}: the gains of the states and of the integrators', {
                m: sys.m,
                n: sys.n + q,
              });
      }
      return { servo: split(Ke), poles, lqr: null, g, errors: {} };
    } catch (e) {
      return fail(e);
    }
  }
  // K of the state feedback, from the poles or written
  const fb = feedbackOf(sys, { ...st, control: 'statefb' })!;
  if (!fb.K) return { servo: null, poles: fb.poles, lqr: null, errors: fb.errors };
  if (!traitsOf(st.control).servo)
    return { servo: makeServo(st.control, fb.K, tracks, ref), poles: fb.poles, lqr: fb.lqr, g: fb.g, errors: {} };
  // N: the inverse (q = m) or the least-norm right inverse (q < m) of the DC gains to the outputs followed
  if (q > sys.m) return fail(new InputError('Precompensation follows no more outputs than it has inputs'));
  const G = tracks.map(i => Array.from({ length: sys.m }, (_, j) => closedDcGain(sys, fb.K!, i, j)));
  let Nm: Mat;
  try {
    if (!G.flat().every(Number.isFinite)) throw new Error('singular');
    const Gt = transpose(G),
      W = mul(G, Gt);
    Nm = mul(Gt, solve(W, eye(q)));
    if (!Nm.flat().every(Number.isFinite) || Math.max(...Nm.flat().map(Math.abs)) > 1e12) throw new Error('singular');
  } catch {
    return fail(new InputError('The closed loop has no DC gain to the output followed: no N makes it follow'));
  }
  return { servo: makeServo('precomp', fb.K, tracks, ref, Nm), poles: fb.poles, lqr: fb.lqr, g: fb.g, errors: {} };
}

/** The loop of a designed control, as one system: the plant the gain is designed for (the plant itself, or with the
 *  integrators of an integral servo, whose states come after its own, z(0) = 0), the whole gain on it (K, or [K Kz]),
 *  the closed loop dz/dt = A z + B r, y = C z + D r from the input of the closed loop (v of a state feedback, the
 *  references of a servo) and its states. Every view of the closed loop (its poles, its modes, its frequency response
 *  and its loop gain) is made from it, so that a new kind of servo is added here. */
interface ServoLoop {
  design: Pick<System, 'A' | 'B' | 'states'>;
  gain: Mat;
  A: Mat;
  B: Mat;
  C: Mat;
  D: Mat;
  /** whether its states are those of the plant alone */
  plain: boolean;
}
export function servoLoop(sys: System, s: Servo & { K: Mat }): ServoLoop {
  const K = s.K;
  if (!traitsOf(s.mode).integrator) {
    // the input of the closed loop: v (a state feedback) or the reference through the precompensation Nm
    const N =
      traitsOf(s.mode).precomp && s.Nm ? s.Nm : sys.B[0].map((_, j) => sys.B[0].map((__, k) => (j === k ? 1 : 0)));
    return {
      design: sys,
      gain: K,
      A: sub(sys.A, mul(sys.B, K)),
      B: mul(sys.B, N),
      C: sub(sys.C, mul(sys.D, K)),
      D: mul(sys.D, N),
      plain: true,
    };
  }
  const aug = augmented(sys, s.tracks),
    q = s.tracks.length,
    gain = K.map((row, i) => [...row, ...s.Kz![i]]),
    B = zeros(sys.n + q, q);
  for (let l = 0; l < q; l++) B[sys.n + l][l] = 1;
  return {
    design: aug,
    gain,
    A: sub(aug.A, mul(aug.B, gain)),
    B,
    C: sub(
      sys.C.map(row => [...row, ...new Array<number>(q).fill(0)]),
      mul(sys.D, gain),
    ),
    D: zeros(sys.p, q),
    plain: false,
  };
}
/** The poles of the closed loop of a controller with the model: eig(A − BK), or of the augmented system */
export function servoPoles(sys: System, s: Servo): Complex[] {
  return s.K ? eig(servoLoop(sys, s as Servo & { K: Mat }).A) : eig(sys.A);
}

/** The value of the reference (or of the input v) at the time t: an impulse is given as a jump of the state, not here */
export const refAt = (r: Input, t: number) => (r.kind === 'impulse' ? 0 : signalAt(r.kind, r.amp, r.freq, t));
// the value of the disturbance at the time t (t0 already rounded)
const distAt = (d: Disturbance, t: number) => (t < d.t0 - 1e-12 ? 0 : signalAt(d.kind, d.amp, d.freq, t - d.t0));

// what the two simulations of simulateServo share: the plant and the controller, the times, how the reference
// enters, the controller u = −K x − Kz z + (that) r, the record of each time, and the jump of an impulse
function servoSim(
  plant: System,
  s: Servo | null,
  x0: number[],
  r: Input,
  d: Disturbance,
  tEnd: number,
  N: number,
  nonlinear: boolean,
  sat: number,
) {
  const { B, C, D, n, m } = plant,
    h = tEnd / N,
    mode = s?.mode ?? 'none',
    tracks = s ? s.tracks.map(t => Math.min(t, plant.p - 1)) : [0],
    q = traitsOf(mode).integrator ? tracks.length : 0,
    ref = s?.ref ?? 0,
    ch = Math.min(Math.max(0, r.ch), m - 1),
    dch = Math.min(Math.max(0, d.ch), m - 1),
    K = s?.K ?? zeros(m, n),
    Kz = s?.Kz ?? zeros(m, q),
    k0 = d.kind === 'none' ? Infinity : Math.round(d.t0 / h),
    dist: Disturbance = { ...d, t0: k0 * h };
  // how the reference enters: on the input ch (v) or through Nm; and the controller u = −K x − Kz z + (that) r
  const rIn = new Array<number>(m).fill(0);
  if (!traitsOf(mode).servo) rIn[ch] = 1;
  if (traitsOf(mode).precomp) for (let i = 0; i < m; i++) rIn[i] = s!.Nm![i][ref];
  // (each |u_i| at most sat: the saturation of the input)
  const ctrl = (x: number[], z: number[], rv: number) =>
    K.map((row, i) =>
      saturate(
        -row.reduce((acc, k, j) => acc + k * x[j], 0) -
          Kz[i].reduce((acc, k, l) => acc + k * (z[l] ?? 0), 0) +
          rIn[i] * rv,
        sat,
      ),
    );
  const out: ServoResponse = { t: [], x: [], y: [], u: [], r: [], d: [] };
  const record = (t: number, x: number[], z: number[], rv: number, dv: number) => {
    const u = ctrl(x, z, rv),
      w = u.map((v, i) => v + (i === dch ? dv : 0));
    out.t.push(t);
    out.x.push(x);
    out.u.push(u);
    out.y.push(affine(C, x, D, w));
    out.r.push(rv);
    out.d.push(dv);
  };
  // an impulse on r: the jump of the state it causes (on x through B, or on the integrator of the reference)
  const jump = (x: number[], z: number[]): [number[], number[]] => {
    if (r.kind !== 'impulse') return [x, z];
    if (q) return [x, z.map((v, l) => (l === ref ? v + r.amp : v))];
    const b = rIn.map(v => v * r.amp);
    if (nonlinear && plant.nonlinear) {
      const f1 = plant.nonlinear(x, b),
        f0 = plant.nonlinear(x, new Array<number>(m).fill(0));
      return [x.map((v, i) => v + f1[i] - f0[i]), z];
    }
    return [x.map((v, i) => v + B[i].reduce((acc, bb, j) => acc + bb * b[j], 0)), z];
  };
  return { plant, x0, r, d, N, h, q, ref, tracks, dch, K, Kz, k0, dist, rIn, ctrl, record, jump, out };
}
type ServoSim = ReturnType<typeof servoSim>;
// the plant dx/dt = f(x, w) (the model before linearization, or the linear one with a saturated input): the classical
// Runge–Kutta method, SUBSTEPS steps between the times recorded
function servoStepped(
  { plant, x0, r, N, h, q, ref, tracks, dch, dist, ctrl, record, jump, out }: ServoSim,
  f: (x: number[], w: number[]) => number[],
) {
  const { C, D } = plant;
  const hs = h / SUBSTEPS,
    deriv = (x: number[], z: number[], t: number): [number[], number[]] => {
      const rv = refAt(r, t),
        dv = distAt(dist, t),
        w = ctrl(x, z, rv).map((v, i) => v + (i === dch ? dv : 0)),
        y = affine(C, x, D, w);
      return [f(x, w), Array.from({ length: q }, (_, l) => (l === ref ? rv : 0) - y[tracks[l]])];
    };
  let [x, z] = jump(x0.slice(), new Array<number>(q).fill(0));
  const step = (v: number[], dv: number[], c: number) => v.map((a, i) => a + c * dv[i]);
  for (let k = 0; k <= N; k++) {
    const t = k * h;
    if (!x.every(Number.isFinite) || !z.every(Number.isFinite)) break;
    record(t, x, z, refAt(r, t), distAt(dist, t));
    for (let j = 0; j < SUBSTEPS && k < N; j++) {
      const ts = t + j * hs,
        [a1, b1] = deriv(x, z, ts),
        [a2, b2] = deriv(step(x, a1, hs / 2), step(z, b1, hs / 2), ts + hs / 2),
        [a3, b3] = deriv(step(x, a2, hs / 2), step(z, b2, hs / 2), ts + hs / 2),
        [a4, b4] = deriv(step(x, a3, hs), step(z, b3, hs), ts + hs);
      x = x.map((v, i) => v + (hs / 6) * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i]));
      z = z.map((v, i) => v + (hs / 6) * (b1[i] + 2 * b2[i] + 2 * b3[i] + b4[i]));
    }
  }
  return out;
}
// the linear plant: the joined system with the generators of r and d, stepped exactly by e^{F h}
function servoLinear({ plant, x0, r, d, N, h, q, ref, tracks, dch, K, Kz, k0, rIn, record, jump, out }: ServoSim) {
  const { A, B, C, D, n, m } = plant;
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
    for (let l = 0; l < q; l++) Wu[i][iz + l] = -Kz[i][l];
    if (nr) Wu[i][ir] = rIn[i] * r.amp;
    if (nd && i === dch) Wu[i][id] = d.amp;
  }
  const F = zeros(NX, NX);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) F[i][j] = A[i][j];
    for (let k = 0; k < m; k++) for (let j = 0; j < NX; j++) F[i][j] += B[i][k] * Wu[k][j];
  }
  tracks.slice(0, q).forEach((t, l) => {
    // dz_l/dt = r_l − (c_t x + d_t w)
    if (nr && l === ref) F[iz + l][ir] += r.amp;
    for (let j = 0; j < n; j++) F[iz + l][j] -= C[t][j];
    for (let k = 0; k < m; k++) for (let j = 0; j < NX; j++) F[iz + l][j] -= D[t][k] * Wu[k][j];
  });
  for (let i = 0; i < nr; i++) for (let j = 0; j < nr; j++) F[ir + i][ir + j] = gr.G[i][j];
  for (let i = 0; i < nd; i++) for (let j = 0; j < nd; j++) F[id + i][id + j] = gd.G[i][j];
  const E = expm(scale(F, h)),
    [xj, zj] = jump(x0.slice(), new Array<number>(q).fill(0));
  let X = [...xj, ...zj, ...gr.g0, ...new Array<number>(nd).fill(0)];
  for (let k = 0; k <= N; k++) {
    if (k === k0) for (let i = 0; i < nd; i++) X[id + i] = gd.g0[i];
    const x = X.slice(0, n),
      rv = nr ? r.amp * X[ir] : 0,
      dv = nd ? d.amp * X[id] : 0;
    record(k * h, x, X.slice(iz, iz + q), rv, dv);
    X = mulVec(E, X);
  }
  return out;
}

/** The input u limited to −sat ≤ u ≤ sat (the saturation of the input; sat = Infinity: none) */
export const saturate = (u: number, sat: number) => (u > sat ? sat : u < -sat ? -sat : u);
/** The linear plant as dx/dt = f(x, w) */
export const linearDeriv =
  ({ A, B }: Pick<System, 'A' | 'B'>) =>
  (x: number[], w: number[]) =>
    affine(A, x, B, w);

/** The response of the plant with the controller (null: none) from the initial state x0, to the reference r (the
 *  input v without a servo) and the disturbance d, over 0 ≤ t ≤ tEnd at N + 1 times; with nonlinear, the model
 *  before linearization of the plant; each input saturated at ±sat (Infinity: no saturation) */
export function simulateServo(
  plant: System,
  s: Servo | null,
  x0: number[],
  r: Input,
  d: Disturbance,
  tEnd: number,
  N: number = STEPS,
  nonlinear = false,
  sat = Infinity,
): ServoResponse {
  const c = servoSim(plant, s, x0, r, d, tEnd, N, nonlinear, sat);
  if (nonlinear && plant.nonlinear) return servoStepped(c, plant.nonlinear);
  return Number.isFinite(sat) ? servoStepped(c, linearDeriv(plant)) : servoLinear(c);
}

/** Measures of the response of the output i in a servo system, before the time until (a disturbance): its final
 *  value, the steady-state error r − y at the end, the overshoot (% of the final value), the rise time (10–90 %)
 *  and the settling time (±2 % of the final value), and the largest |u| of each input. They are read on the points of
 *  the response, and, given the response at any time (at: a linear loop with no noise, limit or sampling), found
 *  exactly between two of them (085-root.ts) */
export interface ServoMeasures {
  final: number;
  error: number;
  overshoot: number;
  rise: number;
  settling: number;
  maxU: number[];
}
export function servoMeasures(
  res: ServoResponse,
  i: number,
  until = Infinity,
  at?: (t: number) => { y: number; dy: number },
): ServoMeasures {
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
    // between two points: exactly from the response at any time (at), else by linear interpolation
    cross = (f: (x: number) => number, k: number, v: number) =>
      at ? rootIn(x => f(x) - v, t[k - 1], t[k]) : t[k - 1] + ((v - s[k - 1]) / (s[k] - s[k - 1])) * (t[k] - t[k - 1]),
    level = (x: number) => at!(x).y / final,
    reach = (v: number) => {
      const k = s.findIndex(z => z >= v);
      return k <= 0 ? 0 : cross(level, k, v);
    };
  let last = -1,
    peak = 0;
  s.forEach((v, k) => (Math.abs(v - 1) > 0.02 ? (last = k) : 0));
  s.forEach((v, k) => (v > s[peak] ? (peak = k) : 0));
  // the largest value: where the derivative is zero between the points around the largest one
  const tp = at && peak > 0 && peak < s.length - 1 ? rootIn(x => at(x).dy, t[peak - 1], t[peak + 1]) : NaN,
    top = Number.isNaN(tp) ? s[peak] : Math.max(s[peak], level(tp));
  return {
    ...base,
    overshoot: Math.max(0, (top - 1) * 100),
    rise: reach(0.9) - reach(0.1),
    // NaN when it has not settled by the end; exactly where |y − 1| falls to 2 % for the last time
    settling:
      last < 0
        ? 0
        : last >= t.length - 2
          ? NaN
          : at
            ? rootIn(x => Math.abs(level(x) - 1) - 0.02, t[last], t[last + 1])
            : t[last + 1],
  };
}
