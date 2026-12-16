// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Self-check exercises: the problems, their answers, the checking and the system to try =================
   Each kind (056-quiz-kinds.ts) makes its problem from its number (the same number, the same problem: small whole
   numbers chosen so that the problem is solved by hand), gives the true answers with how close an entry must be, and
   the settings that put the problem in the simulator to check it there (the matrices as the user's own system, with
   the control, the observer or the sampling of the problem, and the panel that shows the answer). The steps of the
   solution: 126-quiz-steps.ts. A new kind is an entry of QUIZZES and of QUIZ_NAMES (tests/quiz.test.ts checks). */
import type { Mat } from './030-matrix.ts';
import { matrixText } from './040-parser.ts';
import type { QuizKind } from './056-quiz-kinds.ts';
import type { PanelId } from './057-panels.ts';
import { uniformOf } from './058-signals.ts';
import { defaultSettings, type Settings } from './060-state.ts';

/** The data of a problem: the matrices of its statement, and the poles, weights or sampling period it gives */
export interface QuizProblem {
  A: Mat;
  B?: Mat;
  C?: Mat;
  /** the poles wanted (pole placement, observer) */
  poles?: number[];
  /** LQR: the weights q, r of J = ∫(q x² + r u²) dt */
  q?: number;
  r?: number;
  /** the sampling period (s) */
  T?: number;
}
/** One answer: the label of its entry (an English key of the dictionary), its true value (a list: entered in any
 *  order, separated by commas) and how close an entry must be (abs: in its own unit, rel: relative) */
export interface QuizAnswer {
  label: string;
  v: number | number[];
  abs?: number;
  rel?: number;
}
/** A kind of exercise: its seed, its problem from random numbers, what is asked (an English key of the dictionary),
 *  its answers, and the settings and the panel that show the problem and its answer in the simulator */
interface QuizDef {
  seed: number;
  make(r: () => number): QuizProblem;
  ask: string;
  answers(p: QuizProblem): QuizAnswer[];
  use(p: QuizProblem, st: Settings): void;
  panel: PanelId;
}

// a whole number from lo to hi, at random
const int = (r: () => number, lo: number, hi: number) => lo + Math.floor((hi - lo + 1) * r());
// one of a list, at random
const pick = <V>(r: () => number, xs: readonly V[]): V => xs[Math.min(xs.length - 1, Math.floor(xs.length * r()))];
// a whole number from lo to hi but 0
const nonzero = (r: () => number, lo: number, hi: number) => {
  const v = int(r, lo, hi - 1);
  return v >= 0 ? v + 1 : v;
};
// two distinct whole numbers from lo to hi, the smaller first
function twoOf(r: () => number, lo: number, hi: number): [number, number] {
  const a = int(r, lo, hi);
  let b = int(r, lo, hi - 1);
  if (b >= a) b++;
  return a < b ? [a, b] : [b, a];
}
/** A 2 × 2 matrix of whole numbers with the eigenvalues l1, l2, and its eigenvectors (the columns of V, whole
 *  numbers, det V = 1): A = V diag(l1, l2) V⁻¹ */
export function withEigenvalues(r: () => number, l1: number, l2: number): { A: Mat; V: Mat } {
  const a = int(r, -2, 2),
    c = int(r, -1, 1),
    V = [
      [1, a],
      [c, 1 + a * c],
    ],
    W = [
      [1 + a * c, -a],
      [-c, 1],
    ];
  const A = [0, 1].map(i => [0, 1].map(j => V[i][0] * l1 * W[0][j] + V[i][1] * l2 * W[1][j]));
  return { A, V };
}
// a matrix as the text of a setting, its numbers exact to 12 digits
const text = (M: Mat) => matrixText(M, x => String(Number(x.toPrecision(12)) + 0));
// the poles as the text of a setting
const polesText = (ps: number[]) => ps.join(', ');
// a system of the problem as the user's own system, starting from x(0) = (1, 0) or 1 with no input
function asSystem(st: Settings, A: Mat, B: Mat, C: Mat) {
  Object.assign(st, { model: 'custom', A: text(A), B: text(B), C: text(C), D: text(C.map(() => B[0].map(() => 0))) });
  st.x0 = A.length === 2 ? '1, 0' : '1';
  st.input = 'none';
}
// the gains of pole placement for A, B = (0, 1)ᵀ (or of an observer for Aᵀ, C = (1, 0) by duality), with the
// characteristic polynomial s² + d1 s + d0 of the poles wanted
const BU = [[0], [1]],
  CX = [[1, 0]];
const charOf = (ps: number[]) => ({ d1: -(ps[0] + ps[1]), d0: ps[0] * ps[1] });
/** The gain K = (k1, k2) that places the poles of A − BK with B = (0, 1)ᵀ (a12 ≠ 0) */
export function placeTwo(A: Mat, ps: number[]): [number, number] {
  const { d1, d0 } = charOf(ps),
    k2 = A[0][0] + A[1][1] + d1,
    k1 = A[1][0] + (d0 - A[0][0] * (A[1][1] - k2)) / A[0][1];
  return [k1, k2];
}
/** The gain L = (l1, l2)ᵀ that places the poles of A − LC with C = (1, 0) (a12 ≠ 0) */
export function observerTwo(A: Mat, ps: number[]): [number, number] {
  const { d1, d0 } = charOf(ps),
    l1 = A[0][0] + A[1][1] + d1,
    l2 = A[1][0] + (d0 - (A[0][0] - l1) * A[1][1]) / A[0][1];
  return [l1, l2];
}
/** The LQR of ẋ = ax + bu with J = ∫(q x² + r u²) dt: the solution P of the Riccati equation, the gain K, the pole */
export function lqrOne(a: number, b: number, q: number, r: number) {
  const root = Math.sqrt(a * a + (b * b * q) / r),
    P = (r * (a + root)) / (b * b);
  return { P, K: (b * P) / r, pole: -root };
}
// a 2 × 2 matrix of small whole numbers with a12 ≠ 0 (pole placement with B = (0, 1)ᵀ, an observer with C = (1, 0))
const withA12 = (r: () => number): Mat => [
  [int(r, -3, 3), nonzero(r, -2, 2)],
  [int(r, -3, 3), int(r, -3, 3)],
];
// the transfer function of ẋ = Ax + Bu, y = Cx (2 × 2): (b1 s + b0)/(s² + a1 s + a0)
export function tfTwo(A: Mat, B: Mat, C: Mat) {
  const c = C[0],
    b = [B[0][0], B[1][0]],
    adj0 = [
      [-A[1][1], A[0][1]],
      [A[1][0], -A[0][0]],
    ];
  return {
    b1: c[0] * b[0] + c[1] * b[1],
    b0: c[0] * (adj0[0][0] * b[0] + adj0[0][1] * b[1]) + c[1] * (adj0[1][0] * b[0] + adj0[1][1] * b[1]),
    a1: -(A[0][0] + A[1][1]),
    a0: A[0][0] * A[1][1] - A[0][1] * A[1][0],
  };
}
// the rank of a 2 × 2 matrix
const rank2 = (M: Mat) =>
  Math.abs(M[0][0] * M[1][1] - M[0][1] * M[1][0]) > 1e-9 ? 2 : M.flat().some(x => Math.abs(x) > 1e-9) ? 1 : 0;
/** The controllability and observability matrices of a 2 × 2 system: [B AB] and [C; CA] */
export const ctrbTwo = (A: Mat, B: Mat): Mat => [
  [B[0][0], A[0][0] * B[0][0] + A[0][1] * B[1][0]],
  [B[1][0], A[1][0] * B[0][0] + A[1][1] * B[1][0]],
];
export const obsvTwo = (A: Mat, C: Mat): Mat => [
  [C[0][0], C[0][1]],
  [C[0][0] * A[0][0] + C[0][1] * A[1][0], C[0][0] * A[0][1] + C[0][1] * A[1][1]],
];

const QUIZZES: Record<Exclude<QuizKind, 'none'>, QuizDef> = {
  // eigenvalues: whole numbers from −6 to 3, distinct
  eig: {
    seed: 2654435761,
    make: r => {
      const [l1, l2] = twoOf(r, -6, 3);
      return { A: withEigenvalues(r, l1, l2).A };
    },
    ask: 'Find the eigenvalues of A, and whether the system ẋ = Ax is asymptotically stable.',
    answers: p => {
      const tr = p.A[0][0] + p.A[1][1],
        det = p.A[0][0] * p.A[1][1] - p.A[0][1] * p.A[1][0],
        d = Math.sqrt(Math.max(0, tr * tr - 4 * det)),
        ls = [(tr - d) / 2, (tr + d) / 2];
      return [
        { label: 'Eigenvalues λ (separated by commas)', v: ls, abs: 0.01 },
        { label: 'Stable? (1: yes, 0: no)', v: ls.every(l => l < 0) ? 1 : 0, abs: 0 },
      ];
    },
    use: (p, st) => asSystem(st, p.A, BU, CX),
    panel: 'eigPanel',
  },
  // a transfer function of a second-order system: A, B, C of small whole numbers, CB ≠ 0
  tf: {
    seed: 2246822519,
    make: r => {
      const A = [
          [int(r, -3, 2), int(r, -2, 2)],
          [int(r, -3, 2), int(r, -3, 2)],
        ],
        B = pick(r, [
          [[0], [1]],
          [[1], [0]],
          [[1], [1]],
          [[1], [2]],
        ]),
        C = pick(r, [[[1, 0]], [[0, 1]], [[1, 1]], [[2, 1]]]);
      return { A, B, C };
    },
    ask: 'Find the transfer function G(s) = C(sI − A)⁻¹B = (b₁s + b₀)/(s² + a₁s + a₀) of the system.',
    answers: p => {
      const g = tfTwo(p.A, p.B!, p.C!);
      return [
        { label: 'b₁', v: g.b1, abs: 1e-6 },
        { label: 'b₀', v: g.b0, abs: 1e-6 },
        { label: 'a₁', v: g.a1, abs: 1e-6 },
        { label: 'a₀', v: g.a0, abs: 1e-6 },
      ];
    },
    use: (p, st) => asSystem(st, p.A, p.B!, p.C!),
    panel: 'tfPanel',
  },
  // controllability and observability: B or C along an eigenvector (or a left one) in one problem of three each
  co: {
    seed: 3266489917,
    make: r => {
      const [l1, l2] = twoOf(r, -4, 2),
        { A, V } = withEigenvalues(r, l1, l2),
        // the left eigenvectors: the rows of V⁻¹
        W = [
          [V[1][1], -V[0][1]],
          [-V[1][0], V[0][0]],
        ],
        k = pick(r, [1, 2]),
        B =
          r() < 1 / 3
            ? [[k * V[0][0]], [k * V[1][0]]]
            : pick(r, [
                [[0], [1]],
                [[1], [0]],
                [[1], [1]],
              ]),
        C = r() < 1 / 3 ? [[W[1][0], W[1][1]]] : pick(r, [[[1, 0]], [[0, 1]], [[1, 1]]]);
      return { A, B, C };
    },
    ask: 'Find the ranks of the controllability matrix [B AB] and of the observability matrix [C; CA].',
    answers: p => [
      { label: 'rank [B AB]', v: rank2(ctrbTwo(p.A, p.B!)), abs: 0 },
      { label: 'rank [C; CA]', v: rank2(obsvTwo(p.A, p.C!)), abs: 0 },
    ],
    use: (p, st) => asSystem(st, p.A, p.B!, p.C!),
    panel: 'coPanel',
  },
  // pole placement: B = (0, 1)ᵀ, the poles wanted two distinct whole numbers from −6 to −1
  place: {
    seed: 668265263,
    make: r => ({ A: withA12(r), B: BU, poles: twoOf(r, -6, -1) }),
    ask: 'Find the gain K = (k₁ k₂) of the state feedback u = −Kx that gives A − BK the poles wanted.',
    answers: p => {
      const [k1, k2] = placeTwo(p.A, p.poles!);
      return [
        { label: 'k₁', v: k1, abs: 0.01, rel: 0.01 },
        { label: 'k₂', v: k2, abs: 0.01, rel: 0.01 },
      ];
    },
    use: (p, st) => {
      asSystem(st, p.A, BU, CX);
      Object.assign(st, { control: 'statefb', gainBy: 'poles', poles: polesText(p.poles!) });
    },
    panel: 'fbPanel',
  },
  // an observer: C = (1, 0), the poles wanted two distinct whole numbers from −8 to −2
  observer: {
    seed: 374761393,
    make: r => ({ A: withA12(r), C: CX, poles: twoOf(r, -8, -2) }),
    ask: 'Find the gain L = (l₁, l₂)ᵀ of the full-order observer that gives A − LC the poles wanted.',
    answers: p => {
      const [l1, l2] = observerTwo(p.A, p.poles!);
      return [
        { label: 'l₁', v: l1, abs: 0.01, rel: 0.01 },
        { label: 'l₂', v: l2, abs: 0.01, rel: 0.01 },
      ];
    },
    use: (p, st) => {
      asSystem(st, p.A, BU, CX);
      Object.assign(st, { observer: 'full', obsPoles: polesText(p.poles!), xhat0: '0, 0' });
    },
    panel: 'obsPanel',
  },
  // LQR of ẋ = ax + bu
  lqr: {
    seed: 2246822507,
    make: r => ({
      A: [[int(r, -2, 2)]],
      B: [[pick(r, [1, 2])]],
      q: pick(r, [1, 3, 4, 8, 15]),
      r: pick(r, [1, 0.5, 2]),
    }),
    ask: 'Find the solution P > 0 of the Riccati equation, the gain K of u = −Kx and the pole of the closed loop that minimize J = ∫(q x² + r u²) dt.',
    answers: p => {
      const s = lqrOne(p.A[0][0], p.B![0][0], p.q!, p.r!);
      return [
        { label: 'P', v: s.P, abs: 0.01, rel: 0.01 },
        { label: 'K', v: s.K, abs: 0.01, rel: 0.01 },
        { label: 'The pole of the closed loop', v: s.pole, abs: 0.01, rel: 0.01 },
      ];
    },
    use: (p, st) => {
      asSystem(st, p.A, p.B!, [[1]]);
      Object.assign(st, { control: 'statefb', gainBy: 'lqr', Q: String(p.q), R: String(p.r) });
    },
    panel: 'fbPanel',
  },
  // discretization of ẋ = ax + bu with a zero-order hold
  c2d: {
    seed: 3266489909,
    make: r => ({ A: [[pick(r, [-0.5, -1, -2, -4])]], B: [[pick(r, [1, 2])]], T: pick(r, [0.1, 0.2, 0.5]) }),
    ask: 'Find a_d and b_d of the discrete-time model x[k+1] = a_d x[k] + b_d u[k] with a zero-order hold and the sampling period T.',
    answers: p => {
      const a = p.A[0][0],
        b = p.B![0][0],
        ad = Math.exp(a * p.T!);
      return [
        { label: 'a_d', v: ad, abs: 0.001, rel: 0.01 },
        { label: 'b_d', v: ((ad - 1) / a) * b, abs: 0.001, rel: 0.01 },
      ];
    },
    use: (p, st) => {
      asSystem(st, p.A, p.B!, [[1]]);
      st.sample = { ...st.sample, on: true, T: p.T! };
    },
    panel: 'dtPanel',
  },
};

/** The problem of exercise n of a kind (the same number always gives the same problem) */
export function quizProblem(kind: Exclude<QuizKind, 'none'>, n: number): QuizProblem {
  return QUIZZES[kind].make(uniformOf(Math.floor(Math.abs(n)) * QUIZZES[kind].seed + 7));
}
/** What is asked in a kind of exercise (an English key of the dictionary) */
export const quizAsk = (kind: Exclude<QuizKind, 'none'>) => QUIZZES[kind].ask;
/** The true answers of a problem */
export const quizAnswers = (kind: Exclude<QuizKind, 'none'>, p: QuizProblem) => QUIZZES[kind].answers(p);
/** The settings that put the problem in the simulator (the other settings at their defaults; the panels, the section
 *  of the settings and the exercise kept), and the panel that shows its answer */
export function quizSettings(
  kind: Exclude<QuizKind, 'none'>,
  n: number,
  st: Settings,
): { st: Settings; panel: PanelId } {
  const next = defaultSettings();
  QUIZZES[kind].use(quizProblem(kind, n), next);
  Object.assign(next, { panels: st.panels, card: st.card, quiz: { ...st.quiz }, task: { kind: 'none', n: st.task.n } });
  return { st: next, panel: QUIZZES[kind].panel };
}
// an entry close to the true value
const close = (e: number, v: number, a: QuizAnswer) =>
  Math.abs(e - v) <= Math.max(a.abs ?? 0, (a.rel ?? 0) * Math.abs(v)) + 1e-12;
/** Whether an entry is right: one number, or a list in any order */
export function quizOk(a: QuizAnswer, entry: number[]): boolean {
  if (!Array.isArray(a.v)) return entry.length === 1 && close(entry[0], a.v, a);
  const want = [...a.v].sort((x, y) => x - y),
    got = [...entry].sort((x, y) => x - y);
  return want.length === got.length && want.every((v, i) => close(got[i], v, a));
}
/** An entry as numbers: empty → none; several separated by commas or spaces (null: not numbers) */
export function parseEntry(s: string): number[] | null {
  const t = s.trim();
  if (!t) return [];
  const v = t
    .split(/[,，、\s]+/)
    .filter(Boolean)
    .map(x => Number(x.replace(/[−–]/g, '-')));
  return v.every(x => Number.isFinite(x)) ? v : null;
}
