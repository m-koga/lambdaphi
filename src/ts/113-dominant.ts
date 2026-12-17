// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Dominant poles: the second-order approximation =================
   The pole (or the pair of complex poles) nearest the imaginary axis dominates the response when the other poles
   are far to its left. A pair −ζωn ± jωn√(1 − ζ²) gives the step response of the standard second-order system
   ωn²/(s² + 2ζωn s + ωn²), with the textbook formulas of its overshoot, peak time, settling time (2 %) and rise time
   (10–90 %); a real pole −1/τ gives that of a first-order system. How far the next pole is (the ratio of the real
   parts) says whether the approximation holds. The other way round: the overshoot and the settling time wanted give
   ζ and ωn, and so the poles to place (the dominant pair and the other poles five times farther). */
import type { Complex } from './030-matrix.ts';
import { traitsOf } from './059-kinds.ts';
import { type Settings } from './060-state.ts';
import { systemOf } from './062-system-of.ts';
import { tracksOf } from './097-servo.ts';
import { zOfS } from './099-digital.ts';

/** The dominant poles: a pair (ζ, ωn) or one real pole (τ), the next pole's real part over theirs (Infinity: none) */
export interface Dominant {
  pair: boolean;
  zeta: number;
  wn: number;
  /** −(real part) of the dominant poles, and ωn√(1 − ζ²) */
  sigma: number;
  wd: number;
  ratio: number;
  poles: Complex[];
}
/** The measures of a step response predicted by the formulas (overshoot in %, times in s) */
interface Predicted {
  overshoot: number;
  peak: number;
  settling: number;
  rise: number;
}

/** The dominant poles of a stable set of poles (null: not stable, or none) */
export function dominantOf(poles: Complex[]): Dominant | null {
  if (!poles.length || poles.some(p => !(p.re < 0))) return null;
  const sorted = [...poles].sort((a, b) => b.re - a.re),
    p = sorted[0],
    // the pair of p (its conjugate) when p is complex
    pair = Math.abs(p.im) > 1e-9 * Math.max(1, Math.abs(p.re)),
    dom = pair
      ? sorted
          .filter(
            q =>
              Math.abs(q.re - p.re) < 1e-9 * Math.max(1, -p.re) &&
              Math.abs(Math.abs(q.im) - Math.abs(p.im)) < 1e-6 * Math.max(1, Math.abs(p.im)),
          )
          .slice(0, 2)
      : [p],
    rest = sorted.filter(q => !dom.includes(q)),
    sigma = -p.re,
    wn = Math.hypot(p.re, p.im),
    ratio = rest.length ? -Math.max(...rest.map(q => q.re)) / sigma : Infinity;
  return { pair, zeta: pair ? sigma / wn : 1, wn, sigma, wd: pair ? Math.abs(p.im) : 0, ratio, poles: dom };
}
/** The measures of the step response of ωn²/(s² + 2ζωn s + ωn²) (0 < ζ < 1) or of 1/(τs + 1) (no pair: τ = 1/σ) */
export function predicted(d: Pick<Dominant, 'pair' | 'zeta' | 'wn' | 'sigma'>): Predicted {
  if (!d.pair) {
    const tau = 1 / d.sigma;
    return { overshoot: 0, peak: NaN, settling: 4 * tau, rise: Math.log(9) * tau };
  }
  const z = d.zeta,
    wd = d.wn * Math.sqrt(1 - z * z);
  return {
    overshoot: 100 * Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)),
    peak: Math.PI / wd,
    settling: 4 / (z * d.wn),
    // a fit of the exact rise time of the second-order system (within 0.5 % for 0 < ζ < 0.9)
    rise: (1 + 1.039 * z - 0.417 * z * z + 1.768 * z * z * z) / d.wn,
  };
}
/** The step response of the approximation at the times t (its final value 1) */
export function approxStep(d: Pick<Dominant, 'pair' | 'zeta' | 'wn' | 'sigma'>, t: number[]): number[] {
  if (!d.pair) return t.map(x => 1 - Math.exp(-d.sigma * x));
  const z = d.zeta,
    wd = d.wn * Math.sqrt(1 - z * z),
    phi = Math.acos(z);
  return t.map(x => 1 - (Math.exp(-z * d.wn * x) / Math.sqrt(1 - z * z)) * Math.sin(wd * x + phi));
}
/** Whether the approximation holds: the next pole at least 5 times farther (good), 2 to 5 times (rough), else not */
export const holds = (ratio: number): 'good' | 'rough' | 'no' => (ratio >= 5 ? 'good' : ratio >= 2 ? 'rough' : 'no');

/** ζ and ωn of a second-order system with the overshoot (%, 0 < Mp < 100) and the settling time (s) wanted */
export function fromSpecs(overshoot: number, settling: number): { zeta: number; wn: number } | null {
  if (!(overshoot > 0 && overshoot < 100 && settling > 0)) return null;
  const l = Math.log(overshoot / 100),
    zeta = -l / Math.sqrt(Math.PI * Math.PI + l * l);
  return { zeta, wn: 4 / (zeta * settling) };
}
/** The poles to place for the dominant pair of ζ, ωn (0 < ζ < 1): the pair, and the other poles the control needs
 *  real, from 5 times farther (−5σ, −6σ, …); as z = e^{sT} for a design of the discrete-time model; null: the
 *  settings have no system */
export function designPoles(zeta: number, wn: number, st: Settings): Complex[] | null {
  const sys = systemOf(st).sys;
  if (!sys || !(zeta > 0 && zeta < 1 && wn > 0)) return null;
  const count = sys.n + (traitsOf(st.control).integrator ? tracksOf(sys, st).length : 0),
    sigma = zeta * wn,
    wd = wn * Math.sqrt(1 - zeta * zeta),
    ps: Complex[] = [
      { re: -sigma, im: wd },
      { re: -sigma, im: -wd },
    ].slice(0, count);
  for (let k = 0; ps.length < count; k++) ps.push({ re: -(5 + k) * sigma, im: 0 });
  return st.sample.on && st.sample.design === 'discrete' ? ps.map(p => zOfS(p, st.sample.T)) : ps;
}
