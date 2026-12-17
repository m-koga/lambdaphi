// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodeCSV, matricesText, polesCSV, timeCSV } from '../src/ts/118-export.ts';
import { bodeOf } from '../src/ts/119-frequency.ts';
import { runWith as run, SECOND_ORDER } from './helpers.ts';

const SECOND = { ...SECOND_ORDER, x0: '[1 0]' };
// the lines of a CSV text, split into fields
const lines = (text: string) =>
  text
    .replace(/^﻿/, '')
    .trimEnd()
    .split('\r\n')
    .map(l => l.split(','));

test('the time response as CSV: a column for the time and each state, output and input, a line for each time', () => {
  const { r } = run(SECOND),
    text = timeCSV(r),
    ls = lines(text);
  assert.ok(text.startsWith('﻿'));
  assert.deepEqual(ls[0], [
    't',
    `x:${r.sys.states[0]}`,
    `x:${r.sys.states[1]}`,
    `y:${r.sys.outputs[0]}`,
    `u:${r.sys.inputs[0]}`,
  ]);
  assert.equal(ls.length, r.response.t.length + 1);
  assert.deepEqual(ls[1].slice(0, 3).map(Number), [0, 1, 0]);
  assert.equal(Number(ls.at(-1)![0]), r.response.t.at(-1));
});

test('a servo adds the reference and the disturbance', () => {
  const { r } = run({ ...SECOND, control: 'precomp', gainBy: 'poles', poles: '-3, -4' }),
    head = lines(timeCSV(r))[0];
  assert.ok(head.includes('r') && head.includes('d'), head.join(' '));
});

test('the poles as CSV: the eigenvalues of A and the poles of the closed loop, with ζ and ωn', () => {
  const { r } = run({ ...SECOND, control: 'statefb', gainBy: 'poles', poles: '-1+2j, -1-2j' }),
    ls = lines(polesCSV(r, s => `<${s}>`));
  assert.deepEqual(ls[0], ['<Kind>', 'Re', 'Im', '|λ|', 'ζ', 'ωn']);
  const closed = ls.filter(l => l[0] === '<Poles of the closed loop>');
  assert.equal(closed.length, 2);
  assert.ok(Math.abs(Number(closed[0][4]) - 1 / Math.sqrt(5)) < 1e-9);
  assert.equal(ls.filter(l => l[0] === '<Eigenvalues of A>').length, 2);
});

test('the matrices for MATLAB and Python: those of the settings and of the design', () => {
  const { r, st } = run({ ...SECOND, control: 'statefb', gainBy: 'lqr', Q: '[1 0; 0 1]', R: '1' }),
    m = matricesText(r, st, 'matlab'),
    p = matricesText(r, st, 'python');
  assert.match(m, /^A = \[0 1; -2 -3\];$/m);
  assert.match(m, /^K = \[[-\d. e]+\];$/m);
  assert.match(m, /^P = \[/m);
  assert.match(m, /^Q = \[1 0; 0 1\];$/m);
  assert.match(p, /^import numpy as np$/m);
  assert.match(p, /^A = np\.array\(\[\[0, 1\], \[-2, -3\]\]\)$/m);
  assert.doesNotMatch(m, /^L = /m);
});

test('the frequency response as CSV: ω, the gain in dB and the phase in degrees, one line for each frequency', () => {
  const { r, st } = run(SECOND_ORDER),
    b = bodeOf(r, st, 'plant');
  assert.ok(b);
  const lines = bodeCSV(b)
    .replace(/^\uFEFF/, '')
    .trim()
    .split('\r\n');
  assert.equal(lines[0], 'omega (rad/s),gain (dB),phase (deg)');
  assert.equal(lines.length, b.w.length + 1);
  // the gain of 1/(s² + 3s + 2) at low frequencies is 1/2 (−6.02 dB), its phase 0°; at high ones the phase tends
  // to −180°
  const first = lines[1].split(',').map(Number),
    last = lines.at(-1)!.split(',').map(Number);
  assert.ok(Math.abs(first[1] + 6.0206) < 0.05 && Math.abs(first[2]) < 2, lines[1]);
  assert.ok(last[2] < -170, lines.at(-1));
});

test('the time response as CSV with an observer and the model before linearization: x̂ and the nonlinear outputs', () => {
  const { r } = run({
    model: 'pendulum',
    control: 'statefb',
    poles: '-2, -3, -4, -5',
    observer: 'full',
    obsPoles: '-8, -9, -10, -11',
    x0: '[0 0.1 0 0]',
    input: 'none',
    compare: true,
  });
  const lines = timeCSV(r)
      .replace(/^\uFEFF/, '')
      .trim()
      .split('\r\n'),
    head = lines[0].split(',');
  for (const s of ['x̂:x', 'x̂:θ', 'x̂:ẋ', 'x̂:θ̇', 'y:x (nonlinear)', 'y:θ (nonlinear)']) assert.ok(head.includes(s), s);
  assert.equal(lines.length, r.response.t.length + 1);
  // the estimates start at 0 while the angle starts at 0.1; at the end they agree with the states
  const at = (line: string, col: string) => Number(line.split(',')[head.indexOf(col)]);
  assert.equal(at(lines[1], 'x̂:θ'), 0);
  assert.equal(at(lines[1], 'x:θ'), 0.1);
  assert.ok(Math.abs(at(lines.at(-1)!, 'x̂:θ') - at(lines.at(-1)!, 'x:θ')) < 1e-4);
  // the nonlinear angle near the linear one for a small angle
  assert.ok(Math.abs(at(lines[20], 'y:θ (nonlinear)') - at(lines[20], 'y:θ')) < 0.01);
});
