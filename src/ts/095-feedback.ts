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
  solve,
  sub,
  transpose,
} from './030-matrix.ts';
import { evalExpr, InputError, parseMatrix } from './040-parser.ts';
import { fromRoots } from './055-poly.ts';
import type { Settings, System } from './060-state.ts';
import { type Input, type Response, simulate, simulateNonlinear } from './070-response.ts';
import { fmt } from './080-scenario.ts';
import { ctrbMatrix, modes, rank } from './090-analysis.ts';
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

/** The gain K (1 × n) that puts the eigenvalues of A − B K at the poles, for a system of one input (Ackermann's
 *  formula), or an InputError (several inputs, a wrong number of poles, a system that is not controllable) */
export function placePoles(sys: System, poles: Complex[]): Mat {
  const { A, B, n } = sys;
  if (cols(B) !== 1) throw new InputError('Pole placement for several inputs comes in a later version: enter K');
  if (poles.length !== n) throw new InputError('Write {n} poles (the number of states)', { n });
  const U = ctrbMatrix(A, B);
  if (rank(U) < n) {
    const fixed = modes(sys, eig(A))
      .filter(o => !o.controllable)
      .map(o => (Math.abs(o.lam.im) < 1e-12 ? fmt(o.lam.re) : `${fmt(o.lam.re)}±${fmt(Math.abs(o.lam.im))}j`));
    throw new InputError('The system is not controllable: no K moves the eigenvalues {list}', {
      list: fixed.join(', '),
    });
  }
  // the last row of U_c⁻¹, from U_cᵀ w = e_n
  const e = new Array<number>(n).fill(0);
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
export interface Feedback {
  K: Mat | null;
  poles: Complex[] | null;
  /** the optimal regulator, when K comes from the weights */
  lqr: Lqr | null;
  errors: GainErrors;
}
export type GainErrors = { poles?: InputError; K?: InputError; Q?: InputError; R?: InputError };
const asError = (e: unknown) => (e instanceof InputError ? e : new InputError(String(e)));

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
  if (st.control !== 'statefb') return null;
  const fb: Feedback = { K: null, poles: null, lqr: null, errors: {} };
  if (st.gainBy === 'lqr') {
    const l = lqrOfSettings(sys, st);
    return { ...fb, K: l.lqr?.K ?? null, lqr: l.lqr, errors: l.errors };
  }
  if (st.gainBy === 'poles') {
    try {
      fb.poles = parsePoles(st.poles);
      fb.K = placePoles(sys, fb.poles);
    } catch (e) {
      fb.errors.poles = e instanceof InputError ? e : new InputError(String(e));
    }
    return fb;
  }
  try {
    const K = parseMatrix(st.K);
    if (rows(K) !== sys.m || cols(K) !== sys.n)
      throw new InputError('K must be {m} × {n} (inputs × states)', { m: sys.m, n: sys.n });
    fb.K = K;
  } catch (e) {
    fb.errors.K = e instanceof InputError ? e : new InputError(String(e));
  }
  return fb;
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
