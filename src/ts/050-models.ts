// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The example systems: their parameters and state equations =================
   Each model makes the matrices A, B, C, D of its state equation dx/dt = Ax + Bu, y = Cx + Du from its physical
   parameters. To add one, add an entry to MODELS (tests/models.test.ts checks every entry). The values of the
   parameters are round numbers chosen for teaching. 'custom' is the system whose matrices the user writes. */
import type { Mat } from './030-matrix.ts';

/** A physical parameter of a model */
interface Param {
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
interface StateSpace {
  A: Mat;
  B: Mat;
  C: Mat;
  D: Mat;
}
interface Model {
  /** name in English (translated with T()) */
  name: string;
  params: readonly Param[];
  /** the symbols of the states, inputs and outputs */
  states: readonly string[];
  /** what each state is physically (in English, translated with T()) and its unit, shown with the parameters */
  stateInfo: readonly { name: string; unit: string }[];
  inputs: readonly string[];
  outputs: readonly string[];
  matrices: (p: Record<string, number>) => StateSpace;
  /** the model before linearization, dx/dt = f(x, u) (its outputs are C x + D u of the linearized model), for the
   *  models that are linearized */
  nonlinear?: (p: Record<string, number>) => (x: number[], u: number[]) => number[];
  /** an end time that suits the model (s), set when the model is chosen */
  tEnd?: number;
  /** the operating point about which the model is linearized (the states are deviations from it) */
  operating?: (p: Record<string, number>) => number[];
}

// the four-tank system: the levels at the operating point, with the voltage v0 on both pumps. A tank of cross-section
// S empties through an outlet of cross-section a at the flow a √(2 g h) (Torricelli); pump i delivers k v_i, a share
// γ_i to its lower tank and 1 − γ_i to the upper tank on the other side.
const fourTankLevels = ({ a, k, γ1, γ2, v0, g }: Record<string, number>) => {
  const c = a * Math.sqrt(2 * g),
    q = k * v0;
  return [((γ1 + 1 - γ2) * q) / c, ((γ2 + 1 - γ1) * q) / c, ((1 - γ2) * q) / c, ((1 - γ1) * q) / c].map(r => r * r);
};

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
    stateInfo: [
      { name: 'Angular velocity of the shaft', unit: 'rad/s' },
      { name: 'Current of the armature', unit: 'A' },
    ],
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
    stateInfo: [
      { name: 'Position of the mass', unit: 'm' },
      { name: 'Velocity of the mass', unit: 'm/s' },
    ],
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
    stateInfo: [
      { name: 'Position of the cart', unit: 'm' },
      { name: 'Angle of the pendulum from the upright position', unit: 'rad' },
      { name: 'Velocity of the cart', unit: 'm/s' },
      { name: 'Angular velocity of the pendulum', unit: 'rad/s' },
    ],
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
  fourtank: {
    name: 'Four-tank system',
    params: [
      { sym: 'S', name: 'Cross-section of a tank', unit: 'cm²', def: 30, positive: true },
      { sym: 'a', name: 'Cross-section of an outlet', unit: 'cm²', def: 0.1, positive: true },
      { sym: 'k', name: 'Pump constant', unit: 'cm³/(V·s)', def: 3, positive: true },
      { sym: 'γ1', name: 'Share of pump 1 to tank 1', unit: '', def: 0.7, positive: true },
      { sym: 'γ2', name: 'Share of pump 2 to tank 2', unit: '', def: 0.6, positive: true },
      { sym: 'v0', name: 'Voltage at the operating point', unit: 'V', def: 5, positive: true },
      { sym: 'g', name: 'Gravitational acceleration', unit: 'cm/s²', def: 981, positive: true },
    ],
    // states: the levels of the four tanks (deviations from the operating point; tanks 3 and 4 above tanks 1 and 2);
    // inputs: the voltages of the two pumps (deviations); outputs: the levels of the lower tanks. Linearized:
    //   dh1/dt = −h1/T1 + h3/T3 + γ1 k v1 / S,  dh3/dt = −h3/T3 + (1 − γ2) k v2 / S,  T_i = (2 S / c) √h_i0
    states: ['h1', 'h2', 'h3', 'h4'],
    stateInfo: [
      { name: 'Level of tank 1 (lower), from the operating point', unit: 'cm' },
      { name: 'Level of tank 2 (lower), from the operating point', unit: 'cm' },
      { name: 'Level of tank 3 (upper), from the operating point', unit: 'cm' },
      { name: 'Level of tank 4 (upper), from the operating point', unit: 'cm' },
    ],
    inputs: ['v1', 'v2'],
    outputs: ['h1', 'h2'],
    tEnd: 300,
    operating: p => fourTankLevels(p),
    matrices: p => {
      const { S, a, k, γ1, γ2, g } = p,
        c = a * Math.sqrt(2 * g),
        [t1, t2, t3, t4] = fourTankLevels(p).map(h => c / (2 * S * Math.sqrt(h)));
      return {
        A: [
          [-t1, 0, t3, 0],
          [0, -t2, 0, t4],
          [0, 0, -t3, 0],
          [0, 0, 0, -t4],
        ],
        B: [
          [(γ1 * k) / S, 0],
          [0, (γ2 * k) / S],
          [0, ((1 - γ2) * k) / S],
          [((1 - γ1) * k) / S, 0],
        ],
        C: [
          [1, 0, 0, 0],
          [0, 1, 0, 0],
        ],
        D: [
          [0, 0],
          [0, 0],
        ],
      };
    },
    // the equations before linearization, in the deviations (an empty tank stays empty)
    nonlinear: p => {
      const { S, a, k, γ1, γ2, v0, g } = p,
        c = a * Math.sqrt(2 * g),
        h0 = fourTankLevels(p),
        out = (h: number) => c * Math.sqrt(Math.max(h, 0));
      return (x, [v1, v2]) => {
        const h = x.map((xi, i) => h0[i] + xi),
          u1 = k * (v0 + v1),
          u2 = k * (v0 + v2);
        return [
          (-out(h[0]) + out(h[2]) + γ1 * u1) / S,
          (-out(h[1]) + out(h[3]) + γ2 * u2) / S,
          (-out(h[2]) + (1 - γ2) * u2) / S,
          (-out(h[3]) + (1 - γ1) * u1) / S,
        ];
      };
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
