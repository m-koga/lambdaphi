// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The cases compared with python-control =================
   The systems of the comparison with python-control and SLICOT (tests/reference/make.py writes their values into
   tests/reference/values.json; scripts/reference.ts runs it): the example systems of the app, a lightly damped and a
   stiff system and one with D ≠ 0, with the poles placed for one input (Ackermann's formula), the weights of LQR, the
   sampling period, and whether the step response and the margins are compared (of the loop of the poles placed, or of
   the system itself when it has several inputs and is stable). */
import type { Complex } from '../../src/ts/030-matrix.ts';
import type { System } from '../../src/ts/060-state.ts';
import { systemOf } from '../../src/ts/062-system-of.ts';
import { settingsWith } from '../helpers.ts';

export interface RefCase {
  name: string;
  sys: Pick<System, 'A' | 'B' | 'C' | 'D'>;
  /** the poles placed (one input only) */
  poles: Complex[] | null;
  T: number;
}
const c = (re: number, im = 0): Complex => ({ re, im });
const model = (m: 'dcmotor' | 'msd' | 'pendulum' | 'fourtank') => {
  const { A, B, C, D } = systemOf(settingsWith({ model: m })).sys!;
  return { A, B, C, D };
};
export const REF_CASES: RefCase[] = [
  { name: 'dcmotor', sys: model('dcmotor'), poles: [c(-3, 3), c(-3, -3)], T: 0.1 },
  { name: 'msd', sys: model('msd'), poles: [c(-2, 2), c(-2, -2)], T: 0.1 },
  { name: 'pendulum', sys: model('pendulum'), poles: [c(-2), c(-3), c(-4), c(-5)], T: 0.02 },
  { name: 'fourtank', sys: model('fourtank'), poles: null, T: 1 },
  {
    name: 'lowdamp',
    sys: {
      A: [
        [0, 1],
        [-1, -0.01],
      ],
      B: [[0], [1]],
      C: [[1, 0]],
      D: [[0]],
    },
    poles: [c(-0.5, 1), c(-0.5, -1)],
    T: 0.1,
  },
  {
    name: 'stiff',
    sys: {
      A: [
        [-1, 1, 0],
        [0, -100, 1],
        [0, 0, -1000],
      ],
      B: [[0], [0], [1000]],
      C: [[1, 0, 0]],
      D: [[0]],
    },
    poles: [c(-5), c(-100), c(-1000)],
    T: 0.01,
  },
  {
    name: 'mimoD',
    sys: {
      A: [
        [-1, 2, 0],
        [-2, -1, 0],
        [0, 0, -3],
      ],
      B: [
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      C: [
        [1, 0, 1],
        [0, 1, 0],
      ],
      D: [
        [0, 0],
        [0.5, 0],
      ],
    },
    poles: null,
    T: 0.1,
  },
];
