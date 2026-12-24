// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings S =================
   S holds everything the user sets (and a scenario or a link holds): the system (an example model with its parameters,
   or the matrices written by the user), the initial state, the input and the time span; their defaults, and the
   types of the system they define and of the errors of their texts. The system is read from them by systemOf()
   (062-system-of.ts); a scenario is read into them by applySettings() (063-settings-read.ts). */
import { type Mat } from './030-matrix.ts';
import { InputError } from './040-parser.ts';
import { defaultParams, type ModelKey } from './050-models.ts';
import { SPEC_KEYS, type SpecKey } from './054-spec-kinds.ts';
import { type Realization } from './055-poly.ts';
import { type QuizKind } from './056-quiz-kinds.ts';
import { FIRST_PANELS, type PanelId } from './057-panels.ts';
import { type DistKind, type InputKind } from './058-signals.ts';
import {
  type Control,
  type Design,
  type GainBy,
  type ObserverKind,
  type CardKey,
  type PlaceBy,
  type TaskKind,
} from './059-kinds.ts';

export interface Sampling {
  /** the plant driven through a zero-order hold, the controller computed at the sampling times */
  on: boolean;
  /** the sampling period (s) */
  T: number;
  design: Design;
  /** the input computed at a sample is applied at the next one */
  delay: boolean;
  /** the step of the A/D conversion of the measurements (0: none) */
  quant: number;
}
/** The design specifications (054-spec-kinds.ts): each a limit (NaN: not checked) */
type Spec = Record<SpecKey, number>;
export interface Settings {
  model: ModelKey;
  /** the values of the parameters of each model, by the key of the model and the symbol of the parameter */
  params: Record<string, Record<string, number>>;
  /** the matrices of the system 'custom', as the user wrote them */
  A: string;
  B: string;
  C: string;
  D: string;
  /** the transfer function of the system 'tf': its numerator and denominator (coefficients in descending powers of s),
   *  and the canonical form that realizes it */
  num: string;
  den: string;
  realization: Realization;
  /** the input and output of the transfer function shown (0, 1, …) */
  io: { in: number; out: number };
  /** the initial state x(0) (empty: zero) */
  x0: string;
  /** the input: its kind, amplitude, angular frequency (rad/s, sine) and the input it is applied to (0, 1, …) */
  input: InputKind;
  amp: number;
  freq: number;
  ch: number;
  /** the end of the time span of the response (s) */
  tEnd: number;
  /** the curves of the time response: the states, the outputs, the inputs */
  plot: { x: boolean; y: boolean; u: boolean };
  /** the response of the model before linearization too (the models that have one) */
  compare: boolean;
  /** the states on the axes of the phase plane (0, 1, …) */
  phase: { x: number; y: number };
  /** the control, how its gain is given, the poles of the closed loop (as "-2, -3, -1±2j") and the gain K */
  control: Control;
  gainBy: GainBy;
  poles: string;
  K: string;
  /** pole placement for several inputs (Chapter 14): the smallest gain found ('auto'), or the inputs joined by the
   *  weights written ('weights', the method of the textbook) */
  placeBy: PlaceBy;
  weights: string;
  /** the weights of LQR (Chapter 11): Q of the states (n × n, or the row of its diagonal), R of the inputs */
  Q: string;
  R: string;
  /** a servo system (control 'precomp' or 'integral'): the output that follows the reference (the input set above) */
  track: number;
  /** the disturbance added to the input ch of the plant: its kind, amplitude, start time and angular frequency */
  dist: { kind: DistKind; amp: number; t0: number; freq: number; ch: number };
  /** whether the plant simulated has parameters of its own (plantParams), while the design uses params */
  mismatch: boolean;
  plantParams: Record<string, Record<string, number>>;
  /** the design specifications (NaN: not checked): overshoot (%), rise time (s), settling time (s), error r − y at
   *  the end (its size), largest |u|, the smallest damping ratio of the poles, and −(the largest real part) */
  spec: Spec;
  /** the observer, its poles (as the poles of the control), the initial estimate x̂(0), and the standard deviation
   *  of the noise added to every measured output */
  observer: ObserverKind;
  obsPoles: string;
  xhat0: string;
  noise: number;
  /** the saturation of the input of the plant: each |u_i| at most max */
  sat: { on: boolean; max: number };
  sample: Sampling;
  /** the design task worked on (graded on every change), and its number */
  task: { kind: TaskKind; n: number };
  /** the self-check exercise worked on, and its number (the same number always gives the same problem) */
  quiz: { kind: QuizKind; n: number };
  /** the section of the settings shown (the menu System setup) */
  card: CardKey;
  /** the name and the task of the scenario (shown above the panels when they are not empty) */
  scenario: { title: string; text: string };
  /** the panels shown (the menu Plots to show), in the order of the page */
  panels: PanelId[];
}
/** The longest name and task of a scenario (characters) */
export const SCENARIO_TITLE_MAX = 200;
export const SCENARIO_TEXT_MAX = 4000;
/** The largest number of states */
/** The most states a system may have */
export const MAX_STATES = 20;

export const defaultSettings = (): Settings => ({
  model: 'dcmotor',
  params: defaultParams(),
  A: '[0 1; -2 -3]',
  B: '[0; 1]',
  C: '[1 0]',
  D: '',
  num: '[1]',
  den: '[1 3 2]',
  realization: 'controllable',
  io: { in: 0, out: 0 },
  x0: '',
  input: 'step',
  amp: 1,
  freq: 1,
  ch: 0,
  tEnd: 5,
  plot: { x: true, y: false, u: false },
  compare: false,
  phase: { x: 0, y: 1 },
  control: 'none',
  gainBy: 'poles',
  poles: '',
  K: '',
  placeBy: 'auto',
  weights: '',
  Q: '',
  R: '',
  track: 0,
  dist: { kind: 'none', amp: 1, t0: 1, freq: 1, ch: 0 },
  mismatch: false,
  plantParams: defaultParams(),
  spec: Object.fromEntries(SPEC_KEYS.map(k => [k, NaN])) as Spec,
  observer: 'none',
  obsPoles: '',
  xhat0: '',
  noise: 0,
  sat: { on: false, max: 1 },
  sample: { on: false, T: 0.1, design: 'continuous', delay: false, quant: 0 },
  task: { kind: 'none', n: 1 },
  quiz: { kind: 'none', n: 1 },
  card: 'plant',
  scenario: { title: '', text: '' },
  panels: [...FIRST_PANELS],
});
/** The current settings (changed in place by the page and by applySettings) */
export const S: Settings = defaultSettings();

/** The system defined by the settings */
export interface System {
  A: Mat;
  B: Mat;
  C: Mat;
  D: Mat;
  n: number;
  m: number;
  p: number;
  /** the symbols of the states, inputs and outputs */
  states: string[];
  inputs: string[];
  outputs: string[];
  /** the model before linearization, if the system has one */
  nonlinear?: (x: number[], u: number[]) => number[];
}
/** The fields of the settings whose text can be wrong */
type ErrorField =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'num'
  | 'den'
  | 'x0'
  | 'param'
  | 'poles'
  | 'K'
  | 'weights'
  | 'Q'
  | 'R'
  | 'plant'
  | 'obsPoles'
  | 'xhat0';
export type Errors = Partial<Record<ErrorField, InputError>>;
