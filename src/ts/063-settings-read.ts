// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The fields of the settings, and reading a scenario into them =================
   SETTING_FIELDS is the one table of the plain settings: each by its path in Settings ('tEnd', 'dist.amp') with its
   kind and the values it takes (a text, a number or a whole number and its limits, on/off, or one of the names of a
   table). applySettings() puts the values of a scenario (a file, a link, the textbook's states) into the settings by
   it: each field of the right kind and within its limits is taken, the others keep their defaults
   (tests/saved-formats.test.ts keeps what earlier versions saved reading as it was meant); the page's changes of the
   settings (110-settings-changes.ts) take their limits and names from it too. The settings that are more than a
   value (the model and its parameters, the specifications, the scenario's text, the panels) are read below it.
   A new setting: its field in Settings, its default (060-state.ts) and its entry here (tests/settings-read.test.ts
   checks that every setting has one). */
import { isModelKey } from './050-models.ts';
import { SPEC_KEYS, specMax } from './054-spec-kinds.ts';
import { QUIZ_KINDS } from './056-quiz-kinds.ts';
import { PANEL_IDS } from './057-panels.ts';
import { DIST_NAMES, INPUT_NAMES } from './058-signals.ts';
import {
  PLACE_BY_NAMES,
  CONTROL_NAMES,
  GAIN_BY_NAMES,
  OBSERVER_NAMES,
  DESIGN_NAMES,
  CARD_NAMES,
  REALIZATION_NAMES,
  TASK_KINDS,
} from './059-kinds.ts';
import { defaultSettings, MAX_STATES, S, SCENARIO_TEXT_MAX, SCENARIO_TITLE_MAX, type Settings } from './060-state.ts';

/** The kind of a field and the values it takes */
export type FieldKind =
  | { kind: 'text' }
  | { kind: 'number'; ok: (x: number) => boolean }
  | { kind: 'whole'; ok: (x: number) => boolean }
  | { kind: 'flag' }
  | { kind: 'choice'; names: Readonly<Record<string, string>> };
const text: FieldKind = { kind: 'text' },
  flag: FieldKind = { kind: 'flag' },
  // a finite number, and its limits
  number = (ok: (x: number) => boolean = () => true): FieldKind => ({ kind: 'number', ok }),
  whole = (ok: (x: number) => boolean): FieldKind => ({ kind: 'whole', ok }),
  choice = (names: Readonly<Record<string, string>>): FieldKind => ({ kind: 'choice', names }),
  // the names of a list of kinds (the kinds of exercises and design tasks have their names in their own files)
  listed = (kinds: readonly string[]) => choice(Object.fromEntries(kinds.map(k => [k, k]))),
  positive = (x: number) => x > 0,
  nonNegative = (x: number) => x >= 0,
  // the number of an exercise or a design task
  serial = (x: number) => x >= 1 && x <= 9999;

/** The plain settings, by their paths in Settings */
export const SETTING_FIELDS = {
  // the system: its matrices, its transfer function, the initial state, and the form it is realized in
  A: text,
  B: text,
  C: text,
  D: text,
  num: text,
  den: text,
  x0: text,
  realization: choice(REALIZATION_NAMES),
  // the input and the time
  input: choice(INPUT_NAMES),
  amp: number(),
  freq: number(positive),
  ch: whole(nonNegative),
  tEnd: number(x => x > 0 && x <= 1e6),
  'plot.x': flag,
  'plot.y': flag,
  'plot.u': flag,
  // the control and its gain
  control: choice(CONTROL_NAMES),
  gainBy: choice(GAIN_BY_NAMES),
  placeBy: choice(PLACE_BY_NAMES),
  poles: text,
  K: text,
  weights: text,
  Q: text,
  R: text,
  compare: flag,
  mismatch: flag,
  // the observer and the noise of the measurement
  observer: choice(OBSERVER_NAMES),
  obsPoles: text,
  xhat0: text,
  noise: number(nonNegative),
  'sat.on': flag,
  'sat.max': number(positive),
  // the disturbance
  'dist.kind': choice(DIST_NAMES),
  'dist.amp': number(),
  'dist.t0': number(nonNegative),
  'dist.freq': number(nonNegative),
  'dist.ch': number(nonNegative),
  // the output a servo follows (−1: all)
  track: whole(x => x >= -1),
  // the design task and the exercise
  'task.kind': listed(TASK_KINDS),
  'task.n': whole(serial),
  'quiz.kind': listed(QUIZ_KINDS),
  'quiz.n': whole(serial),
  // digital control
  'sample.on': flag,
  'sample.delay': flag,
  'sample.design': choice(DESIGN_NAMES),
  'sample.T': number(x => x > 0 && x <= 1e3),
  'sample.quant': number(nonNegative),
  // the transfer function shown, and the states of the phase plane
  'io.in': whole(nonNegative),
  'io.out': whole(nonNegative),
  'phase.x': whole(x => x >= 0 && x < MAX_STATES),
  'phase.y': whole(x => x >= 0 && x < MAX_STATES),
  // the section of the settings shown
  card: choice(CARD_NAMES),
} satisfies Record<string, FieldKind>;
export type SettingPath = keyof typeof SETTING_FIELDS;
/** The settings that are more than a value, read by applySettings itself (tests/settings-read.test.ts) */
export const SPECIAL_SETTINGS = ['model', 'params', 'plantParams', 'spec', 'scenario', 'panels'] as const;

/** Whether a field takes a value */
export function takes(f: FieldKind, v: unknown): boolean {
  switch (f.kind) {
    case 'text':
      return typeof v === 'string';
    case 'flag':
      return typeof v === 'boolean';
    case 'choice':
      return typeof v === 'string' && Object.hasOwn(f.names, v);
    case 'number':
      return typeof v === 'number' && Number.isFinite(v) && f.ok(v);
    case 'whole':
      return typeof v === 'number' && Number.isInteger(v) && f.ok(v);
  }
}
/** The value of a path in an object (undefined when it has none) */
export function valueAt(o: unknown, path: string): unknown {
  let v = o;
  for (const k of path.split('.')) v = v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined;
  return v;
}
/** Puts a value at a path of the settings */
export function putAt(st: Settings, path: SettingPath, v: unknown) {
  const ks = path.split('.'),
    last = ks.pop()!;
  let o = st as unknown as Record<string, unknown>;
  for (const k of ks) o = o[k] as Record<string, unknown>;
  o[last] = v;
}

// the settings that are more than a value: the parameters of the models, the specifications, the scenario's title and
// text, and the panels shown
function applySpecial(o: Record<string, unknown>, next: Settings) {
  if (isModelKey(o.model)) next.model = o.model;
  for (const f of ['params', 'plantParams'] as const)
    if (o[f] && typeof o[f] === 'object')
      for (const [k, v] of Object.entries(o[f] as Record<string, unknown>))
        if (next[f][k] && v && typeof v === 'object')
          for (const [sym, x] of Object.entries(v as Record<string, unknown>))
            if (sym in next[f][k] && typeof x === 'number' && Number.isFinite(x)) next[f][k][sym] = x;
  if (o.spec && typeof o.spec === 'object')
    for (const k of SPEC_KEYS) {
      const v = (o.spec as Record<string, unknown>)[k];
      if (typeof v === 'number' && v > 0 && v <= specMax(k)) next.spec[k] = v;
    }
  if (o.scenario && typeof o.scenario === 'object') {
    const sc = o.scenario as Record<string, unknown>;
    if (typeof sc.title === 'string') next.scenario.title = sc.title.slice(0, SCENARIO_TITLE_MAX);
    if (typeof sc.text === 'string') next.scenario.text = sc.text.slice(0, SCENARIO_TEXT_MAX);
  }
  // the panels shown: a list of them, or 'all' (as the links of the textbook give)
  if (o.panels === 'all') next.panels = [...PANEL_IDS];
  else if (Array.isArray(o.panels)) next.panels = PANEL_IDS.filter(id => (o.panels as unknown[]).includes(id));
}

/** Puts the values of a scenario (or any object) into the settings: the fields of the right kind are taken, the
 *  others keep their values (default: from the default settings) */
export function applySettings(d: unknown, st: Settings = S, base: Settings = defaultSettings()) {
  const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>,
    next = base;
  for (const [path, f] of Object.entries(SETTING_FIELDS) as [SettingPath, FieldKind][]) {
    const v = valueAt(o, path);
    if (takes(f, v)) putAt(next, path, v);
  }
  applySpecial(o, next);
  Object.assign(st, next);
}
