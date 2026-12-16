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
import {
  ctrbTwo,
  deadbeatTwo,
  eigsTwo,
  expmTwo,
  loopPoles,
  lqrOne,
  observerTwo,
  obsvTwo,
  placeTwo,
  rank2,
  rga11,
  secondOrder,
  servoOne,
  tfTwo,
  withEigenvalues,
} from './124-quiz-formulas.ts';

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
  /** the gains given: of the state feedback and of the observer (the loop with an observer) */
  K?: Mat;
  L?: Mat;
  /** the initial state and the time asked, and the eigenvectors of A (columns of V) (the matrix exponential) */
  x0?: number[];
  t?: number;
  V?: Mat;
  /** the DC gain matrix (the relative gain array) */
  G0?: Mat;
  /** a statement in words with its values (an English key of the dictionary), shown before the data */
  eq?: { t: string; v: Record<string, number | string> };
  /** which of A, B and C the statement shows (all of those given if left out) */
  shown?: ('A' | 'B' | 'C')[];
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
// a coefficient in a statement: none for 1
const coef = (x: number) => (x === 1 ? '' : String(x));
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
// the input and output of the second-order problems: B = (0, 1)ᵀ, C = (1, 0)
const BU = [[0], [1]],
  CX = [[1, 0]];
// a 2 × 2 matrix of small whole numbers with a12 ≠ 0 (pole placement with B = (0, 1)ᵀ, an observer with C = (1, 0))
const withA12 = (r: () => number): Mat => [
  [int(r, -3, 3), nonzero(r, -2, 2)],
  [int(r, -3, 3), int(r, -3, 3)],
];
const QUIZZES: Record<Exclude<QuizKind, 'none'>, QuizDef> = {
  // linearization: ẍ + cẋ + a sin x = bu about x = 0 (hanging) or x = π (upright)
  lin: {
    seed: 1597334677,
    make: r => {
      const a = int(r, 1, 6),
        c = int(r, 1, 3),
        b = pick(r, [1, 2, 4]),
        up = r() < 0.5;
      return {
        A: [
          [0, 1],
          [up ? a : -a, -c],
        ],
        B: [[0], [b]],
        C: CX,
        eq: {
          t: 'ẍ + {c}ẋ + {a} sin x = {b}u, about the equilibrium x = {xb}, ẋ = 0, u = 0, with x₁ = x and x₂ = ẋ.',
          // a coefficient of 1 is not written (sin x, not 1 sin x)
          v: { a: coef(a), c: coef(c), b: coef(b), xb: up ? 'π' : '0' },
        },
        shown: [],
      };
    },
    ask: 'Linearize the system about the equilibrium: find the entries a₂₁ and a₂₂ of A and b₂ of B of ẋ = Ax + Bu.',
    answers: p => [
      { label: 'a₂₁', v: p.A[1][0], abs: 1e-6 },
      { label: 'a₂₂', v: p.A[1][1], abs: 1e-6 },
      { label: 'b₂', v: p.B![1][0], abs: 1e-6 },
    ],
    use: (p, st) => {
      asSystem(st, p.A, p.B!, p.C!);
      st.x0 = '0.1, 0';
    },
    panel: 'sysPanel',
  },
  // the matrix exponential: distinct whole eigenvalues from −3 to −1, the state at t = 0.5 or 1
  expm: {
    seed: 3432918353,
    make: r => {
      const [l1, l2] = twoOf(r, -3, -1),
        { A, V } = withEigenvalues(r, l1, l2);
      return {
        A,
        V,
        x0: pick(r, [
          [1, 0],
          [0, 1],
          [1, 1],
          [2, -1],
        ]),
        t: pick(r, [0.5, 1]),
      };
    },
    ask: 'Find the state x(t) = e^(At)x(0) of ẋ = Ax at the time t (zero input).',
    answers: p => {
      const x = expmTwo(p.V!, eigsTwo(p.A), p.x0!, p.t!);
      return [
        { label: 'x₁(t)', v: x[0], abs: 0.001, rel: 0.01 },
        { label: 'x₂(t)', v: x[1], abs: 0.001, rel: 0.01 },
      ];
    },
    use: (p, st) => {
      asSystem(st, p.A, BU, CX);
      st.x0 = p.x0!.join(', ');
      st.tEnd = 3;
      st.plot = { ...st.plot, x: true };
    },
    panel: 'timePanel',
  },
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
  // the specifications of a second-order system from ζ and ωn (the formulas of the book)
  spec2: {
    seed: 2869860233,
    make: r => {
      const z = pick(r, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7]),
        wn = pick(r, [1, 2, 4, 5]);
      return {
        A: [
          [0, 1],
          [-wn * wn, -2 * z * wn],
        ],
        B: [[0], [wn * wn]],
        C: CX,
        eq: { t: 'G(s) = ωₙ²/(s² + 2ζωₙs + ωₙ²) with ζ = {z} and ωₙ = {wn}.', v: { z, wn } },
        shown: [],
      };
    },
    ask: 'Find the overshoot M_p (%), the peak time t_p and the settling time t_s ≈ 4/(ζωₙ) of the step response by the formulas of the second-order system.',
    answers: p => {
      const s = secondOrder(Number(p.eq!.v.z), Number(p.eq!.v.wn));
      return [
        { label: 'Overshoot M_p (%)', v: 100 * s.Mp, abs: 0.5, rel: 0.01 },
        { label: 'Peak time t_p (s)', v: s.tp, abs: 0.01, rel: 0.01 },
        { label: 'Settling time t_s (s)', v: s.ts, abs: 0.01, rel: 0.01 },
      ];
    },
    use: (p, st) => {
      asSystem(st, p.A, p.B!, p.C!);
      Object.assign(st, { x0: '0, 0', input: 'step', amp: 1 });
      st.tEnd = Math.ceil(1.5 * secondOrder(Number(p.eq!.v.z), Number(p.eq!.v.wn)).ts);
    },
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
  // an integral servo of ẋ = ax + bu, y = x: the poles wanted two distinct whole numbers from −6 to −1
  servo: {
    seed: 1013904223,
    make: r => ({ A: [[int(r, -2, 2)]], B: [[pick(r, [1, 2])]], C: [[1]], poles: twoOf(r, -6, -1) }),
    ask: 'For the integral servo system u = −kx + k_I z, ż = r − y (y = x), find the gains k and k_I that give the closed loop the poles wanted.',
    answers: p => {
      const [k, kI] = servoOne(p.A[0][0], p.B![0][0], p.poles!);
      return [
        { label: 'k', v: k, abs: 0.01, rel: 0.01 },
        { label: 'k_I', v: kI, abs: 0.01, rel: 0.01 },
      ];
    },
    use: (p, st) => {
      asSystem(st, p.A, p.B!, p.C!);
      Object.assign(st, { control: 'integral', gainBy: 'poles', poles: polesText(p.poles!), input: 'step', amp: 1 });
      st.x0 = '0';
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
  // the loop with an observer: A with a₁₂ = 1 (whole gains), the poles of the control and of the observer apart
  sep: {
    seed: 2971215073,
    make: r => {
      const A = [
          [int(r, -3, 3), 1],
          [int(r, -3, 3), int(r, -3, 3)],
        ],
        kp = twoOf(r, -4, -1),
        lp = twoOf(r, -9, -5);
      return { A, B: BU, C: CX, K: [placeTwo(A, kp)], L: observerTwo(A, lp).map(x => [x]) };
    },
    ask: 'The state feedback u = −Kx̂ uses the estimate x̂ of the full-order observer with the gain L. Find the poles of the whole closed loop.',
    answers: p => [
      {
        label: 'Poles (separated by commas)',
        v: loopPoles(
          p.A,
          p.K![0],
          p.L!.map(r => r[0]),
        ),
        abs: 0.01,
      },
    ],
    use: (p, st) => {
      asSystem(st, p.A, p.B!, p.C!);
      Object.assign(st, {
        control: 'statefb',
        gainBy: 'gain',
        K: text(p.K!),
        // the observer by its poles (one output: they give the same L)
        observer: 'full',
        obsPoles: polesText(
          loopPoles(
            p.A,
            p.K![0],
            p.L!.map(r => r[0]),
          )
            .slice(2)
            .map(x => Number(x.toFixed(9))),
        ),
        xhat0: '0, 0',
      });
    },
    panel: 'eigPanel',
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
  // the stability of a sampled system: whole eigenvalues of A from −3 to 2, z = e^{λT}
  dstab: {
    seed: 4027569919,
    make: r => {
      const [l1, l2] = twoOf(r, -3, 2);
      return { A: withEigenvalues(r, l1, l2).A, T: pick(r, [0.1, 0.2, 0.5]) };
    },
    ask: 'With the sampling period T, find the eigenvalues of A_d = e^(AT) and whether the discrete-time system x[k+1] = A_d x[k] is asymptotically stable.',
    answers: p => {
      const zs = eigsTwo(p.A).map(l => Math.exp(l * p.T!));
      return [
        { label: 'Eigenvalues of A_d (separated by commas)', v: zs, abs: 0.001, rel: 0.01 },
        { label: 'Stable? (1: yes, 0: no)', v: zs.every(z => Math.abs(z) < 1 - 1e-9) ? 1 : 0, abs: 0 },
      ];
    },
    use: (p, st) => {
      asSystem(st, p.A, BU, CX);
      st.sample = { ...st.sample, on: true, T: p.T! };
    },
    panel: 'dtPanel',
  },
  // deadbeat control of the double integrator ẋ₁ = x₂, ẋ₂ = bu
  deadbeat: {
    seed: 1640531527,
    make: r => ({
      A: [
        [0, 1],
        [0, 0],
      ],
      B: [[0], [pick(r, [1, 2, 4])]],
      T: pick(r, [0.1, 0.2, 0.5, 1]),
    }),
    ask: 'Sampled with a zero-order hold and the period T, find the gain K = (k₁ k₂) of u[k] = −Kx[k] that puts both poles of A_d − B_dK at 0 (deadbeat control).',
    answers: p => {
      const [k1, k2] = deadbeatTwo(p.B![1][0], p.T!);
      return [
        { label: 'k₁', v: k1, abs: 0.01, rel: 0.01 },
        { label: 'k₂', v: k2, abs: 0.01, rel: 0.01 },
      ];
    },
    use: (p, st) => {
      asSystem(st, p.A, p.B!, CX);
      st.sample = { ...st.sample, on: true, T: p.T!, design: 'discrete' };
      Object.assign(st, { control: 'statefb', gainBy: 'poles', poles: '0, 0' });
      st.tEnd = 8 * p.T!;
    },
    panel: 'fbPanel',
  },
  // the relative gain array of a DC gain matrix of whole numbers (λ₁₁ not close to 1/2)
  rga: {
    seed: 3735928559,
    make: r => {
      for (;;) {
        const G0 = [
            [int(r, 1, 4), nonzero(r, -2, 3)],
            [nonzero(r, -2, 3), int(r, 1, 4)],
          ],
          det = G0[0][0] * G0[1][1] - G0[0][1] * G0[1][0];
        if (det !== 0 && Math.abs(rga11(G0) - 0.5) > 0.05)
          return {
            A: [
              [-1, 0],
              [0, -1],
            ],
            B: G0,
            C: [
              [1, 0],
              [0, 1],
            ],
            G0,
            shown: [],
          };
      }
    },
    ask: 'Find the elements λ₁₁ and λ₁₂ of the relative gain array Λ of the DC gain matrix G(0), and the pairing with less interaction (1: u₁ to y₁ and u₂ to y₂; 2: u₁ to y₂ and u₂ to y₁).',
    answers: p => {
      const l11 = rga11(p.G0!);
      return [
        { label: 'λ₁₁', v: l11, abs: 0.001, rel: 0.01 },
        { label: 'λ₁₂', v: 1 - l11, abs: 0.001, rel: 0.01 },
        { label: 'Pairing (1 or 2)', v: l11 > 0.5 ? 1 : 2, abs: 0 },
      ];
    },
    use: (p, st) => asSystem(st, p.A, p.B!, p.C!),
    panel: 'tfPanel',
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
