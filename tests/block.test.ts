// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The block diagram of the whole system (120-block-diagram.ts): the parts the settings use, each drawn only when
// used, the digital controller around the controller, and the inputs of the settings each part goes to
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { type DiagramParts, diagramOf, partsOf } from '../src/ts/120-block-diagram.ts';

const parts = (o: Partial<DiagramParts> = {}): DiagramParts => ({
  control: 'none',
  observer: 'none',
  sat: false,
  d: false,
  n: false,
  zoh: false,
  T: 0.1,
  mismatch: false,
  ...o,
});
const goes = (svg: string) => [...new Set([...svg.matchAll(/data-go="(\w+)"/g)].map(m => m[1]))].sort();

test('the parts of the settings', () => {
  const st: Settings = defaultSettings();
  assert.deepEqual(partsOf(st), parts({ control: st.control, observer: st.observer, T: st.sample.T }));
  st.dist.kind = 'step';
  st.noise = 0.01;
  st.sample.on = true;
  st.mismatch = true;
  st.model = 'dcmotor';
  assert.deepEqual(
    partsOf(st),
    parts({ control: st.control, d: true, n: true, zoh: true, T: st.sample.T, mismatch: true }),
  );
  st.model = 'custom';
  assert.equal(partsOf(st).mismatch, false, 'no model parameters to differ');
});

test('the plant alone, and each part drawn only when used', () => {
  const alone = diagramOf(parts());
  assert.deepEqual(goes(alone.svg), ['inputKind', 'model']);
  assert.match(alone.svg, / = Ax \+ Bu/);
  assert.doesNotMatch(alone.svg, />K</);
  const all = diagramOf(parts({ control: 'integral', observer: 'full', sat: true, d: true, n: true, zoh: true }));
  assert.deepEqual(goes(all.svg), [
    'control',
    'distKind',
    'inputKind',
    'model',
    'noise',
    'observer',
    'sampleOn',
    'satOn',
  ]);
  assert.ok(all.w > alone.w + 400 && all.h > alone.h, 'shorter without the parts');
  for (const t of ['>K<', '∫', 'Observer', 'ZOH', 'stroke-dasharray', 'Digital controller (T = 0.1 s)', '>d<', '>n<'])
    assert.ok(all.svg.includes(t), t);
  // the precompensator, the state fed back without an observer, the plant that differs
  const pre = diagramOf(parts({ control: 'precomp', mismatch: true }));
  for (const t of ['>N<', '>K<', '>x<', '(differs from the model)']) assert.ok(pre.svg.includes(t), t);
  assert.doesNotMatch(pre.svg, /stroke-dasharray|Observer/);
  // an observer with no control only estimates the state
  const est = diagramOf(parts({ observer: 'reduced' }));
  assert.ok(est.svg.includes('Observer') && est.svg.includes('x̂') && !est.svg.includes('>K<'));
});

test('every part goes to an input of the settings on the page', () => {
  const html = fs.readFileSync(new URL('../src/index.html', import.meta.url), 'utf8'),
    all = diagramOf(parts({ control: 'integral', observer: 'full', d: true, n: true, zoh: true }));
  for (const id of goes(all.svg)) assert.ok(html.includes(`id="${id}"`), id);
});
