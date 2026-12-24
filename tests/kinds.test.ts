// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The tables to extend (a new kind is a new entry): every entry of each table is complete and used — the signals
// (their value and their generator agree), the choices of the settings (a scenario keeps each of them and nothing
// else), the kinds of design task and the languages of the program of the controller
import fs from 'node:fs';
import path from 'node:path';
import {
  ANALYSIS_PANELS,
  def,
  PLOT_PANELS,
  FIRST_PANELS,
  firstRows,
  menuName,
  minWidth,
  PANEL_IDS,
  PANELS,
} from '../src/ts/057-panels.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expandPanels } from '../scripts/panels.ts';
import { expm, scale } from '../src/ts/030-matrix.ts';
import { DIST_KINDS, DIST_NAMES, generatorOf, INPUT_KINDS, INPUT_NAMES, SIGNALS } from '../src/ts/058-signals.ts';
import { defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { applySettings } from '../src/ts/063-settings-read.ts';
import {
  CONTROL_NAMES,
  DESIGN_NAMES,
  GAIN_BY_NAMES,
  OBSERVER_NAMES,
  PLACE_BY_NAMES,
  REALIZATION_NAMES,
  TASK_KINDS,
  traitsOf,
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

test('each panel of the table has its section on the page, a menu, a smallest width and a place in the first layout', () => {
  // the sections are made by the build from the templates of src/index.html (scripts/panels.ts)
  const html = expandPanels(fs.readFileSync(path.join(import.meta.dirname, '../src/index.html'), 'utf8'));
  for (const id of PANEL_IDS) {
    assert.match(html, new RegExp(`<section class="card[^"]*" id="${id}"`), id);
    assert.ok(minWidth(id) > 0 && minWidth(id) < 400, id);
    assert.ok(menuName(id), id);
  }
  // every panel once in the first layout, a panel beside another in a row of at most three
  const { rows, shares } = firstRows();
  assert.deepEqual(rows.flat().sort(), [...PANEL_IDS].sort());
  assert.ok(rows.every(r => r.length <= 3));
  for (const [id, s] of Object.entries(shares)) assert.ok(s > 0, id);
  for (const d of Object.values(PANELS) as { beside?: string }[])
    if (d.beside) assert.ok((PANEL_IDS as string[]).includes(d.beside), d.beside);
  assert.ok(FIRST_PANELS.length > 0);
  assert.ok(ANALYSIS_PANELS.length > 0);
  // the menus: each panel in one, but the panels of the exercises (shown by the menu Exercises) in neither
  assert.deepEqual([...ANALYSIS_PANELS, ...PLOT_PANELS, 'taskPanel', 'quizPanel'].sort(), [...PANEL_IDS].sort());
  assert.ok(PLOT_PANELS.includes('bodePanel') && PLOT_PANELS.includes('locusPanel'));
  // the order of the menu Plots to show: every panel of it has its place, each a different one
  assert.deepEqual(PLOT_PANELS, [
    'blockPanel',
    'sysPanel',
    'tfPanel',
    'timePanel',
    'bodePanel',
    'phasePanel',
    'motionPanel',
    'locusPanel',
  ]);
  assert.ok(PLOT_PANELS.every(id => def(id).plot !== undefined));
});

test('each kind of control has traits, and the servo systems are those whose reference does not enter as v', () => {
  const t = Object.fromEntries(Object.keys(CONTROL_NAMES).map(c => [c, traitsOf(c as keyof typeof CONTROL_NAMES)]));
  assert.deepEqual(t.none, { feedback: false, servo: false, precomp: false, integrator: false });
  assert.deepEqual(t.statefb, { feedback: true, servo: false, precomp: false, integrator: false });
  assert.deepEqual(t.precomp, { feedback: true, servo: true, precomp: true, integrator: false });
  assert.deepEqual(t.integral, { feedback: true, servo: true, precomp: false, integrator: true });
  for (const v of Object.values(t)) assert.equal(v.servo, v.precomp || v.integrator);
});

test('the menu Exercises lists every self-check exercise and design task exactly once, under a topic', async () => {
  const { EXER_TOPICS, TOPIC_NAMES } = await import('../src/ts/061-topics.ts');
  const { QUIZ_KINDS } = await import('../src/ts/056-quiz-kinds.ts');
  const { TASK_KINDS } = await import('../src/ts/059-kinds.ts');
  const quiz = EXER_TOPICS.flatMap(t => t.quiz ?? []),
    task = EXER_TOPICS.flatMap(t => t.task ?? []);
  assert.deepEqual([...quiz].sort(), QUIZ_KINDS.filter(k => k !== 'none').sort());
  assert.deepEqual([...task].sort(), TASK_KINDS.filter(k => k !== 'none').sort());
  assert.equal(new Set(EXER_TOPICS.map(t => t.topic)).size, Object.keys(TOPIC_NAMES).length);
});

test('the panels are made from the table: a template for each panel, none for a panel not in the table', () => {
  const html = fs.readFileSync(path.join(import.meta.dirname, '../src/index.html'), 'utf8');
  const one = expandPanels(html);
  // each heading is the name of the table (or the empty heading a script writes), the panels of exercises hidden
  assert.match(one, /<section class="card" id="timePanel">\n\s*<div class="h2row"><h2 data-i18n>Time response<\/h2>/);
  assert.match(one, /<section class="card" id="taskPanel" hidden>\n\s*<h2 id="taskTitle"><\/h2>/);
  assert.ok(!one.includes('<template data-panel'));
  assert.throws(
    () => expandPanels(html.replace('<template data-panel="sysPanel">', '<template data-panel="nopePanel">')),
    /sysPanel.*nopePanel/s,
  );
});
