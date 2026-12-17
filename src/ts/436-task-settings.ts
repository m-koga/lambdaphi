// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menu "Exercises" and the controls of the design task =================
   The menu chooses one exercise: a design task (a task chosen, or another number, is started at once: its plant and
   conditions set; the panel Design task shows its number and the buttons that start it again and show its reference
   design, 437-task-view.ts), a self-check exercise (its panel: 431-quiz-view.ts), or none. As in SigmaOmega the
   exercises are grouped by topic in the order of the chapters of the textbook (EXER_TOPICS), the topics numbered and
   side by side in as many columns as fit, the list scrolling when it is taller than the window. syncTask writes the
   exercise of the settings into the menu and the panel (after every change: a scenario, a file or a reset may change
   it), and, when another exercise is chosen, has its panel shown at the top of the views on the right (onExercise,
   set up by 990-init.ts with placeExercise of 490-panel-layout.ts). */
import { QUIZ_NAMES, type QuizKind } from './056-quiz-kinds.ts';
import type { PanelId } from './057-panels.ts';
import type { TaskKind } from './059-kinds.ts';
import { EXER_TOPICS, TOPIC_NAMES } from './061-topics.ts';
import { S } from './060-state.ts';
import { applySettings } from './063-settings-read.ts';
import type { TaskType } from './103-task-base.ts';
import { referenceDesign, startTask, TASK_NAMES } from './107-task.ts';
import { setPanel, setQuiz, setTask } from './112-settings-actions.ts';
import { $, applyI18n } from './400-dom.ts';
import { dropdown } from './405-menu.ts';
import { fillSettings } from './422-settings-input.ts';
import { initQuiz } from './431-quiz-view.ts';

const numIn = () => $<HTMLInputElement>('taskN'),
  items = () => [...$('designMenuList').querySelectorAll<HTMLElement>('[role="menuitemradio"]')];

// what shows the panel of an exercise at the top of the views, and the exercise shown last (kinds of task and quiz)
let showExercise: (id: PanelId) => void = () => {},
  exerciseShown = 'none:none';
/** Sets what shows the panel of an exercise chosen (another one, by the menu, a link or a file) at the top of the views */
export const onExercise = (f: (id: PanelId) => void) => (showExercise = f);

/** Writes the exercise of the settings into the menu (the item checked) and the number of the task into its panel */
export function syncTask() {
  const key = `${S.task.kind}:${S.quiz.kind}`;
  if (key !== exerciseShown) {
    exerciseShown = key;
    const id: PanelId | null = S.task.kind !== 'none' ? 'taskPanel' : S.quiz.kind !== 'none' ? 'quizPanel' : null;
    // after the drawing that showed it
    if (id) setTimeout(() => showExercise(id));
  }
  const none = S.task.kind === 'none' && S.quiz.kind === 'none';
  for (const b of items())
    b.setAttribute(
      'aria-checked',
      String(
        b.dataset.quiz
          ? b.dataset.quiz === S.quiz.kind
          : b.dataset.task === 'none'
            ? none
            : b.dataset.task === S.task.kind,
      ),
    );
  if (document.activeElement !== numIn()) numIn().value = String(S.task.n);
}

// T: the last item of the menu
const MENU_TEXTS = { none: 'None (no exercise)' };

// the settings of the task (its plant and conditions, or its reference design), with the panels and the section shown
// kept, and the panel of the task shown
function put(f: (k: TaskType, n: number) => typeof S, change: () => void) {
  if (S.task.kind === 'none') return;
  const { panels, card } = S;
  applySettings({ ...f(S.task.kind, S.task.n), panels, card }, S);
  setPanel('taskPanel', true);
  fillSettings();
  change();
}

// one exercise at a time: a design task or a self-check exercise; none: neither, their panels hidden
function noQuiz() {
  setQuiz('none', S.quiz.n);
  setPanel('quizPanel', false);
}
// a task chosen (another kind or number) is started at once: its plant and conditions set, the control removed
function choose(kind: TaskKind, n: number, change: () => void) {
  if (kind === 'none') noQuiz();
  if (kind === S.task.kind && n === S.task.n) return change();
  if (kind !== 'none') noQuiz();
  setTask(kind, n);
  if (S.task.kind === 'none') {
    setPanel('taskPanel', false);
    return change();
  }
  put(startTask, change);
}
// a self-check exercise chosen: its panel shown (the settings are not changed: the problem stands on its own)
function chooseQuiz(kind: QuizKind, change: () => void) {
  setTask('none', S.task.n);
  setPanel('taskPanel', false);
  setQuiz(kind, S.quiz.n);
  setPanel('quizPanel', true);
  change();
}

// an item of the menu
function item(text: string, data: Record<string, string>, act: () => void) {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('role', 'menuitemradio');
  Object.assign(b.dataset, data, { i18n: '' });
  b.textContent = text;
  b.addEventListener('click', act);
  return b;
}
// a heading of the menu
function heading(text: string) {
  const h = document.createElement('div');
  h.className = 'menu-head';
  h.dataset.i18n = '';
  h.textContent = text;
  return h;
}
// the menu: the topics side by side in columns (each topic kept whole), then none
function buildMenu(change: () => void) {
  const list = $('designMenuList'),
    cols = Object.assign(document.createElement('div'), { className: 'menu-cols' });
  for (const t of EXER_TOPICS) {
    const group = Object.assign(document.createElement('div'), { className: 'menu-group' });
    group.setAttribute('role', 'group');
    group.append(heading(TOPIC_NAMES[t.topic]));
    for (const k of t.quiz ?? []) group.append(item(QUIZ_NAMES[k], { quiz: k }, () => chooseQuiz(k, change)));
    for (const k of t.task ?? []) group.append(item(TASK_NAMES[k], { task: k }, () => choose(k, S.task.n, change)));
    cols.append(group);
  }
  list.append(
    cols,
    item(MENU_TEXTS.none, { task: 'none' }, () => choose('none', S.task.n, change)),
  );
  applyI18n(list);
  dropdown('designMenu', 'designMenuBtn', 'designMenuList', items, () =>
    items().find(b => b.getAttribute('aria-checked') === 'true'),
  );
}

/** Sets up the menu Exercises and the controls of the panel of the task; change: what to do after the
 *  settings change */
export function initTask(change: () => void) {
  buildMenu(change);
  initQuiz(change);
  syncTask();
  numIn().addEventListener('change', () => {
    choose(S.task.kind, Math.round(Number(numIn().value)), change);
    numIn().value = String(S.task.n);
  });
  $('taskStart').addEventListener('click', () => put(startTask, change));
  $('taskRef').addEventListener('click', () => put(referenceDesign, change));
}
