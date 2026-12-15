// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel: its parts shown, the defaults filled in, S written into its inputs =================
   The inputs (422-settings-input.ts) write S and call changed(), which calls the function set by setOnChange
   (440-update.ts). fillSettings writes S back into the inputs (after a scenario is opened, a reset or a change of the
   language); the functions here show the rows each setting needs and fill in the poles, gains and weights a new
   choice needs. */
import { T } from './020-i18n.ts';
import type { Mat } from './030-matrix.ts';
import { matrixText, parseMatrix } from './040-parser.ts';
import { MODEL_KEYS, MODELS, modelOf } from './050-models.ts';
import { type Errors, S, systemOf } from './060-state.ts';
import { parsePoles, polesText } from './095-feedback.ts';
import { tracksOf } from './097-servo.ts';
import { sOfZ, zOfS } from './099-digital.ts';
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
      S.plantParams[S.model][p.sym] = inp.value.trim() === '' ? NaN : Number(inp.value);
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
    multi = !!sys && sys.p > 1 && S.track < 0 && (S.control === 'precomp' || S.control === 'integral'),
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
  $('vNote').hidden = S.control !== 'statefb';
  $('servoBox').hidden = S.control !== 'precomp' && S.control !== 'integral';
  $('distBox').hidden = S.dist.kind === 'none';
  $('distFreqRow').hidden = S.dist.kind !== 'sine';
  $('plantParams').hidden = !S.mismatch;
  $('obsBox').hidden = S.observer === 'none';
  $('sampleBox').hidden = !S.sample.on;
}
// the observer turned on with no poles written: three times the poles of the control (or -2, -4, …), as many as
// the observer needs
export function defaultObserver() {
  const { sys } = systemOf();
  if (!sys || S.observer === 'none') return;
  const no = S.observer === 'full' ? sys.n : sys.n - sys.p;
  let base: { re: number; im: number }[] = [];
  try {
    base = S.control !== 'none' && S.gainBy === 'poles' ? parsePoles(S.poles).filter(z => z.im === 0) : [];
  } catch {
    base = [];
  }
  let have: { re: number; im: number }[] | null = null;
  try {
    have = parsePoles(S.obsPoles);
  } catch {
    have = null;
  }
  if (have && have.length === no) return;
  const poles = Array.from({ length: no }, (_, i) => ({
    re: i < base.length ? (discreteDesign() ? base[i].re ** 3 : 3 * base[i].re) : -2 * (i + 1),
    im: 0,
  })).map((p, i) => (discreteDesign() && i >= base.length ? zOfS(p, S.sample.T) : p));
  S.obsPoles = polesText(poles, discreteDesign() ? 4 : 6);
  inputEl('obsPoles').value = S.obsPoles;
}
// the number of poles a control needs: n, or n + 1 with the integrator; a list of another length is made to fit
// (a pole left of the others added, or the last ones dropped)
export function fitPoles() {
  const { sys } = systemOf();
  if (!sys || S.control === 'none') return;
  const want = sys.n + (S.control === 'integral' ? tracksOf(sys, S).length : 0);
  let poles: { re: number; im: number }[];
  try {
    poles = parsePoles(S.poles);
  } catch {
    return;
  }
  if (poles.length === want - 1) {
    const left = Math.min(...poles.map(p => p.re));
    poles.push({ re: Math.round(left) - 1, im: 0 });
  } else if (poles.length === want + 1 && poles.at(-1)!.im === 0) poles.pop();
  else return;
  S.poles = polesText(poles, 6);
  inputEl('poles').value = S.poles;
}
// when the feedback is turned on with nothing written: the poles -1, -2, …, -n, or K = 0
export function defaultFeedback() {
  const { sys } = systemOf();
  if (!sys) return;
  const n = sys.n + (S.control === 'integral' ? tracksOf(sys, S).length : 0);
  if (S.gainBy === 'poles' && !S.poles.trim())
    S.poles = discreteDesign()
      ? polesText(
          Array.from({ length: n }, (_, i) => zOfS({ re: -(i + 1), im: 0 }, S.sample.T)),
          4,
        )
      : Array.from({ length: n }, (_, i) => String(-(i + 1))).join(', ');
  if (S.gainBy === 'gain' && !S.K.trim())
    S.K = '[' + Array.from({ length: sys.m }, () => new Array(n).fill(0).join(' ')).join('; ') + ']';
  // the weights: Q = I and R = I, as the rows of their diagonals; a Q of the wrong size (the integrator turned on
  // or off) is made to fit
  if (S.gainBy === 'lqr') {
    const ones = (k: number) => (k === 1 ? '1' : '[' + new Array(k).fill(1).join(' ') + ']');
    let rowsQ = -1;
    try {
      const q = parseMatrix(S.Q);
      rowsQ = q.length === 1 ? q[0].length : q.length;
    } catch {
      rowsQ = -1;
    }
    if (!S.Q.trim() || (rowsQ !== n && Math.abs(rowsQ - n) === 1)) S.Q = ones(n);
    if (!S.R.trim()) S.R = ones(sys.m);
  }
  inputEl('poles').value = S.poles;
  inputEl('gainK').value = S.K;
  inputEl('lqrQ').value = S.Q;
  inputEl('lqrR').value = S.R;
}

// the poles are written as z (digital control designed for the discrete-time model)
export const discreteDesign = () => S.sample.on && S.sample.design === 'discrete';
// the poles written moved between s and z (z = e^{sT}) when the way of the design changes; a list that cannot be
// read or moved is left as it is
export function convertPoles(toZ: boolean) {
  const T = S.sample.T;
  for (const [f, id] of [
    ['poles', 'poles'],
    ['obsPoles', 'obsPoles'],
  ] as const) {
    try {
      const ps = parsePoles(S[f]),
        moved = ps.map(p => (toZ ? zOfS(p, T) : sOfZ(p, T)));
      if (moved.some(p => !p)) continue;
      S[f] = polesText(moved as { re: number; im: number }[], 4);
      inputEl(id).value = S[f];
    } catch {
      // left as it is
    }
  }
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
  for (const f of ['A', 'B', 'C', 'D'] as const) areaEl(`mat${f}`).value = S[f];
  inputEl('tfNum').value = S.num;
  inputEl('tfDen').value = S.den;
  $<HTMLSelectElement>('realization').value = S.realization;
  inputEl('x0').value = S.x0;
  $<HTMLSelectElement>('inputKind').value = S.input;
  inputEl('amp').value = String(S.amp);
  inputEl('freq').value = String(S.freq);
  inputEl('tEnd').value = String(S.tEnd);
  inputEl('showX').checked = S.plot.x;
  inputEl('showY').checked = S.plot.y;
  inputEl('showU').checked = S.plot.u;
  inputEl('compare').checked = S.compare;
  $<HTMLSelectElement>('control').value = S.control;
  $<HTMLSelectElement>('gainBy').value = S.gainBy;
  inputEl('poles').value = S.poles;
  inputEl('gainK').value = S.K;
  inputEl('lqrQ').value = S.Q;
  inputEl('lqrR').value = S.R;
  $<HTMLSelectElement>('placeBy').value = S.placeBy;
  inputEl('weights').value = S.weights;
  $<HTMLSelectElement>('distKind').value = S.dist.kind;
  inputEl('distAmp').value = String(S.dist.amp);
  inputEl('distT0').value = String(S.dist.t0);
  inputEl('distFreq').value = String(S.dist.freq);
  inputEl('mismatch').checked = S.mismatch;
  $<HTMLSelectElement>('observer').value = S.observer;
  inputEl('obsPoles').value = S.obsPoles;
  inputEl('xhat0').value = S.xhat0;
  inputEl('noise').value = String(S.noise);
  inputEl('sampleOn').checked = S.sample.on;
  inputEl('sampleT').value = String(S.sample.T);
  $<HTMLSelectElement>('sampleDesign').value = S.sample.design;
  inputEl('sampleDelay').checked = S.sample.delay;
  inputEl('sampleQuant').value = String(S.sample.quant);
  inputEl('specOs').value = Number.isFinite(S.spec.overshoot) ? String(S.spec.overshoot) : '';
  inputEl('specTs').value = Number.isFinite(S.spec.settling) ? String(S.spec.settling) : '';
  inputEl('specU').value = Number.isFinite(S.spec.umax) ? String(S.spec.umax) : '';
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
