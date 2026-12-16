// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The TeX of the formulas of the panels: numbers as the page writes them, matrices, polynomials and fractions
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { texFrac, texMatrix, texNum, texPoly } from '../src/ts/046-tex.ts';

test('numbers in TeX are written as on the page, with a power of 10 for an exponent', () => {
  assert.equal(texNum(2), '2');
  assert.equal(texNum(-0.25), '-0.25');
  assert.equal(texNum(1 / 3), '0.3333');
  assert.equal(texNum(6.715e-6), '6.715\\times 10^{-6}');
  assert.equal(texNum(-2.206e5), '-2.206\\times 10^{5}');
  assert.equal(texNum(1e-14), '0');
  assert.equal(texNum(Infinity), '\\infty');
  assert.equal(texNum(-Infinity), '-\\infty');
  assert.equal(texNum(NaN), '\\text{NaN}');
});

test('matrices, polynomials and fractions in TeX', () => {
  assert.equal(
    texMatrix([
      [0, 1],
      [-2, -3],
    ]),
    '\\begin{bmatrix}0 & 1 \\\\ -2 & -3\\end{bmatrix}',
  );
  assert.equal(texMatrix([]), '[\\;]');
  assert.equal(texPoly([1, 3, 2]), 's^{2} + 3s + 2');
  assert.equal(texPoly([-1, 0, -0.5], 'z'), '-z^{2} - 0.5');
  assert.equal(texPoly([0, 0]), '0');
  assert.equal(texPoly([2]), '2');
  assert.equal(texFrac([1], [1, 1]), '\\dfrac{1}{s + 1}');
});
