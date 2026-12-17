// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The layout of the panels (115-layout.ts): the first layout, a saved layout read back, moving a panel (to a row, to a
// new row, one step with the arrow keys), the widths in a row, the heights, the width of the settings and its folding,
// the panels under the settings panel (121-layout-under.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PANEL_IDS, type PanelId } from '../src/ts/057-panels.ts';
import {
  defaultLayout,
  HEIGHT,
  layoutOf,
  MAX_IN_ROW,
  setFolded,
  wideSide,
  movePanel,
  resetBorder,
  resizeBorder,
  setHeight,
  setSide,
  SIDE,
  stepPanel,
  weightOf,
  presetLayout,
} from '../src/ts/115-layout.ts';
import { canLeaveViews, moveUnder, stepUnder } from '../src/ts/121-layout-under.ts';

const rowsOf = (l: { rows: string[][] }) => l.rows.map(r => r.join(' ')).join(' | ');
// a layout of one panel a row (the eigenvalues beside the phase plane), to move the panels from
const inPageOrder = () => ({
  ...defaultLayout(),
  rows: [
    ['taskPanel'],
    ['timePanel'],
    ['motionPanel'],
    ['blockPanel'],
    ['phasePanel', 'eigPanel'],
    ['fbPanel'],
    ['obsPanel'],
    ['dtPanel'],
    ['tfPanel'],
    ['coPanel'],
    ['sysPanel'],
    ['quizPanel'],
    ['specPanel'],
    ['dominantPanel'],
    ['locusPanel'],
    ['modePanel'],
    ['bodePanel'],
    ['sweepPanel'],
    ['coordPanel'],
    ['lyapPanel'],
    ['stepsPanel'],
  ] as PanelId[][],
});

test('the first layout: the block diagram at the top, then one panel a row, the phase plane and the eigenvalues side by side', () => {
  const l = defaultLayout();
  assert.deepEqual(l.rows[0], ['blockPanel']);
  // the others one a row in the order of the page
  assert.deepEqual(
    l.rows.slice(1).flat(),
    PANEL_IDS.filter(id => id !== 'blockPanel'),
  );
  assert.deepEqual(l.rows[5], ['phasePanel', 'eigPanel']);
  assert.equal(l.rows.length, PANEL_IDS.length - 1);
  assert.equal(weightOf(l, 'eigPanel'), 1.4);
  assert.equal(weightOf(l, 'timePanel'), 1);
});

test('a saved layout keeps what is valid', () => {
  assert.deepEqual(layoutOf(null), defaultLayout());
  assert.deepEqual(layoutOf({ rows: 'x' }), defaultLayout());
  const l = layoutOf({
    rows: [
      ['timePanel', 'eigPanel', 'nonsense', 'timePanel'],
      [],
      ['motionPanel', 'phasePanel', 'fbPanel', 'obsPanel', 'dtPanel'],
    ],
    weights: { timePanel: 2, eigPanel: -1, nonsense: 1 },
    heights: { timePanel: 500, motionPanel: 5, phasePanel: 'x' },
    side: 400,
  });
  assert.deepEqual(l.rows.slice(0, 2), [
    ['timePanel', 'eigPanel'],
    ['motionPanel', 'phasePanel', 'fbPanel', 'obsPanel'],
  ]);
  // the panels it lacks, each in a row of its own at the end, so that every panel is in the layout once
  assert.deepEqual(l.rows.flat().sort(), [...PANEL_IDS].sort());
  assert.ok(l.rows.every(r => r.length <= MAX_IN_ROW));
  assert.deepEqual(l.weights, { phasePanel: 1, eigPanel: 1.4, timePanel: 2 });
  assert.deepEqual(l.heights, { timePanel: 500 });
  assert.equal(l.side, 400);
  assert.equal(layoutOf({ rows: [], side: 50 }).side, 0);
});

test('a panel moves into a row, into a new row, and a full row refuses it', () => {
  let l = inPageOrder();
  // the eigenvalues beside the time response, before it
  l = movePanel(l, 'eigPanel', { row: 1, at: 0 });
  assert.match(rowsOf(l), /^taskPanel \| eigPanel timePanel \| motionPanel \| blockPanel \| phasePanel \| fbPanel/);
  assert.equal(weightOf(l, 'eigPanel'), 1, 'an equal share in its new row');
  // into a new row at the top; the moves keep every panel once
  l = movePanel(l, 'motionPanel', { row: 0, newRow: true });
  assert.match(rowsOf(l), /^motionPanel \| taskPanel \| eigPanel timePanel \| blockPanel \| phasePanel/);
  assert.deepEqual(l.rows.flat().sort(), [...PANEL_IDS].sort());
  l = movePanel(l, 'phasePanel', { row: 2 });
  assert.deepEqual(l.rows[2], ['eigPanel', 'timePanel', 'phasePanel']);
  const full = movePanel(l, 'fbPanel', { row: 2 });
  assert.equal(full.rows[2].length, MAX_IN_ROW);
  assert.equal(movePanel(full, 'obsPanel', { row: 2 }), full, 'a full row');
  // within its row: before another panel, or at the end
  assert.deepEqual(movePanel(l, 'phasePanel', { row: 2, at: 0 }).rows[2], ['phasePanel', 'eigPanel', 'timePanel']);
  assert.deepEqual(movePanel(l, 'eigPanel', { row: 2 }).rows[2], ['timePanel', 'phasePanel', 'eigPanel']);
  // to a new row at the end
  assert.deepEqual(movePanel(l, 'taskPanel', { row: l.rows.length, newRow: true }).rows.at(-1), ['taskPanel']);
  assert.equal(movePanel(l, 'taskPanel', { row: 99 }), l);
});

test('one step with the arrow keys', () => {
  let l = inPageOrder();
  assert.deepEqual(stepPanel(l, 'eigPanel', 'left').rows[4], ['eigPanel', 'phasePanel']);
  assert.equal(stepPanel(l, 'eigPanel', 'right'), l, 'already at the right end');
  assert.deepEqual(stepPanel(l, 'phasePanel', 'right').rows[4], ['eigPanel', 'phasePanel']);
  // up: into the row above (at its end); the row it leaves, empty, is removed
  l = stepPanel(l, 'motionPanel', 'up');
  assert.deepEqual(l.rows[1], ['timePanel', 'motionPanel']);
  assert.deepEqual(l.rows[2], ['blockPanel']);
  // out of a row into a new one below, when the next row is full
  l = movePanel(l, 'blockPanel', { row: 3 });
  l = movePanel(l, 'fbPanel', { row: 2 });
  l = stepPanel(l, 'motionPanel', 'down');
  assert.deepEqual(l.rows[1], ['timePanel']);
  assert.deepEqual(l.rows[2], ['phasePanel', 'eigPanel', 'blockPanel', 'fbPanel']);
  assert.deepEqual(l.rows[3], ['motionPanel']);
  assert.deepEqual(l.rows[4], ['obsPanel']);
  // alone at the top: nowhere to go up
  assert.equal(stepPanel(l, 'taskPanel', 'up'), l);
  // with others at the bottom: a new row there
  const last = movePanel(l, 'coPanel', { row: l.rows.length - 1 });
  assert.deepEqual(stepPanel(last, 'coPanel', 'down').rows.at(-1), ['coPanel']);
});

test('the widths in a row, the heights and the width of the settings, within their limits', () => {
  const l = defaultLayout();
  let w = resizeBorder(l, 'phasePanel', 'eigPanel', 0.5);
  assert.ok(Math.abs(weightOf(w, 'phasePanel') - 1.2) < 1e-12);
  assert.ok(Math.abs(weightOf(w, 'eigPanel') - 1.2) < 1e-12);
  // within the smallest widths of the two panels (as fractions of their width); when they do not fit, in proportion
  const lim = resizeBorder(l, 'phasePanel', 'eigPanel', 0.1, 0.3, 0.8);
  assert.ok(Math.abs(weightOf(lim, 'phasePanel') - 0.3 * 2.4) < 1e-12);
  assert.ok(
    Math.abs(weightOf(resizeBorder(l, 'phasePanel', 'eigPanel', 0.95, 0.3, 0.8), 'phasePanel') - 0.8 * 2.4) < 1e-12,
  );
  assert.ok(
    Math.abs(weightOf(resizeBorder(l, 'phasePanel', 'eigPanel', 0.5, 0.6, 0.2), 'phasePanel') - (0.6 / 1.4) * 2.4) <
      1e-12,
  );
  w = resizeBorder(w, 'phasePanel', 'eigPanel', -3);
  assert.ok(
    weightOf(w, 'phasePanel') > 0 && Math.abs(weightOf(w, 'phasePanel') + weightOf(w, 'eigPanel') - 2.4) < 1e-12,
  );
  assert.deepEqual(resetBorder(w, 'phasePanel', 'eigPanel').weights, l.weights);
  assert.deepEqual(
    resetBorder(resizeBorder(l, 'timePanel', 'fbPanel', 0.7), 'timePanel', 'fbPanel').weights,
    l.weights,
  );
  assert.equal(setHeight(l, 'timePanel', 10).heights.timePanel, HEIGHT.min);
  assert.equal(setHeight(l, 'timePanel', 450.4).heights.timePanel, 450);
  assert.deepEqual(setHeight(setHeight(l, 'timePanel', 450), 'timePanel', null).heights, {});
  assert.equal(setSide(l, 10).side, SIDE.min);
  assert.equal(setSide(l, 800, 500).side, 500);
  assert.equal(setSide(setSide(l, 500), 0).side, 0);
  assert.deepEqual(l, defaultLayout(), 'the functions return a new layout');
});

test('the settings panel folded and unfolded, kept in a saved layout; the widened width', () => {
  const l = defaultLayout();
  assert.equal(l.folded, false);
  const f = setFolded(l, true);
  assert.equal(f.folded, true);
  assert.equal(setFolded(f, true), f, 'no change: the same layout');
  assert.equal(layoutOf(JSON.parse(JSON.stringify(f))).folded, true);
  assert.equal(layoutOf({ rows: [], folded: 'yes' }).folded, false);
  assert.equal(l.folded, false);
  // half the window, at least 480 px, leaving room for the views
  assert.equal(wideSide(1600, 420), 800);
  assert.equal(wideSide(800, 420), 380);
  assert.equal(wideSide(1100, 420), 550);
});

test('the presets: one panel a row, two side by side, all side by side; the block diagram on top, the hidden after', () => {
  const shown: PanelId[] = ['blockPanel', 'timePanel', 'sysPanel', 'eigPanel', 'phasePanel', 'tfPanel'];
  const base = defaultLayout();
  const order = base.rows.flat().filter(id => shown.includes(id) && id !== 'blockPanel');
  const one = presetLayout(base, '1', shown);
  assert.deepEqual(one.rows.slice(0, 6), [['blockPanel'], ...order.map(id => [id])]);
  const two = presetLayout(base, '2', shown);
  assert.deepEqual(two.rows.slice(0, 4), [['blockPanel'], order.slice(0, 2), order.slice(2, 4), order.slice(4)]);
  const row = presetLayout(base, 'row', shown);
  assert.deepEqual(row.rows.slice(0, 3), [['blockPanel'], order.slice(0, MAX_IN_ROW), order.slice(MAX_IN_ROW)]);
  for (const l of [one, two, row]) {
    assert.deepEqual(l.rows.flat().sort(), [...PANEL_IDS].sort());
    assert.deepEqual(l.weights, {});
    assert.ok(l.rows.slice(shown.length).every(r => r.length === 1 && !shown.includes(r[0])));
  }
});

test('panels under the settings panel: placed, ordered, stepped, back to their place; the views keep one; kept', () => {
  const shown: PanelId[] = ['blockPanel', 'timePanel', 'sysPanel'];
  const l = defaultLayout();
  assert.deepEqual(l.under, []);
  const a = moveUnder(l, 'sysPanel', Infinity, shown);
  assert.deepEqual(a.under, ['sysPanel']);
  assert.deepEqual(a.rows, l.rows, 'the panel keeps its place in the rows');
  const b = moveUnder(a, 'timePanel', 0, shown);
  assert.deepEqual(b.under, ['timePanel', 'sysPanel'], 'before the first shown there');
  assert.equal(canLeaveViews(b, 'blockPanel', shown), false, 'the last panel in the views');
  assert.equal(moveUnder(b, 'blockPanel', 0, shown), b, 'refused');
  assert.equal(canLeaveViews(b, 'timePanel', shown), true, 'a panel already there');
  assert.deepEqual(stepUnder(b, 'timePanel', 'down', shown).under, ['sysPanel', 'timePanel']);
  assert.equal(stepUnder(b, 'timePanel', 'up', shown), b, 'already the first');
  // back to the views: by ⇥, or by dragging it into a row
  assert.deepEqual(moveUnder(b, 'timePanel', null, shown).under, ['sysPanel']);
  assert.equal(moveUnder(l, 'timePanel', null, shown), l, 'not there: no change');
  const row = b.rows.findIndex(r => r.includes('blockPanel'));
  assert.deepEqual(movePanel(b, 'sysPanel', { row, newRow: true }).under, ['timePanel']);
  // kept in a saved layout: known panels, each once
  assert.deepEqual(layoutOf(JSON.parse(JSON.stringify(b))).under, ['timePanel', 'sysPanel']);
  assert.deepEqual(layoutOf({ rows: [], under: ['sysPanel', 'nope', 'sysPanel', 3] }).under, ['sysPanel']);
  assert.deepEqual(layoutOf({ rows: [], under: 'sysPanel' }).under, []);
  assert.deepEqual(l.under, [], 'the functions return a new layout');
});
