// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The topics of the menu Exercises =================
   As in SigmaOmega, the self-check exercises (056-quiz-kinds.ts) and the design tasks (059-kinds.ts) are listed by
   topic in the order of the chapters of the textbook (436-task-settings.ts builds the menu from these tables). A new
   kind of exercise is put in one topic (tests/kinds.test.ts checks that every kind is listed exactly once). */
import type { QuizKind } from './056-quiz-kinds.ts';
import type { TaskKind } from './059-kinds.ts';

// T: the headings of the topics, in the order of the chapters of the textbook
export const TOPIC_NAMES = {
  models: 'Models and their solutions',
  eig: 'Eigenvalues, transfer functions and responses',
  co: 'Controllability and observability',
  fb: 'State feedback and servo systems',
  obs: 'Observers',
  lqr: 'Optimal control',
  dig: 'Digital control',
  mimo: 'Several inputs and outputs',
  task: 'Design tasks',
};
/** The topics and their self-check exercises or design tasks */
export const EXER_TOPICS: {
  topic: keyof typeof TOPIC_NAMES;
  quiz?: Exclude<QuizKind, 'none'>[];
  task?: Exclude<TaskKind, 'none'>[];
}[] = [
  { topic: 'models', quiz: ['lin', 'expm'] },
  { topic: 'eig', quiz: ['eig', 'tf', 'spec2'] },
  { topic: 'co', quiz: ['co'] },
  { topic: 'fb', quiz: ['place', 'servo'] },
  { topic: 'obs', quiz: ['observer', 'sep'] },
  { topic: 'lqr', quiz: ['lqr'] },
  { topic: 'dig', quiz: ['c2d', 'dstab', 'deadbeat'] },
  { topic: 'mimo', quiz: ['rga'] },
  { topic: 'task', task: ['servo', 'observer', 'pendulum', 'digital'] },
];
