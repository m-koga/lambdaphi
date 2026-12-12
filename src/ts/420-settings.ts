// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel: the system, the initial state, the input and the time =================
   The inputs of the panel write S; every change calls the function set by setOnChange (440-update.ts). fillSettings
   writes S back into the inputs (after a scenario is opened, a reset or a change of the language). */
import { T } from './020-i18n.ts';
import type { Mat } from './030-matrix.ts';
import { matrixText } from './040-parser.ts';
import { MODEL_KEYS, MODELS, modelOf, type ModelKey } from './050-models.ts';
import type { Realization } from './055-poly.ts';
import { type Control, type Errors, type GainBy, type InputKind, S, systemOf } from './060-state.ts';
import { $, esc } from './400-dom.ts';

let onChange: () => void = () => {};
/** The function called after each change of the settings */
export function setOnChange(f: () => void) {
  onChange = f;
}
const input = (id: string) => $<HTMLInputElement>(id);
const area = (id: string) => $<HTMLTextAreaElement>(id);

// the parameters of the model, one row each: symbol, name, value, unit
function renderParams() {
  const model = modelOf(S.model),
    box = $('paramBox');
  box.innerHTML = '';
  $('matrixBox').hidden = S.model !== 'custom';
  $('tfBox').hidden = S.model !== 'tf';
  $('toMatrices').hidden = S.model === 'custom';
  $('compareRow').hidden = !model?.nonlinear;
  if (!model) return;
  for (const p of model.params) {
    const row = document.createElement('label');
    row.className = 'param';
    row.innerHTML = `<span class="sym">${esc(p.sym)}</span><span>${esc(T(p.name))}</span><input type="number" step="any" data-sym="${esc(p.sym)}"><span class="unit">${esc(p.unit)}</span>`;
    const inp = row.querySelector('input')!;
    inp.value = String(S.params[S.model][p.sym]);
    inp.addEventListener('input', () => {
      S.params[S.model][p.sym] = inp.value.trim() === '' ? NaN : Number(inp.value);
      onChange();
    });
    box.append(row);
  }
}
// the choices of the input the signal is applied to
function renderChannels() {
  const { sys } = systemOf(),
    sel = $<HTMLSelectElement>('inputCh'),
    names = sys ? sys.inputs : [];
  sel.innerHTML = names.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('');
  sel.value = String(Math.min(S.ch, Math.max(0, names.length - 1)));
  $('chRow').hidden = names.length < 2;
  // the states on the axes of the phase plane
  const states = sys ? sys.states : [];
  for (const k of ['x', 'y'] as const) {
    const ax = $<HTMLSelectElement>(k === 'x' ? 'phaseX' : 'phaseY');
    ax.innerHTML = states.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('');
    ax.value = String(Math.min(S.phase[k], Math.max(0, states.length - 1)));
  }
  // the input and output of the transfer function shown
  for (const [id, row, list, k] of [
    ['tfIn', 'tfInRow', sys ? sys.inputs : [], 'in'],
    ['tfOut', 'tfOutRow', sys ? sys.outputs : [], 'out'],
  ] as const) {
    const sl = $<HTMLSelectElement>(id);
    sl.innerHTML = list.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('');
    sl.value = String(Math.min(S.io[k], Math.max(0, list.length - 1)));
    $(row).hidden = list.length < 2;
  }
}
// the inputs that the kind of input uses, and those of the control
function showInputFields() {
  $('ampRow').hidden = S.input === 'none';
  $('freqRow').hidden = S.input !== 'sine';
  $('fbBox').hidden = S.control === 'none';
  $('polesRow').hidden = S.gainBy !== 'poles';
  $('gainRow').hidden = S.gainBy !== 'gain';
}
// when the feedback is turned on with nothing written: the poles -1, -2, …, -n, or K = 0
function defaultFeedback() {
  const { sys } = systemOf();
  if (!sys) return;
  if (S.gainBy === 'poles' && !S.poles.trim())
    S.poles = Array.from({ length: sys.n }, (_, i) => String(-(i + 1))).join(', ');
  if (S.gainBy === 'gain' && !S.K.trim())
    S.K = '[' + Array.from({ length: sys.m }, () => new Array(sys.n).fill(0).join(' ')).join('; ') + ']';
  input('poles').value = S.poles;
  input('gainK').value = S.K;
}

/** Writes S into every input of the panel */
export function fillSettings() {
  const sel = $<HTMLSelectElement>('model');
  sel.innerHTML = MODEL_KEYS.map(
    k =>
      `<option value="${k}">${esc(
        k === 'custom'
          ? T('Matrices (enter A, B, C, D)')
          : k === 'tf'
            ? T('Transfer function N(s)/D(s)')
            : T(MODELS[k].name),
      )}</option>`,
  ).join('');
  sel.value = S.model;
  for (const f of ['A', 'B', 'C', 'D'] as const) area(`mat${f}`).value = S[f];
  input('tfNum').value = S.num;
  input('tfDen').value = S.den;
  $<HTMLSelectElement>('realization').value = S.realization;
  input('x0').value = S.x0;
  $<HTMLSelectElement>('inputKind').value = S.input;
  input('amp').value = String(S.amp);
  input('freq').value = String(S.freq);
  input('tEnd').value = String(S.tEnd);
  input('showX').checked = S.plot.x;
  input('showY').checked = S.plot.y;
  input('showU').checked = S.plot.u;
  input('compare').checked = S.compare;
  $<HTMLSelectElement>('control').value = S.control;
  $<HTMLSelectElement>('gainBy').value = S.gainBy;
  input('poles').value = S.poles;
  input('gainK').value = S.K;
  renderParams();
  renderChannels();
  showInputFields();
}

/** Shows the errors of the texts next to their inputs */
export function showErrors(errors: Errors) {
  const fields = [
    ['A', 'errA', 'matA'],
    ['B', 'errB', 'matB'],
    ['C', 'errC', 'matC'],
    ['D', 'errD', 'matD'],
    ['num', 'errNum', 'tfNum'],
    ['den', 'errDen', 'tfDen'],
    ['x0', 'errX0', 'x0'],
    ['param', 'errParam', ''],
    ['poles', 'errPoles', 'poles'],
    ['K', 'errK', 'gainK'],
  ] as const;
  for (const [f, errId, inId] of fields) {
    const e = errors[f];
    $(errId).textContent = e ? T(e.message, e.vars) : '';
    if (inId) $(inId).classList.toggle('bad', !!e);
  }
}

/** Makes matrices the user's own system ('custom'), to edit them */
export function useMatrices(m: { A: Mat; B: Mat; C: Mat; D: Mat }) {
  const num12 = (x: number) => String(Number(x.toPrecision(12)) + 0);
  S.A = matrixText(m.A, num12);
  S.B = matrixText(m.B, num12);
  S.C = matrixText(m.C, num12);
  S.D = matrixText(m.D, num12);
  S.model = 'custom';
  fillSettings();
  onChange();
}

/** Connects the inputs of the panel to S (once, at start-up) */
export function initSettings() {
  $<HTMLSelectElement>('model').addEventListener('change', e => {
    S.model = (e.target as HTMLSelectElement).value as ModelKey;
    renderParams();
    renderChannels();
    onChange();
  });
  for (const f of ['A', 'B', 'C', 'D'] as const)
    area(`mat${f}`).addEventListener('input', () => {
      S[f] = area(`mat${f}`).value;
      renderChannels();
      onChange();
    });
  for (const [id, f] of [
    ['tfNum', 'num'],
    ['tfDen', 'den'],
  ] as const)
    input(id).addEventListener('input', () => {
      S[f] = input(id).value;
      renderChannels();
      onChange();
    });
  $<HTMLSelectElement>('realization').addEventListener('change', e => {
    S.realization = (e.target as HTMLSelectElement).value as Realization;
    onChange();
  });
  for (const [id, k] of [
    ['tfIn', 'in'],
    ['tfOut', 'out'],
  ] as const)
    $<HTMLSelectElement>(id).addEventListener('change', e => {
      S.io[k] = Number((e.target as HTMLSelectElement).value);
      onChange();
    });
  input('x0').addEventListener('input', () => {
    S.x0 = input('x0').value;
    onChange();
  });
  $<HTMLSelectElement>('inputKind').addEventListener('change', e => {
    S.input = (e.target as HTMLSelectElement).value as InputKind;
    showInputFields();
    onChange();
  });
  $<HTMLSelectElement>('inputCh').addEventListener('change', e => {
    S.ch = Number((e.target as HTMLSelectElement).value);
    onChange();
  });
  const num = (id: 'amp' | 'freq' | 'tEnd', ok: (x: number) => boolean) =>
    input(id).addEventListener('input', () => {
      const v = Number(input(id).value),
        good = input(id).value.trim() !== '' && Number.isFinite(v) && ok(v);
      input(id).classList.toggle('bad', !good);
      if (good) {
        S[id] = v;
        onChange();
      }
    });
  num('amp', () => true);
  num('freq', x => x > 0);
  num('tEnd', x => x > 0 && x <= 1e6);
  for (const [id, k] of [
    ['showX', 'x'],
    ['showY', 'y'],
    ['showU', 'u'],
  ] as const)
    input(id).addEventListener('change', () => {
      S.plot[k] = input(id).checked;
      onChange();
    });
  input('compare').addEventListener('change', () => {
    S.compare = input('compare').checked;
    onChange();
  });
  for (const [id, k] of [
    ['control', 'control'],
    ['gainBy', 'gainBy'],
  ] as const)
    $<HTMLSelectElement>(id).addEventListener('change', e => {
      const v = (e.target as HTMLSelectElement).value;
      if (k === 'control') S.control = v as Control;
      else S.gainBy = v as GainBy;
      defaultFeedback();
      showInputFields();
      onChange();
    });
  for (const [id, k] of [
    ['poles', 'poles'],
    ['gainK', 'K'],
  ] as const)
    input(id).addEventListener('input', () => {
      S[k] = input(id).value;
      onChange();
    });
  for (const k of ['x', 'y'] as const)
    $<HTMLSelectElement>(k === 'x' ? 'phaseX' : 'phaseY').addEventListener('change', e => {
      S.phase[k] = Number((e.target as HTMLSelectElement).value);
      onChange();
    });
  // the matrices of the example, to edit them as the user's own system
  $('toMatrices').addEventListener('click', () => {
    const { sys } = systemOf();
    if (sys) useMatrices(sys);
  });
}
