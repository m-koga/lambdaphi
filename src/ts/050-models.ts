// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The example systems: their parameters and state equations =================
   Each model makes the matrices A, B, C, D of its state equation dx/dt = Ax + Bu, y = Cx + Du from its physical
   parameters. To add one, add an entry to MODELS (tests/models.test.ts checks every entry). The values of the
   parameters are round numbers chosen for teaching. 'custom' is the system whose matrices the user writes. */
import type { Mat } from './030-matrix.ts';

/** A physical parameter of a model */
export interface Param {
  /** symbol in the formulas and the key of its value */
  sym: string;
  /** name in English (translated with T()) */
  name: string;
  unit: string;
  def: number;
  /** the value must be greater than 0 */
  positive?: boolean;
}
/** The matrices of a state equation */
export interface StateSpace {
  A: Mat;
  B: Mat;
  C: Mat;
  D: Mat;
}
export interface Model {
  /** name in English (translated with T()) */
  name: string;
  params: readonly Param[];
  /** the symbols of the states, inputs and outputs */
  states: readonly string[];
  inputs: readonly string[];
  outputs: readonly string[];
  matrices: (p: Record<string, number>) => StateSpace;
  /** the model before linearization, dx/dt = f(x, u) (its outputs are C x + D u of the linearized model), for the
   *  models that are linearized */
  nonlinear?: (p: Record<string, number>) => (x: number[], u: number[]) => number[];
}

export const MODELS = {
  dcmotor: {
    name: 'DC motor',
    params: [
      { sym: 'J', name: 'Moment of inertia', unit: 'kg·m²', def: 1, positive: true },
      { sym: 'b', name: 'Viscous friction', unit: 'N·m·s/rad', def: 1 },
      { sym: 'K', name: 'Motor constant', unit: 'N·m/A', def: 1 },
      { sym: 'R', name: 'Resistance', unit: 'Ω', def: 2 },
      { sym: 'L', name: 'Inductance', unit: 'H', def: 0.5, positive: true },
    ],
    // states: angular velocity, current; input: voltage; output: angular velocity
    states: ['ω', 'i'],
    inputs: ['v'],
    outputs: ['ω'],
    matrices: ({ J, b, K, R, L }) => ({
      A: [
        [-b / J, K / J],
        [-K / L, -R / L],
      ],
      B: [[0], [1 / L]],
      C: [[1, 0]],
      D: [[0]],
    }),
  },
  msd: {
    name: 'Mass-spring-damper',
    params: [
      { sym: 'm', name: 'Mass', unit: 'kg', def: 1, positive: true },
      { sym: 'c', name: 'Damping coefficient', unit: 'N·s/m', def: 3 },
      { sym: 'k', name: 'Spring constant', unit: 'N/m', def: 2 },
    ],
    // states: position, velocity; input: force; output: position
    states: ['x', 'v'],
    inputs: ['f'],
    outputs: ['x'],
    matrices: ({ m, c, k }) => ({
      A: [
        [0, 1],
        [-k / m, -c / m],
      ],
      B: [[0], [1 / m]],
      C: [[1, 0]],
      D: [[0]],
    }),
  },
  pendulum: {
    name: 'Cart inverted pendulum',
    // a point mass m at the distance l from the pivot on a cart of mass M; no friction
    params: [
      { sym: 'M', name: 'Mass of the cart', unit: 'kg', def: 1, positive: true },
      { sym: 'm', name: 'Mass of the pendulum', unit: 'kg', def: 0.1, positive: true },
      { sym: 'l', name: 'Length of the pendulum', unit: 'm', def: 0.5, positive: true },
      { sym: 'g', name: 'Gravitational acceleration', unit: 'm/s²', def: 9.8 },
    ],
    // states: position of the cart, angle of the pendulum from the upright position, and their velocities; input:
    // force on the cart; outputs: position and angle. Linearized about the upright position:
    //   M d²x/dt² = f − m g θ,  M l d²θ/dt² = (M + m) g θ − f
    states: ['x', 'θ', 'ẋ', 'θ̇'],
    inputs: ['f'],
    outputs: ['x', 'θ'],
    matrices: ({ M, m, l, g }) => ({
      A: [
        [0, 0, 1, 0],
        [0, 0, 0, 1],
        [0, (-m * g) / M, 0, 0],
        [0, ((M + m) * g) / (M * l), 0, 0],
      ],
      B: [[0], [0], [1 / M], [-1 / (M * l)]],
      C: [
        [1, 0, 0, 0],
        [0, 1, 0, 0],
      ],
      D: [[0], [0]],
    }),
    // the equations of motion before linearization:
    //   (M + m) d²x/dt² + m l (d²θ/dt² cos θ − (dθ/dt)² sin θ) = f,  d²x/dt² cos θ + l d²θ/dt² − g sin θ = 0
    nonlinear:
      ({ M, m, l, g }) =>
      ([, th, v, w], [f]) => {
        const s = Math.sin(th),
          c = Math.cos(th),
          a = (f - m * g * s * c + m * l * w * w * s) / (M + m * s * s);
        return [v, w, a, (g * s - a * c) / l];
      },
  },
} as const satisfies Record<string, Model>;
/** The example models, and the systems the user writes: as matrices ('custom') or as a transfer function ('tf') */
export type ModelKey = keyof typeof MODELS | 'custom' | 'tf';
export const MODEL_KEYS = ['custom', 'tf', ...Object.keys(MODELS)] as ModelKey[];
export const isModelKey = (x: unknown): x is ModelKey => typeof x === 'string' && (MODEL_KEYS as string[]).includes(x);
/** The model of a key (undefined for the systems the user writes) */
export const modelOf = (k: ModelKey): Model | undefined => (k === 'custom' || k === 'tf' ? undefined : MODELS[k]);
/** The default values of the parameters of every model */
export const defaultParams = (): Record<string, Record<string, number>> =>
  Object.fromEntries(
    Object.entries(MODELS).map(([k, m]) => [k, Object.fromEntries(m.params.map(p => [p.sym, p.def]))]),
  );
