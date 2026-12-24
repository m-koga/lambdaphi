// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The sweep of a parameter: the settings run for several values =================
   As the parameter sweep of SigmaOmega: one parameter (those of the pole locus, 114-locus.ts: the gain K × k, the
   weight R × ρ of LQR, or a parameter of the example model, written as its value) takes up to SWEEP_MAX values, and
   the settings are run for each: the responses to compare and, for each value, the poles, whether they are stable,
   the measures of the response the design specifications are measured on, the largest |u| and whether the
   specifications are met. A value is put in the settings as the pole locus puts a factor. */
import type { Complex } from './030-matrix.ts';
import type { Settings } from './060-state.ts';
import { stabilityOf } from './070-response.ts';
import { runSettings } from './100-run.ts';
import { type Result, resultOf } from './102-results.ts';
import { polesOf, responseOf, specChecks } from './109-specs.ts';
import type { ParamChange } from './112-settings-actions.ts';
import { locusChange, type LocusParam } from './114-locus.ts';

/** The most values of a sweep */
const SWEEP_MAX = 8;
/** The change of the settings that puts a value in them (as locusChange of 114-locus.ts) */
type SweepChange = ParamChange;
/** The run of one value: its results (null: the settings have an error there) and what the table shows */
export interface SweepRow {
  value: number;
  change: SweepChange | null;
  r: Result | null;
  poles: Complex[] | null;
  stable: 'stable' | 'boundary' | 'unstable' | null;
  overshoot: number;
  settling: number;
  maxU: number;
  /** all the specifications met (null: none set) */
  specs: boolean | null;
}

/** The value of a parameter now: 1 for the factors of the gain and of the weight */
export function sweepNow(st: Settings, key: LocusParam): number {
  return key.startsWith('p:') ? (st.params[st.model]?.[key.slice(2)] ?? NaN) : 1;
}
/** The values a sweep starts with: ×0.5, ×1, ×2, ×4 of the value now (as SigmaOmega) */
export function sweepDefaults(st: Settings, key: LocusParam): number[] {
  const v = sweepNow(st, key),
    base = Number.isFinite(v) && v !== 0 ? v : 1;
  return [0.5, 1, 2, 4].map(f => Number((f * base).toPrecision(4)));
}
/** The values written (separated by spaces, commas or semicolons): finite, different, at most SWEEP_MAX; a factor of
 *  the gain or of the weight positive */
export function parseSweep(text: string, key: LocusParam): number[] {
  const vals = text
    .split(/[\s,;、，]+/)
    .filter(Boolean)
    .map(Number)
    .filter(x => Number.isFinite(x) && (key.startsWith('p:') || x > 0));
  return [...new Set(vals)].slice(0, SWEEP_MAX);
}

/** The change of the settings that puts a value of the parameter in them (null: nothing to put) */
function sweepChange(st: Settings, key: LocusParam, value: number): SweepChange | null {
  if (key.startsWith('p:')) {
    const sym = key.slice(2);
    return st.params[st.model]?.[sym] === undefined ? null : { sym, value: String(value) };
  }
  return locusChange(st, key, value);
}
/** The settings st with a change put in them (a copy: st is not changed) */
function withChange(st: Settings, c: SweepChange): Settings {
  const next = structuredClone(st);
  if ('K' in c) {
    next.gainBy = 'gain';
    next.K = c.K;
  } else if ('R' in c) next.R = c.R;
  else next.params[next.model] = { ...next.params[next.model], [c.sym]: Number(c.value) };
  return next;
}

// the run of the settings with one value
function rowOf(st: Settings, key: LocusParam, value: number): SweepRow {
  const change = sweepChange(st, key, value),
    none = { poles: null, stable: null, overshoot: NaN, settling: NaN, maxU: NaN, specs: null };
  if (!change) return { value, change, r: null, ...none };
  const next = withChange(st, change);
  let r: Result | null = null;
  try {
    r = resultOf(runSettings(next), next);
  } catch {
    r = null;
  }
  if (!r) return { value, change, r, ...none };
  const poles = polesOf(r),
    resp = responseOf(r, next),
    checks = specChecks(r, next);
  return {
    value,
    change,
    r,
    poles,
    stable: poles ? stabilityOf(poles) : null,
    overshoot: resp?.m.overshoot ?? NaN,
    settling: resp?.m.settling ?? NaN,
    maxU: Math.max(0, ...r.maxU),
    specs: checks.length ? checks.every(c => c.ok) : null,
  };
}

/** The sweep: the settings run for each value of the parameter */
export function sweepOf(st: Settings, key: LocusParam, values: number[]): SweepRow[] {
  return values.slice(0, SWEEP_MAX).map(v => rowOf(st, key, v));
}
