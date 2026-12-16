// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The design specifications: each limit checked, ✓ or ✗ =================
   The specifications of the settings (S.spec; NaN: not checked) checked on the results: the response of a servo
   system on the output followed (its measures), otherwise the step response from the input to the output chosen for
   the transfer function (io), of the closed loop when there is a control; the largest |u| on the response shown;
   the damping ratio and the real parts on the poles of the closed loop (with an observer, of the whole loop; with
   digital control, the poles of its loop mapped back to s = ln z / T). The limits drawn on the plots: the overshoot and
   the settling time on the time response of a servo, the region of the poles on the eigenvalues. A new specification
   is an entry of SPECS, of Spec (060-state.ts), of NUMBER_SETTINGS (110-settings-changes.ts) and an input. */
import type { Complex } from './030-matrix.ts';
import type { Settings, Spec } from './060-state.ts';
import { stepMeasures } from './090-analysis.ts';
import type { ServoMeasures } from './097-servo.ts';
import { sOfZ } from './099-digital.ts';
import type { Result } from './102-results.ts';

/** What a specification is measured on: the response (a servo's measures, or a step response), or the poles */
interface Measured {
  m: Pick<ServoMeasures, 'overshoot' | 'rise' | 'settling'> & { error: number | null };
  maxU: number;
  poles: Complex[] | null;
}
/** A specification: its label (an English key), whether its value must be at most (≤) or at least (≥) the limit,
 *  and its value from what is measured (NaN: cannot be measured, as a response that does not settle) */
interface SpecDef {
  label: string;
  at: '≤' | '≥';
  value(x: Measured): number;
}
// the smallest damping ratio of the poles, and −(their largest real part): a pole at the origin or on the right
// has none (0)
const zetaOf = (ps: Complex[]) =>
  Math.min(...ps.map(p => (Math.hypot(p.re, p.im) < 1e-12 ? 0 : Math.max(0, -p.re / Math.hypot(p.re, p.im)))));
const sigmaOf = (ps: Complex[]) => -Math.max(...ps.map(p => p.re));

// T: the labels of the specifications in the panel
const SPECS: Record<keyof Spec, SpecDef> = {
  overshoot: { label: 'Overshoot (%)', at: '≤', value: x => x.m.overshoot },
  rise: { label: 'Rise time (s)', at: '≤', value: x => x.m.rise },
  settling: { label: 'Settling time (s)', at: '≤', value: x => x.m.settling },
  error: { label: 'Error |r − y| at the end', at: '≤', value: x => (x.m.error === null ? NaN : Math.abs(x.m.error)) },
  umax: { label: 'Largest |u|', at: '≤', value: x => x.maxU },
  zeta: { label: 'Damping ratio ζ of the poles', at: '≥', value: x => (x.poles ? zetaOf(x.poles) : NaN) },
  sigma: { label: '−(largest real part of the poles)', at: '≥', value: x => (x.poles ? sigmaOf(x.poles) : NaN) },
};

/** One specification checked: its key, label, limit, value (NaN: not measured) and whether it is met */
interface SpecCheck {
  key: keyof Spec;
  label: string;
  at: '≤' | '≥';
  limit: number;
  value: number;
  ok: boolean;
}

// the poles of the loop in s: of the digital loop mapped back from z, else of the whole loop or of the closed loop
function polesOf(r: Result): Complex[] | null {
  if (r.dig) {
    if (!r.dPoles) return null;
    const s = r.dPoles.map(z => sOfZ(z, r.dig!.T));
    return s.every(p => p !== null) ? (s as Complex[]) : null;
  }
  return r.loopEigs ?? r.closedEigs ?? r.eigs;
}
// nothing measured (a step response that does not settle, or no final value)
const NONE = { overshoot: NaN, rise: NaN, settling: NaN, error: null };
// what the response is measured on: the servo's measures, else the step response from the input to the output of io
function measuredOf(r: Result, st: Settings): Measured {
  const poles = polesOf(r),
    maxU = Math.max(0, ...r.maxU);
  if (r.measures) return { m: r.measures, maxU, poles };
  const sys = r.closed ?? r.sys,
    i = Math.min(st.io.out, sys.p - 1),
    j = Math.min(st.io.in, sys.m - 1),
    s = stepMeasures(sys, r.closedEigs ?? r.eigs, i, j);
  return {
    m: s ? { overshoot: s.overshoot, rise: s.rise, settling: s.settling, error: null } : NONE,
    maxU,
    poles,
  };
}

/** The specifications set, each checked on the results (none set: an empty list) */
export function specChecks(r: Result, st: Settings): SpecCheck[] {
  const keys = (Object.keys(SPECS) as (keyof Spec)[]).filter(k => Number.isFinite(st.spec[k]));
  if (!keys.length) return [];
  const x = measuredOf(r, st);
  return keys.map(key => {
    const d = SPECS[key],
      limit = st.spec[key],
      value = d.value(x),
      // a value equal to its limit to 4 digits meets it (as shown)
      tol = 1e-4 * Math.max(1, Math.abs(limit));
    return {
      key,
      label: d.label,
      at: d.at,
      limit,
      value,
      ok: Number.isFinite(value) && (d.at === '≤' ? value <= limit + tol : value >= limit - tol),
    };
  });
}
/** The limits drawn on the time response of a servo: the level of the largest overshoot allowed, and the settling
 *  time (none without a servo) */
export function timeGuides(r: Result, st: Settings): { x?: number; y?: number }[] {
  if (!r.measures) return [];
  const g: { x?: number; y?: number }[] = [],
    f = r.measures.final;
  if (Number.isFinite(st.spec.overshoot)) g.push({ y: f + (Math.abs(f) * st.spec.overshoot) / 100 });
  if (Number.isFinite(st.spec.settling)) g.push({ x: st.spec.settling });
  return g;
}
/** The region of the poles the specifications allow (NaN: not asked) */
export const specRegion = (st: Settings) => ({ zeta: st.spec.zeta, sigma: st.spec.sigma });
