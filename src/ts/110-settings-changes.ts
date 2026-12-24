// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The changes of the settings: the one way the page changes S =================
   Each kind of setting is a table (a choice, a number, an on/off setting, an index into the states, inputs or
   outputs) whose entries read and write one setting (by its path in SETTING_FIELDS of 063-settings-read.ts, whose
   limits and names they take) and fill in what the change needs: a new kind of control the
   poles or gain it needs, an observer its poles, the weights of several inputs, a change between the continuous and
   the discrete-time design the poles moved between s and z. The page calls these functions (tests/modules.test.ts:
   the files of the page do not assign S) and then writes S back into its inputs; every change can be tested without
   the page (tests/settings.test.ts). The changes of a whole part of the settings (the model, the matrices, the task,
   the panels, a reset) are in 112-settings-actions.ts. */
import { parseMatrix } from './040-parser.ts';
import { SPEC_KEYS, SPEC_KINDS, type SpecKey, type SpecSetting, specMax } from './054-spec-kinds.ts';
import { traitsOf } from './059-kinds.ts';
import { S, type Settings } from './060-state.ts';
import { systemOf } from './062-system-of.ts';
import { type FieldKind, putAt, SETTING_FIELDS, type SettingPath, valueAt } from './063-settings-read.ts';
import { parsePoles, polesText } from './095-feedback.ts';
import { tracksOf } from './097-servo.ts';
import { sOfZ, zOfS } from './099-digital.ts';

type Pole = { re: number; im: number };
// the poles of a text, or null when it cannot be read
const polesOf = (text: string): Pole[] | null => {
  try {
    return parsePoles(text);
  } catch {
    return null;
  }
};

/** The poles are written as z (digital control designed for the discrete-time model) */
export const discreteDesign = (st: Settings = S) => st.sample.on && st.sample.design === 'discrete';
// the number of poles the control needs: n, or n + its integrators
const ordersOf = (st: Settings) => {
  const { sys } = systemOf(st);
  return sys ? { sys, n: sys.n + (traitsOf(st.control).integrator ? tracksOf(sys, st).length : 0) } : null;
};

// when the feedback is turned on with nothing written: the poles −1, −2, …, −n (as z when designed in discrete time),
// or K = 0, or the weights Q = I and R = I as the rows of their diagonals (a Q of the wrong size, the integrator
// turned on or off, made to fit)
function defaultFeedback(st: Settings) {
  const o = ordersOf(st);
  if (!o) return;
  const { sys, n } = o;
  if (st.gainBy === 'poles' && !st.poles.trim())
    st.poles = discreteDesign(st)
      ? polesText(
          Array.from({ length: n }, (_, i) => zOfS({ re: -(i + 1), im: 0 }, st.sample.T)),
          4,
        )
      : Array.from({ length: n }, (_, i) => String(-(i + 1))).join(', ');
  if (st.gainBy === 'gain' && !st.K.trim())
    st.K = '[' + Array.from({ length: sys.m }, () => new Array(n).fill(0).join(' ')).join('; ') + ']';
  if (st.gainBy !== 'lqr') return;
  const ones = (k: number) => (k === 1 ? '1' : '[' + new Array(k).fill(1).join(' ') + ']');
  let rowsQ = -1;
  try {
    const q = parseMatrix(st.Q);
    rowsQ = q.length === 1 ? q[0].length : q.length;
  } catch {
    rowsQ = -1;
  }
  if (!st.Q.trim() || (rowsQ !== n && Math.abs(rowsQ - n) === 1)) st.Q = ones(n);
  if (!st.R.trim()) st.R = ones(sys.m);
}
// the poles made as many as the control needs: one too few gets a pole left of the others, one real pole too many
// is dropped; a list of another length is left as it is
function fitPoles(st: Settings) {
  const o = st.control === 'none' ? null : ordersOf(st),
    poles = o ? polesOf(st.poles) : null;
  if (!o || !poles) return;
  if (poles.length === o.n - 1) poles.push({ re: Math.round(Math.min(...poles.map(p => p.re))) - 1, im: 0 });
  else if (poles.length === o.n + 1 && poles.at(-1)!.im === 0) poles.pop();
  else return;
  st.poles = polesText(poles, 6);
}
// the observer turned on with no poles of the right number written: three times the real poles of the control (their
// cubes in z), then −2, −4, …, as many as the observer needs
function defaultObserver(st: Settings) {
  const { sys } = systemOf(st);
  if (!sys || st.observer === 'none') return;
  const no = st.observer === 'full' ? sys.n : sys.n - sys.p,
    have = polesOf(st.obsPoles),
    z = discreteDesign(st),
    base = st.control !== 'none' && st.gainBy === 'poles' ? (polesOf(st.poles) ?? []).filter(p => p.im === 0) : [];
  if (have && have.length === no) return;
  const poles = Array.from({ length: no }, (_, i) =>
    i < base.length
      ? { re: z ? base[i].re ** 3 : 3 * base[i].re, im: 0 }
      : z
        ? zOfS({ re: -2 * (i + 1), im: 0 }, st.sample.T)!
        : { re: -2 * (i + 1), im: 0 },
  );
  st.obsPoles = polesText(poles, z ? 4 : 6);
}
// the weights of the inputs of a placement for several inputs, when none are written: 1, 2, … (equal weights can
// leave a symmetric system, the four-tank system, uncontrollable)
function defaultWeights(st: Settings) {
  const { sys } = systemOf(st);
  if (st.placeBy === 'weights' && !st.weights.trim() && sys)
    st.weights = '[' + Array.from({ length: sys.m }, (_, i) => i + 1).join(' ') + ']';
}
// a change that may switch between the continuous and the discrete-time design moves the poles written between s and
// z (z = e^{sT}); a list that cannot be read or moved is left as it is
function changeDesign(st: Settings, change: () => void) {
  const was = discreteDesign(st);
  change();
  const toZ = discreteDesign(st);
  if (was === toZ) return;
  for (const f of ['poles', 'obsPoles'] as const) {
    const moved = polesOf(st[f])?.map(p => (toZ ? zOfS(p, st.sample.T) : sOfZ(p, st.sample.T)));
    if (moved && moved.every(p => p)) st[f] = polesText(moved as Pole[], 4);
  }
}
// a change of the control or of the way of its gain: the poles or the gain it needs filled in and fitted
const newControl = (st: Settings) => {
  defaultFeedback(st);
  fitPoles(st);
};

/** The settings written as text (matrices, polynomials, lists of poles, vectors) */
export type TextField = 'A' | 'B' | 'C' | 'D' | 'num' | 'den' | 'x0' | 'poles' | 'K' | 'weights' | 'Q' | 'R';
/** Writes a setting given as text (an error in it is shown by systemOf and the designs, not refused here) */
export function setText(f: TextField | 'obsPoles' | 'xhat0', text: string, st: Settings = S) {
  st[f] = text;
}

// an entry of a table of settings: how it is read and written (with what the change fills in)
type Entry<V> = { get(st: Settings): V; set(st: Settings, v: V): void };
// a setting of SETTING_FIELDS (063-settings-read.ts) by its path: read and written there, or written by set (to fill
// in what the change needs)
const at = <V>(path: SettingPath, set?: (st: Settings, v: V) => void): Entry<V> => ({
  get: st => valueAt(st, path) as V,
  set: set ?? ((st, v) => putAt(st, path, v)),
});
// a choice: the names it takes are those of its field
const choice = (path: SettingPath, set?: (st: Settings, v: string) => void) => {
  const f: FieldKind = SETTING_FIELDS[path];
  if (f.kind !== 'choice') throw new Error(`${path} is not a choice`);
  return { ...at<string>(path, set), names: f.names as Record<string, string> };
};
/** The choices of the settings, with the table of names each takes its values from (SETTING_FIELDS) */
export const CHOICE_SETTINGS = {
  realization: choice('realization'),
  input: choice('input'),
  control: choice('control', (st, v) => newControl(Object.assign(st, { control: v }))),
  gainBy: choice('gainBy', (st, v) => newControl(Object.assign(st, { gainBy: v }))),
  placeBy: choice('placeBy', (st, v) => defaultWeights(Object.assign(st, { placeBy: v }))),
  observer: choice('observer', (st, v) => defaultObserver(Object.assign(st, { observer: v }))),
  distKind: choice('dist.kind'),
  // the section of the settings shown (the menu System setup)
  card: choice('card'),
  design: choice('sample.design', (st, v) => changeDesign(st, () => putAt(st, 'sample.design', v))),
};
/** Sets a choice; a value that is not one of its names is refused (false) */
export function setChoice(k: keyof typeof CHOICE_SETTINGS, v: string, st: Settings = S): boolean {
  const c = CHOICE_SETTINGS[k];
  if (!Object.hasOwn(c.names, v)) return false;
  c.set(st, v);
  return true;
}

// a number: how it is read from its text (null: refused, the setting kept)
type NumberEntry = Entry<number> & { read(text: string): number | null };
/** A number from its text: an empty text is no value (NaN) */
export const given = (text: string) => (text.trim() === '' ? NaN : Number(text));
const when = (ok: (x: number) => boolean) => (text: string) =>
    Number.isFinite(given(text)) && ok(given(text)) ? given(text) : null,
  // a specification left empty (or not positive) is not checked (NaN); a noise or a step of the A/D conversion left
  // empty (or negative) is none (0)
  orNaN = (text: string) => (given(text) > 0 ? given(text) : NaN),
  orZero = (text: string) => (given(text) >= 0 ? given(text) : 0);
// a number of SETTING_FIELDS: read from its text within the limits of its field, or as read says
const number = (path: SettingPath, read?: NumberEntry['read']): NumberEntry => {
  const f: FieldKind = SETTING_FIELDS[path];
  if (f.kind !== 'number') throw new Error(`${path} is not a number`);
  return { ...at<number>(path), read: read ?? when(f.ok) };
};
// the numbers of the design specifications (054-spec-kinds.ts), by the keys of their settings: positive, at most their
// largest value (above: refused), empty for none
function specNumbers() {
  const entry = (k: SpecKey): NumberEntry => ({
    get: st => st.spec[k],
    set: (st, v) => void (st.spec[k] = v),
    read: text => (given(text) > specMax(k) ? null : orNaN(text)),
  });
  return Object.fromEntries(SPEC_KEYS.map(k => [SPEC_KINDS[k].setting, entry(k)])) as Record<SpecSetting, NumberEntry>;
}
/** The numbers of the settings, each with the values it takes */
export const NUMBER_SETTINGS = {
  amp: number('amp'),
  freq: number('freq'),
  tEnd: number('tEnd'),
  ...specNumbers(),
  noise: number('noise', orZero),
  distAmp: number('dist.amp'),
  distT0: number('dist.t0'),
  distFreq: number('dist.freq'),
  sampleT: number('sample.T'),
  quant: number('sample.quant', orZero),
  satMax: number('sat.max'),
};
/** Sets a number from the text written; a text it does not take is refused (false) */
export function setNumber(k: keyof typeof NUMBER_SETTINGS, text: string, st: Settings = S): boolean {
  const e = NUMBER_SETTINGS[k],
    v = e.read(text);
  if (v === null) return false;
  e.set(st, v);
  return true;
}

const flag = (path: SettingPath, set?: (st: Settings, v: boolean) => void) => {
  if (SETTING_FIELDS[path].kind !== 'flag') throw new Error(`${path} is not on or off`);
  return at<boolean>(path, set);
};
/** The settings turned on or off */
export const FLAG_SETTINGS = {
  plotX: flag('plot.x'),
  plotY: flag('plot.y'),
  plotU: flag('plot.u'),
  compare: flag('compare'),
  // the plant starts equal to the model, to be changed from there
  mismatch: flag('mismatch', (st, v) => {
    st.mismatch = v;
    if (v && st.params[st.model]) st.plantParams[st.model] = { ...st.params[st.model] };
  }),
  sampled: flag('sample.on', (st, v) => changeDesign(st, () => (st.sample.on = v))),
  delay: flag('sample.delay'),
  saturated: flag('sat.on'),
};
/** Turns a setting on or off */
export function setFlag(k: keyof typeof FLAG_SETTINGS, on: boolean, st: Settings = S) {
  FLAG_SETTINGS[k].set(st, on);
}

const index = (get: (st: Settings) => number, set: (st: Settings, v: number) => void) =>
  ({ get, set }) as Entry<number>;
/** The settings that choose a state, an input or an output (0, 1, …; the output of a servo also −1, all) */
export const INDEX_SETTINGS = {
  ch: index(
    st => st.ch,
    (st, v) => void (st.ch = v),
  ),
  tfIn: index(
    st => st.io.in,
    (st, v) => void (st.io.in = v),
  ),
  tfOut: index(
    st => st.io.out,
    (st, v) => void (st.io.out = v),
  ),
  phaseX: index(
    st => st.phase.x,
    (st, v) => void (st.phase.x = v),
  ),
  phaseY: index(
    st => st.phase.y,
    (st, v) => void (st.phase.y = v),
  ),
  // the outputs followed change the number of integrators, and so of the poles
  track: index(
    st => st.track,
    (st, v) => newControl(Object.assign(st, { track: v })),
  ),
  distCh: index(
    st => st.dist.ch,
    (st, v) => void (st.dist.ch = v),
  ),
};
/** Sets an index; one that is not a whole number from 0 (from −1 for the outputs followed) is refused (false) */
export function setIndex(k: keyof typeof INDEX_SETTINGS, i: number, st: Settings = S): boolean {
  if (!Number.isInteger(i) || i < (k === 'track' ? -1 : 0)) return false;
  INDEX_SETTINGS[k].set(st, i);
  return true;
}
