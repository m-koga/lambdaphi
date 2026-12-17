// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings panel: its inputs, connected to the settings S =================
   Each input is an entry of a table of ids, by the kind of its setting (110-settings-changes.ts): a change sets the
   setting through that file, writes S back into the inputs (what the change filled in) and tells the change
   (changed(), 420-settings.ts). The lists are built from the tables of names (CHOICES). fillSettings writes S into
   every input (after a scenario is opened, a reset or a change of the language). */
import { T } from './020-i18n.ts';
import { MODEL_KEYS, MODELS } from './050-models.ts';
import { SPEC_GROUPS, SPEC_KEYS, SPEC_KINDS, specMax } from './054-spec-kinds.ts';
import { S } from './060-state.ts';
import { systemOf } from './062-system-of.ts';
import { CODE_LANGS, codeLangOf } from './101-controller-code.ts';
import {
  CHOICE_SETTINGS,
  FLAG_SETTINGS,
  INDEX_SETTINGS,
  NUMBER_SETTINGS,
  setChoice,
  setFlag,
  setIndex,
  setNumber,
  setText,
  type TextField,
} from './110-settings-changes.ts';
import { setModel, useMatrices } from './112-settings-actions.ts';
import { $, esc } from './400-dom.ts';
import {
  areaEl,
  changed,
  inputEl,
  renderChannels,
  renderParams,
  renderPlantParams,
  showInputFields,
} from './420-settings.ts';

// the inputs of the settings written as text, by their ids; those of the system change its inputs and outputs
const TEXT_INPUTS: Record<string, TextField | 'obsPoles' | 'xhat0'> = {
  matA: 'A',
  matB: 'B',
  matC: 'C',
  matD: 'D',
  tfNum: 'num',
  tfDen: 'den',
  x0: 'x0',
  poles: 'poles',
  gainK: 'K',
  lqrQ: 'Q',
  lqrR: 'R',
  weights: 'weights',
  obsPoles: 'obsPoles',
  xhat0: 'xhat0',
};
const SYSTEM_TEXTS = ['A', 'B', 'C', 'D', 'num', 'den'];
// the lists of the choices, the numbers, the check boxes and the lists of states, inputs and outputs, by their ids
const CHOICE_INPUTS: Record<string, keyof typeof CHOICE_SETTINGS> = {
  realization: 'realization',
  inputKind: 'input',
  control: 'control',
  gainBy: 'gainBy',
  placeBy: 'placeBy',
  observer: 'observer',
  distKind: 'distKind',
  sampleDesign: 'design',
};
// the inputs of the design specifications, made from their table (054-spec-kinds.ts) by specInputs
const NUMBER_INPUTS: Record<string, keyof typeof NUMBER_SETTINGS> = {
  ...Object.fromEntries(SPEC_KEYS.map(k => [SPEC_KINDS[k].id, SPEC_KINDS[k].setting])),
  amp: 'amp',
  freq: 'freq',
  tEnd: 'tEnd',
  noise: 'noise',
  distAmp: 'distAmp',
  distT0: 'distT0',
  distFreq: 'distFreq',
  sampleT: 'sampleT',
  sampleQuant: 'quant',
  satMax: 'satMax',
};
const FLAG_INPUTS: Record<string, keyof typeof FLAG_SETTINGS> = {
  showX: 'plotX',
  showY: 'plotY',
  showU: 'plotU',
  compare: 'compare',
  mismatch: 'mismatch',
  sampleOn: 'sampled',
  sampleDelay: 'delay',
  satOn: 'saturated',
};
const INDEX_INPUTS: Record<string, keyof typeof INDEX_SETTINGS> = {
  inputCh: 'ch',
  tfIn: 'tfIn',
  tfOut: 'tfOut',
  bodeIn: 'tfIn',
  bodeOut: 'tfOut',
  phaseX: 'phaseX',
  phaseY: 'phaseY',
  track: 'track',
  distCh: 'distCh',
};
const select = (id: string) => $<HTMLSelectElement>(id),
  textEl = (id: string) => (id.startsWith('mat') ? areaEl(id) : inputEl(id));

// S written into the inputs (but the lists of states, inputs and outputs, which renderChannels builds)
function fillValues() {
  for (const [id, f] of Object.entries(TEXT_INPUTS)) textEl(id).value = S[f];
  for (const [id, k] of Object.entries(CHOICE_INPUTS)) select(id).value = CHOICE_SETTINGS[k].get(S);
  for (const [id, k] of Object.entries(NUMBER_INPUTS)) {
    const v = NUMBER_SETTINGS[k].get(S);
    inputEl(id).value = Number.isFinite(v) ? String(v) : '';
  }
  for (const [id, k] of Object.entries(FLAG_INPUTS)) inputEl(id).checked = FLAG_SETTINGS[k].get(S);
}
// a change that may have filled in other settings: S written back and the rows it needs shown
function refill() {
  fillValues();
  renderPlantParams();
  renderChannels();
  showInputFields();
  changed();
}

// the system: the model (with its parameters), the texts, and the matrices of the example to edit them as the user's
// own system
function bindSystem() {
  select('model').addEventListener('change', () => {
    if (!setModel(select('model').value)) return;
    renderParams();
    refill();
  });
  for (const [id, f] of Object.entries(TEXT_INPUTS))
    textEl(id).addEventListener('input', () => {
      setText(f, textEl(id).value);
      if (SYSTEM_TEXTS.includes(f)) renderChannels();
      changed();
    });
  $('toMatrices').addEventListener('click', () => {
    const { sys } = systemOf();
    if (sys) editMatrices(sys);
  });
}
// the choices, the numbers (a text a number does not take is marked and leaves its setting), the check boxes and the
// lists of states, inputs and outputs
function bindSettings() {
  for (const [id, k] of Object.entries(CHOICE_INPUTS))
    select(id).addEventListener('change', () => {
      if (setChoice(k, select(id).value)) refill();
    });
  for (const [id, k] of Object.entries(NUMBER_INPUTS))
    inputEl(id).addEventListener('input', () => {
      const ok = setNumber(k, inputEl(id).value);
      inputEl(id).classList.toggle('bad', !ok);
      if (ok) changed();
    });
  for (const [id, k] of Object.entries(FLAG_INPUTS))
    inputEl(id).addEventListener('change', () => {
      setFlag(k, inputEl(id).checked);
      refill();
    });
  for (const [id, k] of Object.entries(INDEX_INPUTS))
    select(id).addEventListener('change', () => {
      if (setIndex(k, Number(select(id).value))) refill();
    });
  select('codeLang').addEventListener('change', changed);
}

/** The lists of the settings and the tables of names they are built from (059-kinds.ts, 058-signals.ts): a new
 *  choice is a new entry of its table. The names follow the language (data-i18n), but those of the programs. */
export const CHOICES: Record<string, Record<string, string>> = Object.fromEntries(
  Object.entries(CHOICE_INPUTS).map(([id, k]) => [id, CHOICE_SETTINGS[k].names]),
);
function fillChoices() {
  for (const [id, names] of Object.entries(CHOICES))
    $<HTMLSelectElement>(id).innerHTML = Object.entries(names)
      .map(([k, en]) => `<option value="${esc(k)}" data-i18n data-en="${esc(en)}">${esc(T(en))}</option>`)
      .join('');
  $<HTMLSelectElement>('codeLang').innerHTML = Object.entries(CODE_LANGS)
    .map(([k, l]) => `<option value="${esc(k)}">${esc(l.name)}</option>`)
    .join('');
}

/** Writes S into every input of the panel, and builds its rows again */
export function fillSettings() {
  select('model').innerHTML = MODEL_KEYS.map(
    k =>
      `<option value="${k}">${esc(
        k === 'custom'
          ? T('Matrices (enter A, B, C, D)')
          : k === 'tf'
            ? T('Transfer function N(s)/D(s)')
            : T(MODELS[k].name),
      )}</option>`,
  ).join('');
  select('model').value = S.model;
  fillValues();
  renderParams();
  renderChannels();
  showInputFields();
}

/** The language chosen for the program of a digital controller */
export const codeLang = () => codeLangOf(select('codeLang').value);

/** Makes matrices the user's own system ('custom') and shows them in the panel, to edit them */
export function editMatrices(m: Parameters<typeof useMatrices>[0]) {
  useMatrices(m);
  fillSettings();
  changed();
}

/** Connects the inputs of the panel to S (once, at start-up) */
// the inputs of the section Design specifications, by group, from their table (054-spec-kinds.ts)
function specInputs() {
  const html = (Object.keys(SPEC_GROUPS) as (keyof typeof SPEC_GROUPS)[])
    .map(
      g =>
        `<h3 data-i18n data-en="${esc(SPEC_GROUPS[g])}">${esc(T(SPEC_GROUPS[g]))}</h3>` +
        SPEC_KEYS.filter(k => SPEC_KINDS[k].group === g)
          .map(k => {
            const d = SPEC_KINDS[k],
              max = Number.isFinite(specMax(k)) ? ` max="${specMax(k)}"` : '';
            return `<label class="row"><span data-i18n data-en="${esc(d.label)}">${esc(T(d.label))}</span><input id="${d.id}" type="number" step="any" min="0"${max}></label>`;
          })
          .join(''),
    )
    .join('');
  $('specInputs').innerHTML = html;
}
export function initSettings() {
  specInputs();
  fillChoices();
  bindSystem();
  bindSettings();
}
