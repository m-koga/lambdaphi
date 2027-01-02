// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= State feedback u = −K x + v and pole placement =================
   - The poles are written as a list, "-2, -3, -1±2j" (commas, or spaces when no pole has a space in it); a complex
     pole needs its conjugate ("±" writes both).
   - Pole placement for one input by Ackermann's formula, K = [0 … 0 1] U_c⁻¹ φ(A), with φ the polynomial whose roots
     are the poles (Chapter 7). A system that is not controllable has no K: its eigenvalues that the input cannot move
     are reported. Several inputs come in a later version.
   - The closed loop: dx/dt = (A − B K) x + B v, y = (C − D K) x + D v; its response is that of the closed loop with
     the input v, and the input of the plant u = v − K x. The model before linearization gets the same feedback. */
import {
  add,
  cols,
  type Complex,
  eig,
  eye,
  type Mat,
  mul,
  mulVec,
  rows,
  scale,
  inv,
  solve,
  sub,
  transpose,
  zeros,
} from './030-matrix.ts';
import { asError, evalExpr, InputError, parseMatrix } from './040-parser.ts';
import { fmt } from './045-format.ts';
import { charPoly, cleanPoly, fromRoots, type Poly } from './055-poly.ts';
import { traitsOf } from './059-kinds.ts';
import type { Settings, System } from './060-state.ts';
import { type Input, type Response, simulate, simulateNonlinear } from './070-response.ts';
import { ctrbMatrix, rank } from './090-analysis.ts';
import { controllablePart, liftGain, withoutFixed } from './091-kalman.ts';
import { type Lqr, lqrOf, parseWeight } from './093-lqr.ts';

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * (1 + Math.abs(a) + Math.abs(b));

/** The poles written in a text (see above), or an InputError */
export function parsePoles(text: string): Complex[] {
  const src = text.trim().replace(/^\[/, '').replace(/\]$/, '').trim();
  if (!src) throw new InputError('Write the poles, as -2, -3, -1±2j');
  const terms = (/[,;]/.test(src) ? src.split(/[,;]/) : src.split(/\s+/)).map(t => t.replace(/\s+/g, ''));
  const out: Complex[] = [];
  for (const t of terms) {
    if (!t) continue;
    const bad = () => new InputError('Cannot read the pole "{text}"', { text: t });
    if (!/[ji]$/.test(t) || /(sqrt|pi|sin|exp)$/.test(t)) {
      if (t.includes('±')) throw bad();
      out.push({ re: evalExpr(t), im: 0 });
      continue;
    }
    const body = t.slice(0, -1);
    // the sign that starts the imaginary part: the last + − ± not at the start and not in an exponent
    let k = -1;
    for (let i = body.length - 1; i > 0; i--)
      if ('+-±'.includes(body[i]) && !/[eE(*/^]/.test(body[i - 1])) {
        k = i;
        break;
      }
    const reText = k < 0 ? '' : body.slice(0, k),
      sign = k < 0 ? (body.startsWith('-') ? '-' : body.startsWith('±') ? '±' : '+') : body[k],
      imText = (k < 0 ? body.replace(/^[+\-±]/, '') : body.slice(k + 1)).replace(/\*$/, '') || '1';
    let re: number, im: number;
    try {
      re = reText ? evalExpr(reText) : 0;
      im = evalExpr(imText);
    } catch {
      throw bad();
    }
    if (!Number.isFinite(re) || !Number.isFinite(im)) throw bad();
    if (sign === '±') out.push({ re, im: Math.abs(im) }, { re, im: -Math.abs(im) });
    else out.push({ re, im: sign === '-' ? -im : im });
  }
  // every complex pole with its conjugate
  const left = out.filter(p => p.im !== 0);
  for (const p of left.filter(q => q.im > 0)) {
    const j = left.findIndex(q => q.im < 0 && near(q.re, p.re, 1e-12) && near(-q.im, p.im, 1e-12));
    if (j < 0) throw new InputError('A complex pole needs its conjugate: write -1±2j for both');
    left.splice(j, 1);
    left.splice(left.indexOf(p), 1);
  }
  if (left.length) throw new InputError('A complex pole needs its conjugate: write -1±2j for both');
  return out;
}

/** The poles as a text that parsePoles reads (complex pairs written with ±) */
export function polesText(poles: Complex[], sig = 4): string {
  const out: string[] = [];
  for (const p of poles) {
    if (p.im < 0 && poles.some(q => q.im > 0 && near(q.re, p.re, 1e-9) && near(q.im, -p.im, 1e-9))) continue;
    out.push(Math.abs(p.im) < 1e-12 ? fmt(p.re, sig) : `${fmt(p.re, sig)}±${fmt(Math.abs(p.im), sig)}j`);
  }
  return out.join(', ');
}

/** φ(A) for the polynomial φ (coefficients in descending powers), by Horner's rule */
function polyMat(p: number[], A: Mat): Mat {
  let M = scale(eye(rows(A)), p[0]);
  for (const c of p.slice(1)) M = add(mul(M, A), scale(eye(rows(A)), c));
  return M;
}

/** The gain K that puts the eigenvalues of A − B K at the poles, with the weights g of the inputs that give it (null
 *  for one input, or when found with every input at once), or an InputError (a wrong number of poles, a system that
 *  is not controllable, weights that leave a mode the joined input cannot move).
 *  - One input: Ackermann's formula, K = [0 … 0 1] U_c⁻¹ φ(A).
 *  - Several inputs with weights g (the method of the textbook): u = g w joins the inputs into one, k is placed for
 *    (A, B g) by Ackermann's formula, and K = g k.
 *  - Several inputs without weights: the smallest gain found by placeMany. */
export function placeGain(
  sys: System,
  poles: Complex[],
  weights: number[] | null = null,
): { K: Mat; g: number[] | null } {
  const { A, B, n, m } = sys;
  if (poles.length !== n) throw new InputError('Write {n} poles (the number of states)', { n });
  const U = ctrbMatrix(A, B),
    // not controllable: the poles of the controllable part placed, the others kept (they must be among the poles); a
    // controllable part of every state (the controllability matrix so badly scaled that its rank, with the tolerance
    // of rank, is less than n, while its columns still span the states) is placed as a controllable system
    split = rank(U) < n ? controllablePart(A, B) : null;
  if (split && split.r < n) {
    const { left } = reachablePoles(
      A,
      B,
      poles,
      list =>
        new InputError(
          'The system is not controllable: no K moves the eigenvalues {list}; write them among the poles',
          {
            list,
          },
        ),
    );
    if (split.r === 0) return { K: zeros(m, n), g: null };
    const part = placeGain({ ...sys, A: split.A11, B: split.B1, n: split.r }, left, weights);
    return { K: liftGain(part.K, split, m), g: part.g };
  }
  if (m === 1) return { K: ackermann(A, B, poles), g: null };
  if (weights) {
    if (weights.length !== m) throw new InputError('Write {m} weights of the inputs', { m });
    const b = B.map(r => [r.reduce((acc, c, j) => acc + c * weights[j], 0)]);
    if (rank(ctrbMatrix(A, b)) < n)
      throw new InputError('With these weights the joined input cannot move every mode: choose other weights');
    const k = ackermann(A, b, poles)[0];
    return { K: weights.map(gi => k.map(kj => gi * kj)), g: weights };
  }
  const r = placeMany(A, B, poles, () => new InputError('No gain places these poles'));
  return { K: r.K, g: r.g.length ? r.g : null };
}
/** The split of an (A, B) that is not controllable into its controllable part and the rest (controllablePart), and
 *  the poles left for the controllable part: the eigenvalues of the rest, which no gain moves, taken out of the poles.
 *  They must be among the poles: otherwise the error that fail makes with their list. Placing the gain and placing
 *  the observer (its dual) both use it. */
export function reachablePoles(
  A: Mat,
  B: Mat,
  poles: Complex[],
  fail: (list: string) => InputError,
): { split: ReturnType<typeof controllablePart>; left: Complex[] } {
  const split = controllablePart(A, B),
    fixed = split.A22.length ? eig(split.A22) : [],
    left = withoutFixed(poles, fixed);
  if (!left) throw fail(eigList(fixed));
  return { split, left };
}
/** A list of eigenvalues as text, a complex pair once as −1±2j */
export function eigList(zs: Complex[]): string {
  // parts far below the size of the eigenvalues are round-off: zero
  const big = Math.max(1, ...zs.map(z => Math.hypot(z.re, z.im))),
    v = (x: number) => (Math.abs(x) < 1e-9 * big ? 0 : x);
  return zs
    .filter(z => v(z.im) >= 0)
    .map(z => (v(z.im) === 0 ? fmt(v(z.re)) : `${fmt(v(z.re))}±${fmt(z.im)}j`))
    .join(', ');
}
/** placeGain without the weights it used */
export const placePoles = (sys: System, poles: Complex[], weights: number[] | null = null): Mat =>
  placeGain(sys, poles, weights).K;
// Ackermann's formula for one input (U_c invertible)
function ackermann(A: Mat, b: Mat, poles: Complex[]): Mat {
  const n = rows(A),
    U = ctrbMatrix(A, b),
    // the last row of U_c⁻¹, from U_cᵀ w = e_n
    e = new Array<number>(n).fill(0);
  e[n - 1] = 1;
  const w = solve(
      transpose(U),
      e.map(x => [x]),
    ).map(r => r[0]),
    P = polyMat(fromRoots(poles), A);
  return [w.map((_, j) => w.reduce((s, wi, i) => s + wi * P[i][j], 0))];
}

/** The state feedback of the settings for a system: the gain K, the poles asked for (when K comes from them), and
 *  the errors of the texts (poles or K). null when there is no feedback. */
interface Feedback {
  K: Mat | null;
  poles: Complex[] | null;
  /** the optimal regulator, when K comes from the weights */
  lqr: Lqr | null;
  /** the weights of the inputs of a placement for several inputs (null: one input, or found otherwise) */
  g: number[] | null;
  errors: GainErrors;
}
export type GainErrors = { poles?: InputError; K?: InputError; Q?: InputError; R?: InputError };

/** The optimal regulator of a system (the model, or the augmented system of a servo) for the weights of the
 *  settings, with the errors of the texts Q and R */
export function lqrOfSettings(
  sys: Pick<System, 'A' | 'B' | 'n' | 'm'>,
  st: Settings,
): { lqr: Lqr | null; errors: GainErrors } {
  let Q: Mat, R: Mat;
  try {
    Q = parseWeight(st.Q, sys.n, 'Q', false);
  } catch (e) {
    return { lqr: null, errors: { Q: asError(e) } };
  }
  try {
    R = parseWeight(st.R, sys.m, 'R', true);
  } catch (e) {
    return { lqr: null, errors: { R: asError(e) } };
  }
  try {
    return { lqr: lqrOf(sys, Q, R), errors: {} };
  } catch (e) {
    return { lqr: null, errors: { Q: asError(e) } };
  }
}
export function feedbackOf(sys: System, st: Settings): Feedback | null {
  // the state feedback alone: the gain of a servo system is designed in 097-servo.ts
  if (!traitsOf(st.control).feedback || traitsOf(st.control).servo) return null;
  const fb: Feedback = { K: null, poles: null, lqr: null, g: null, errors: {} };
  if (st.gainBy === 'lqr') {
    const l = lqrOfSettings(sys, st);
    return { ...fb, K: l.lqr?.K ?? null, lqr: l.lqr, errors: l.errors };
  }
  if (st.gainBy === 'poles') {
    try {
      fb.poles = parsePoles(st.poles);
      const r = placeGain(sys, fb.poles, weightsOf(sys, st));
      fb.K = r.K;
      fb.g = r.g;
    } catch (e) {
      fb.errors.poles = asError(e);
    }
    return fb;
  }
  try {
    const K = parseMatrix(st.K);
    if (rows(K) !== sys.m || cols(K) !== sys.n)
      throw new InputError('K must be {m} × {n} (inputs × states)', { m: sys.m, n: sys.n });
    fb.K = K;
  } catch (e) {
    fb.errors.K = asError(e);
  }
  return fb;
}

/** The weights of the inputs written in the settings, for pole placement with several inputs (null: not used) */
export function weightsOf(sys: Pick<System, 'm'>, st: Settings): number[] | null {
  if (sys.m < 2 || st.placeBy !== 'weights') return null;
  let M: Mat;
  try {
    M = parseMatrix(st.weights);
  } catch {
    throw new InputError('Write {m} weights of the inputs', { m: sys.m });
  }
  const g = M.length === 1 ? M[0] : M.map(r => r[0]);
  if (g.length !== sys.m || !g.every(Number.isFinite))
    throw new InputError('Write {m} weights of the inputs', { m: sys.m });
  return g;
}

/** The closed loop of a system with the feedback u = −K x + v (input v, the same outputs) */
export function closedLoop(sys: System, K: Mat): System {
  const { nonlinear: f, ...rest } = sys,
    cl: System = { ...rest, A: sub(sys.A, mul(sys.B, K)), C: sub(sys.C, mul(sys.D, K)) };
  if (f) cl.nonlinear = (x, v) => f(x, sub([v], [mulVec(K, x)])[0]);
  return cl;
}

/** The response of the closed loop to the input v, with u the input of the plant (v − K x) */
export function simulateLoop(sys: System, K: Mat, x0: number[], v: Input, tEnd: number, nonlinear = false): Response {
  const cl = closedLoop(sys, K),
    r = nonlinear && cl.nonlinear ? simulateNonlinear(cl, cl.nonlinear, x0, v, tEnd) : simulate(cl, x0, v, tEnd);
  r.u = r.u.map((vk, k) => vk.map((x, i) => x - K[i].reduce((s, kij, j) => s + kij * r.x[k][j], 0)));
  return r;
}

/** The largest |u| of each input over a response */
export const maxInput = (r: Response): number[] =>
  r.u.length ? r.u[0].map((_, i) => Math.max(...r.u.map(u => Math.abs(u[i])))) : [];

/** K with eig(A − B K) at the poles by the Sylvester equation A X − X Λ = B G, K = G X⁻¹ (Λ real, block diagonal
 *  with the poles: a, or [a b; −b a] for a ± bj); null when X is singular or a pole is an eigenvalue of A */
function placeSylvester(A: Mat, B: Mat, poles: Complex[], G: Mat): Mat | null {
  const n = rows(A),
    Lam = zeros(n, n);
  let k = 0;
  for (const z of poles) {
    if (z.im < 0) continue;
    if (z.im === 0) Lam[k][k++] = z.re;
    else {
      Lam[k][k] = z.re;
      Lam[k][k + 1] = z.im;
      Lam[k + 1][k] = -z.im;
      Lam[k + 1][k + 1] = z.re;
      k += 2;
    }
  }
  if (k !== n) return null;
  // (I ⊗ A − Λᵀ ⊗ I) vec X = vec(B G), vec by columns
  const M = zeros(n * n, n * n),
    BG = mul(B, G),
    rhs = zeros(n * n, 1);
  for (let c = 0; c < n; c++)
    for (let i = 0; i < n; i++) {
      const r = c * n + i;
      rhs[r][0] = BG[i][c];
      for (let j = 0; j < n; j++) M[r][c * n + j] += A[i][j];
      for (let cc = 0; cc < n; cc++) M[r][cc * n + i] -= Lam[cc][c];
    }
  try {
    const v = solve(M, rhs),
      X = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, c) => v[c * n + i][0])),
      K = mul(G, inv(X));
    // a check: the eigenvalues of A − B K are the poles (X close to singular gives a wrong K)
    const got = eig(sub(A, mul(B, K))),
      ok = poles.every(z => got.some(w => Math.hypot(w.re - z.re, w.im - z.im) <= 1e-6 * (1 + Math.hypot(z.re, z.im))));
    return ok && K.flat().every(Number.isFinite) ? K : null;
  } catch {
    return null;
  }
}

const fro = (M: Mat) => Math.hypot(...M.flat());
const sysAB = (A: Mat, B: Mat): System => ({
  A,
  B,
  C: zeros(1, rows(A)),
  D: zeros(1, B[0].length),
  n: rows(A),
  m: B[0].length,
  p: 1,
  states: [],
  inputs: [],
  outputs: [],
});

/** K (m × n) with eig(A − B K) at the poles for several inputs, the smallest (Frobenius) found among: the inputs
 *  joined by weights g into one (u = g w, K = g k by Ackermann's formula for (A, B g)), the Sylvester equation with
 *  every input at once, and, when none of these works, a feedback F that makes one joined input controllable
 *  (Heymann's lemma). g is the weights of the gain found (empty for the Sylvester equation). (A, B) is taken to be
 *  controllable. */
export function placeMany(A: Mat, B: Mat, poles: Complex[], none: () => InputError): { K: Mat; g: number[] } {
  const n = rows(A),
    m = cols(B);
  // the weights g tried: for two inputs, directions around a half circle; otherwise each input alone, all
  // together and a few fixed mixtures
  const candidates: number[][] =
    m === 1
      ? [[1]]
      : m === 2
        ? Array.from({ length: 90 }, (_, k) => [Math.cos((k * Math.PI) / 90), Math.sin((k * Math.PI) / 90)])
        : [
            ...Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => (i === j ? 1 : 0))),
            new Array<number>(m).fill(1),
            ...Array.from({ length: 30 }, (_, k) => Array.from({ length: m }, (_, j) => Math.cos((k + 1) * (j + 1)))),
          ];
  const try1 = (A0: Mat, g: number[]) => {
    const b = B.map(r => [r.reduce((acc, c, j) => acc + c * g[j], 0)]);
    if (rank(ctrbMatrix(A0, b)) < n) return null;
    return placePoles(sysAB(A0, b), poles)[0];
  };
  let best: { K: Mat; g: number[] } | null = null;
  const keep = (K: Mat, g: number[]) => {
    if (!best || fro(K) < fro(best.K)) best = { K, g };
  };
  // the Sylvester equation with every input at once: K = G X⁻¹ for A X − X Λ = B G
  if (m > 1)
    for (let t = 1; t <= 40; t++) {
      const G = Array.from({ length: m }, (_, i) =>
        Array.from({ length: n }, (_, j) => Math.sin(11 * t + 5 * i + 2 * j + 1)),
      );
      const Kt = placeSylvester(A, B, poles, G);
      if (Kt) keep(Kt, []);
    }
  for (const g of candidates) {
    const k = try1(A, g);
    if (k)
      keep(
        g.map(gi => k.map(kj => gi * kj)),
        g,
      );
  }
  // none: first a feedback F makes (A − B F, B g) controllable for one g (Heymann's lemma), and then K = F + g k
  // (fixed pseudo-random F, a few sizes, for the same result every time)
  for (let t = 1; !best && t <= 20; t++) {
    const size = (1 + rows(A)) * t,
      F = Array.from({ length: m }, (_, i) =>
        Array.from({ length: n }, (_, j) => size * Math.sin(7 * t + 3 * i + j + 1)),
      ),
      A0 = sub(A, mul(B, F));
    for (const g of candidates) {
      const k = try1(A0, g);
      if (k)
        keep(
          F.map((row, i) => row.map((f, j) => f + g[i] * k[j])),
          g,
        );
    }
  }
  if (!best) throw none();
  return best;
}

/** The characteristic polynomial of the loop, as shown: det(sI − A + BK), or with integrators that of the augmented
 *  system (from the poles of the loop) */
export const loopPoly = (sys: Pick<System, 'A' | 'B'>, K: Mat, closedEigs: Complex[], servo: boolean): Poly =>
  cleanPoly(servo ? fromRoots(closedEigs) : charPoly(sub(sys.A, mul(sys.B, K))));
