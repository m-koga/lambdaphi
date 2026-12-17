// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The steps of a calculation, with the numbers of the system of the settings =================
   The panel Calculation steps (442-steps-view.ts) shows how a result of the other panels is found by hand: the
   characteristic polynomial and the eigenvalues, the transfer function C(sI − A)⁻¹B + D (through the adjugate), the
   controllability and observability matrices and their ranks, and the gains of pole placement and of an observer by
   Ackermann's formula. Each step is a sentence (an English key of the dictionary, with its values) and, if any, a
   formula, in TeX and as HTML. The numbers are those of the system of the settings, computed as the other panels
   compute them (tests/calc-steps.test.ts checks that they agree). */
import { type Complex, eig, eye, inv, type Mat, mul, sub, transpose } from './030-matrix.ts';
import { fmt, fmtComplex } from './045-format.ts';
import { htmlMatrix, htmlPoly, texMatrix, texPoly } from './046-tex.ts';
import { charPoly, fromRoots, type Poly, polyAdd, roots } from './055-poly.ts';
import type { Settings, System } from './060-state.ts';
import { ctrbMatrix, obsvMatrix, rank } from './090-analysis.ts';
import { fixedEigs } from './091-kalman.ts';
import { eigList, parsePoles } from './095-feedback.ts';

// T: the calculations of the panel Calculation steps
export const CALC_NAMES = {
  charpoly: 'Characteristic polynomial and eigenvalues',
  tf: 'Transfer function C(sI − A)⁻¹B + D',
  ctrb: 'Controllability matrix and its rank',
  obsv: 'Observability matrix and its rank',
  place: 'Pole placement (Ackermann’s formula)',
  observer: 'Observer gain (Ackermann’s formula)',
};
export type CalcKind = keyof typeof CALC_NAMES;

/** A formula: its TeX and its HTML */
interface Formula {
  tex: string;
  html: string;
}
/** One step: a sentence (an English key, with its values) and the formula shown under it */
interface CalcStep {
  t: string;
  v?: Record<string, string>;
  eq?: Formula;
}

// the pieces of a formula: a name or a sign (its TeX and HTML), a matrix, a polynomial, a matrix of polynomials
const L = (tex: string, html = tex): Formula => ({ tex, html });
const M = (A: Mat): Formula => ({ tex: texMatrix(A), html: htmlMatrix(A) });
const P = (p: Poly): Formula => ({ tex: texPoly(p), html: htmlPoly(p) });
const PM = (Q: Poly[][]): Formula => ({
  tex: `\\begin{bmatrix}${Q.map(r => r.map(p => texPoly(p)).join(' & ')).join(' \\\\ ')}\\end{bmatrix}`,
  html: `<table>${Q.map(r => `<tr>${r.map(p => `<td>${htmlPoly(p)}</td>`).join('')}</tr>`).join('')}</table>`,
});
const eq = (...parts: Formula[]): Formula => ({
  tex: parts.map(f => f.tex).join(' '),
  html: parts.map(f => f.html).join(' '),
});
const EQ = L('=');
// a complex number and a list of them, as text
const cx = (z: Complex) => fmtComplex(z.re, z.im).replace('-', '−');
const cxList = (zs: Complex[]) => zs.map(cx).join(', ');
// a polynomial with its coefficients near zero (round-off, far below the largest) set to zero
const clean = (p: Poly): Poly => {
  const big = Math.max(...p.map(Math.abs), 1e-300);
  return p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c));
};
// the eigenvalues in a fixed order: by real part, then by imaginary part
const sorted = (zs: Complex[]) => [...zs].sort((a, b) => a.re - b.re || a.im - b.im);
// the matrix polynomial α(A) = Aⁿ + α₁Aⁿ⁻¹ + … + αₙI of the coefficients α (highest power first)
function polyOfMatrix(alpha: Poly, A: Mat): Mat {
  let R: Mat = A.map(r => r.map(() => 0));
  for (const c of alpha) R = mul(R, A).map((r, i) => r.map((x, j) => x + (i === j ? c : 0)));
  return R;
}
// the adjugate of sI − A as a matrix of polynomials, by the coefficients of det(sI − A) (Faddeev–LeVerrier:
// N₀ = I, N_k = A N_{k−1} + a_k I, adj(sI − A) = Σ N_k s^{n−1−k})
function adjugate(A: Mat, den: Poly): Poly[][] {
  const n = A.length,
    Ns: Mat[] = [eye(n)];
  for (let k = 1; k < n; k++) Ns.push(mul(A, Ns[k - 1]).map((r, i) => r.map((x, j) => x + (i === j ? den[k] : 0))));
  return A.map((_, i) => A.map((_, j) => clean(Ns.map(N => N[i][j]))));
}

/** The calculations the settings allow: pole placement for a state feedback (or a servo system with
 *  precompensation) of one input whose gain is given by its poles, an observer gain for a full-order observer of one
 *  output; neither for a design in discrete time */
export function calcKinds(sys: System, st: Settings): CalcKind[] {
  const continuous = !(st.sample.on && st.sample.design === 'discrete'),
    place =
      continuous && sys.m === 1 && st.gainBy === 'poles' && (st.control === 'statefb' || st.control === 'precomp'),
    observer = continuous && sys.p === 1 && st.observer === 'full';
  return (Object.keys(CALC_NAMES) as CalcKind[]).filter(
    k => (k !== 'place' || place) && (k !== 'observer' || observer),
  );
}

function charpolySteps(sys: System): CalcStep[] {
  const { A, n } = sys,
    den = clean(charPoly(A)),
    ls = sorted(eig(A)),
    sIA = A.map((r, i) => r.map((x, j) => (i === j ? [1, -x] : [-x]))),
    steps: CalcStep[] = [
      { t: 'The eigenvalues of A are the roots of the characteristic equation det(sI − A) = 0.' },
      { t: 'The matrix sI − A:', eq: eq(L('sI - A', 'sI − A'), EQ, PM(sIA)) },
    ];
  if (n === 2)
    steps.push({
      t: 'For a 2 × 2 matrix, det(sI − A) = s² − (tr A)s + det A, with tr A = {tr} and det A = {det}.',
      v: { tr: fmt(A[0][0] + A[1][1]), det: fmt(A[0][0] * A[1][1] - A[0][1] * A[1][0]) },
    });
  steps.push(
    { t: 'Its determinant, the characteristic polynomial:', eq: eq(L('\\det(sI - A)', 'det(sI − A)'), EQ, P(den)) },
    { t: 'Its roots, the eigenvalues: λ = {ls}.', v: { ls: cxList(ls) } },
  );
  const tol = 1e-9 * (1 + Math.max(...ls.map(l => Math.hypot(l.re, l.im))));
  steps.push(
    ls.every(l => l.re < -tol)
      ? { t: 'Every eigenvalue has a negative real part: the system is asymptotically stable.' }
      : ls.some(l => l.re > tol)
        ? { t: 'An eigenvalue has a positive real part: the system is unstable.' }
        : { t: 'An eigenvalue has a real part of zero or more: the system is not asymptotically stable.' },
  );
  return steps;
}

function tfSteps(sys: System, st: Settings): CalcStep[] {
  const { A, B, C, D } = sys,
    i = Math.min(st.io.out, sys.p - 1),
    j = Math.min(st.io.in, sys.m - 1),
    den = clean(charPoly(A)),
    adj = adjugate(A, den),
    ci = [C[i]],
    bj = B.map(r => [r[j]]),
    // C_i adj(sI − A) B_j, one coefficient for each power of s
    N = clean(
      adj[0][0].map((_, k) => ci[0].reduce((s, c, a) => s + c * B.reduce((t, b, r) => t + adj[a][r][k] * b[j], 0), 0)),
    ),
    num = clean(
      polyAdd(
        N,
        den.map(c => c * D[i][j]),
      ),
    ),
    name = sys.m * sys.p > 1 ? L(`G_{${i + 1}${j + 1}}(s)`, `G<sub>${i + 1}${j + 1}</sub>(s)`) : L('G(s)'),
    steps: CalcStep[] = [
      {
        t: 'G(s) = C(sI − A)⁻¹B + D, and (sI − A)⁻¹ = adj(sI − A) / det(sI − A), where adj is the adjugate (the transposed matrix of the cofactors).',
      },
    ];
  if (sys.m * sys.p > 1)
    steps.push({
      t: 'From input {in} to output {out}: row {out} of C, column {in} of B and the element ({out}, {in}) of D.',
      v: { in: String(j + 1), out: String(i + 1) },
    });
  steps.push(
    { t: 'The denominator:', eq: eq(L('\\det(sI - A)', 'det(sI − A)'), EQ, P(den)) },
    { t: 'The adjugate of sI − A:', eq: eq(L('\\operatorname{adj}(sI - A)', 'adj(sI − A)'), EQ, PM(adj)) },
    {
      t: 'The numerator before D:',
      eq: eq(M(ci), L('\\operatorname{adj}(sI - A)', 'adj(sI − A)'), M(bj), EQ, P(N)),
    },
    {
      t: 'With D = {d}: G(s) = (C adj(sI − A) B + D det(sI − A)) / det(sI − A).',
      v: { d: fmt(D[i][j]) },
      eq: eq(name, EQ, {
        tex: `\\dfrac{${texPoly(num)}}{${texPoly(den)}}`,
        html: `<span class="frac"><span>${htmlPoly(num)}</span><span>${htmlPoly(den)}</span></span>`,
      }),
    },
  );
  // roots the numerator and the denominator share: they cancel
  const zs = num.some(c => c !== 0) ? roots(num) : [],
    common = sorted(
      roots(den).filter(p => zs.some(z => Math.hypot(z.re - p.re, z.im - p.im) < 1e-6 * (1 + Math.hypot(p.re, p.im)))),
    );
  if (common.length)
    steps.push({
      t: 'The numerator and the denominator share the roots {ls}: they cancel, and these eigenvalues are not controllable from this input or not observable at this output.',
      v: { ls: cxList(common) },
    });
  return steps;
}

// the controllability or observability matrix, block by block, its rank and what it means
function rankSteps(sys: System, kind: 'ctrb' | 'obsv'): CalcStep[] {
  const { A, n } = sys,
    c = kind === 'ctrb',
    U = c ? ctrbMatrix(A, sys.B) : obsvMatrix(A, sys.C),
    name = c ? L('U_c', 'U<sub>c</sub>') : L('U_o', 'U<sub>o</sub>'),
    r = rank(U),
    steps: CalcStep[] = [
      c
        ? { t: 'The controllability matrix: U_c = [B AB ⋯ Aⁿ⁻¹B], with n = {n}.', v: { n: String(n) } }
        : { t: 'The observability matrix: U_o = [C; CA; ⋯; CAⁿ⁻¹], with n = {n}.', v: { n: String(n) } },
    ];
  let X = c ? sys.B : sys.C;
  for (let k = 1; k < n; k++) {
    const prev = X;
    X = c ? mul(A, prev) : mul(prev, A);
    const pw = k === 1 ? '' : `^{${k}}`,
      pwh = k === 1 ? '' : `<sup>${k}</sup>`,
      pp = k === 1 ? '' : k === 2 ? 'A' : `A^{${k - 1}}`,
      pph = k === 1 ? '' : k === 2 ? 'A' : `A<sup>${k - 1}</sup>`;
    steps.push(
      c
        ? {
            t: 'Each block is A times the one before:',
            eq: eq(L(`A${pw}B`, `A${pwh}B`), EQ, L(`A \\cdot ${pp}B`, `A · ${pph}B`), EQ, M(A), M(prev), EQ, M(X)),
          }
        : {
            t: 'Each block is the one before times A:',
            eq: eq(L(`CA${pw}`, `CA${pwh}`), EQ, L(`C${pp} \\cdot A`, `C${pph} · A`), EQ, M(prev), M(A), EQ, M(X)),
          },
    );
  }
  steps.push({ t: 'Put together:', eq: eq(name, EQ, M(U)) });
  if (U.length === U[0].length)
    steps.push({
      t: 'It is square: its rank is n exactly when det {name} ≠ 0. Here det {name} = {det}.',
      v: { name: c ? 'U_c' : 'U_o', det: fmt(detOf(U)) },
    });
  steps.push({ t: 'Its rank: {r} (n = {n}).', v: { r: String(r), n: String(n) } });
  steps.push(
    r === n
      ? c
        ? { t: 'The rank is n: the system is controllable.' }
        : { t: 'The rank is n: the system is observable.' }
      : c
        ? { t: 'The rank is less than n: the system is not controllable.' }
        : { t: 'The rank is less than n: the system is not observable.' },
  );
  return steps;
}
// the determinant (by the eigenvalues: their product)
function detOf(U: Mat): number {
  const ls = eig(U);
  let re = 1,
    im = 0;
  for (const l of ls) [re, im] = [re * l.re - im * l.im, re * l.im + im * l.re];
  return Math.abs(re) < 1e-12 * Math.max(1, ...U.flat().map(Math.abs)) ** U.length ? 0 : re;
}

// the steps when U_c (U_o) has no inverse: the verdict, and what the simulator does instead
function notInvertible(sys: System, k: boolean): CalcStep[] {
  const { A } = sys;
  return [
    k
      ? { t: 'The rank is less than n: the system is not controllable.' }
      : { t: 'The rank is less than n: the system is not observable.' },
    { t: 'The matrix has no inverse: the formula cannot be used.' },
    k
      ? {
          t: 'The simulator places the poles of the controllable part only: the eigenvalues {ls} stay where they are whatever K is (write them among the poles).',
          v: { ls: eigList(fixedEigs(A, sys.B)) },
        }
      : {
          t: 'The simulator places the poles of the observable part only: the eigenvalues {ls} stay where they are whatever L is (write them among the poles).',
          v: { ls: eigList(fixedEigs(transpose(A), transpose(sys.C))) },
        },
  ];
}
/** The gain of Ackermann's formula: K = [0 ⋯ 0 1] U_c⁻¹ α(A) (place), L = α(A) U_o⁻¹ [0 ⋯ 0 1]ᵀ (observer), for
 *  the poles given (one input, or one output; controllable, or observable) */
export function ackermann(kind: 'place' | 'observer', sys: System, poles: Complex[]): Mat {
  const { A, n } = sys,
    Ui = inv(kind === 'place' ? ctrbMatrix(A, sys.B) : obsvMatrix(A, sys.C)),
    aM = polyOfMatrix(fromRoots(poles), A);
  return kind === 'place'
    ? mul([Ui[n - 1]], aM)
    : mul(
        aM,
        Ui.map(r => [r[n - 1]]),
      );
}
// pole placement (K) or an observer (L) by Ackermann's formula
function ackermannSteps(sys: System, st: Settings, kind: 'place' | 'observer'): CalcStep[] {
  const { A, n } = sys,
    k = kind === 'place',
    poles = parsePoles(k ? st.poles : st.obsPoles),
    alpha = clean(fromRoots(poles)),
    U = k ? ctrbMatrix(A, sys.B) : obsvMatrix(A, sys.C),
    uName = k ? L('U_c', 'U<sub>c</sub>') : L('U_o', 'U<sub>o</sub>'),
    uInv = k ? L('U_c^{-1}', 'U<sub>c</sub><sup>−1</sup>') : L('U_o^{-1}', 'U<sub>o</sub><sup>−1</sup>'),
    aA = L('\\alpha(A)', 'α(A)'),
    steps: CalcStep[] = [
      {
        t: 'The poles asked for: {ls}. The characteristic polynomial they give:',
        v: { ls: cxList(poles) },
        eq: eq(L('\\alpha(s)', 'α(s)'), EQ, P(alpha)),
      },
      k
        ? { t: 'Ackermann’s formula: K = [0 ⋯ 0 1] U_c⁻¹ α(A).' }
        : { t: 'Ackermann’s formula for the observer (the dual of pole placement): L = α(A) U_o⁻¹ [0 ⋯ 0 1]ᵀ.' },
    ];
  if (poles.length !== n) return [...steps, { t: 'Write {n} poles (the number of states)', v: { n: String(n) } }];
  steps.push(
    k
      ? { t: 'The controllability matrix:', eq: eq(uName, EQ, M(U)) }
      : { t: 'The observability matrix:', eq: eq(uName, EQ, M(U)) },
  );
  if (rank(U) < n) return [...steps, ...notInvertible(sys, k)];
  const Ui = inv(U),
    aM = polyOfMatrix(alpha, A),
    G = ackermann(kind, sys, poles),
    closed = k ? sub(A, mul(sys.B, G)) : sub(A, mul(G, sys.C)),
    cl = clean(charPoly(closed)),
    e = Array.from({ length: n }, (_, i) => (i === n - 1 ? 1 : 0));
  steps.push(
    { t: 'Its inverse:', eq: eq(uInv, EQ, M(Ui)) },
    {
      t: 'α(A) = Aⁿ + α₁Aⁿ⁻¹ + ⋯ + αₙI, with the coefficients of α(s):',
      eq: eq(
        aA,
        EQ,
        L(texPoly(alpha, 'A') + (alpha.at(-1) ? 'I' : ''), htmlPoly(alpha, 'A') + (alpha.at(-1) ? 'I' : '')),
        EQ,
        M(aM),
      ),
    },
    k
      ? {
          t: 'K is the last row of U_c⁻¹ times α(A):',
          eq: eq(L('K'), EQ, M([e]), uInv, aA, EQ, M(G)),
        }
      : {
          t: 'L is α(A) times the last column of U_o⁻¹:',
          eq: eq(L('L'), EQ, aA, uInv, M(e.map(x => [x])), EQ, M(G)),
        },
    k
      ? {
          t: 'Check: the characteristic polynomial of A − BK is α(s).',
          eq: eq(L('\\det(sI - A + BK)', 'det(sI − A + BK)'), EQ, P(cl)),
        }
      : {
          t: 'Check: the characteristic polynomial of A − LC is α(s).',
          eq: eq(L('\\det(sI - A + LC)', 'det(sI − A + LC)'), EQ, P(cl)),
        },
  );
  return steps;
}

/** The steps of a calculation for the system of the settings (an error of the poles written is thrown) */
export function calcSteps(kind: CalcKind, sys: System, st: Settings): CalcStep[] {
  switch (kind) {
    case 'charpoly':
      return charpolySteps(sys);
    case 'tf':
      return tfSteps(sys, st);
    case 'ctrb':
    case 'obsv':
      return rankSteps(sys, kind);
    default:
      return ackermannSteps(sys, st, kind);
  }
}
