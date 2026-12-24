// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The kinds of self-check exercise and their names =================
   The kinds of the menu Exercises under the heading Self-check exercise, in the order of the chapters (the problems,
   their answers and their steps: 125-quiz.ts, 126-quiz-steps.ts). A new kind is an entry of QUIZ_NAMES (its key and
   its name; QUIZ_KINDS follows), then of QUIZZES of 125-quiz.ts and of a topic of 061-topics.ts (the type checker and
   tests/quiz.test.ts, tests/kinds.test.ts ask for them). */

// T: the names of the kinds of self-check exercise
export const QUIZ_NAMES = {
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
/** The kinds of self-check exercise ('none': no exercise), in the order of their names */
export const QUIZ_KINDS = ['none', ...(Object.keys(QUIZ_NAMES) as (keyof typeof QUIZ_NAMES)[])] as const;
export type QuizKind = 'none' | keyof typeof QUIZ_NAMES;
