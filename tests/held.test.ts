// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The responses held to compare (Compare & reset): at most four, labelled, drawn for the kinds of series shown
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearHeld, heldCurves, heldResponses, holdResponse, MAX_HELD, setHeldLabel } from '../src/ts/070-response.ts';

const names = { states: ['x1', 'x2'], outputs: ['y'], inputs: ['u'] };
const resp = (a: number) => ({
  t: [0, 1],
  x: [
    [a, 0],
    [a, 1],
  ],
  y: [[a], [a]],
  u: [[0], [1]],
});

test('holding responses: a copy, at most four (the oldest dropped), labels, and clearing', () => {
  clearHeld();
  const r = resp(1);
  holdResponse(r, names, '');
  r.x[0][0] = 99;
  assert.equal(heldResponses()[0].x[0][0], 1, 'a copy of the response');
  for (let a = 2; a <= 6; a++) holdResponse(resp(a), names, `K = ${a}`);
  assert.equal(heldResponses().length, MAX_HELD);
  assert.equal(heldResponses()[0].label, 'K = 3', 'the oldest dropped');
  setHeldLabel(0, 'first');
  assert.equal(heldResponses()[0].label, 'first');
  clearHeld();
  assert.equal(heldResponses().length, 0);
});

test('the curves of the held responses: the kinds shown, their names with the label, one legend entry each', () => {
  clearHeld();
  holdResponse(resp(1), names, '');
  holdResponse(resp(2), names, 'B');
  const both = heldCurves({ x: true, y: true, u: false }, n => `Held ${n}`);
  assert.equal(both.curves.length, 2 * (2 + 1));
  assert.deepEqual(
    both.legend.map(l => l.label),
    ['Held 1', 'B'],
  );
  assert.equal(both.curves[0].name, 'Held 1: x1');
  assert.deepEqual(both.curves[2].y, [1, 1], 'the output of the first');
  assert.notEqual(both.legend[0].color, both.legend[1].color);
  assert.equal(heldCurves({ x: false, y: false, u: true }, String).curves.length, 2);
  clearHeld();
});
