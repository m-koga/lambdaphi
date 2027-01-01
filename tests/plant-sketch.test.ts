// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../src/ts/050-models.ts';
import { plantSketch } from '../src/ts/414-plant-sketch.ts';

test('every physical model has a sketch in the card Plant, and the systems written by the user have none', () => {
  for (const k of Object.keys(MODELS)) {
    const svg = plantSketch(k);
    assert.match(svg, /^<svg [^>]*viewBox="0 0 320 115"/, k);
    assert.ok(svg.endsWith('</svg>'), k);
    // its input in red and its output in blue
    assert.match(svg, /class="[^"]*\bin\b/, k);
    assert.match(svg, /class="[^"]*\bout\b/, k);
    assert.doesNotMatch(svg, /NaN|undefined/, k);
  }
  assert.equal(plantSketch('custom'), '');
  assert.equal(plantSketch('tf'), '');
});
