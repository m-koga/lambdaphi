// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// What LambdaPhi saved goes on reading as it did (as tests/saved-formats.test.ts of SigmaOmega): scenarios of files and
// links (also the textbook's) and the layout kept by the browser, recorded in saved-formats.json with what they meant.
// When a test fails after a change of the settings or the layout, never change the saved entries: make the change read
// the old data as it was meant (a new format with a step from the old one), then record the new keys.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { defaultSettings } from '../src/ts/060-state.ts';
import {
  applyScenario,
  b64urlDecode,
  b64urlEncode,
  linkHash,
  scenarioInHash,
  scenarioOf,
} from '../src/ts/080-scenario.ts';
import { runSettings } from '../src/ts/100-run.ts';
import { resultOf } from '../src/ts/102-results.ts';
import { defaultLayout, layoutOf } from '../src/ts/115-layout.ts';

const saved = JSON.parse(readFileSync(new URL('./saved-formats.json', import.meta.url), 'utf8'));
type Pair = [number, number];
// the same rounding as when they were recorded (6 significant digits), poles in one order
const r6 = (x: number) => Number(x.toPrecision(6)) + 0;
const cs = (v: { re: number; im: number }[] | null): Pair[] | null =>
  v && v.map((c): Pair => [r6(c.re), r6(c.im)]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
// equal to the recorded value within 1e-5 of it (relative), or 1e-9 (absolute) near zero
const near = (a: unknown, b: unknown, at: string): void => {
  if (typeof a === 'number' && typeof b === 'number') {
    assert.ok(Math.abs(a - b) <= 1e-5 * Math.abs(b) + 1e-9, `${at}: ${a} ≠ ${b}`);
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    assert.equal(a.length, b.length, `${at}: length`);
    a.forEach((x, i) => near(x, b[i], `${at}[${i}]`));
    return;
  }
  assert.deepEqual(a, b, at);
};
const paths = (o: unknown, p = ''): string[] =>
  o && typeof o === 'object' && !Array.isArray(o)
    ? Object.entries(o).flatMap(([k, v]) =>
        k === 'params' || k === 'plantParams' ? [`${p}${k}`] : paths(v, `${p}${k}.`),
      )
    : [p.slice(0, -1)];

test('every saved scenario is read as it was meant: the same system, gains, poles and response', () => {
  assert.ok(saved.scenarios.length >= 15);
  for (const sc of saved.scenarios) {
    const st = defaultSettings();
    applyScenario(sc.saved, st);
    const r = resultOf(runSettings(st), st);
    assert.ok(r, `${sc.name}: no error`);
    const m = sc.means;
    near(cs(r.eigs), m.eigs, `${sc.name} eigs`);
    near(cs(r.closedEigs), m.closed, `${sc.name} closed`);
    near(cs(r.loopEigs), m.loop, `${sc.name} loop`);
    near(r.K && r.K.map(row => row.map(r6)), m.K, `${sc.name} K`);
    near(r.response.x.at(-1)!.map(r6), m.xEnd, `${sc.name} x(end)`);
    near(r.response.y.at(-1)!.map(r6), m.yEnd, `${sc.name} y(end)`);
  }
});

test('a saved scenario gives back the settings it was saved from, by a file or by a link', () => {
  for (const sc of saved.scenarios) {
    const st = defaultSettings();
    applyScenario(sc.saved, st);
    assert.deepEqual(scenarioOf(sc.name, st), sc.saved, `${sc.name}: as a file`);
    const st2 = defaultSettings();
    applyScenario(scenarioInHash(linkHash('ja', st)), st2);
    assert.deepEqual(st2, st, `${sc.name}: by a link`);
  }
  assert.equal(b64urlDecode(b64urlEncode('γ1 = 0.7, ζ')), 'γ1 = 0.7, ζ');
});

test('a scenario of a newer format is refused; unknown keys and wrong values are left out', () => {
  assert.throws(() => applyScenario({ format: 99 }, defaultSettings()), /newer/);
  assert.throws(() => applyScenario({ model: 'msd' }, defaultSettings()), /not a scenario/);
  const st = defaultSettings();
  applyScenario({ format: 1, model: 'msd', unknown: 1, tEnd: -3, amp: 'big', control: 'magic' }, st);
  const d = defaultSettings();
  assert.equal(st.model, 'msd');
  assert.equal(st.tEnd, d.tEnd);
  assert.equal(st.amp, d.amp);
  assert.equal(st.control, d.control);
  assert.ok(!('unknown' in st));
});

test('the keys of the saved data are those recorded for the current formats', () => {
  assert.deepEqual(paths(scenarioOf('', defaultSettings())), saved.keys['scenario 1']);
  assert.deepEqual(Object.keys(defaultLayout()), saved.keys['layout v2']);
});

test('the layout kept by the browser is read as it was meant: unknown and repeated panels left out', () => {
  const { saved: s, means } = saved.layout,
    l = layoutOf(s);
  assert.deepEqual(l.rows.slice(0, means['first rows'].length), means['first rows']);
  // every panel once
  assert.equal(new Set(l.rows.flat()).size, l.rows.flat().length);
  assert.deepEqual(new Set(l.rows.flat()), new Set(defaultLayout().rows.flat()));
  for (const id of Object.keys(means.weights)) assert.equal(l.weights[id as keyof typeof l.weights], means.weights[id]);
  assert.ok(!('nope' in l.weights));
  assert.deepEqual(l.heights, means.heights);
  assert.equal(l.side, means.side);
  assert.equal(l.folded, means.folded);
  assert.deepEqual(l.under, means.under);
});
