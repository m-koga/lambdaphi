// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The changes of the settings: the one way the page changes S =================
   Each kind of setting is a table (a choice, a number, an on/off setting, an index into the states, inputs or
   outputs) whose entries read and write one setting and fill in what the change needs: a new kind of control the
   poles or gain it needs, an observer its poles, the weights of several inputs, a change between the continuous and
   the discrete-time design the poles moved between s and z. The page calls these functions (tests/modules.test.ts:
   the files of the page do not assign S) and then writes S back into its inputs; every change can be tested without
   the page (tests/settings.test.ts). */
import type { Mat } from './030-matrix.ts';
import { matrixText, parseMatrix } from './040-parser.ts';
import { isModelKey, modelOf } from './050-models.ts';
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import { DIST_NAMES, INPUT_NAMES } from './058-signals.ts';
import {
  CARD_NAMES,
  CONTROL_NAMES,
  DESIGN_NAMES,
  GAIN_BY_NAMES,
  OBSERVER_NAMES,
  PLACE_BY_NAMES,
  REALIZATION_NAMES,
  TASK_KINDS,
} from './059-kinds.ts';
import { defaultSettings, S, type Settings, systemOf } from './060-state.ts';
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
  return sys ? { sys, n: sys.n + (st.control === 'integral' ? tracksOf(sys, st).length : 0) } : null;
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
const choice = <K extends string>(
  names: Record<K, string>,
  get: (st: Settings) => K,
  set: (st: Settings, v: K) => void,
) => ({ names, get, set }) as Entry<string> & { names: Record<string, string> };
/** The choices of the settings, with the table of names each takes its values from (059-kinds.ts, 058-signals.ts) */
export const CHOICE_SETTINGS = {
  realization: choice(
    REALIZATION_NAMES,
    st => st.realization,
    (st, v) => void (st.realization = v),
  ),
  input: choice(
    INPUT_NAMES,
    st => st.input,
    (st, v) => void (st.input = v),
  ),
  control: choice(
    CONTROL_NAMES,
    st => st.control,
    (st, v) => newControl(Object.assign(st, { control: v })),
  ),
  gainBy: choice(
    GAIN_BY_NAMES,
    st => st.gainBy,
    (st, v) => newControl(Object.assign(st, { gainBy: v })),
  ),
  placeBy: choice(
    PLACE_BY_NAMES,
    st => st.placeBy,
    (st, v) => defaultWeights(Object.assign(st, { placeBy: v })),
  ),
  observer: choice(
    OBSERVER_NAMES,
    st => st.observer,
    (st, v) => defaultObserver(Object.assign(st, { observer: v })),
  ),
  distKind: choice(
    DIST_NAMES,
    st => st.dist.kind,
    (st, v) => void (st.dist.kind = v),
  ),
  // the section of the settings shown (the menu System setup)
  card: choice(
    CARD_NAMES,
    st => st.card,
    (st, v) => void (st.card = v),
  ),
  design: choice(
    DESIGN_NAMES,
    st => st.sample.design,
    (st, v) => changeDesign(st, () => (st.sample.design = v)),
  ),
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
const number = (get: (st: Settings) => number, set: (st: Settings, v: number) => void, read: NumberEntry['read']) =>
  ({ get, set, read }) as NumberEntry;
const given = (text: string) => (text.trim() === '' ? NaN : Number(text)),
  when = (ok: (x: number) => boolean) => (text: string) =>
    Number.isFinite(given(text)) && ok(given(text)) ? given(text) : null,
  // a specification left empty (or not positive) is not checked (NaN); a noise or a step of the A/D conversion left
  // empty (or negative) is none (0)
  orNaN = (text: string) => (given(text) > 0 ? given(text) : NaN),
  orZero = (text: string) => (given(text) >= 0 ? given(text) : 0);
/** The numbers of the settings, each with the values it takes */
export const NUMBER_SETTINGS = {
  amp: number(
    st => st.amp,
    (st, v) => void (st.amp = v),
    when(() => true),
  ),
  freq: number(
    st => st.freq,
    (st, v) => void (st.freq = v),
    when(x => x > 0),
  ),
  tEnd: number(
    st => st.tEnd,
    (st, v) => void (st.tEnd = v),
    when(x => x > 0 && x <= 1e6),
  ),
  overshoot: number(
    st => st.spec.overshoot,
    (st, v) => void (st.spec.overshoot = v),
    orNaN,
  ),
  settling: number(
    st => st.spec.settling,
    (st, v) => void (st.spec.settling = v),
    orNaN,
  ),
  umax: number(
    st => st.spec.umax,
    (st, v) => void (st.spec.umax = v),
    orNaN,
  ),
  noise: number(
    st => st.noise,
    (st, v) => void (st.noise = v),
    orZero,
  ),
  distAmp: number(
    st => st.dist.amp,
    (st, v) => void (st.dist.amp = v),
    when(() => true),
  ),
  distT0: number(
    st => st.dist.t0,
    (st, v) => void (st.dist.t0 = v),
    when(x => x >= 0),
  ),
  distFreq: number(
    st => st.dist.freq,
    (st, v) => void (st.dist.freq = v),
    when(x => x >= 0),
  ),
  sampleT: number(
    st => st.sample.T,
    (st, v) => void (st.sample.T = v),
    when(x => x > 0 && x <= 1e3),
  ),
  quant: number(
    st => st.sample.quant,
    (st, v) => void (st.sample.quant = v),
    orZero,
  ),
  satMax: number(
    st => st.sat.max,
    (st, v) => void (st.sat.max = v),
    when(x => x > 0),
  ),
};
/** Sets a number from the text written; a text it does not take is refused (false) */
export function setNumber(k: keyof typeof NUMBER_SETTINGS, text: string, st: Settings = S): boolean {
  const e = NUMBER_SETTINGS[k],
    v = e.read(text);
  if (v === null) return false;
  e.set(st, v);
  return true;
}

const flag = (get: (st: Settings) => boolean, set: (st: Settings, v: boolean) => void) =>
  ({ get, set }) as Entry<boolean>;
/** The settings turned on or off */
export const FLAG_SETTINGS = {
  plotX: flag(
    st => st.plot.x,
    (st, v) => void (st.plot.x = v),
  ),
  plotY: flag(
    st => st.plot.y,
    (st, v) => void (st.plot.y = v),
  ),
  plotU: flag(
    st => st.plot.u,
    (st, v) => void (st.plot.u = v),
  ),
  compare: flag(
    st => st.compare,
    (st, v) => void (st.compare = v),
  ),
  // the plant starts equal to the model, to be changed from there
  mismatch: flag(
    st => st.mismatch,
    (st, v) => {
      st.mismatch = v;
      if (v && st.params[st.model]) st.plantParams[st.model] = { ...st.params[st.model] };
    },
  ),
  sampled: flag(
    st => st.sample.on,
    (st, v) => changeDesign(st, () => (st.sample.on = v)),
  ),
  delay: flag(
    st => st.sample.delay,
    (st, v) => void (st.sample.delay = v),
  ),
  saturated: flag(
    st => st.sat.on,
    (st, v) => void (st.sat.on = v),
  ),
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

/** Chooses the system: an example model (with its own end time, as the slow four-tank system), 'custom' or 'tf' */
export function setModel(key: string, st: Settings = S): boolean {
  if (!isModelKey(key)) return false;
  st.model = key;
  const end = modelOf(key)?.tEnd;
  if (end) st.tEnd = end;
  return true;
}
/** Sets a parameter of the model (plant: of the plant simulated when it differs); an empty text is no value (NaN) */
export function setParam(sym: string, text: string, plant = false, st: Settings = S) {
  const values = (plant ? st.plantParams : st.params)[st.model];
  if (values && sym in values) values[sym] = given(text);
}
/** Makes matrices the user's own system ('custom'), to edit them */
export function useMatrices(m: { A: Mat; B: Mat; C: Mat; D: Mat }, st: Settings = S) {
  const num12 = (x: number) => String(Number(x.toPrecision(12)) + 0);
  for (const f of ['A', 'B', 'C', 'D'] as const) st[f] = matrixText(m[f], num12);
  st.model = 'custom';
}
/** Sets the design task worked on: its kind and number (1–9999; another number is refused, false) */
export function setTask(kind: string, n: number, st: Settings = S): boolean {
  if (!(TASK_KINDS as readonly string[]).includes(kind) || !Number.isInteger(n) || n < 1 || n > 9999) return false;
  st.task = { kind: kind as Settings['task']['kind'], n };
  return true;
}
/** Shows a panel or not (the menu Plots to show); the panels stay in the order of the page */
export function setPanel(id: PanelId, on: boolean, st: Settings = S) {
  st.panels = PANEL_IDS.filter(p => (p === id ? on : st.panels.includes(p)));
}
/** Puts every setting back to its default */
export function resetSettings(st: Settings = S) {
  Object.assign(st, defaultSettings());
}
