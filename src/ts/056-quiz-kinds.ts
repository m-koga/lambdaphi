// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The kinds of self-check exercise and their names =================
   The kinds of the menu Exercises under the heading Self-check exercise, in the order of the chapters (the problems,
   their answers and their steps: 125-quiz.ts, 126-quiz-steps.ts). A new kind is an entry here and in QUIZZES of
   125-quiz.ts (tests/quiz.test.ts checks). */

/** The kinds of self-check exercise ('none': no exercise) */
export const QUIZ_KINDS = [
  'none',
  'lin',
  'expm',
  'eig',
  'tf',
  'spec2',
  'co',
  'place',
  'servo',
  'observer',
  'sep',
  'lqr',
  'c2d',
  'dstab',
  'deadbeat',
  'rga',
] as const;
export type QuizKind = (typeof QUIZ_KINDS)[number];
// T: the names of the kinds of self-check exercise
export const QUIZ_NAMES: Record<Exclude<QuizKind, 'none'>, string> = {
  lin: 'Linearization about an equilibrium',
  expm: 'The matrix exponential and the zero-input response',
  eig: 'Eigenvalues and stability',
  tf: 'Transfer function of a state equation',
  spec2: 'Specifications of a second-order system',
  co: 'Controllability and observability',
  place: 'Pole placement by state feedback',
  servo: 'Gains of an integral servo system',
  observer: 'Gain of an observer',
  sep: 'Poles of the loop with an observer',
  lqr: 'LQR of a first-order system',
  c2d: 'Discretization with a zero-order hold',
  dstab: 'Stability of a discrete-time system',
  deadbeat: 'Deadbeat control',
  rga: 'Relative gain array',
};
