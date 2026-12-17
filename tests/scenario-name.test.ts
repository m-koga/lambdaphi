// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, SCENARIO_TEXT_MAX, SCENARIO_TITLE_MAX } from '../src/ts/060-state.ts';
import { applySettings } from '../src/ts/063-settings-read.ts';
import { applyScenario, b64urlDecode, linkHash, scenarioInHash, scenarioOf } from '../src/ts/080-scenario.ts';
import { setScenario } from '../src/ts/112-settings-actions.ts';

test('the name and task of a scenario: empty at first, kept in a file and in a link', () => {
  const st = defaultSettings();
  assert.deepEqual(st.scenario, { title: '', text: '' });
  setScenario('Exercise 3', 'Place the poles at −2 ± 2j.\n\nWhat is K?', st);
  const back = defaultSettings();
  applyScenario(JSON.parse(JSON.stringify(scenarioOf('', st))), back);
  assert.deepEqual(back.scenario, st.scenario);
  const fromLink = defaultSettings();
  applyScenario(scenarioInHash(linkHash('ja', st)), fromLink);
  assert.deepEqual(fromLink.scenario, st.scenario);
  assert.ok(b64urlDecode(linkHash('ja', st).split('s=')[1]).includes('Exercise 3'));
});

test('the name and task read: strings only, cut to their longest; the name of a scenario of the textbook is not its title', () => {
  const st = defaultSettings();
  applySettings({ scenario: { title: 7, text: 'x'.repeat(SCENARIO_TEXT_MAX + 50) } }, st);
  assert.equal(st.scenario.title, '');
  assert.equal(st.scenario.text.length, SCENARIO_TEXT_MAX);
  setScenario('y'.repeat(SCENARIO_TITLE_MAX + 1), '', st);
  assert.equal(st.scenario.title.length, SCENARIO_TITLE_MAX);
  const book = defaultSettings();
  applyScenario({ format: 1, name: 'try:place', model: 'msd' }, book);
  assert.deepEqual(book.scenario, { title: '', text: '' });
});
