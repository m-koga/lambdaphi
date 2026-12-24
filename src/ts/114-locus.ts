// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The locus of the poles as a parameter changes =================
   The poles of the closed loop (without control, the eigenvalues of A) as one parameter goes from 1/100 to 100 times
   its value, as the parameter root locus of SigmaOmega: the gain K (and the integrator's) times k with the same
   design, the weight R of LQR times ρ (designed again for each ρ), or a parameter of the example model with the
   controller kept (how robust the design is). The value of a point can be put in the settings: K × k as the gain
   written, R × ρ as the weight, or the parameter. Digital control is not drawn: these are the poles in s of the
   continuous-time design. */
import { type Complex, eig, type Mat } from './030-matrix.ts';
import { matrixText, parseMatrix } from './040-parser.ts';
import { modelOf } from './050-models.ts';
import { traitsOf } from './059-kinds.ts';
import { type Settings } from './060-state.ts';
import { systemOf } from './062-system-of.ts';
import type { ParamChange } from './112-settings-actions.ts';
import { type Servo, servoOf, servoPoles } from './097-servo.ts';

/** A parameter of the locus: the gain ('gain'), the weight R ('rho'), or a parameter of the model ('p:' + symbol) */
export type LocusParam = 'gain' | 'rho' | `p:${string}`;
/** The locus: the values of the factor (1/100 … 100), the poles at each, and the poles at the factor 1 */
export interface Locus {
  factors: number[];
  poles: Complex[][];
  now: Complex[];
}

// the controller of the settings with the model of the settings (null: no control, or an error)
const servoNow = (st: Settings): Servo | null => {
  const sys = systemOf(st).sys;
  return sys ? (servoOf(sys, st)?.servo ?? null) : null;
};
// the gains of a controller times k
const scaled = (s: Servo, k: number): Servo => ({
  ...s,
  K: s.K && s.K.map(r => r.map(x => k * x)),
  Kz: s.Kz && s.Kz.map(r => r.map(x => k * x)),
});

// T: the names of the gain and of the weight as parameters of the locus
const LOCUS_NAMES = { gain: 'Gain K × k', rho: 'Weight R × ρ (LQR)' };

/** The parameters of the locus the settings offer, with their names (English keys, or the model's own names) */
export function locusParams(st: Settings): { key: LocusParam; name: string }[] {
  const out: { key: LocusParam; name: string }[] = [];
  if (st.control !== 'none' && servoNow(st)?.K) out.push({ key: 'gain', name: LOCUS_NAMES.gain });
  if (st.control !== 'none' && st.gainBy === 'lqr') out.push({ key: 'rho', name: LOCUS_NAMES.rho });
  for (const p of modelOf(st.model)?.params ?? []) out.push({ key: `p:${p.sym}`, name: p.name });
  return out;
}
// the settings with a parameter of the model times f
function withParam(st: Settings, sym: string, f: number): Settings {
  const values = st.params[st.model] ?? {};
  return { ...st, params: { ...st.params, [st.model]: { ...values, [sym]: values[sym] * f } } };
}
// the poles at the factor f of a parameter (null: none, as a model that has no system there)
function polesAt(st: Settings, key: LocusParam, f: number, servo: Servo | null): Complex[] | null {
  if (key === 'gain') {
    const sys = systemOf(st).sys;
    return sys && servo ? servoPoles(sys, scaled(servo, f)) : null;
  }
  if (key === 'rho') {
    const next = { ...st, R: rhoText(st, f) },
      sys = systemOf(next).sys,
      s = sys && servoOf(sys, next)?.servo;
    return sys && s ? servoPoles(sys, s) : null;
  }
  const sys = systemOf(withParam(st, key.slice(2), f)).sys;
  if (!sys) return null;
  return servo ? servoPoles(sys, servo) : eig(sys.A);
}

/** The locus of the poles of a parameter, at count factors from 1/100 to 100 (log-spaced) */
export function locusOf(st: Settings, key: LocusParam, count = 161): Locus | null {
  const servo = st.control === 'none' ? null : servoNow(st);
  if ((key === 'gain' || key === 'rho') && !servo) return null;
  const now = polesAt(st, key, 1, servo);
  if (!now) return null;
  const factors: number[] = [],
    poles: Complex[][] = [];
  for (let i = 0; i < count; i++) {
    const f = 10 ** (-2 + (4 * i) / (count - 1));
    try {
      const p = polesAt(st, key, f, servo);
      if (p && p.every(z => Number.isFinite(z.re) && Number.isFinite(z.im))) {
        factors.push(f);
        poles.push(p);
      }
    } catch {
      // a factor where the design fails (as an LQR that has no solution) is left out
    }
  }
  return { factors, poles, now };
}

// R times ρ, as the text of the setting
function rhoText(st: Settings, f: number): string {
  const sys = systemOf(st).sys,
    m = sys ? sys.m : 1,
    text = st.R.trim();
  let R: Mat;
  try {
    R = text ? parseMatrix(text) : [Array.from({ length: m }, () => 1)];
  } catch {
    return st.R;
  }
  return matrixText(
    R.map(r => r.map(x => x * f)),
    x => String(Number(x.toPrecision(6))),
  );
}
/** The change of the settings that puts the factor f of a parameter in them: the gain written (K × k, with the
 *  integrator's gains for an integral servo), the weight R × ρ, or the parameter (null: nothing to put) */
export function locusChange(st: Settings, key: LocusParam, f: number): ParamChange | null {
  if (key === 'rho') return { R: rhoText(st, f) };
  if (key === 'gain') {
    const s = servoNow(st);
    if (!s?.K) return null;
    const k = scaled(s, f),
      M = traitsOf(s.mode).integrator ? k.K!.map((r, i) => [...r, ...k.Kz![i]]) : k.K!;
    return { K: matrixText(M, x => String(Number(x.toPrecision(6)))) };
  }
  const sym = key.slice(2),
    v = st.params[st.model]?.[sym];
  return v === undefined ? null : { sym, value: String(Number((v * f).toPrecision(6))) };
}
