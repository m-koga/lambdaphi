// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The facts of a system that the panels show =================
   What the panels Transfer function, Poles and Controllability and observability show of a system, worked out here
   below the page (and tested without it), so that the views only write it: the transfer function chosen in the
   settings, the transfer function matrix with its DC gains and relative gain array, the ranks of the controllability
   and observability matrices, the test of each eigenvalue, and the canonical forms. */
import { type Complex, inv, type Mat } from './030-matrix.ts';
import { cleanPoly, fromRoots, type Poly, realize, type Realization } from './055-poly.ts';
import type { Settings, System } from './060-state.ts';
import { ctrbMatrix, modes, obsvMatrix, rank, transferFunction, type TransferFunction } from './090-analysis.ts';

/** The transfer function chosen in the settings (the output i and input j of the panel Transfer function) */
export function chosenTransfer(sys: System, st: Settings): { i: number; j: number; g: TransferFunction } {
  const i = Math.min(st.io.out, sys.p - 1),
    j = Math.min(st.io.in, sys.m - 1);
  return { i, j, g: transferFunction(sys, i, j) };
}

// a transfer function with the poles and zeros it shares cancelled (a common factor of the realization), as a
// numerator and a denominator (null: zero)
function reduced(g: TransferFunction): { num: Poly; den: Poly } | null {
  const k = g.num.findIndex(c => Math.abs(c) > 1e-12 * Math.max(1, ...g.num.map(Math.abs)));
  if (k < 0) return null;
  const near = (a: Complex, b: Complex) => Math.hypot(a.re - b.re, a.im - b.im) < 1e-6 * (1 + Math.hypot(b.re, b.im)),
    zs = [...g.zeros],
    ps = g.poles.filter(p => {
      const i = zs.findIndex(z => near(z, p));
      if (i < 0) return true;
      zs.splice(i, 1);
      return false;
    }),
    lead = g.num[k] / g.den[0];
  return { num: cleanPoly(fromRoots(zs).map(c => c * lead)), den: cleanPoly(fromRoots(ps)) };
}

/** The transfer function matrix of a system: each G_ij(s) with its common factors cancelled (null: zero), its DC
 *  gains G(0), and, for as many inputs as outputs with finite gains and G(0) invertible, the relative gain array
 *  Λ = G(0) ∘ (G(0)⁻¹)ᵀ */
export function tfMatrixFacts(sys: System): { G: ({ num: Poly; den: Poly } | null)[][]; G0: Mat; rga: Mat | null } {
  const gs = sys.outputs.map((_, i) => sys.inputs.map((_, j) => transferFunction(sys, i, j))),
    G0 = gs.map(r => r.map(g => g.dcGain));
  let rga: Mat | null = null;
  if (sys.m === sys.p && G0.flat().every(Number.isFinite))
    try {
      const Gi = inv(G0);
      if (Gi.flat().every(Number.isFinite)) rga = G0.map((r, i) => r.map((x, j) => x * Gi[j][i]));
    } catch {
      rga = null;
    }
  return { G: gs.map(r => r.map(reduced)), G0, rga };
}

/** The ranks of the controllability and observability matrices */
export const coRanks = (sys: Pick<System, 'A' | 'B' | 'C'>) => ({
  c: rank(ctrbMatrix(sys.A, sys.B)),
  o: rank(obsvMatrix(sys.A, sys.C)),
});

/** The controllability and observability of a system: its two matrices and their ranks, whether each eigenvalue is
 *  controllable and observable, and, for one input and one output, its canonical forms */
export function coFacts(sys: System, eigs: Complex[]) {
  const Co = ctrbMatrix(sys.A, sys.B),
    Ob = obsvMatrix(sys.A, sys.C),
    g = sys.m === 1 && sys.p === 1 ? transferFunction(sys, 0, 0) : null,
    form = (key: Realization) => (g ? realize(g.num, g.den, key) : null);
  return {
    Co,
    Ob,
    rc: rank(Co),
    ro: rank(Ob),
    modes: modes(sys, eigs),
    forms: g ? { controllable: form('controllable')!, observable: form('observable')! } : null,
  };
}
