// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The changes of a whole part of the settings: model, matrices, task, panels, reset =================
   With the changes of one value (110-settings-changes.ts), the one way the page changes S: the system chosen, a
   parameter of a model, matrices made the user's own system, the design task, the self-check exercise, a panel shown, the name and task of the scenario, every
   setting back to its default (tests/settings.test.ts). */
import type { Mat } from './030-matrix.ts';
import { matrixText } from './040-parser.ts';
import { isModelKey, modelOf } from './050-models.ts';
import { QUIZ_KINDS } from './056-quiz-kinds.ts';
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import { TASK_KINDS } from './059-kinds.ts';
import { defaultSettings, S, SCENARIO_TEXT_MAX, SCENARIO_TITLE_MAX, type Settings } from './060-state.ts';
import { given, setChoice, setText } from './110-settings-changes.ts';

/** Sets the name and the task of the scenario (cut to their longest) */
export function setScenario(title: string, text: string, st: Settings = S) {
  st.scenario = { title: title.slice(0, SCENARIO_TITLE_MAX), text: text.slice(0, SCENARIO_TEXT_MAX) };
}
/** Chooses the system: an example model (with its own end time, as the slow four-tank system), 'custom' or 'tf' */
export function setModel(key: string, st: Settings = S): boolean {
  if (!isModelKey(key)) return false;
  st.model = key;
  const end = modelOf(key)?.tEnd;
  if (end) st.tEnd = end;
  return true;
}
/** Sets a parameter of the model (plant: of the plant simulated when it differs); an empty text is no value (NaN) */
export function setParam(sym: string, text: string, plant = false, st: Settings = S) {
  const values = (plant ? st.plantParams : st.params)[st.model];
  if (values && sym in values) values[sym] = given(text);
}
/** A change of the settings that puts one value in them (a point of the locus, a row of the sweep): the gain
 *  written, the weight R, or a parameter of the model */
export type ParamChange = { K: string } | { R: string } | { sym: string; value: string };
/** Puts a change in the settings: the gain written (and K given so), the weight R, or the parameter */
export function putChange(c: ParamChange, st: Settings = S) {
  if ('K' in c) {
    setChoice('gainBy', 'gain', st);
    setText('K', c.K, st);
  } else if ('R' in c) setText('R', c.R, st);
  else setParam(c.sym, c.value, false, st);
}
/** Makes matrices the user's own system ('custom'), to edit them */
export function useMatrices(m: { A: Mat; B: Mat; C: Mat; D: Mat }, st: Settings = S) {
  const num12 = (x: number) => String(Number(x.toPrecision(12)) + 0);
  for (const f of ['A', 'B', 'C', 'D'] as const) st[f] = matrixText(m[f], num12);
  st.model = 'custom';
}
/** Sets the design task worked on: its kind and number (1–9999; another number is refused, false) */
export function setTask(kind: string, n: number, st: Settings = S): boolean {
  if (!(TASK_KINDS as readonly string[]).includes(kind) || !Number.isInteger(n) || n < 1 || n > 9999) return false;
  st.task = { kind: kind as Settings['task']['kind'], n };
  return true;
}
/** Sets the self-check exercise worked on: its kind and number (1–9999; another number is refused, false) */
export function setQuiz(kind: string, n: number, st: Settings = S): boolean {
  if (!(QUIZ_KINDS as readonly string[]).includes(kind) || !Number.isInteger(n) || n < 1 || n > 9999) return false;
  st.quiz = { kind: kind as Settings['quiz']['kind'], n };
  return true;
}
/** Shows a panel or not (the menu Plots to show); the panels stay in the order of the page */
export function setPanel(id: PanelId, on: boolean, st: Settings = S) {
  st.panels = PANEL_IDS.filter(p => (p === id ? on : st.panels.includes(p)));
}
/** Puts every setting back to its default */
export function resetSettings(st: Settings = S) {
  Object.assign(st, defaultSettings());
}
