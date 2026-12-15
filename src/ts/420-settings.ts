// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel: the system, the initial state, the input and the time =================
   The inputs of the panel write S; every change calls the function set by setOnChange (440-update.ts). fillSettings
   writes S back into the inputs (after a scenario is opened, a reset or a change of the language). */
import { T } from './020-i18n.ts';
import type { Mat } from './030-matrix.ts';
import { matrixText, parseMatrix } from './040-parser.ts';
import { MODEL_KEYS, MODELS, modelOf, type ModelKey } from './050-models.ts';
import type { Realization } from './055-poly.ts';
import {
  type Control,
  type DistKind,
  type Errors,
  type GainBy,
  type InputKind,
  type ObserverKind,
  S,
  systemOf,
} from './060-state.ts';
import { parsePoles, polesText } from './095-feedback.ts';
import { tracksOf } from './097-servo.ts';
import { sOfZ, zOfS } from './099-digital.ts';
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
function renderPlantParams() {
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
function renderChannels() {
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
function showInputFields() {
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
function defaultObserver() {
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
  input('obsPoles').value = S.obsPoles;
}
// the number of poles a control needs: n, or n + 1 with the integrator; a list of another length is made to fit
// (a pole left of the others added, or the last ones dropped)
function fitPoles() {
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
  input('poles').value = S.poles;
}
// when the feedback is turned on with nothing written: the poles -1, -2, …, -n, or K = 0
function defaultFeedback() {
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
  input('poles').value = S.poles;
  input('gainK').value = S.K;
  input('lqrQ').value = S.Q;
  input('lqrR').value = S.R;
}

// the poles are written as z (digital control designed for the discrete-time model)
const discreteDesign = () => S.sample.on && S.sample.design === 'discrete';
// the poles written moved between s and z (z = e^{sT}) when the way of the design changes; a list that cannot be
// read or moved is left as it is
function convertPoles(toZ: boolean) {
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
      input(id).value = S[f];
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
  input('lqrQ').value = S.Q;
  input('lqrR').value = S.R;
  $<HTMLSelectElement>('placeBy').value = S.placeBy;
  input('weights').value = S.weights;
  $<HTMLSelectElement>('distKind').value = S.dist.kind;
  input('distAmp').value = String(S.dist.amp);
  input('distT0').value = String(S.dist.t0);
  input('distFreq').value = String(S.dist.freq);
  input('mismatch').checked = S.mismatch;
  $<HTMLSelectElement>('observer').value = S.observer;
  input('obsPoles').value = S.obsPoles;
  input('xhat0').value = S.xhat0;
  input('noise').value = String(S.noise);
  input('sampleOn').checked = S.sample.on;
  input('sampleT').value = String(S.sample.T);
  $<HTMLSelectElement>('sampleDesign').value = S.sample.design;
  input('sampleDelay').checked = S.sample.delay;
  input('sampleQuant').value = String(S.sample.quant);
  input('specOs').value = Number.isFinite(S.spec.overshoot) ? String(S.spec.overshoot) : '';
  input('specTs').value = Number.isFinite(S.spec.settling) ? String(S.spec.settling) : '';
  input('specU').value = Number.isFinite(S.spec.umax) ? String(S.spec.umax) : '';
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

// the system: the model, its matrices or transfer function, the input and output of the transfer function shown
function bindSystem() {
  $<HTMLSelectElement>('model').addEventListener('change', e => {
    S.model = (e.target as HTMLSelectElement).value as ModelKey;
    // a model with an end time of its own (the slow four-tank system)
    const end = modelOf(S.model)?.tEnd;
    if (end) {
      S.tEnd = end;
      input('tEnd').value = String(end);
    }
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
  // the matrices of the example, to edit them as the user's own system
  $('toMatrices').addEventListener('click', () => {
    const { sys } = systemOf();
    if (sys) useMatrices(sys);
  });
}
// the initial state, the input, the end time, what the plots show and the comparison before linearization
function bindInput() {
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
  for (const k of ['x', 'y'] as const)
    $<HTMLSelectElement>(k === 'x' ? 'phaseX' : 'phaseY').addEventListener('change', e => {
      S.phase[k] = Number((e.target as HTMLSelectElement).value);
      onChange();
    });
}
// the control: its kind, the way of the gain and its texts, the inputs and outputs of a servo, its specifications
function bindControl() {
  for (const [id, k] of [
    ['control', 'control'],
    ['gainBy', 'gainBy'],
  ] as const)
    $<HTMLSelectElement>(id).addEventListener('change', e => {
      const v = (e.target as HTMLSelectElement).value;
      if (k === 'control') S.control = v as Control;
      else S.gainBy = v as GainBy;
      defaultFeedback();
      fitPoles();
      showInputFields();
      renderChannels();
      onChange();
    });
  $<HTMLSelectElement>('placeBy').addEventListener('change', e => {
    S.placeBy = (e.target as HTMLSelectElement).value === 'weights' ? 'weights' : 'auto';
    const { sys } = systemOf();
    if (S.placeBy === 'weights' && !S.weights.trim() && sys)
      // 1, 2, …: equal weights can leave a symmetric system (the four-tank system) uncontrollable
      S.weights = '[' + Array.from({ length: sys.m }, (_, i) => i + 1).join(' ') + ']';
    input('weights').value = S.weights;
    renderChannels();
    onChange();
  });
  input('weights').addEventListener('input', () => {
    S.weights = input('weights').value;
    onChange();
  });
  $<HTMLSelectElement>('track').addEventListener('change', e => {
    S.track = Number((e.target as HTMLSelectElement).value);
    defaultFeedback();
    fitPoles();
    renderChannels();
    onChange();
  });
  for (const [id, k] of [
    ['poles', 'poles'],
    ['gainK', 'K'],
    ['lqrQ', 'Q'],
    ['lqrR', 'R'],
  ] as const)
    input(id).addEventListener('input', () => {
      S[k] = input(id).value;
      onChange();
    });
  for (const [id, k] of [
    ['specOs', 'overshoot'],
    ['specTs', 'settling'],
    ['specU', 'umax'],
  ] as const)
    input(id).addEventListener('input', () => {
      const v = Number(input(id).value);
      S.spec[k] = input(id).value.trim() !== '' && v > 0 ? v : NaN;
      onChange();
    });
}
// the observer and its noise, the disturbance, and the plant different from the model
function bindObserverAndPlant() {
  $<HTMLSelectElement>('observer').addEventListener('change', e => {
    S.observer = (e.target as HTMLSelectElement).value as ObserverKind;
    defaultObserver();
    showInputFields();
    onChange();
  });
  for (const [id, k] of [
    ['obsPoles', 'obsPoles'],
    ['xhat0', 'xhat0'],
  ] as const)
    input(id).addEventListener('input', () => {
      S[k] = input(id).value;
      onChange();
    });
  input('noise').addEventListener('input', () => {
    const v = Number(input('noise').value);
    S.noise = input('noise').value.trim() !== '' && v >= 0 ? v : 0;
    onChange();
  });
  input('mismatch').addEventListener('change', () => {
    S.mismatch = input('mismatch').checked;
    // the plant starts equal to the model, to be changed from there
    if (S.mismatch) S.plantParams[S.model] = { ...S.params[S.model] };
    renderPlantParams();
    showInputFields();
    onChange();
  });
  $<HTMLSelectElement>('distCh').addEventListener('change', e => {
    S.dist.ch = Number((e.target as HTMLSelectElement).value);
    onChange();
  });
  $<HTMLSelectElement>('distKind').addEventListener('change', e => {
    S.dist.kind = (e.target as HTMLSelectElement).value as DistKind;
    showInputFields();
    onChange();
  });
  for (const [id, k] of [
    ['distAmp', 'amp'],
    ['distT0', 't0'],
    ['distFreq', 'freq'],
  ] as const)
    input(id).addEventListener('input', () => {
      const v = Number(input(id).value);
      if (input(id).value.trim() !== '' && Number.isFinite(v) && (k === 'amp' || v >= 0)) {
        S.dist[k] = v;
        onChange();
      }
    });
}
// digital control: a change between the continuous and the discrete-time design moves the poles written
function bindDigital() {
  input('sampleOn').addEventListener('change', () => {
    const was = discreteDesign();
    S.sample.on = input('sampleOn').checked;
    if (was !== discreteDesign()) convertPoles(discreteDesign());
    showInputFields();
    onChange();
  });
  $<HTMLSelectElement>('sampleDesign').addEventListener('change', e => {
    const was = discreteDesign();
    S.sample.design = (e.target as HTMLSelectElement).value === 'discrete' ? 'discrete' : 'continuous';
    if (was !== discreteDesign()) convertPoles(discreteDesign());
    onChange();
  });
  input('sampleDelay').addEventListener('change', () => {
    S.sample.delay = input('sampleDelay').checked;
    onChange();
  });
  input('sampleT').addEventListener('input', () => {
    const v = Number(input('sampleT').value);
    if (v > 0 && v <= 1e3) {
      S.sample.T = v;
      onChange();
    }
  });
  input('sampleQuant').addEventListener('input', () => {
    const v = Number(input('sampleQuant').value);
    S.sample.quant = input('sampleQuant').value.trim() !== '' && v >= 0 ? v : 0;
    onChange();
  });
  $<HTMLSelectElement>('codeLang').addEventListener('change', () => onChange());
  $('copyCode').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('code').textContent ?? '');
    } catch {
      // the page may not be allowed to write to the clipboard: the text can still be selected
    }
  });
}

/** Connects the inputs of the panel to S (once, at start-up) */
export function initSettings() {
  bindSystem();
  bindInput();
  bindControl();
  bindObserverAndPlant();
  bindDigital();
}
