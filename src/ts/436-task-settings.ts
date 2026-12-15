// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The menu "Controller design" and the controls of the design task =================
   The menu chooses the design task (its kinds, or none): a task chosen shows the panel Design task, where its number
   is written and the buttons start the task and show its reference design (the panel itself: 437-task-view.ts).
   syncTask writes the task of the settings into the menu and the panel (after every change: a scenario, a file or a
   reset may change it). */
import { TASK_KINDS, type TaskKind } from './059-kinds.ts';
import { applySettings, S } from './060-state.ts';
import type { TaskType } from './103-task-base.ts';
import { referenceDesign, startTask, TASK_NAMES } from './107-task.ts';
import { setPanel, setTask } from './110-settings-changes.ts';
import { $, applyI18n } from './400-dom.ts';
import { dropdown } from './405-menu.ts';
import { fillSettings } from './422-settings-input.ts';

const numIn = () => $<HTMLInputElement>('taskN'),
  items = () => [...$('designMenuList').querySelectorAll<HTMLElement>('[role="menuitemradio"]')];

/** Writes the task of the settings into the menu (the kind checked) and the panel (its number) */
export function syncTask() {
  for (const b of items()) b.setAttribute('aria-checked', String(b.dataset.task === S.task.kind));
  if (document.activeElement !== numIn()) numIn().value = String(S.task.n);
}

// T: the names of the items of the menu
const ITEM_NAMES: Record<TaskKind, string> = { ...TASK_NAMES, none: 'None (no design task)' };

// the menu: under the heading Design task, the kinds of task, then none (no task: its panel hidden)
function buildMenu(change: () => void) {
  const list = $('designMenuList'),
    head = document.createElement('div');
  head.className = 'menu-head';
  head.dataset.i18n = '';
  head.textContent = 'Design task';
  list.append(head);
  for (const k of [...TASK_KINDS.filter(k => k !== 'none'), 'none' as const]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitemradio');
    b.dataset.task = k;
    b.dataset.i18n = '';
    b.textContent = ITEM_NAMES[k];
    b.addEventListener('click', () => {
      setTask(k, S.task.n);
      setPanel('taskPanel', k !== 'none');
      change();
    });
    list.append(b);
  }
  applyI18n(list);
  dropdown('designMenu', 'designMenuBtn', 'designMenuList', items, () =>
    items().find(b => b.dataset.task === S.task.kind),
  );
}

/** Sets up the menu Controller design and the controls of the panel of the task; change: what to do after the
 *  settings change */
export function initTask(change: () => void) {
  buildMenu(change);
  syncTask();
  numIn().addEventListener('change', () => {
    setTask(S.task.kind, Math.round(Number(numIn().value)));
    numIn().value = String(S.task.n);
    change();
  });
  // the settings of the task, with the panels and the section shown kept, and the panel of the task shown
  const put = (f: (k: TaskType, n: number) => typeof S) => {
    if (S.task.kind === 'none') return;
    const { panels, card } = S;
    applySettings({ ...f(S.task.kind, S.task.n), panels, card }, S);
    setPanel('taskPanel', true);
    fillSettings();
    change();
  };
  $('taskStart').addEventListener('click', () => put(startTask));
  $('taskRef').addEventListener('click', () => put(referenceDesign));
}
