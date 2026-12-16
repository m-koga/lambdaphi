// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The kinds of self-check exercise and their names =================
   The kinds of the menu Exercises under the heading Self-check exercise, in the order of the chapters (the problems,
   their answers and their steps: 125-quiz.ts, 126-quiz-steps.ts). A new kind is an entry here and in QUIZZES of
   125-quiz.ts (tests/quiz.test.ts checks). */

/** The kinds of self-check exercise ('none': no exercise) */
export const QUIZ_KINDS = ['none', 'eig', 'tf', 'co', 'place', 'observer', 'lqr', 'c2d'] as const;
export type QuizKind = (typeof QUIZ_KINDS)[number];
// T: the names of the kinds of self-check exercise
export const QUIZ_NAMES: Record<Exclude<QuizKind, 'none'>, string> = {
  eig: 'Eigenvalues and stability',
  tf: 'Transfer function of a state equation',
  co: 'Controllability and observability',
  place: 'Pole placement by state feedback',
  observer: 'Gain of an observer',
  lqr: 'LQR of a first-order system',
  c2d: 'Discretization with a zero-order hold',
};
