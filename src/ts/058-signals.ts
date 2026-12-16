// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The signals of the input and of the disturbance: their names, values and generators =================
   A kind of input is one entry of SIGNALS (its value and its generator) and of INPUT_NAMES (its name on the page);
   a kind of disturbance, a signal with a generator, one entry of DIST_NAMES as well. The simulations take the value
   and the generator from here, and the page builds its lists from the names (tests/kinds.test.ts checks). The noise
   of the measurements is a normal pseudo-random sequence (noiseSequence). */

/** The keys of a table of names, in their order */
const keysOf = <K extends string>(names: Record<K, string>): K[] => Object.keys(names) as K[];

// T: the kinds of input, as the page names them
export const INPUT_NAMES = {
  none: 'None (zero-input response)',
  step: 'Step',
  impulse: 'Impulse',
  sine: 'Sine',
  ramp: 'Ramp',
};
export type InputKind = keyof typeof INPUT_NAMES;
export const INPUT_KINDS = keysOf(INPUT_NAMES);
// T: the kinds of disturbance added to the input of the plant (from the time t0), as the page names them
export const DIST_NAMES = { none: 'None', step: 'Step', sine: 'Sine' };
export type DistKind = keyof typeof DIST_NAMES;
export const DIST_KINDS = keysOf(DIST_NAMES);

/** The generator of a signal: g states with dg/dt = G g from g0, the signal being amp · (the first state) */
interface Generator {
  G: number[][];
  g0: number[];
}
/** A signal of amplitude amp and angular frequency freq: its value amp · value(t, freq), and its generator (none for
 *  no signal or an impulse, which is not a value: the simulations make the state jump instead) */
interface Signal {
  value: (t: number, freq: number) => number;
  generator: ((freq: number) => Generator) | null;
}
export const SIGNALS: Record<InputKind, Signal> = {
  none: { value: () => 0, generator: null },
  step: { value: () => 1, generator: () => ({ G: [[0]], g0: [1] }) },
  impulse: { value: () => 0, generator: null },
  // (sin ωt, cos ωt)
  sine: {
    value: (t, w) => Math.sin(w * t),
    generator: w => ({
      G: [
        [0, w],
        [-w, 0],
      ],
      g0: [0, 1],
    }),
  },
  // (t, 1)
  ramp: {
    value: t => t,
    generator: () => ({
      G: [
        [0, 1],
        [0, 0],
      ],
      g0: [0, 1],
    }),
  },
};

/** The value of a signal at the time t */
export const signalAt = (kind: InputKind, amp: number, freq: number, t: number): number =>
  amp * SIGNALS[kind].value(t, freq);
/** The generator of a signal (empty for no signal or an impulse) */
export function generatorOf(input: { kind: string; freq: number }): Generator {
  const make = (SIGNALS as Record<string, Signal | undefined>)[input.kind]?.generator;
  return make ? make(input.freq) : { G: [], g0: [] };
}

/** Uniform pseudo-random numbers in [0, 1) from a seed (mulberry32): the same seed, the same numbers */
export function uniformOf(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A normal pseudo-random sequence with a fixed seed: the same settings, the same noise */
export function noiseSequence(N: number, p: number, sd: number, seed = 1): number[][] {
  const uniform = uniformOf(seed);
  const normal = () => {
    const u = Math.max(uniform(), 1e-300),
      v = uniform();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return Array.from({ length: N + 1 }, () => Array.from({ length: p }, () => (sd > 0 ? sd * normal() : 0)));
}
