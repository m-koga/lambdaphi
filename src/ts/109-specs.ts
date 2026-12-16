// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The design specifications: each limit checked, ✓ or ✗ =================
   The specifications of the settings (S.spec; NaN: not checked) checked on the results: the response of a servo
   system on the output followed (its measures), otherwise the step response from the input to the output chosen for
   the transfer function (io), of the closed loop when there is a control; the largest |u| on the response shown;
   the damping ratio and the real parts on the poles of the closed loop (with an observer, of the whole loop; with
   digital control, the poles of its loop mapped back to s = ln z / T). The limits drawn on the plots: the overshoot and
   the settling time on the time response of a servo, the region of the poles on the eigenvalues. A new specification
   is an entry of SPEC_KINDS (054-spec-kinds.ts) and its measure in MEASURES here. */
import type { Complex } from './030-matrix.ts';
import { SPEC_KEYS, SPEC_KINDS, type SpecKey } from './054-spec-kinds.ts';
import type { Settings } from './060-state.ts';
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
// the smallest damping ratio of the poles, and −(their largest real part): a pole at the origin or on the right
// has none (0)
const zetaOf = (ps: Complex[]) =>
  Math.min(...ps.map(p => (Math.hypot(p.re, p.im) < 1e-12 ? 0 : Math.max(0, -p.re / Math.hypot(p.re, p.im)))));
const sigmaOf = (ps: Complex[]) => -Math.max(...ps.map(p => p.re));

/** The measure of each specification of SPEC_KINDS (054-spec-kinds.ts) from what is measured (NaN: cannot be
 *  measured, as a response that does not settle) */
const MEASURES: Record<SpecKey, (x: Measured) => number> = {
  overshoot: x => x.m.overshoot,
  rise: x => x.m.rise,
  settling: x => x.m.settling,
  error: x => (x.m.error === null ? NaN : Math.abs(x.m.error)),
  umax: x => x.maxU,
  zeta: x => (x.poles ? zetaOf(x.poles) : NaN),
  sigma: x => (x.poles ? sigmaOf(x.poles) : NaN),
};

/** One specification checked: its key, label, limit, value (NaN: not measured) and whether it is met */
interface SpecCheck {
  key: SpecKey;
  label: string;
  at: '≤' | '≥';
  limit: number;
  value: number;
  ok: boolean;
}

/** The poles of the loop in s: of the digital loop mapped back from z, else of the whole loop or of the closed loop */
export function polesOf(r: Result): Complex[] | null {
  if (r.dig) {
    if (!r.dPoles) return null;
    const s = r.dPoles.map(z => sOfZ(z, r.dig!.T));
    return s.every(p => p !== null) ? (s as Complex[]) : null;
  }
  return r.loopEigs ?? r.closedEigs ?? r.eigs;
}
/** The response the specifications are measured on: a servo's output followed, else the step response from the
 *  input to the output of io (of the closed loop when there is a control); its measures, and its output divided by
 *  its final value (null: no final value, as an unstable system) */
export function responseOf(
  r: Result,
  st: Settings,
): { servo: boolean; m: Measured['m']; peak: number; t: number[]; y: number[] } | null {
  if (r.measures && r.servo) {
    const f = r.measures.final,
      k = r.servo.track;
    return { servo: true, m: r.measures, peak: NaN, t: r.response.t, y: r.response.y.map(v => v[k] / f) };
  }
  const sys = r.closed ?? r.sys,
    i = Math.min(st.io.out, sys.p - 1),
    j = Math.min(st.io.in, sys.m - 1),
    s = stepMeasures(sys, r.closedEigs ?? r.eigs, i, j);
  if (!s) return null;
  return {
    servo: false,
    m: { overshoot: s.overshoot, rise: s.rise, settling: s.settling, error: null },
    peak: s.overshoot > 0 ? s.peakTime : NaN,
    t: s.t,
    y: s.y.map(v => v / s.final),
  };
}
// what the specifications are measured on (nothing measured: NaN)
function measuredOf(r: Result, st: Settings): Measured {
  const resp = responseOf(r, st);
  return {
    m: resp ? resp.m : { overshoot: NaN, rise: NaN, settling: NaN, error: null },
    maxU: Math.max(0, ...r.maxU),
    poles: polesOf(r),
  };
}

/** The specifications set, each checked on the results (none set: an empty list) */
export function specChecks(r: Result, st: Settings): SpecCheck[] {
  const keys = SPEC_KEYS.filter(k => Number.isFinite(st.spec[k]));
  if (!keys.length) return [];
  const x = measuredOf(r, st);
  return keys.map(key => {
    const d = SPEC_KINDS[key],
      limit = st.spec[key],
      value = MEASURES[key](x),
      // a value equal to its limit to 4 digits meets it (as shown)
      tol = 1e-4 * Math.max(1, Math.abs(limit));
    return {
      key,
      label: d.name,
      at: d.at,
      limit,
      value,
      ok: Number.isFinite(value) && (d.at === '≤' ? value <= limit + tol : value >= limit - tol),
    };
  });
}
/** The limits drawn on the time response of a servo: the level of the largest overshoot allowed, and the settling
 *  time (none without a servo) */
function timeGuides(r: Result, st: Settings): { x?: number; y?: number }[] {
  if (!r.measures) return [];
  const g: { x?: number; y?: number }[] = [],
    f = r.measures.final;
  if (Number.isFinite(st.spec.overshoot)) g.push({ y: f + (Math.abs(f) * st.spec.overshoot) / 100 });
  if (Number.isFinite(st.spec.settling)) g.push({ x: st.spec.settling });
  return g;
}
/** The region of the poles the specifications allow (NaN: not asked) */
const specRegion = (st: Settings) => ({ zeta: st.spec.zeta, sigma: st.spec.sigma });
/** The limits of the specifications drawn on the plots: on the time response (of a servo) and on the poles */
export const specLimits = (r: Result, st: Settings) => ({ guides: timeGuides(r, st), region: specRegion(st) });
