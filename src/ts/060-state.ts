// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings S, and the system they define =================
   S holds everything the user sets (and a scenario or a link holds): the system (an example model with its parameters,
   or the matrices written by the user), the initial state, the input and the time span. systemOf() reads the system
   from the settings: the matrices with their sizes and the names of the states, inputs and outputs, or the errors of
   the texts, by field. */
import { eye, type Mat, rows, cols, zeros } from './030-matrix.ts';
import { asError, InputError, parseMatrix } from './040-parser.ts';
import { defaultParams, isModelKey, type ModelKey, modelOf } from './050-models.ts';
import { type Realization, realize } from './055-poly.ts';
import { DIST_KINDS, type DistKind, INPUT_KINDS, type InputKind } from './058-signals.ts';
import { QUIZ_KINDS, type QuizKind } from './056-quiz-kinds.ts';
import { FIRST_PANELS, PANEL_IDS, type PanelId } from './057-panels.ts';
import {
  type Control,
  type Design,
  type GainBy,
  type ObserverKind,
  PLACE_BY_NAMES,
  CONTROL_NAMES,
  GAIN_BY_NAMES,
  OBSERVER_NAMES,
  DESIGN_NAMES,
  CARD_NAMES,
  type CardKey,
  type PlaceBy,
  type TaskKind,
  TASK_KINDS,
} from './059-kinds.ts';

export interface Sampling {
  /** the plant driven through a zero-order hold, the controller computed at the sampling times */
  on: boolean;
  /** the sampling period (s) */
  T: number;
  design: Design;
  /** the input computed at a sample is applied at the next one */
  delay: boolean;
  /** the step of the A/D conversion of the measurements (0: none) */
  quant: number;
}
/** The design specifications: each a limit (NaN: not checked) */
export interface Spec {
  overshoot: number;
  rise: number;
  settling: number;
  error: number;
  umax: number;
  zeta: number;
  sigma: number;
}
export interface Settings {
  model: ModelKey;
  /** the values of the parameters of each model, by the key of the model and the symbol of the parameter */
  params: Record<string, Record<string, number>>;
  /** the matrices of the system 'custom', as the user wrote them */
  A: string;
  B: string;
  C: string;
  D: string;
  /** the transfer function of the system 'tf': its numerator and denominator (coefficients in descending powers of s),
   *  and the canonical form that realizes it */
  num: string;
  den: string;
  realization: Realization;
  /** the input and output of the transfer function shown (0, 1, …) */
  io: { in: number; out: number };
  /** the initial state x(0) (empty: zero) */
  x0: string;
  /** the input: its kind, amplitude, angular frequency (rad/s, sine) and the input it is applied to (0, 1, …) */
  input: InputKind;
  amp: number;
  freq: number;
  ch: number;
  /** the end of the time span of the response (s) */
  tEnd: number;
  /** the curves of the time response: the states, the outputs, the inputs */
  plot: { x: boolean; y: boolean; u: boolean };
  /** the response of the model before linearization too (the models that have one) */
  compare: boolean;
  /** the states on the axes of the phase plane (0, 1, …) */
  phase: { x: number; y: number };
  /** the control, how its gain is given, the poles of the closed loop (as "-2, -3, -1±2j") and the gain K */
  control: Control;
  gainBy: GainBy;
  poles: string;
  K: string;
  /** pole placement for several inputs (Chapter 14): the smallest gain found ('auto'), or the inputs joined by the
   *  weights written ('weights', the method of the textbook) */
  placeBy: PlaceBy;
  weights: string;
  /** the weights of LQR (Chapter 11): Q of the states (n × n, or the row of its diagonal), R of the inputs */
  Q: string;
  R: string;
  /** a servo system (control 'precomp' or 'integral'): the output that follows the reference (the input set above) */
  track: number;
  /** the disturbance added to the input ch of the plant: its kind, amplitude, start time and angular frequency */
  dist: { kind: DistKind; amp: number; t0: number; freq: number; ch: number };
  /** whether the plant simulated has parameters of its own (plantParams), while the design uses params */
  mismatch: boolean;
  plantParams: Record<string, Record<string, number>>;
  /** the design specifications (NaN: not checked): overshoot (%), rise time (s), settling time (s), error r − y at
   *  the end (its size), largest |u|, the smallest damping ratio of the poles, and −(the largest real part) */
  spec: Spec;
  /** the observer, its poles (as the poles of the control), the initial estimate x̂(0), and the standard deviation
   *  of the noise added to every measured output */
  observer: ObserverKind;
  obsPoles: string;
  xhat0: string;
  noise: number;
  /** the saturation of the input of the plant: each |u_i| at most max */
  sat: { on: boolean; max: number };
  sample: Sampling;
  /** the design task worked on (graded on every change), and its number */
  task: { kind: TaskKind; n: number };
  /** the self-check exercise worked on, and its number (the same number always gives the same problem) */
  quiz: { kind: QuizKind; n: number };
  /** the section of the settings shown (the menu System setup) */
  card: CardKey;
  /** the name and the task of the scenario (shown above the panels when they are not empty) */
  scenario: { title: string; text: string };
  /** the panels shown (the menu Plots to show), in the order of the page */
  panels: PanelId[];
}
/** The longest name and task of a scenario (characters) */
export const SCENARIO_TITLE_MAX = 200;
export const SCENARIO_TEXT_MAX = 4000;
/** The largest number of states */
const MAX_STATES = 20;

export const defaultSettings = (): Settings => ({
  model: 'dcmotor',
  params: defaultParams(),
  A: '[0 1; -2 -3]',
  B: '[0; 1]',
  C: '[1 0]',
  D: '',
  num: '[1]',
  den: '[1 3 2]',
  realization: 'controllable',
  io: { in: 0, out: 0 },
  x0: '',
  input: 'step',
  amp: 1,
  freq: 1,
  ch: 0,
  tEnd: 5,
  plot: { x: true, y: false, u: false },
  compare: false,
  phase: { x: 0, y: 1 },
  control: 'none',
  gainBy: 'poles',
  poles: '',
  K: '',
  placeBy: 'auto',
  weights: '',
  Q: '',
  R: '',
  track: 0,
  dist: { kind: 'none', amp: 1, t0: 1, freq: 1, ch: 0 },
  mismatch: false,
  plantParams: defaultParams(),
  spec: { overshoot: NaN, rise: NaN, settling: NaN, error: NaN, umax: NaN, zeta: NaN, sigma: NaN },
  observer: 'none',
  obsPoles: '',
  xhat0: '',
  noise: 0,
  sat: { on: false, max: 1 },
  sample: { on: false, T: 0.1, design: 'continuous', delay: false, quant: 0 },
  task: { kind: 'none', n: 1 },
  quiz: { kind: 'none', n: 1 },
  card: 'plant',
  scenario: { title: '', text: '' },
  panels: [...FIRST_PANELS],
});
/** The current settings (changed in place by the page and by applySettings) */
export const S: Settings = defaultSettings();

/** The system defined by the settings */
export interface System {
  A: Mat;
  B: Mat;
  C: Mat;
  D: Mat;
  n: number;
  m: number;
  p: number;
  /** the symbols of the states, inputs and outputs */
  states: string[];
  inputs: string[];
  outputs: string[];
  /** the model before linearization, if the system has one */
  nonlinear?: (x: number[], u: number[]) => number[];
}
/** The fields of the settings whose text can be wrong */
export type Field =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'num'
  | 'den'
  | 'x0'
  | 'param'
  | 'poles'
  | 'K'
  | 'weights'
  | 'Q'
  | 'R'
  | 'plant'
  | 'obsPoles'
  | 'xhat0';
export type Errors = Partial<Record<Field, InputError>>;

type SystemOf = { sys: System | null; errors: Errors };
// the names x1, x2, … of k signals (x alone for one)
const names = (s: string, k: number) => Array.from({ length: k }, (_, i) => `${s}${k > 1 ? i + 1 : ''}`);
// an example system with the parameters of the settings
function modelSystem(model: NonNullable<ReturnType<typeof modelOf>>, st: Settings): SystemOf {
  const errors: Errors = {};
  const p = { ...Object.fromEntries(model.params.map(q => [q.sym, q.def])), ...st.params[st.model] };
  const bad = model.params.find(q => !Number.isFinite(p[q.sym]) || (q.positive && !(p[q.sym] > 0)));
  if (bad) {
    errors.param = new InputError('{sym} must be a number greater than 0', { sym: bad.sym });
    return { sys: null, errors };
  }
  const { A, B, C, D } = model.matrices(p);
  const sys = { A, B, C, D, n: A.length, m: cols(B), p: C.length };
  return {
    sys: {
      ...sys,
      states: [...model.states],
      inputs: [...model.inputs],
      outputs: [...model.outputs],
      ...(model.nonlinear ? { nonlinear: model.nonlinear(p) } : {}),
    },
    errors,
  };
}
// a transfer function N(s)/D(s) written as two rows of coefficients, realized in the canonical form chosen
function tfSystem(st: Settings): SystemOf {
  const errors: Errors = {};
  const poly = (f: 'num' | 'den'): number[] | null => {
    try {
      const M = parseMatrix(st[f]);
      if (rows(M) !== 1) throw new InputError('Write the coefficients in one row, as [1 3 2]');
      return M[0];
    } catch (e) {
      errors[f] = asError(e);
      return null;
    }
  };
  const num = poly('num'),
    den = poly('den');
  if (!num || !den) return { sys: null, errors };
  const dd = den.findIndex(c => c !== 0),
    nd = num.findIndex(c => c !== 0);
  if (dd < 0 || den.length - dd < 2) errors.den = new InputError('The denominator must be of degree 1 or more');
  else if (den.length - dd - 1 > MAX_STATES) errors.den = new InputError('At most {max} states', { max: MAX_STATES });
  else if (nd >= 0 && num.length - nd > den.length - dd)
    errors.num = new InputError('The numerator must not be of higher degree than the denominator');
  if (errors.den || errors.num) return { sys: null, errors };
  const r = realize(nd < 0 ? [0] : num, den, st.realization),
    n = r.A.length;
  return { sys: { ...r, n, m: 1, p: 1, states: names('x', n), inputs: ['u'], outputs: ['y'] }, errors };
}
// the matrices A, B, C, D written by the user
function matrixSystem(st: Settings): SystemOf {
  const errors: Errors = {};
  const read = (f: 'A' | 'B' | 'C' | 'D'): Mat | null => {
    try {
      return parseMatrix(st[f]);
    } catch (e) {
      errors[f] = asError(e);
      return null;
    }
  };
  const A = read('A'),
    B0 = read('B'),
    C0 = read('C'),
    D0 = read('D');
  if (!A) return { sys: null, errors };
  const n = rows(A);
  if (!n || cols(A) !== n) errors.A = new InputError('A must be a square matrix');
  else if (n > MAX_STATES) errors.A = new InputError('At most {max} states', { max: MAX_STATES });
  if (errors.A || !B0 || !C0 || !D0) return { sys: null, errors };
  // an empty B is one input with no effect, an empty C gives the states as the outputs, an empty D is zero
  const B = rows(B0) ? B0 : zeros(n, 1),
    C = rows(C0) ? C0 : eye(n),
    m = cols(B),
    p = rows(C);
  if (rows(B) !== n) errors.B = new InputError('B must have {n} rows (the number of states)', { n });
  if (cols(C) !== n) errors.C = new InputError('C must have {n} columns (the number of states)', { n });
  const D = rows(D0) ? D0 : zeros(p, m);
  if (!errors.B && !errors.C && (rows(D) !== p || cols(D) !== m))
    errors.D = new InputError('D must be {p} × {m} (outputs × inputs)', { p, m });
  if (Object.keys(errors).length) return { sys: null, errors };
  return {
    sys: { A, B, C, D, n, m, p, states: names('x', n), inputs: names('u', m), outputs: names('y', p) },
    errors,
  };
}

/** The system of the settings, or the errors of its texts */
export function systemOf(st: Settings = S): SystemOf {
  const model = modelOf(st.model);
  return model ? modelSystem(model, st) : st.model === 'tf' ? tfSystem(st) : matrixSystem(st);
}

/** The initial state x(0) of a system of n states (an empty text is zero) */
export function initialState(n: number, st: Settings = S): number[] {
  if (!st.x0.trim()) return new Array<number>(n).fill(0);
  const M = parseMatrix(st.x0),
    v = rows(M) === 1 ? M[0] : M.map(r => (r.length === 1 ? r[0] : NaN));
  if (v.length !== n || v.some(x => Number.isNaN(x)))
    throw new InputError('x(0) must have {n} elements (the number of states)', { n });
  return v;
}

// the settings kept as objects of their own: the disturbance, the specifications, the design task, the sampling, the
// input and output of the transfer function shown and the states of the phase plane
function applyGroups(o: Record<string, unknown>, next: Settings) {
  if (o.dist && typeof o.dist === 'object') {
    const d = o.dist as Record<string, unknown>;
    if ((DIST_KINDS as readonly unknown[]).includes(d.kind)) next.dist.kind = d.kind as DistKind;
    for (const k of ['amp', 't0', 'freq', 'ch'] as const)
      if (typeof d[k] === 'number' && Number.isFinite(d[k]) && (k === 'amp' || (d[k] as number) >= 0))
        next.dist[k] = d[k] as number;
  }
  if (o.spec && typeof o.spec === 'object')
    for (const k of Object.keys(next.spec) as (keyof Spec)[]) {
      const v = (o.spec as Record<string, unknown>)[k];
      if (typeof v === 'number' && v > 0 && (k !== 'zeta' || v <= 1)) next.spec[k] = v;
    }
  if (o.task && typeof o.task === 'object') {
    const t = o.task as Record<string, unknown>;
    if ((TASK_KINDS as readonly unknown[]).includes(t.kind)) next.task.kind = t.kind as TaskKind;
    if (typeof t.n === 'number' && Number.isInteger(t.n) && t.n >= 1 && t.n <= 9999) next.task.n = t.n;
  }
  if (o.quiz && typeof o.quiz === 'object') {
    const q = o.quiz as Record<string, unknown>;
    if ((QUIZ_KINDS as readonly unknown[]).includes(q.kind)) next.quiz.kind = q.kind as QuizKind;
    if (typeof q.n === 'number' && Number.isInteger(q.n) && q.n >= 1 && q.n <= 9999) next.quiz.n = q.n;
  }
  if (o.sample && typeof o.sample === 'object') {
    const v = o.sample as Record<string, unknown>;
    if (typeof v.on === 'boolean') next.sample.on = v.on;
    if (typeof v.delay === 'boolean') next.sample.delay = v.delay;
    if (typeof v.design === 'string' && Object.hasOwn(DESIGN_NAMES, v.design)) next.sample.design = v.design as Design;
    if (typeof v.T === 'number' && v.T > 0 && v.T <= 1e3) next.sample.T = v.T;
    if (typeof v.quant === 'number' && v.quant >= 0 && Number.isFinite(v.quant)) next.sample.quant = v.quant;
  }
  if (o.io && typeof o.io === 'object')
    for (const k of ['in', 'out'] as const) {
      const v = (o.io as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0) next.io[k] = v;
    }
  if (o.phase && typeof o.phase === 'object')
    for (const k of ['x', 'y'] as const) {
      const v = (o.phase as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < MAX_STATES) next.phase[k] = v;
    }
}

/** Puts the values of a scenario (or any object) into the settings: the fields of the right kind are taken, the
 *  others keep their values (default: from the default settings) */
export function applySettings(d: unknown, st: Settings = S, base: Settings = defaultSettings()) {
  const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>,
    next = base;
  if (isModelKey(o.model)) next.model = o.model;
  for (const f of ['params', 'plantParams'] as const)
    if (o[f] && typeof o[f] === 'object')
      for (const [k, v] of Object.entries(o[f] as Record<string, unknown>))
        if (next[f][k] && v && typeof v === 'object')
          for (const [sym, x] of Object.entries(v as Record<string, unknown>))
            if (sym in next[f][k] && typeof x === 'number' && Number.isFinite(x)) next[f][k][sym] = x;
  for (const f of [
    'A',
    'B',
    'C',
    'D',
    'num',
    'den',
    'x0',
    'poles',
    'K',
    'weights',
    'Q',
    'R',
    'obsPoles',
    'xhat0',
  ] as const)
    if (typeof o[f] === 'string') next[f] = o[f] as string;
  if (o.realization === 'controllable' || o.realization === 'observable') next.realization = o.realization;
  if ((INPUT_KINDS as readonly unknown[]).includes(o.input)) next.input = o.input as InputKind;
  if (typeof o.control === 'string' && Object.hasOwn(CONTROL_NAMES, o.control)) next.control = o.control as Control;
  if (typeof o.gainBy === 'string' && Object.hasOwn(GAIN_BY_NAMES, o.gainBy)) next.gainBy = o.gainBy as GainBy;
  if (typeof o.placeBy === 'string' && Object.hasOwn(PLACE_BY_NAMES, o.placeBy)) next.placeBy = o.placeBy as PlaceBy;
  const num = (f: 'amp' | 'freq' | 'ch' | 'tEnd', ok: (x: number) => boolean) => {
    if (typeof o[f] === 'number' && ok(o[f] as number)) next[f] = o[f] as number;
  };
  num('amp', Number.isFinite);
  num('freq', x => x > 0 && Number.isFinite(x));
  num('ch', x => Number.isInteger(x) && x >= 0);
  num('tEnd', x => x > 0 && x <= 1e6);
  if (o.plot && typeof o.plot === 'object')
    for (const k of ['x', 'y', 'u'] as const) {
      const v = (o.plot as Record<string, unknown>)[k];
      if (typeof v === 'boolean') next.plot[k] = v;
    }
  if (typeof o.compare === 'boolean') next.compare = o.compare;
  if (typeof o.mismatch === 'boolean') next.mismatch = o.mismatch;
  if (typeof o.observer === 'string' && Object.hasOwn(OBSERVER_NAMES, o.observer))
    next.observer = o.observer as ObserverKind;
  if (typeof o.noise === 'number' && Number.isFinite(o.noise) && o.noise >= 0) next.noise = o.noise;
  if (o.sat && typeof o.sat === 'object') {
    const v = o.sat as Record<string, unknown>;
    if (typeof v.on === 'boolean') next.sat.on = v.on;
    if (typeof v.max === 'number' && Number.isFinite(v.max) && v.max > 0) next.sat.max = v.max;
  }
  if (typeof o.card === 'string' && Object.hasOwn(CARD_NAMES, o.card)) next.card = o.card as CardKey;
  if (o.scenario && typeof o.scenario === 'object') {
    const sc = o.scenario as Record<string, unknown>;
    if (typeof sc.title === 'string') next.scenario.title = sc.title.slice(0, SCENARIO_TITLE_MAX);
    if (typeof sc.text === 'string') next.scenario.text = sc.text.slice(0, SCENARIO_TEXT_MAX);
  }
  // the panels shown: a list of them, or 'all' (as the links of the textbook give)
  if (o.panels === 'all') next.panels = [...PANEL_IDS];
  else if (Array.isArray(o.panels)) next.panels = PANEL_IDS.filter(id => (o.panels as unknown[]).includes(id));
  if (typeof o.track === 'number' && Number.isInteger(o.track) && o.track >= -1) next.track = o.track;
  applyGroups(o, next);
  Object.assign(st, next);
}
