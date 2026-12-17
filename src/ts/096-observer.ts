// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Observers: their design (Chapters 9 and 10) =================
   - An observer is a linear system dξ/dt = Ao ξ + Bu u + By y_m with the estimate x̂ = Co ξ + Dy y_m, where y_m is
     the measured output (the output of the plant plus the noise).
     · full order: ξ = x̂, dx̂/dt = A x̂ + B u + L (y_m − C x̂ − D u), poles eig(A − L C) (n of them);
     · reduced order (Gopinath; D = 0, C of full row rank): with M = [C; R] invertible (R rows of the identity), the
       part w = R x not measured is estimated by v = ŵ − L y: dv/dt = (A22 − L A12) v + (…) y + (B2 − L B1) u,
       poles eig(A22 − L A12) (n − p of them), and x̂ = M⁻¹ [y; v + L y].
   - L comes from pole placement for the dual system: eig(A − L C) = eig(Aᵀ − Cᵀ Lᵀ). With several outputs, the
     smallest L (Frobenius norm) of these is kept: the outputs joined into one by weights g (Lᵀ = g k, k placed for
     (Aᵀ, Cᵀ g), the method of the textbook); the Sylvester equation Aᵀ X − X Λ = Cᵀ G with fixed pseudo-random G
     (Lᵀ = G X⁻¹, using all the outputs at once); and, when neither will do, a feedback F of the outputs first
     (Heymann's lemma): Lᵀ = F + g k. */
import { type Complex, eig, eye, inv, type Mat, mul, part, rows, sub, transpose, zeros } from './030-matrix.ts';
import { asError, InputError, parseMatrix } from './040-parser.ts';
import type { Settings, System } from './060-state.ts';
import { ctrbMatrix, rank } from './090-analysis.ts';
import { controllablePart, liftGain, withoutFixed } from './091-kalman.ts';
import { eigList, parsePoles, placeMany } from './095-feedback.ts';

export interface Observer {
  kind: 'full' | 'reduced';
  /** the gain: n × p (full order), (n − p) × p (reduced order) */
  L: Mat;
  /** the weights of the outputs used to place the poles (one output: [1]) */
  g: number[];
  /** the poles asked for */
  poles: Complex[];
  /** the number of its states */
  no: number;
  Ao: Mat;
  Bu: Mat;
  By: Mat;
  Co: Mat;
  Dy: Mat;
  /** reduced order: the rows R that complete C to an invertible matrix */
  R: Mat | null;
}

/** L with eig(A − L C) at the poles (C: p × n), and the weights g of the outputs used; an InputError when (A, C) is
 *  not observable (naming the eigenvalues no L moves) or the number of poles is wrong */
export function placeDual(A: Mat, C: Mat, poles: Complex[]): { L: Mat; g: number[] } {
  const n = rows(A),
    p = rows(C),
    At = transpose(A);
  if (poles.length !== n) throw new InputError('Write {n} poles of the observer', { n });
  // the observability of (A, C): the controllability of (Aᵀ, Cᵀ); not observable, the poles of the observable part
  // placed and the others kept (they must be among the poles)
  if (rank(ctrbMatrix(At, transpose(C))) < n) {
    const split = controllablePart(At, transpose(C)),
      fixed = split.A22.length ? eig(split.A22) : [],
      left = withoutFixed(poles, fixed);
    if (!left)
      throw new InputError(
        'The system is not observable: no L moves the eigenvalues {list}; write them among the poles',
        {
          list: eigList(fixed),
        },
      );
    if (split.r === 0) return { L: zeros(n, p), g: [] };
    const part = placeDual(transpose(split.A11), transpose(split.B1), left);
    return { L: transpose(liftGain(transpose(part.L), split, p)), g: part.g };
  }
  const { K, g } = placeMany(
    At,
    transpose(C),
    poles,
    () => new InputError('No weights of the outputs make the observer placeable'),
  );
  return { L: transpose(K), g };
}

/** The observer of the settings for the model sys: null with no observer; errors of its poles or of x̂(0) */
export function observerOf(
  sys: System,
  st: Settings,
): { obs: Observer | null; errors: { obsPoles?: InputError; xhat0?: InputError } } | null {
  if (st.observer === 'none') return null;
  const { A, B, C, D, n, p } = sys,
    fail = (e: unknown) => ({
      obs: null,
      errors: { obsPoles: asError(e) },
    });
  try {
    const poles = parsePoles(st.obsPoles);
    if (st.observer === 'full') {
      if (poles.length !== n) throw new InputError('Write {n} poles of the observer', { n });
      const { L, g } = placeDual(A, C, poles);
      return {
        obs: {
          kind: 'full',
          L,
          g,
          poles,
          no: n,
          Ao: sub(A, mul(L, C)),
          Bu: sub(B, mul(L, D)),
          By: L,
          Co: eye(n),
          Dy: zeros(n, p),
          R: null,
        },
        errors: {},
      };
    }
    // reduced order
    if (D.some(r => r.some(x => x !== 0))) throw new InputError('The reduced-order observer needs D = 0');
    if (p >= n) throw new InputError('The reduced-order observer needs fewer outputs than states');
    if (rank(C) < p) throw new InputError('The reduced-order observer needs independent outputs (C of full row rank)');
    if (poles.length !== n - p) throw new InputError('Write {n} poles of the observer', { n: n - p });
    // R: rows of the identity added one by one while they keep [C; R] of full rank
    const R: Mat = [];
    for (let i = 0; i < n && R.length < n - p; i++) {
      const e = Array.from({ length: n }, (_, j) => (i === j ? 1 : 0));
      if (rank([...C, ...R, e]) === p + R.length + 1) R.push(e);
    }
    const M = [...C, ...R],
      Mi = inv(M),
      Ab = mul(mul(M, A), Mi),
      Bb = mul(M, B),
      A11 = part(Ab, 0, p, 0, p),
      A12 = part(Ab, 0, p, p, n),
      A21 = part(Ab, p, n, 0, p),
      A22 = part(Ab, p, n, p, n),
      B1 = part(Bb, 0, p, 0, sys.m),
      B2 = part(Bb, p, n, 0, sys.m),
      { L, g } = placeDual(A22, A12, poles),
      Ao = sub(A22, mul(L, A12)),
      Mw = part(Mi, 0, n, p, n);
    return {
      obs: {
        kind: 'reduced',
        L,
        g,
        poles,
        no: n - p,
        Ao,
        Bu: sub(B2, mul(L, B1)),
        By: sub(mul(Ao, L), sub(mul(L, A11), A21)),
        Co: Mw,
        Dy: mul(
          Mi,
          [...eye(p), ...L].map(r => r),
        ),
        R,
      },
      errors: {},
    };
  } catch (e) {
    return fail(e);
  }
}

/** The initial estimate x̂(0) of the settings (default 0), or an InputError */
export function initialEstimate(n: number, st: Settings): number[] {
  if (!st.xhat0.trim()) return new Array<number>(n).fill(0);
  const M = parseMatrix(st.xhat0),
    v = rows(M) === 1 ? M[0] : M.map(r => (r.length === 1 ? r[0] : NaN));
  if (v.length !== n || v.some(x => Number.isNaN(x)))
    throw new InputError('x̂(0) must have {n} elements (the number of states)', { n });
  return v;
}

export const observerPoles = (o: Observer): Complex[] => eig(o.Ao);
