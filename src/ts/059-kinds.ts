// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The kinds of the settings and their names =================
   The choices of the settings S (060-state.ts), each a table of the names the page shows: the page builds its lists
   from them (CHOICES, 422-settings-input.ts), the settings and scenarios accept their keys only. A new choice is a new
   entry, with its translation in src/i18n.json (tests/kinds.test.ts checks). */
import type { Realization } from './055-poly.ts';

// T: the kinds of control, as the page names them: none, or the state feedback u = −K x + v (095-feedback.ts), and
// the servo systems (097-servo.ts)
export const CONTROL_NAMES = {
  none: 'None',
  statefb: 'State feedback u = −Kx + v',
  precomp: 'Servo: precompensation',
  integral: 'Servo: integrator',
};
export type Control = keyof typeof CONTROL_NAMES;
// T: how K is given: by the poles of the closed loop, written, or by the LQR (093-lqr.ts)
export const GAIN_BY_NAMES = { poles: 'Pole placement', gain: 'Enter K', lqr: 'LQR (weights Q, R)' };
export type GainBy = keyof typeof GAIN_BY_NAMES;
// T: pole placement with several inputs: the smallest gain found, or one joined input with the weights g
export const PLACE_BY_NAMES = { auto: 'The smallest gain found', weights: 'Join the inputs by weights g' };
export type PlaceBy = keyof typeof PLACE_BY_NAMES;
// T: the observer: none, of full order (n states), or of reduced order (n − p states) (096-observer.ts)
export const OBSERVER_NAMES = { none: 'None', full: 'Full-order observer', reduced: 'Reduced-order observer' };
export type ObserverKind = keyof typeof OBSERVER_NAMES;
// T: digital control (Chapters 12, 13): designed in continuous time and then sampled, or designed for the
// discrete-time model (the poles written as z)
export const DESIGN_NAMES = {
  continuous: 'In continuous time, then sampled',
  discrete: 'For the discrete-time model (poles as z)',
};
export type Design = keyof typeof DESIGN_NAMES;
// T: the realization of a transfer function (055-poly.ts)
export const REALIZATION_NAMES: Record<Realization, string> = {
  controllable: 'Controllable canonical form',
  observable: 'Observable canonical form',
};
/** the design tasks (107-task.ts): none, or the kind of the task; each kind has numbered tasks */
export const TASK_KINDS = ['none', 'servo', 'observer', 'pendulum', 'digital'] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

// T: the sections of the settings, one shown at a time (the menu System setup), named as their headings
export const CARD_NAMES = {
  plant: 'Plant',
  controller: 'Controller',
  reference: 'Reference (input)',
  disturbance: 'Disturbance',
  noise: 'Measurement noise',
  saturation: 'Actuator saturation',
  spec: 'Design specifications',
  scenario: 'Name and task of the scenario',
  compare: 'Compare & reset',
};
/** A section of the settings */
export type CardKey = keyof typeof CARD_NAMES;

// how the reference enters each kind of control: on an input as v (none, state feedback), through the precompensation
// N, or into integrators ż = r − y
const REFERENCE = {
  none: 'input',
  statefb: 'input',
  precomp: 'precomp',
  integral: 'integrator',
} as const satisfies Record<Control, 'input' | 'precomp' | 'integrator'>;
/** The traits of a kind of control, which the computations and views ask instead of its name (a new kind with the
 *  traits of an existing one needs no other change): whether it has a gain K (feedback), whether its output follows
 *  the reference (servo: precompensation or integrators), and how the reference enters (precomp, integrator) */
export const traitsOf = (c: Control) => ({
  feedback: c !== 'none',
  servo: REFERENCE[c] !== 'input',
  precomp: REFERENCE[c] === 'precomp',
  integrator: REFERENCE[c] === 'integrator',
});
