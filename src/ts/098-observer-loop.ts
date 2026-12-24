// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The control with an observer: its loop and response (Chapters 9 and 10) =================
   - The observer and its gain L are designed in 096-observer.ts.
   - The control uses the estimate in place of the state: u = −K x̂ (+ N r, or − k_z z with z = ∫ (r − y_m)).
   - The response is exact for the linear plant and observer, the references and disturbances of 097-servo.ts and a
     noise held constant over each time step (a pseudo-random normal sequence with a fixed seed, so that the same
     settings give the same response): z(t + h) = e^{Fh} z(t) + Γ ν_k. The model before linearization is
     integrated by the Runge–Kutta method, with the same observer. */
import { expm, type Mat, mul, mulVec, scale, zeros } from './030-matrix.ts';
import { cleanPoly, fromRoots, type Poly } from './055-poly.ts';
import { generatorOf, noiseSequence } from './058-signals.ts';
import { traitsOf } from './059-kinds.ts';
import type { System } from './060-state.ts';
import { transferFunction } from './090-analysis.ts';
import { type Input, STEPS, SUBSTEPS } from './070-response.ts';
import { type Observer, observerPoles } from './096-observer.ts';
import { type Disturbance, linearDeriv, saturate, type Servo, type ServoResponse } from './097-servo.ts';

/** The response with an observer: also the estimate and the measured output at each time */
export interface ObserverResponse extends ServoResponse {
  xhat: number[][];
  ym: number[][];
}

/* The loop as linear forms. The signals are rows of coefficients over [X; ν] (X: the joined state
   [x; z; ξ; generator of r; generator of d], ν: the noise of the outputs). */
interface Loop {
  NX: number;
  /** offsets in X */
  iz: number;
  io: number;
  ir: number;
  id: number;
  /** dX/dt = F X + G ν */
  F: Mat;
  G: Mat;
  /** the signals: the input u, the plant input w = u + d, the measured output y_m, the estimate x̂, the true output */
  U: Mat;
  Y: Mat;
  Ym: Mat;
  Xh: Mat;
}
// the estimate as rows of coefficients of the joined state [x; z; ξ; generators] and the noise: x̂ = Co ξ + Dy y_m,
// with the measured output without the term D w (the reduced observer has D = 0; the full one does not need y_m in
// x̂); without an observer, x̂ = x
function estimateRows(plant: System, o: Observer | null, io: number, NX: number, W: number): Mat {
  const { C, n, p } = plant,
    no = o?.no ?? 0,
    Ymx = zeros(p, W),
    Xh = zeros(n, W);
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < n; j++) Ymx[i][j] = C[i][j];
    Ymx[i][NX + i] = 1;
  }
  if (o) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < no; j++) Xh[i][io + j] = o.Co[i][j];
      for (let k = 0; k < p; k++) for (let j = 0; j < W; j++) Xh[i][j] += o.Dy[i][k] * Ymx[k][j];
    }
  } else for (let i = 0; i < n; i++) Xh[i][i] = 1;
  return Xh;
}
// the plant, the controller and the observer joined into one linear system (Loop), with the initial values of the
// generators of r and d
function loopOf(
  plant: System,
  s: Servo | null,
  o: Observer | null,
  r: { kind: string; amp: number; freq: number; ch: number },
  d: { kind: string; amp: number; freq: number; ch: number },
): Loop & { gr: number[]; gd: number[] } {
  const { A, B, C, D, n, m, p } = plant,
    mode = s?.mode ?? 'none',
    q = traitsOf(mode).integrator ? 1 : 0,
    no = o?.no ?? 0,
    gr = r.kind === 'impulse' || r.kind === 'none' ? { G: [], g0: [] } : generatorOf(r),
    gd = d.kind === 'none' ? { G: [], g0: [] } : generatorOf(d),
    nr = gr.g0.length,
    nd = gd.g0.length,
    iz = n,
    io = n + q,
    ir = io + no,
    id = ir + nr,
    NX = id + nd,
    W = NX + p,
    ch = Math.min(Math.max(0, r.ch), m - 1),
    dch = Math.min(Math.max(0, d.ch), m - 1),
    track = s ? Math.min(s.track, p - 1) : 0,
    K = s?.K ?? null;
  const rIn = new Array<number>(m).fill(0);
  if (!traitsOf(mode).servo) rIn[ch] = 1;
  if (traitsOf(mode).precomp) rIn[0] = s!.N!;
  const Xh = estimateRows(plant, o, io, NX, W);
  // the input: u = −K x̂ − kz z + rIn · r
  const U = zeros(m, W);
  for (let i = 0; i < m; i++) {
    if (K) for (let j = 0; j < n; j++) for (let k = 0; k < W; k++) U[i][k] -= K[i][j] * Xh[j][k];
    if (q) U[i][iz] -= s!.kz!;
    if (nr) U[i][ir] += rIn[i] * r.amp;
  }
  const Wp = U.map((row, i) => row.map((v, k) => v + (nd && i === dch && k === id ? d.amp : 0))),
    Y = zeros(p, W),
    Ym = zeros(p, W);
  for (let i = 0; i < p; i++)
    for (let k = 0; k < W; k++) {
      Y[i][k] = (k < n ? C[i][k] : 0) + D[i].reduce((acc, dd, j) => acc + dd * Wp[j][k], 0);
      Ym[i][k] = Y[i][k] + (k === NX + i ? 1 : 0);
    }
  const Fw = zeros(NX, W);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < W; k++) Fw[i][k] = (k < n ? A[i][k] : 0) + B[i].reduce((acc, b, j) => acc + b * Wp[j][k], 0);
  if (q) {
    for (let k = 0; k < W; k++) Fw[iz][k] = -Ym[track][k];
    if (nr) Fw[iz][ir] += r.amp;
  }
  if (o)
    for (let i = 0; i < no; i++)
      for (let k = 0; k < W; k++)
        Fw[io + i][k] =
          (k >= io && k < io + no ? o.Ao[i][k - io] : 0) +
          o.Bu[i].reduce((acc, b, j) => acc + b * U[j][k], 0) +
          o.By[i].reduce((acc, b, j) => acc + b * Ym[j][k], 0);
  for (let i = 0; i < nr; i++) for (let j = 0; j < nr; j++) Fw[ir + i][ir + j] = gr.G[i][j];
  for (let i = 0; i < nd; i++) for (let j = 0; j < nd; j++) Fw[id + i][id + j] = gd.G[i][j];
  return {
    NX,
    iz,
    io,
    ir,
    id,
    F: Fw.map(row => row.slice(0, NX)),
    G: Fw.map(row => row.slice(NX)),
    U,
    Y,
    Ym,
    Xh,
    gr: gr.g0,
    gd: gd.g0,
  };
}

/** The matrix of the closed loop [x; z; ξ] with no reference, disturbance or noise: its eigenvalues are the poles
 *  of the closed loop (by the separation theorem, those of the control and of the observer) */
export function loopMatrix(sys: System, s: Servo | null, o: Observer | null): Mat {
  const none = { kind: 'none', amp: 0, freq: 1, ch: 0 };
  return loopOf(sys, s, o, none, none).F;
}

/** The controller from the measured outputs to the input (no reference): states [z; ξ], u = Cc s + Dc y_m — the
 *  observer and the gains seen as one system with the transfer function from each y_j to u */
export function controllerSystem(sys: System, s: Servo, o: Observer): System {
  const { m, p } = sys,
    q = traitsOf(s.mode).integrator ? 1 : 0,
    no = o.no,
    K = s.K!,
    track = Math.min(s.track, p - 1),
    // u = Uz z + Ux ξ + Uy y
    Uz = Array.from({ length: m }, () => (q ? [-s.kz!] : [])),
    Ux = mul(K, o.Co).map(r => r.map(v => -v)),
    Uy = mul(K, o.Dy).map(r => r.map(v => -v)),
    N = q + no,
    A = zeros(N, N),
    Bc = zeros(N, p);
  if (q) Bc[0][track] = -1;
  for (let i = 0; i < no; i++) {
    for (let j = 0; j < q; j++) A[q + i][j] = o.Bu[i].reduce((acc, b, k) => acc + b * Uz[k][j], 0);
    for (let j = 0; j < no; j++) A[q + i][q + j] = o.Ao[i][j] + o.Bu[i].reduce((acc, b, k) => acc + b * Ux[k][j], 0);
    for (let j = 0; j < p; j++) Bc[q + i][j] = o.By[i][j] + o.Bu[i].reduce((acc, b, k) => acc + b * Uy[k][j], 0);
  }
  return {
    A,
    B: Bc,
    C: Uz.map((z, i) => [...z, ...Ux[i]]),
    D: Uy,
    n: N,
    m: p,
    p: m,
    states: [],
    inputs: sys.outputs,
    outputs: sys.inputs,
  };
}

// the initial state of the joined loop: the plant, the integrator, the observer — x̂(0), or for the reduced order
// v(0) = R x̂(0) − L y(0) with y(0) measured with the noise nu0 — and the generators; an impulse on r makes the state
// of the plant (and the observer, which knows u) jump, or the integrator
function initialLoop(
  plant: System,
  s: Servo | null,
  o: Observer | null,
  lp: ReturnType<typeof loopOf>,
  x0: number[],
  xh0: number[],
  r: Input,
  nu0: number[],
): number[] {
  const { n, m } = plant,
    { iz, io } = lp,
    q = s && traitsOf(s.mode).integrator ? 1 : 0,
    no = o?.no ?? 0,
    nd = lp.gd.length;
  const xi0 = !o
    ? []
    : o.kind === 'full'
      ? xh0.slice()
      : (() => {
          const y0 = mulVec(plant.C, x0).map((v, i) => v + nu0[i]);
          return mulVec(o.R!, xh0).map((v, i) => v - o.L[i].reduce((acc, l, j) => acc + l * y0[j], 0));
        })();
  const X = [...x0, ...(q ? [0] : []), ...xi0, ...lp.gr, ...new Array<number>(nd).fill(0)];
  // an impulse on r: the state of the plant (and the observer, which knows u) jump, or the integrator
  if (r.kind === 'impulse') {
    if (q) X[iz] += r.amp;
    else {
      const rIn = new Array<number>(m).fill(0);
      if (!s || !traitsOf(s.mode).servo) rIn[Math.min(Math.max(0, r.ch), m - 1)] = 1;
      else if (traitsOf(s.mode).precomp) rIn[0] = s.N!;
      for (let i = 0; i < n; i++) X[i] += plant.B[i].reduce((acc, b, j) => acc + b * rIn[j] * r.amp, 0);
      for (let i = 0; i < no; i++) X[io + i] += o!.Bu[i].reduce((acc, b, j) => acc + b * rIn[j] * r.amp, 0);
    }
  }
  return X;
}
// how the change δ of the input made by its saturation enters each row of the joined loop (but those of the plant, from
// f): the integrator through the feedthrough of the output followed (−D δ), the observer through u and through the
// measured output (Bu δ + By D δ)
function saturationRows(plant: System, s: Servo | null, o: Observer | null, lp: ReturnType<typeof loopOf>): Mat {
  const { D, m, p } = plant,
    E = zeros(lp.NX, m);
  if (lp.io > lp.iz) {
    const track = Math.min(s!.track, p - 1);
    for (let j = 0; j < m; j++) E[lp.iz][j] = -D[track][j];
  }
  if (o)
    for (let i = 0; i < o.no; i++)
      for (let j = 0; j < m; j++) E[lp.io + i][j] = o.Bu[i][j] + o.By[i].reduce((acc, b, k) => acc + b * D[k][j], 0);
  return E;
}
// the derivative of the joined loop with the plant dx/dt = f(x, w) (the model before linearization, or the linear one
// with a saturated input): the integrator, the observer and the generators as in F, and the change δ the saturation
// at ±sat makes to the input (val: a signal of the loop, a row of coefficients of X and the noise v)
function loopDeriv(
  plant: System,
  lp: ReturnType<typeof loopOf>,
  d: Disturbance,
  val: (row: number[], Xv: number[], v: number[]) => number,
  f: (x: number[], w: number[]) => number[],
  sat: { E: Mat; du: (Xv: number[], v: number[]) => number[] },
) {
  const { n, m } = plant,
    nd = lp.gd.length,
    Wp = lp.U.map((row, i) =>
      row.map((c, k) => c + (nd && i === Math.min(Math.max(0, d.ch), m - 1) && k === lp.id ? d.amp : 0)),
    );
  return (Xv: number[], v: number[]) => {
    const du = sat.du(Xv, v),
      dX = lp.F.map((row, i) =>
        i < n
          ? 0
          : row.reduce((acc, c, k) => acc + c * Xv[k], 0) +
            lp.G[i].reduce((acc, g, j) => acc + g * v[j], 0) +
            sat.E[i].reduce((acc, e, j) => acc + e * du[j], 0),
      );
    const w = Wp.map((row, i) => val(row, Xv, v) + du[i]),
      fx = f(Xv.slice(0, n), w);
    for (let i = 0; i < n; i++) dX[i] = fx[i];
    return dX;
  };
}
// the joined loop stepped by the classical Runge–Kutta method, SUBSTEPS steps between the N + 1 times recorded, the
// noise v held over each; start(k, X) changes the state at a time before it is recorded (the start of a disturbance)
function rk4Loop(
  X0: number[],
  N: number,
  h: number,
  nu: number[][],
  deriv: (Xv: number[], v: number[]) => number[],
  record: (k: number, Xv: number[]) => void,
  start: (at: { k: number; X: number[] }) => void,
) {
  const hs = h / SUBSTEPS;
  let X = X0;
  for (let k = 0; k <= N; k++) {
    start({ k, X });
    if (!X.every(Number.isFinite)) break;
    record(k, X);
    const v = nu[k];
    for (let j = 0; j < SUBSTEPS && k < N; j++) {
      const k1 = deriv(X, v),
        k2 = deriv(
          X.map((x, i) => x + (hs / 2) * k1[i]),
          v,
        ),
        k3 = deriv(
          X.map((x, i) => x + (hs / 2) * k2[i]),
          v,
        ),
        k4 = deriv(
          X.map((x, i) => x + hs * k3[i]),
          v,
        );
      X = X.map((x, i) => x + (hs / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    }
  }
}
/** The response of the plant with the controller (null: none) using the estimate of the observer (null: the state
 *  itself), from x0 and the estimate xh0, to the reference r and the disturbance d, with noise of standard
 *  deviation sd on every measured output; with nonlinear, the model before linearization of the plant */
export function simulateObserver(
  plant: System,
  s: Servo | null,
  o: Observer | null,
  x0: number[],
  xh0: number[],
  r: Input,
  d: Disturbance,
  sd: number,
  tEnd: number,
  N: number = STEPS,
  nonlinear = false,
  sat = Infinity,
): ObserverResponse {
  const { n, p, D } = plant,
    h = tEnd / N,
    lp = loopOf(plant, s, o, r, d),
    { NX, ir, id } = lp,
    nr = lp.gr.length,
    nd = lp.gd.length,
    k0 = d.kind === 'none' ? Infinity : Math.round(d.t0 / h),
    nu = noiseSequence(N, p, sd);
  let X = initialLoop(plant, s, o, lp, x0, xh0, r, nu[0]);
  const out: ObserverResponse = { t: [], x: [], y: [], u: [], r: [], d: [], xhat: [], ym: [] };
  const val = (row: number[], Xv: number[], v: number[]) =>
    row.reduce((acc, c, k) => acc + c * (k < NX ? Xv[k] : v[k - NX]), 0);
  // the change of the input made by its saturation, and the signals changed by it through the feedthrough D
  const du = (Xv: number[], v: number[]) =>
      lp.U.map(row => {
        const u = val(row, Xv, v);
        return saturate(u, sat) - u;
      }),
    withDu = (y: number[], dv: number[]) => y.map((yi, i) => yi + D[i].reduce((acc, dd, j) => acc + dd * dv[j], 0));
  const record = (k: number, Xv: number[]) => {
    const v = nu[k],
      dv = Number.isFinite(sat) ? du(Xv, v) : null;
    out.t.push(k * h);
    out.x.push(Xv.slice(0, n));
    const u = lp.U.map(row => val(row, Xv, v)),
      y = lp.Y.map(row => val(row, Xv, v)),
      ym = lp.Ym.map(row => val(row, Xv, v));
    out.u.push(dv ? u.map((ui, i) => ui + dv[i]) : u);
    out.y.push(dv ? withDu(y, dv) : y);
    out.ym.push(dv ? withDu(ym, dv) : ym);
    out.xhat.push(lp.Xh.map(row => val(row, Xv, v)));
    out.r.push(nr ? r.amp * Xv[ir] : 0);
    out.d.push(nd ? d.amp * Xv[id] : 0);
  };
  if ((nonlinear && plant.nonlinear) || Number.isFinite(sat)) {
    // the plant before linearization, or the linear one with a saturated input: dx/dt = f(x, w); the integrator,
    // observer and generators as in F, with the change the saturation makes to the input
    const f = nonlinear && plant.nonlinear ? plant.nonlinear : linearDeriv(plant),
      deriv = loopDeriv(plant, lp, d, val, f, { E: saturationRows(plant, s, o, lp), du });
    rk4Loop(X, N, h, nu, deriv, record, at => {
      if (at.k === k0) for (let i = 0; i < nd; i++) at.X[id + i] = lp.gd[i];
    });
    return out;
  }
  // exact for the linear loop with the noise held over each step: [E Γ] from e^{[F G; 0 0] h}
  const big = zeros(NX + p, NX + p);
  for (let i = 0; i < NX; i++) for (let k = 0; k < NX + p; k++) big[i][k] = k < NX ? lp.F[i][k] : lp.G[i][k - NX];
  const Eb = expm(scale(big, h)),
    E = Eb.slice(0, NX).map(row => row.slice(0, NX)),
    Gm = Eb.slice(0, NX).map(row => row.slice(NX));
  for (let k = 0; k <= N; k++) {
    if (k === k0) for (let i = 0; i < nd; i++) X[id + i] = lp.gd[i];
    record(k, X);
    const v = nu[k];
    X = mulVec(E, X).map((x, i) => x + Gm[i].reduce((acc, g, j) => acc + g * v[j], 0));
  }
  return out;
}

/** What the panel of the observer shows: its poles and characteristic polynomial, the error |x − x̂| of each state at
 *  the end (one below the accuracy of the response, relative to the size of the state, as 0), and with a control the
 *  controller from each measured output to the input as a transfer function */
export function observerFacts(sys: System, o: Observer, s: Servo | null, r: ObserverResponse) {
  const poles = observerPoles(o),
    err = sys.states.map((_, i) => {
      const e = Math.abs(r.x.at(-1)![i] - r.xhat.at(-1)![i]),
        size = Math.max(1, ...r.x.map(x => Math.abs(x[i])));
      return e < 1e-6 * size ? 0 : e;
    }),
    c = s && s.K ? controllerSystem(sys, s, o) : null,
    controllers: { y: string; num: Poly; den: Poly }[] = c
      ? sys.outputs.map((y, j) => {
          const tf = transferFunction(c, 0, j);
          return { y, num: tf.num, den: tf.den };
        })
      : [];
  return { poles, poly: cleanPoly(fromRoots(poles)), err, controllers };
}
