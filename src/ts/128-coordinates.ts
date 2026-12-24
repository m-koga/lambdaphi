// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= A change of coordinates x = T z: what changes and what does not =================
   The panel Change of coordinates (443-coord-view.ts) writes the system in new states z, with x = T z:
   ż = T⁻¹AT z + T⁻¹B u, y = CT z + D u. T makes the modal form (the eigenvectors as columns, a complex pair as the
   real and imaginary parts: a block [σ ω; −ω σ]), the controllable or the observable canonical form (one input and
   one output), or it is written. The matrices and the states change; the eigenvalues, the transfer function, the
   ranks of controllability and observability and the output do not (tests/coordinates.test.ts). */
import { type Complex, eig, inv, type Mat, mul, rows } from './030-matrix.ts';
import { InputError, parseMatrix } from './040-parser.ts';
import { realize } from './055-poly.ts';
import type { System } from './060-state.ts';
import { ctrbMatrix, obsvMatrix, rank, transferFunction } from './090-analysis.ts';
import { coRanks } from './094-system-facts.ts';
import { modesOf } from './116-modes.ts';

// T: the changes of coordinates of the panel Change of coordinates
export const COORD_NAMES = {
  modal: 'Modal form (eigenvectors)',
  controllable: 'Controllable canonical form',
  observable: 'Observable canonical form',
  custom: 'A matrix T written',
};
export type CoordKind = keyof typeof COORD_NAMES;

/** The changes the system allows: the canonical forms for one input and one output */
export const coordKinds = (sys: System): CoordKind[] =>
  (Object.keys(COORD_NAMES) as CoordKind[]).filter(
    k => (k !== 'controllable' && k !== 'observable') || (sys.m === 1 && sys.p === 1),
  );

// the numbers far below the size of the matrix are round-off: zero
const clean = (M: Mat): Mat => {
  const big = Math.max(1e-300, ...M.flat().map(Math.abs));
  return M.map(r => r.map(x => (Math.abs(x) < 1e-10 * big ? 0 : x + 0)));
};

// the matrix T of a change of coordinates
function matrixOf(kind: CoordKind, sys: System, text: string): Mat {
  const { A, B, C, n } = sys;
  if (kind === 'modal') {
    const m = modesOf(A, new Array<number>(n).fill(0));
    if (!m.ok) throw new InputError('A has a repeated eigenvalue without enough eigenvectors: it has no modal form');
    const cols = m.modes.flatMap(o => (o.pair ? [o.v.re, o.v.im] : [o.v.re]));
    return A.map((_, i) => cols.map(v => v[i]));
  }
  if (kind === 'controllable' || kind === 'observable') {
    const g = transferFunction(sys, 0, 0),
      ctrl = kind === 'controllable',
      U = ctrl ? ctrbMatrix(A, B) : obsvMatrix(A, C);
    if (rank(U) < n && ctrl)
      throw new InputError('The system is not controllable: it has no controllable canonical form');
    if (rank(U) < n) throw new InputError('The system is not observable: it has no observable canonical form');
    const f = realize(g.num, g.den, kind),
      Uf = ctrl ? ctrbMatrix(f.A, f.B) : obsvMatrix(f.A, f.C);
    // T⁻¹U_c = U_c of the form (T = U_c U_cf⁻¹); U_o T = U_o of the form (T = U_o⁻¹ U_of)
    return ctrl ? mul(U, inv(Uf)) : mul(inv(U), Uf);
  }
  if (!text.trim()) throw new InputError('Write T, as [1 0; 1 1]');
  const T = parseMatrix(text);
  if (rows(T) !== n || T[0].length !== n) throw new InputError('T must be {n} × {n} (the number of states)', { n });
  if (rank(T) < n) throw new InputError('T must be invertible');
  return T;
}

/** The change of coordinates x = T z of a system: T and the matrices in z (an InputError when it cannot be made) */
export function changeOf(kind: CoordKind, sys: System, text = ''): { T: Mat; A: Mat; B: Mat; C: Mat; D: Mat } {
  const T = matrixOf(kind, sys, text),
    Ti = inv(T);
  return {
    T: clean(T),
    A: clean(mul(mul(Ti, sys.A), T)),
    B: clean(mul(Ti, sys.B)),
    C: clean(mul(sys.C, T)),
    D: sys.D.map(r => r.slice()),
  };
}
/** The states z(t) = T⁻¹x(t) of a motion x (one row a time) */
export const statesIn = (T: Mat, x: number[][]): number[][] => {
  const Ti = inv(T);
  return x.map(v => Ti.map(row => row.reduce((s, a, j) => s + a * v[j], 0)));
};
/** The system with the matrices of a change of coordinates (its names of the states z1, z2, …) */
export const systemIn = (sys: System, m: { A: Mat; B: Mat; C: Mat; D: Mat }): System => ({
  ...sys,
  ...m,
  states: sys.states.map((_, i) => `z${i + 1}`),
});

/** What stays the same in the new coordinates, shown side by side: the eigenvalues of A and of T⁻¹AT, and the ranks
 *  of the controllability and observability matrices of the system and of the system in z */
export const coordFacts = (sys: System, z: System): { eigs: [Complex[], Complex[]]; ranks: [string, string] } => {
  const ranks = (s: System) => {
    const r = coRanks(s);
    return `${r.c}, ${r.o}`;
  };
  return { eigs: [eig(sys.A), eig(z.A)], ranks: [ranks(sys), ranks(z)] };
};
