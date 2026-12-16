// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Time efficiency (PERFORMANCE.md): the computation of every case of scripts/performance.ts stays far below the time
// of a frame of the slowest devices measured there (the bounds are about ten times the times measured, so that a slow
// or busy machine does not fail; a change that makes a computation much slower does)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CASES, computeTime } from '../scripts/performance.ts';

test('the computation of each case of the measurements (the settings run, their results and a sweep) is fast', () => {
  for (const k of CASES) {
    const t = computeTime(k),
      bound = k.sweep ? 500 : 300;
    assert.ok(t < bound, `${k.name}: ${t.toFixed(1)} ms ≥ ${bound} ms`);
  }
});
