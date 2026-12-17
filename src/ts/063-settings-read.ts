// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Reading a scenario into the settings =================
   applySettings() puts the values of a scenario (a file, a link, the textbook's states) into the settings: each field
   of the right kind and within its limits is taken, the others keep their defaults (tests/saved-formats.test.ts
   keeps what earlier versions saved reading as it was meant). */
import { isModelKey } from './050-models.ts';
import { SPEC_KEYS, specMax } from './054-spec-kinds.ts';
import { QUIZ_KINDS, type QuizKind } from './056-quiz-kinds.ts';
import { PANEL_IDS } from './057-panels.ts';
import { DIST_KINDS, type DistKind, INPUT_KINDS, type InputKind } from './058-signals.ts';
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
import { defaultSettings, MAX_STATES, S, SCENARIO_TEXT_MAX, SCENARIO_TITLE_MAX, type Settings } from './060-state.ts';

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
    for (const k of SPEC_KEYS) {
      const v = (o.spec as Record<string, unknown>)[k];
      if (typeof v === 'number' && v > 0 && v <= specMax(k)) next.spec[k] = v;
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
