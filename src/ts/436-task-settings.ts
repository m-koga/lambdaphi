// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The section "Design task" of the settings =================
   The kind and the number of the task, and the buttons to start a task and to show its reference design.
   syncTask writes the task of the settings into the section (after every change: a scenario, a file or a reset may
   change it). */
import { T } from './020-i18n.ts';
import { TASK_KINDS } from './059-kinds.ts';
import { applySettings, S } from './060-state.ts';
import type { TaskType } from './103-task-base.ts';
import { referenceDesign, startTask, TASK_NAMES } from './107-task.ts';
import { setPanel, setTask } from './110-settings-changes.ts';
import { $, esc } from './400-dom.ts';
import { fillSettings } from './422-settings-input.ts';

const kindSel = () => $<HTMLSelectElement>('taskKind'),
  numIn = () => $<HTMLInputElement>('taskN');

/** Writes the task of the settings into the section of the settings (the names of the kinds are translated with
 *  the page, applyI18n) */
export function syncTask() {
  kindSel().value = S.task.kind;
  if (document.activeElement !== numIn()) numIn().value = String(S.task.n);
  $('taskBox').hidden = S.task.kind === 'none';
}

/** Sets up the section of the settings; change: what to do after the settings change */
export function initTask(change: () => void) {
  kindSel().innerHTML = TASK_KINDS.map(k => {
    const en = k === 'none' ? 'None' : TASK_NAMES[k];
    return `<option value="${k}" data-i18n data-en="${esc(en)}">${esc(T(en))}</option>`;
  }).join('');
  syncTask();
  kindSel().addEventListener('change', () => {
    setTask(kindSel().value, S.task.n);
    $('taskBox').hidden = S.task.kind === 'none';
    change();
  });
  numIn().addEventListener('change', () => {
    const n = Math.round(Number(numIn().value));
    setTask(S.task.kind, n);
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
