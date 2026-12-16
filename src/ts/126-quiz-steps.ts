// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Self-check exercises: the steps of the solution, with the numbers of the problem =================
   Each step is a sentence (an English key of the dictionary, with its values) and, if any, matrices to show under it.
   The page shows them one at a time (431-quiz-view.ts). */
import type { Mat } from './030-matrix.ts';
import type { QuizKind } from './056-quiz-kinds.ts';
import { fmt } from './080-scenario.ts';
import { ctrbTwo, lqrOne, observerTwo, obsvTwo, placeTwo, type QuizProblem, quizAnswers, tfTwo } from './125-quiz.ts';

/** One step: a sentence (an English key, with its values) and the matrices shown under it */
interface QuizStep {
  t: string;
  v?: Record<string, string>;
  mats?: { name: string; M: Mat }[];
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
  }
}
