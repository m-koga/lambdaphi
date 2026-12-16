// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Self-check exercises: the steps of the solution, with the numbers of the problem =================
   Each step is a sentence (an English key of the dictionary, with its values) and, if any, matrices to show under it.
   The page shows them one at a time (431-quiz-view.ts). */
import type { Mat } from './030-matrix.ts';
import { fmt } from './045-format.ts';
import type { QuizKind } from './056-quiz-kinds.ts';
import {
  ctrbTwo,
  deadbeatTwo,
  eigsTwo,
  expmTwo,
  lqrOne,
  observerTwo,
  obsvTwo,
  placeTwo,
  rga11,
  secondOrder,
  servoOne,
  tfTwo,
} from './124-quiz-formulas.ts';
import { type QuizProblem, quizAnswers } from './125-quiz.ts';

/** One step: a sentence (an English key, with its values) and the matrices shown under it (name: as HTML, tex: its
 *  TeX when it is not one letter) */
interface QuizStep {
  t: string;
  v?: Record<string, string>;
  mats?: { name: string; M: Mat; tex?: string }[];
}

// a number in a formula: −2 written with the minus sign
const n = (x: number) => fmt(x).replace('-', '−');
// a number inside a formula: a negative one in parentheses
const pn = (x: number) => (x < 0 ? `(${n(x)})` : n(x));
// a term "+ 3s" or "− 2" of a polynomial (none for 0)
const term = (c: number, s: string) => (Math.abs(c) < 1e-12 ? '' : ` ${c < 0 ? '−' : '+'} ${fmt(Math.abs(c))}${s}`);
// s² + a1 s + a0, and b1 s + b0
const quad = (a1: number, a0: number) => `s²${term(a1, 's')}${term(a0, '')}`;
const lin = (b1: number, b0: number) =>
  Math.abs(b1) < 1e-12 ? n(b0) : `${b1 === 1 ? '' : b1 === -1 ? '−' : n(b1)}s${term(b0, '')}`;
// the 2 × 2 determinant
const det2 = (M: Mat) => M[0][0] * M[1][1] - M[0][1] * M[1][0];
const rankOf = (M: Mat) => (Math.abs(det2(M)) > 1e-9 ? 2 : M.flat().some(x => Math.abs(x) > 1e-9) ? 1 : 0);

function eigSteps(p: QuizProblem): QuizStep[] {
  const A = p.A,
    tr = A[0][0] + A[1][1],
    ls = quizAnswers('eig', p)[0].v as number[];
  return [
    { t: 'The eigenvalues are the roots of the characteristic equation det(sI − A) = s² − (tr A)s + det A = 0.' },
    { t: 'tr A = {tr}, det A = {det}: {poly} = 0.', v: { tr: n(tr), det: n(det2(A)), poly: quad(-tr, det2(A)) } },
    { t: 'Its roots: λ = {ls}.', v: { ls: ls.map(n).join(', ') } },
    ls.every(l => l < 0)
      ? { t: 'Every eigenvalue has a negative real part: the system is asymptotically stable.' }
      : { t: 'An eigenvalue has a real part of zero or more: the system is not asymptotically stable.' },
  ];
}
function tfSteps(p: QuizProblem): QuizStep[] {
  const { A, B, C } = p as Required<QuizProblem>,
    g = tfTwo(A, B, C),
    M = [
      [-A[1][1], A[0][1]],
      [A[1][0], -A[0][0]],
    ];
  return [
    {
      t: 'The denominator: det(sI − A) = s² − (tr A)s + det A = {den}, so a₁ = {a1} and a₀ = {a0}.',
      v: { den: quad(g.a1, g.a0), a1: n(g.a1), a0: n(g.a0) },
    },
    { t: 'The adjugate of the 2 × 2 matrix sI − A: adj(sI − A) = sI + M, with M below.', mats: [{ name: 'M', M }] },
    {
      t: 'The numerator: C adj(sI − A) B = (CB)s + CMB, so b₁ = CB = {b1} and b₀ = CMB = {b0}.',
      v: { b1: n(g.b1), b0: n(g.b0) },
    },
    { t: 'G(s) = ({num})/({den}).', v: { num: lin(g.b1, g.b0), den: quad(g.a1, g.a0) } },
  ];
}
function coSteps(p: QuizProblem): QuizStep[] {
  const { A, B, C } = p as Required<QuizProblem>,
    Uc = ctrbTwo(A, B),
    Uo = obsvTwo(A, C);
  return [
    {
      t: 'The controllability matrix [B AB]: its determinant is {det}, so its rank is {rank}.',
      v: { det: n(det2(Uc)), rank: String(rankOf(Uc)) },
      mats: [{ name: '[B AB]', M: Uc }],
    },
    {
      t: 'The observability matrix [C; CA]: its determinant is {det}, so its rank is {rank}.',
      v: { det: n(det2(Uo)), rank: String(rankOf(Uo)) },
      mats: [{ name: '[C; CA]', M: Uo }],
    },
    rankOf(Uc) === 2
      ? { t: 'The rank of [B AB] is 2 (= n): the system is controllable.' }
      : { t: 'The rank of [B AB] is below 2 (= n): the system is not controllable.' },
    rankOf(Uo) === 2
      ? { t: 'The rank of [C; CA] is 2 (= n): the system is observable.' }
      : { t: 'The rank of [C; CA] is below 2 (= n): the system is not observable.' },
  ];
}
// the steps of pole placement (and, by the same comparison of coefficients, of the observer)
function placeSteps(p: QuizProblem, observer: boolean): QuizStep[] {
  const A = p.A,
    [p1, p2] = p.poles!,
    d1 = -(p1 + p2),
    d0 = p1 * p2,
    [g1, g2] = observer ? observerTwo(A, p.poles!) : placeTwo(A, p.poles!),
    v = { a11: pn(A[0][0]), a12: pn(A[0][1]), a21: pn(A[1][0]), a22: pn(A[1][1]) };
  return [
    observer
      ? { t: 'With C = (1 0), only the first column changes: A − LC = [a₁₁ − l₁, a₁₂; a₂₁ − l₂, a₂₂].' }
      : { t: 'With B = (0 1)ᵀ, only the second row changes: A − BK = [a₁₁, a₁₂; a₂₁ − k₁, a₂₂ − k₂].' },
    observer
      ? {
          t: 'det(sI − A + LC) = s² − ({a11} − l₁ + {a22})s + ({a11} − l₁)·{a22} − {a12}·({a21} − l₂).',
          v,
        }
      : {
          t: 'det(sI − A + BK) = s² − ({a11} + {a22} − k₂)s + {a11}·({a22} − k₂) − {a12}·({a21} − k₁).',
          v,
        },
    {
      t: 'The poles wanted {p1}, {p2} give (s − p₁)(s − p₂) = {poly}.',
      v: { p1: n(p1), p2: n(p2), poly: quad(d1, d0) },
    },
    observer
      ? { t: 'Comparing the coefficients of s, then the constants: l₁ = {g1}, l₂ = {g2}.', v: { g1: n(g1), g2: n(g2) } }
      : {
          t: 'Comparing the coefficients of s, then the constants: k₂ = {g2}, k₁ = {g1}.',
          v: { g1: n(g1), g2: n(g2) },
        },
  ];
}
function lqrSteps(p: QuizProblem): QuizStep[] {
  const a = p.A[0][0],
    b = p.B![0][0],
    { q, r } = p as Required<QuizProblem>,
    s = lqrOne(a, b, q, r);
  return [
    {
      t: 'The Riccati equation of ẋ = ax + bu: 2aP − (b²/r)P² + q = 0, here {eq} = 0.',
      v: { eq: `−${fmt((b * b) / r)}P²${term(2 * a, 'P')}${term(q, '')}` },
    },
    {
      t: 'Its positive root: P = r(a + √(a² + b²q/r))/b² = {P}.',
      v: { P: n(s.P) },
    },
    { t: 'The gain: K = bP/r = {K}.', v: { K: n(s.K) } },
    { t: 'The pole of the closed loop: a − bK = −√(a² + b²q/r) = {pole}.', v: { pole: n(s.pole) } },
  ];
}
function c2dSteps(p: QuizProblem): QuizStep[] {
  const a = p.A[0][0],
    b = p.B![0][0],
    T = p.T!,
    [ad, bd] = quizAnswers('c2d', p).map(x => x.v as number);
  return [
    { t: 'a_d = e^(aT) = e^({aT}) = {ad}.', v: { aT: n(a * T), ad: n(ad) } },
    {
      t: 'b_d = (∫₀ᵀ e^(aτ) dτ)·b = (e^(aT) − 1)/a·b = ({ad} − 1)/({a})·{b} = {bd}.',
      v: { ad: n(ad), a: n(a), b: pn(b), bd: n(bd) },
    },
  ];
}

function linSteps(p: QuizProblem): QuizStep[] {
  const { a, c, b, xb } = p.eq!.v,
    a21 = p.A[1][0];
  return [
    {
      t: 'With x₁ = x and x₂ = ẋ: ẋ₁ = x₂, ẋ₂ = −{a} sin x₁ − {c}x₂ + {b}u.',
      v: { a: String(a), c: String(c), b: String(b) },
    },
    {
      t: 'The derivative of −{a} sin x₁ by x₁ at x₁ = {xb} is −{a} cos {xb} = {a21}; the other terms are linear already.',
      v: { a: String(a), xb: String(xb), a21: n(a21) },
    },
    {
      t: 'So A and B are as below: a₂₁ = {a21}, a₂₂ = {a22}, b₂ = {b2}.',
      v: { a21: n(a21), a22: n(p.A[1][1]), b2: n(p.B![1][0]) },
      mats: [
        { name: 'A', M: p.A },
        { name: 'B', M: p.B! },
      ],
    },
    a21 < 0
      ? { t: 'About x = 0 (hanging down) both eigenvalues of A have negative real parts: the equilibrium is stable.' }
      : {
          t: 'About x = π (upright) det A = {det} < 0, so A has a positive eigenvalue: the equilibrium is unstable.',
          v: { det: n(det2(p.A)) },
        },
  ];
}
function expmSteps(p: QuizProblem): QuizStep[] {
  const V = p.V!,
    W = [
      [V[1][1], -V[0][1]],
      [-V[1][0], V[0][0]],
    ],
    ls = eigsTwo(p.A),
    t = p.t!,
    x0 = p.x0!,
    cs = W.map(r => r[0] * x0[0] + r[1] * x0[1]),
    es = ls.map(l => Math.exp(l * t)),
    x = expmTwo(V, ls, x0, t);
  return [
    {
      t: 'The eigenvalues of A are λ₁ = {l1}, λ₂ = {l2}; their eigenvectors v₁, v₂ are the columns of V, with V⁻¹ below.',
      v: { l1: n(ls[0]), l2: n(ls[1]) },
      mats: [
        { name: 'V', M: V },
        { name: 'V⁻¹', M: W, tex: 'V^{-1}' },
      ],
    },
    {
      t: 'e^(At) = V diag(e^(λ₁t), e^(λ₂t)) V⁻¹, and x(0) = c₁v₁ + c₂v₂ with (c₁, c₂) = V⁻¹x(0) = ({c1}, {c2}).',
      v: { c1: n(cs[0]), c2: n(cs[1]) },
    },
    { t: 'At t = {t}: e^(λ₁t) = {e1}, e^(λ₂t) = {e2}.', v: { t: n(t), e1: n(es[0]), e2: n(es[1]) } },
    { t: 'x(t) = c₁e^(λ₁t)v₁ + c₂e^(λ₂t)v₂ = ({x1}, {x2}).', v: { x1: n(x[0]), x2: n(x[1]) } },
  ];
}
function spec2Steps(p: QuizProblem): QuizStep[] {
  const z = Number(p.eq!.v.z),
    wn = Number(p.eq!.v.wn),
    s = secondOrder(z, wn);
  return [
    { t: 'ω_d = ωₙ√(1 − ζ²) = {wd}.', v: { wd: n(s.wd) } },
    { t: 'M_p = e^(−πζ/√(1 − ζ²)) = {mp}, that is {mpp} %.', v: { mp: n(s.Mp), mpp: n(100 * s.Mp) } },
    { t: 't_p = π/ω_d = {tp} s.', v: { tp: n(s.tp) } },
    { t: 't_s ≈ 4/(ζωₙ) = {ts} s (a guide: the simulator measures the settling time itself).', v: { ts: n(s.ts) } },
  ];
}
function servoSteps(p: QuizProblem): QuizStep[] {
  const a = p.A[0][0],
    b = p.B![0][0],
    [p1, p2] = p.poles!,
    d1 = -(p1 + p2),
    d0 = p1 * p2,
    [k, kI] = servoOne(a, b, p.poles!);
  return [
    {
      t: 'The closed loop: ẋ = ({a} − {b}k)x + {b}k_I z, ż = r − x. Its characteristic polynomial is s² − ({a} − {b}k)s + {b}k_I.',
      v: { a: n(a), b: n(b) },
    },
    {
      t: 'The poles wanted {p1}, {p2} give (s − p₁)(s − p₂) = {poly}.',
      v: { p1: n(p1), p2: n(p2), poly: quad(d1, d0) },
    },
    {
      t: 'Comparing the coefficients: {b}k − {a} = {d1}, so k = {k}; {b}k_I = {d0}, so k_I = {kI}.',
      v: { a: pn(a), b: n(b), d1: n(d1), d0: n(d0), k: n(k), kI: n(kI) },
    },
    { t: 'With the integrator, y follows a step of r with no steady-state error.' },
  ];
}
function sepSteps(p: QuizProblem): QuizStep[] {
  const A = p.A,
    K = p.K![0],
    L = p.L!.map(r => r[0]),
    ABK = [A[0], [A[1][0] - K[0], A[1][1] - K[1]]],
    ALC = [
      [A[0][0] - L[0], A[0][1]],
      [A[1][0] - L[1], A[1][1]],
    ],
    pk = eigsTwo(ABK),
    pl = eigsTwo(ALC),
    poly = (M: Mat) => quad(-(M[0][0] + M[1][1]), det2(M));
  return [
    { t: 'By the separation theorem, the poles of the whole loop are those of A − BK together with those of A − LC.' },
    {
      t: 'A − BK (below): det(sI − A + BK) = {poly} = 0, so its poles are {ps}.',
      v: { poly: poly(ABK), ps: pk.map(n).join(', ') },
      mats: [{ name: 'A − BK', M: ABK, tex: 'A - BK' }],
    },
    {
      t: 'A − LC (below): det(sI − A + LC) = {poly} = 0, so its poles are {ps}.',
      v: { poly: poly(ALC), ps: pl.map(n).join(', ') },
      mats: [{ name: 'A − LC', M: ALC, tex: 'A - LC' }],
    },
    { t: 'The poles of the whole loop: {ps}.', v: { ps: [...pk, ...pl].map(n).join(', ') } },
  ];
}
function dstabSteps(p: QuizProblem): QuizStep[] {
  const A = p.A,
    tr = A[0][0] + A[1][1],
    ls = eigsTwo(A),
    zs = ls.map(l => Math.exp(l * p.T!));
  return [
    {
      t: 'The eigenvalues of A: {poly} = 0 gives λ = {ls}.',
      v: { poly: quad(-tr, det2(A)), ls: ls.map(n).join(', ') },
    },
    { t: 'The eigenvalues of A_d = e^(AT) are z = e^(λT): {zs}.', v: { zs: zs.map(n).join(', ') } },
    zs.every(z => Math.abs(z) < 1 - 1e-9)
      ? { t: 'Every eigenvalue is inside the unit circle (|z| < 1): the system is asymptotically stable.' }
      : { t: 'An eigenvalue is not inside the unit circle (|z| ≥ 1): the system is not asymptotically stable.' },
    { t: 'λ with a negative real part gives |z| = e^(Re λ·T) < 1: the left half-plane goes into the unit circle.' },
  ];
}
function deadbeatSteps(p: QuizProblem): QuizStep[] {
  const b = p.B![1][0],
    T = p.T!,
    al = (b * T * T) / 2,
    be = b * T,
    [k1, k2] = deadbeatTwo(b, T);
  return [
    {
      t: 'A_d = e^(AT) and B_d = (∫₀ᵀ e^(Aτ)dτ)B are as below.',
      mats: [
        {
          name: 'A<sub>d</sub>',
          tex: 'A_d',
          M: [
            [1, T],
            [0, 1],
          ],
        },
        { name: 'B<sub>d</sub>', M: [[al], [be]], tex: 'B_d' },
      ],
    },
    {
      t: 'Deadbeat control: A_d − B_dK must have the characteristic polynomial z², that is a trace and a determinant of 0.',
    },
    {
      t: 'tr(A_d − B_dK) = 2 − {al}k₁ − {be}k₂ = 0 and det(A_d − B_dK) = 1 + {al}k₁ − {be}k₂ = 0.',
      v: { al: n(al), be: n(be) },
    },
    {
      t: 'Subtracting: 1 − 2·{al}k₁ = 0, so k₁ = {k1}; then k₂ = (1 + {al}k₁)/{be} = {k2}. The state reaches 0 in two samples.',
      v: { al: n(al), be: n(be), k1: n(k1), k2: n(k2) },
    },
  ];
}
function rgaSteps(p: QuizProblem): QuizStep[] {
  const G = p.G0!,
    l11 = rga11(G),
    L = [
      [l11, 1 - l11],
      [1 - l11, l11],
    ];
  return [
    {
      t: 'λ₁₁ = g₁₁g₂₂/(g₁₁g₂₂ − g₁₂g₂₁) = {num}/({num} − {off}) = {l11}.',
      v: { num: n(G[0][0] * G[1][1]), off: pn(G[0][1] * G[1][0]), l11: n(l11) },
    },
    {
      t: 'Each row and each column of Λ sums to 1: λ₁₂ = 1 − λ₁₁ = {l12}, and Λ is as below.',
      v: { l12: n(1 - l11) },
      mats: [{ name: 'Λ', M: L }],
    },
    l11 > 0.5
      ? { t: 'λ₁₁ is the closer to 1: pair u₁ with y₁ and u₂ with y₂ (pairing 1).' }
      : { t: 'λ₁₂ is the closer to 1: pair u₁ with y₂ and u₂ with y₁ (pairing 2).' },
  ];
}

/** The steps of the solution of a problem */
export function quizSteps(kind: Exclude<QuizKind, 'none'>, p: QuizProblem): QuizStep[] {
  switch (kind) {
    case 'eig':
      return eigSteps(p);
    case 'tf':
      return tfSteps(p);
    case 'co':
      return coSteps(p);
    case 'place':
      return placeSteps(p, false);
    case 'observer':
      return placeSteps(p, true);
    case 'lqr':
      return lqrSteps(p);
    case 'c2d':
      return c2dSteps(p);
    case 'lin':
      return linSteps(p);
    case 'expm':
      return expmSteps(p);
    case 'spec2':
      return spec2Steps(p);
    case 'servo':
      return servoSteps(p);
    case 'sep':
      return sepSteps(p);
    case 'dstab':
      return dstabSteps(p);
    case 'deadbeat':
      return deadbeatSteps(p);
    case 'rga':
      return rgaSteps(p);
  }
}
