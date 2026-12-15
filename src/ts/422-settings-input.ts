// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel: its lists, and its inputs connected to the settings S =================
   The lists are built from the tables of names (CHOICES); each input writes its setting and tells the change
   (changed(), 420-settings.ts). */
import { T } from './020-i18n.ts';
import { modelOf, type ModelKey } from './050-models.ts';
import type { Realization } from './055-poly.ts';
import { DIST_NAMES, type DistKind, INPUT_NAMES, type InputKind } from './058-signals.ts';
import {
  CONTROL_NAMES,
  type Control,
  DESIGN_NAMES,
  GAIN_BY_NAMES,
  type GainBy,
  OBSERVER_NAMES,
  type ObserverKind,
  PLACE_BY_NAMES,
  type PlaceBy,
  REALIZATION_NAMES,
  S,
  systemOf,
} from './060-state.ts';
import { CODE_LANGS } from './099-digital.ts';
import { $, esc } from './400-dom.ts';
import {
  areaEl,
  changed,
  convertPoles,
  defaultFeedback,
  defaultObserver,
  discreteDesign,
  fitPoles,
  inputEl,
  renderChannels,
  renderParams,
  renderPlantParams,
  showInputFields,
  useMatrices,
} from './420-settings.ts';

// the system: the model, its matrices or transfer function, the input and output of the transfer function shown
function bindSystem() {
  $<HTMLSelectElement>('model').addEventListener('change', e => {
    S.model = (e.target as HTMLSelectElement).value as ModelKey;
    // a model with an end time of its own (the slow four-tank system)
    const end = modelOf(S.model)?.tEnd;
    if (end) {
      S.tEnd = end;
      inputEl('tEnd').value = String(end);
    }
    renderParams();
    renderChannels();
    changed();
  });
  for (const f of ['A', 'B', 'C', 'D'] as const)
    areaEl(`mat${f}`).addEventListener('input', () => {
      S[f] = areaEl(`mat${f}`).value;
      renderChannels();
      changed();
    });
  for (const [id, f] of [
    ['tfNum', 'num'],
    ['tfDen', 'den'],
  ] as const)
    inputEl(id).addEventListener('input', () => {
      S[f] = inputEl(id).value;
      renderChannels();
      changed();
    });
  $<HTMLSelectElement>('realization').addEventListener('change', e => {
    S.realization = (e.target as HTMLSelectElement).value as Realization;
    changed();
  });
  for (const [id, k] of [
    ['tfIn', 'in'],
    ['tfOut', 'out'],
  ] as const)
    $<HTMLSelectElement>(id).addEventListener('change', e => {
      S.io[k] = Number((e.target as HTMLSelectElement).value);
      changed();
    });
  // the matrices of the example, to edit them as the user's own system
  $('toMatrices').addEventListener('click', () => {
    const { sys } = systemOf();
    if (sys) useMatrices(sys);
  });
}
// the initial state, the input, the end time, what the plots show and the comparison before linearization
function bindInput() {
  inputEl('x0').addEventListener('input', () => {
    S.x0 = inputEl('x0').value;
    changed();
  });
  $<HTMLSelectElement>('inputKind').addEventListener('change', e => {
    S.input = (e.target as HTMLSelectElement).value as InputKind;
    showInputFields();
    changed();
  });
  $<HTMLSelectElement>('inputCh').addEventListener('change', e => {
    S.ch = Number((e.target as HTMLSelectElement).value);
    changed();
  });
  const num = (id: 'amp' | 'freq' | 'tEnd', ok: (x: number) => boolean) =>
    inputEl(id).addEventListener('input', () => {
      const v = Number(inputEl(id).value),
        good = inputEl(id).value.trim() !== '' && Number.isFinite(v) && ok(v);
      inputEl(id).classList.toggle('bad', !good);
      if (good) {
        S[id] = v;
        changed();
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
    inputEl(id).addEventListener('change', () => {
      S.plot[k] = inputEl(id).checked;
      changed();
    });
  inputEl('compare').addEventListener('change', () => {
    S.compare = inputEl('compare').checked;
    changed();
  });
  for (const k of ['x', 'y'] as const)
    $<HTMLSelectElement>(k === 'x' ? 'phaseX' : 'phaseY').addEventListener('change', e => {
      S.phase[k] = Number((e.target as HTMLSelectElement).value);
      changed();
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
      changed();
    });
  $<HTMLSelectElement>('placeBy').addEventListener('change', e => {
    S.placeBy = (e.target as HTMLSelectElement).value as PlaceBy;
    const { sys } = systemOf();
    if (S.placeBy === 'weights' && !S.weights.trim() && sys)
      // 1, 2, …: equal weights can leave a symmetric system (the four-tank system) uncontrollable
      S.weights = '[' + Array.from({ length: sys.m }, (_, i) => i + 1).join(' ') + ']';
    inputEl('weights').value = S.weights;
    renderChannels();
    changed();
  });
  inputEl('weights').addEventListener('input', () => {
    S.weights = inputEl('weights').value;
    changed();
  });
  $<HTMLSelectElement>('track').addEventListener('change', e => {
    S.track = Number((e.target as HTMLSelectElement).value);
    defaultFeedback();
    fitPoles();
    renderChannels();
    changed();
  });
  for (const [id, k] of [
    ['poles', 'poles'],
    ['gainK', 'K'],
    ['lqrQ', 'Q'],
    ['lqrR', 'R'],
  ] as const)
    inputEl(id).addEventListener('input', () => {
      S[k] = inputEl(id).value;
      changed();
    });
  for (const [id, k] of [
    ['specOs', 'overshoot'],
    ['specTs', 'settling'],
    ['specU', 'umax'],
  ] as const)
    inputEl(id).addEventListener('input', () => {
      const v = Number(inputEl(id).value);
      S.spec[k] = inputEl(id).value.trim() !== '' && v > 0 ? v : NaN;
      changed();
    });
}
// the observer and its noise, the disturbance, and the plant different from the model
function bindObserverAndPlant() {
  $<HTMLSelectElement>('observer').addEventListener('change', e => {
    S.observer = (e.target as HTMLSelectElement).value as ObserverKind;
    defaultObserver();
    showInputFields();
    changed();
  });
  for (const [id, k] of [
    ['obsPoles', 'obsPoles'],
    ['xhat0', 'xhat0'],
  ] as const)
    inputEl(id).addEventListener('input', () => {
      S[k] = inputEl(id).value;
      changed();
    });
  inputEl('noise').addEventListener('input', () => {
    const v = Number(inputEl('noise').value);
    S.noise = inputEl('noise').value.trim() !== '' && v >= 0 ? v : 0;
    changed();
  });
  inputEl('mismatch').addEventListener('change', () => {
    S.mismatch = inputEl('mismatch').checked;
    // the plant starts equal to the model, to be changed from there
    if (S.mismatch) S.plantParams[S.model] = { ...S.params[S.model] };
    renderPlantParams();
    showInputFields();
    changed();
  });
  $<HTMLSelectElement>('distCh').addEventListener('change', e => {
    S.dist.ch = Number((e.target as HTMLSelectElement).value);
    changed();
  });
  $<HTMLSelectElement>('distKind').addEventListener('change', e => {
    S.dist.kind = (e.target as HTMLSelectElement).value as DistKind;
    showInputFields();
    changed();
  });
  for (const [id, k] of [
    ['distAmp', 'amp'],
    ['distT0', 't0'],
    ['distFreq', 'freq'],
  ] as const)
    inputEl(id).addEventListener('input', () => {
      const v = Number(inputEl(id).value);
      if (inputEl(id).value.trim() !== '' && Number.isFinite(v) && (k === 'amp' || v >= 0)) {
        S.dist[k] = v;
        changed();
      }
    });
}
// digital control: a change between the continuous and the discrete-time design moves the poles written
function bindDigital() {
  inputEl('sampleOn').addEventListener('change', () => {
    const was = discreteDesign();
    S.sample.on = inputEl('sampleOn').checked;
    if (was !== discreteDesign()) convertPoles(discreteDesign());
    showInputFields();
    changed();
  });
  $<HTMLSelectElement>('sampleDesign').addEventListener('change', e => {
    const was = discreteDesign();
    S.sample.design = (e.target as HTMLSelectElement).value === 'discrete' ? 'discrete' : 'continuous';
    if (was !== discreteDesign()) convertPoles(discreteDesign());
    changed();
  });
  inputEl('sampleDelay').addEventListener('change', () => {
    S.sample.delay = inputEl('sampleDelay').checked;
    changed();
  });
  inputEl('sampleT').addEventListener('input', () => {
    const v = Number(inputEl('sampleT').value);
    if (v > 0 && v <= 1e3) {
      S.sample.T = v;
      changed();
    }
  });
  inputEl('sampleQuant').addEventListener('input', () => {
    const v = Number(inputEl('sampleQuant').value);
    S.sample.quant = inputEl('sampleQuant').value.trim() !== '' && v >= 0 ? v : 0;
    changed();
  });
  $<HTMLSelectElement>('codeLang').addEventListener('change', changed);
  $('copyCode').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('code').textContent ?? '');
    } catch {
      // the page may not be allowed to write to the clipboard: the text can still be selected
    }
  });
}

/** The lists of the settings and the tables of names they are built from (060-state.ts, 058-signals.ts): a new
 *  choice is a new entry of its table. The names follow the language (data-i18n), but those of the programs. */
export const CHOICES: Record<string, Record<string, string>> = {
  realization: REALIZATION_NAMES,
  inputKind: INPUT_NAMES,
  control: CONTROL_NAMES,
  gainBy: GAIN_BY_NAMES,
  placeBy: PLACE_BY_NAMES,
  observer: OBSERVER_NAMES,
  distKind: DIST_NAMES,
  sampleDesign: DESIGN_NAMES,
};
function fillChoices() {
  for (const [id, names] of Object.entries(CHOICES))
    $<HTMLSelectElement>(id).innerHTML = Object.entries(names)
      .map(([k, en]) => `<option value="${esc(k)}" data-i18n data-en="${esc(en)}">${esc(T(en))}</option>`)
      .join('');
  $<HTMLSelectElement>('codeLang').innerHTML = Object.entries(CODE_LANGS)
    .map(([k, l]) => `<option value="${esc(k)}">${esc(l.name)}</option>`)
    .join('');
}

/** Connects the inputs of the panel to S (once, at start-up) */
export function initSettings() {
  fillChoices();
  bindSystem();
  bindInput();
  bindControl();
  bindObserverAndPlant();
  bindDigital();
}
