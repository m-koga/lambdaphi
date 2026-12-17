// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Design tasks: the same number gives the same task, every task is met by its reference design, and the grading
// finds what is missing
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings } from '../src/ts/060-state.ts';
import { applySettings } from '../src/ts/063-settings-read.ts';
import { sig2Up, type TaskType } from '../src/ts/103-task-base.ts';
import { referenceDesign, startTask, taskOf } from '../src/ts/107-task.ts';
import { gradeTask } from '../src/ts/108-task-grade.ts';

const KINDS: TaskType[] = ['servo', 'observer', 'pendulum', 'digital'];

test('sig2Up rounds up to two significant digits', () => {
  assert.equal(sig2Up(2.68), 2.7);
  assert.equal(sig2Up(2.7), 2.7);
  assert.equal(sig2Up(0.0394), 0.04);
  assert.equal(sig2Up(18.5), 19);
  assert.equal(sig2Up(101), 110);
});

test('a number gives the same task, and different numbers different plants', () => {
  for (const k of KINDS) {
    const a = taskOf(k, 7).setup,
      b = taskOf(k, 8).setup;
    assert.deepEqual(startTask(k, 7).params, startTask(k, 7).params);
    assert.notDeepEqual(a.params[a.model], b.params[b.model], k);
  }
});

test('every task of the first numbers is met by its reference design, and not by its start', () => {
  for (const k of KINDS)
    for (let n = 1; n <= 12; n++) {
      const def = taskOf(k, n);
      assert.ok(
        def.specs.every(s => Number.isFinite(s.limit) && s.limit > 0),
        `${k} ${n}`,
      );
      const g = gradeTask(referenceDesign(k, n))!;
      assert.ok(g.passed, `${k} ${n}: ${JSON.stringify(g.checks)}`);
      const g0 = gradeTask(startTask(k, n))!;
      assert.ok(g0.fixed && !g0.passed, `${k} ${n}`);
      assert.ok(g0.require.some(r => !r.ok));
    }
});

test('the grading finds a changed plant, a missing observer and specifications not met', () => {
  const st = referenceDesign('observer', 3);
  st.observer = 'none';
  let g = gradeTask(st)!;
  assert.equal(g.fixed, true);
  assert.equal(g.require.find(r => r.label.startsWith('An observer'))!.ok, false);
  assert.equal(g.passed, false);
  const s2 = referenceDesign('servo', 2);
  s2.params.dcmotor.J *= 2;
  g = gradeTask(s2)!;
  assert.equal(g.fixed, false);
  assert.equal(g.passed, false);
  // slower poles: the settling time is not met
  const s3 = referenceDesign('servo', 2),
    slow = s3.poles
      .split(',')
      .map(p => String(Number(p) / 3))
      .join(', ');
  s3.poles = slow;
  g = gradeTask(s3)!;
  assert.equal(g.checks.find(c => c.label.startsWith('Settling'))!.ok, false);
  // the pendulum is checked on the model before linearization too
  g = gradeTask(referenceDesign('pendulum', 1))!;
  assert.ok(g.checks.some(c => c.nl) && g.checks.every(c => c.ok));
  // digital control: sampling turned off is a change of the conditions
  const s4 = referenceDesign('digital', 1);
  s4.sample.on = false;
  assert.equal(gradeTask(s4)!.fixed, false);
});

test('the task is kept in a scenario and read back', () => {
  const st = defaultSettings();
  applySettings({ task: { kind: 'pendulum', n: 12 } }, st);
  assert.deepEqual(st.task, { kind: 'pendulum', n: 12 });
  applySettings({ task: { kind: 'nonsense', n: -1 } }, st);
  assert.deepEqual(st.task, { kind: 'none', n: 1 });
  assert.equal(gradeTask(st), null);
});
