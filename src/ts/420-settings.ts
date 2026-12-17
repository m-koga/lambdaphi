// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel: the rows each setting needs, and the errors of the texts =================
   The inputs (422-settings-input.ts) change S through 110-settings-changes.ts and call changed(), which calls the
   function set by setOnChange (440-update.ts); the functions here build the rows of the parameters and of the
   inputs, outputs and states of the system, show the rows the settings need and the errors of the texts. */
import { T } from './020-i18n.ts';
import { modelOf } from './050-models.ts';
import { traitsOf } from './059-kinds.ts';
import { type Errors, S } from './060-state.ts';
import { systemOf } from './062-system-of.ts';
import { setParam } from './112-settings-actions.ts';
import { $, esc } from './400-dom.ts';

let onChange: () => void = () => {};
/** The function called after each change of the settings */
export function setOnChange(f: () => void) {
  onChange = f;
}
/** Tells that the settings changed (the function set by setOnChange) */
export const changed = () => onChange();
/** An input or a text area of the panel, by its id */
export const inputEl = (id: string) => $<HTMLInputElement>(id);
export const areaEl = (id: string) => $<HTMLTextAreaElement>(id);

// the parameters of the model, one row each: symbol, name, value, unit
export function renderParams() {
  const model = modelOf(S.model),
    box = $('paramBox');
  box.innerHTML = '';
  $('matrixBox').hidden = S.model !== 'custom';
  $('tfBox').hidden = S.model !== 'tf';
  $('toMatrices').hidden = S.model === 'custom';
  $('compareRow').hidden = !model?.nonlinear;
  $('plantBox').hidden = !model;
  renderPlantParams();
  // what the states of a physical model are, after its parameters
  $('stateBox').innerHTML = model
    ? `<h3>${esc(T('States'))}</h3><table class="states">` +
      model.states
        .map(
          (s, i) =>
            `<tr><td class="sym">x<sub>${i + 1}</sub> = ${esc(s)}</td><td>${esc(T(model.stateInfo[i].name))}</td><td class="unit">${esc(model.stateInfo[i].unit)}</td></tr>`,
        )
        .join('') +
      `</table>`
    : '';
  if (!model) return;
  for (const p of model.params) {
    const row = document.createElement('label');
    row.className = 'param';
    row.innerHTML = `<span class="sym">${esc(p.sym)}</span><span>${esc(T(p.name))}</span><input type="number" step="any" data-sym="${esc(p.sym)}"><span class="unit">${esc(p.unit)}</span>`;
    const inp = row.querySelector('input')!;
    inp.value = String(S.params[S.model][p.sym]);
    inp.addEventListener('input', () => {
      setParam(p.sym, inp.value);
      onChange();
    });
    box.append(row);
  }
}
// the parameters of the plant simulated, when it differs from the model
export function renderPlantParams() {
  const model = modelOf(S.model),
    box = $('plantParams');
  box.innerHTML = '';
  box.hidden = !model || !S.mismatch;
  if (!model) return;
  for (const p of model.params) {
    const row = document.createElement('label');
    row.className = 'param';
    row.innerHTML = `<span class="sym">${esc(p.sym)}</span><span>${esc(T(p.name))}</span><input type="number" step="any" data-plant="${esc(p.sym)}"><span class="unit">${esc(p.unit)}</span>`;
    const inp = row.querySelector('input')!;
    inp.value = String(S.plantParams[S.model][p.sym]);
    inp.addEventListener('input', () => {
      setParam(p.sym, inp.value, true);
      onChange();
    });
    box.append(row);
  }
}
// the choices of the input the signal is applied to
export function renderChannels() {
  const { sys } = systemOf(),
    sel = $<HTMLSelectElement>('inputCh'),
    // a servo following several outputs: the reference goes to one of them
    multi = !!sys && sys.p > 1 && S.track < 0 && traitsOf(S.control).servo,
    names = sys ? (multi ? sys.outputs.map(o => `r → ${o}`) : sys.inputs) : [];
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
  // the output followed by a servo, and the input the disturbance is added to
  const track = $<HTMLSelectElement>('track'),
    outs = sys ? sys.outputs : [],
    dch = $<HTMLSelectElement>('distCh'),
    ins = sys ? sys.inputs : [];
  track.innerHTML =
    outs.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('') +
    (outs.length > 1 ? `<option value="-1">${esc(T('All outputs'))}</option>` : '');
  track.value = String(
    S.track < 0 && outs.length > 1 ? -1 : Math.min(Math.max(0, S.track), Math.max(0, outs.length - 1)),
  );
  // pole placement for several inputs
  $('placeRow').hidden = !sys || sys.m < 2 || S.gainBy !== 'poles';
  $('weightsRow').hidden = $('placeRow').hidden || S.placeBy !== 'weights';
  dch.innerHTML = ins.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('');
  dch.value = String(Math.min(S.dist.ch, Math.max(0, ins.length - 1)));
  $('distChRow').hidden = ins.length < 2;
  for (const [id, row, list, k] of [
    ['tfIn', 'tfInRow', sys ? sys.inputs : [], 'in'],
    ['tfOut', 'tfOutRow', sys ? sys.outputs : [], 'out'],
    ['bodeIn', 'bodeInRow', sys ? sys.inputs : [], 'in'],
    ['bodeOut', 'bodeOutRow', sys ? sys.outputs : [], 'out'],
  ] as const) {
    const sl = $<HTMLSelectElement>(id);
    sl.innerHTML = list.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('');
    sl.value = String(Math.min(S.io[k], Math.max(0, list.length - 1)));
    $(row).hidden = list.length < 2;
  }
}
// the inputs that the kind of input uses, and those of the control
export function showInputFields() {
  $('ampRow').hidden = S.input === 'none';
  $('freqRow').hidden = S.input !== 'sine';
  $('fbBox').hidden = S.control === 'none';
  $('polesRow').hidden = S.gainBy !== 'poles';
  $('gainRow').hidden = S.gainBy !== 'gain';
  $('lqrRow').hidden = S.gainBy !== 'lqr';
  $('vNote').hidden = !traitsOf(S.control).feedback || traitsOf(S.control).servo;
  $('servoBox').hidden = !traitsOf(S.control).servo;
  $('distBox').hidden = S.dist.kind === 'none';
  $('distFreqRow').hidden = S.dist.kind !== 'sine';
  $('plantParams').hidden = !S.mismatch;
  $('obsBox').hidden = S.observer === 'none';
  $('sampleBox').hidden = !S.sample.on;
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
    ['weights', 'errWeights', 'weights'],
    ['Q', 'errQ', 'lqrQ'],
    ['R', 'errR', 'lqrR'],
    ['plant', 'errPlant', ''],
    ['obsPoles', 'errObsPoles', 'obsPoles'],
    ['xhat0', 'errXhat0', 'xhat0'],
  ] as const;
  for (const [f, errId, inId] of fields) {
    const e = errors[f];
    $(errId).textContent = e ? T(e.message, e.vars) : '';
    if (inId) $(inId).classList.toggle('bad', !!e);
  }
}
