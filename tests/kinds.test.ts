// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The tables to extend (a new kind is a new entry): every entry of each table is complete and used — the signals
// (their value and their generator agree), the choices of the settings (a scenario keeps each of them and nothing
// else), the kinds of design task and the languages of the program of the controller
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expm, scale } from '../src/ts/030-matrix.ts';
import { DIST_KINDS, DIST_NAMES, generatorOf, INPUT_KINDS, INPUT_NAMES, SIGNALS } from '../src/ts/058-signals.ts';
import { applySettings, defaultSettings, type Settings, systemOf } from '../src/ts/060-state.ts';
import {
  CONTROL_NAMES,
  DESIGN_NAMES,
  GAIN_BY_NAMES,
  OBSERVER_NAMES,
  PLACE_BY_NAMES,
  REALIZATION_NAMES,
  TASK_KINDS,
} from '../src/ts/059-kinds.ts';
import { digitalOf } from '../src/ts/099-digital.ts';
import { CODE_LANGS, controllerCode } from '../src/ts/101-controller-code.ts';
import { TASK_NAMES, TASKS, taskOf } from '../src/ts/107-task.ts';

test('each signal: its generator gives its value, amp · (the first state of e^{G t} g0)', () => {
  assert.deepEqual(Object.keys(SIGNALS), INPUT_KINDS);
  assert.deepEqual(Object.keys(INPUT_NAMES), INPUT_KINDS);
  for (const kind of INPUT_KINDS) {
    const g = generatorOf({ kind, freq: 2 });
    if (!SIGNALS[kind].generator) {
      assert.equal(g.g0.length, 0, kind);
      continue;
    }
    for (const t of [0, 0.3, 1.7]) {
      const x = expm(scale(g.G, t)).map(r => r.reduce((s, c, j) => s + c * g.g0[j], 0));
      assert.ok(Math.abs(x[0] - SIGNALS[kind].value(t, 2)) < 1e-12, `${kind} at ${t}`);
    }
  }
});

test('each disturbance is a signal with a generator (or none)', () => {
  assert.deepEqual(Object.keys(DIST_NAMES), DIST_KINDS);
  for (const k of DIST_KINDS) {
    assert.ok(INPUT_KINDS.includes(k), k);
    assert.ok(k === 'none' || SIGNALS[k].generator, k);
  }
});

test('a scenario keeps every choice of each table, and nothing that is not one', () => {
  const tables: [keyof Settings | 'dist.kind' | 'sample.design', Record<string, string>][] = [
    ['input', INPUT_NAMES],
    ['control', CONTROL_NAMES],
    ['gainBy', GAIN_BY_NAMES],
    ['placeBy', PLACE_BY_NAMES],
    ['observer', OBSERVER_NAMES],
    ['realization', REALIZATION_NAMES],
    ['dist.kind', DIST_NAMES],
    ['sample.design', DESIGN_NAMES],
  ];
  const put = (field: string, v: unknown) => {
    const st = defaultSettings(),
      [a, b] = field.split('.');
    applySettings(b ? { [a]: { [b]: v } } : { [a]: v }, st);
    const o = st as unknown as Record<string, Record<string, unknown>>;
    return b ? o[a][b] : o[a];
  };
  for (const [field, names] of tables) {
    const before = put(field, undefined);
    for (const k of Object.keys(names)) assert.equal(put(field, k), k, `${field}: ${k}`);
    for (const bad of ['toString', 'constructor', 'nothing', 3])
      assert.equal(put(field, bad), before, `${field}: ${bad}`);
  }
});

test('each kind of design task has its name, its seed and its maker, and makes a task of its kind', () => {
  const kinds = TASK_KINDS.filter(k => k !== 'none');
  assert.deepEqual(Object.keys(TASKS).sort(), [...kinds].sort());
  assert.deepEqual(Object.keys(TASK_NAMES).sort(), [...kinds].sort());
  const seeds = Object.values(TASKS).map(t => t.seed);
  assert.equal(new Set(seeds).size, seeds.length, 'the seeds differ');
  for (const k of kinds) {
    const t = taskOf(k, 1);
    assert.equal(t.kind, k);
    assert.deepEqual(
      t.specs.map(x => x.key),
      TASKS[k].specs,
    );
  }
});

test('each language of the program of the controller writes a function step', () => {
  const st = defaultSettings();
  Object.assign(st, { control: 'statefb', poles: '-4, -5' });
  st.sample = { ...st.sample, on: true };
  const sys = systemOf(st).sys!,
    dig = digitalOf(sys, st)!.dig!;
  for (const lang of Object.keys(CODE_LANGS) as (keyof typeof CODE_LANGS)[])
    assert.match(controllerCode(dig, lang, sys), /\bstep\b/, lang);
});
