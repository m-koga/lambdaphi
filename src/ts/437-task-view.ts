// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of the design task =================
   The statement of the task, its plant, its requirements and its specifications, each met (✓) or not (✗) by the
   current settings, graded after every change (drawTask, called by update()). */
import { T } from './020-i18n.ts';
import { fmt } from './045-format.ts';
import { modelOf } from './050-models.ts';
import type { Settings } from './060-state.ts';
import { TASK_NAMES } from './107-task.ts';
import { gradeTask } from './108-task-grade.ts';
import { $, esc } from './400-dom.ts';
import { addView } from './411-panel-views.ts';
import { initTask, syncTask } from './436-task-settings.ts';

// a value far below its limit (an error below the accuracy of the response) is shown as 0
const value = (v: number, limit: number) => (!Number.isFinite(v) ? '—' : fmt(Math.abs(v) < 1e-3 * limit ? 0 : v));
const mark = (ok: boolean) => (ok ? '<b class="ok">✓</b>' : '<b class="ng">✗</b>');

/** Draws the panel of the task graded with the current settings (hidden without a task; with settings that cannot be
 *  graded, its title and controls only), with the task of the settings in the menu Exercises and the panel */
function drawTask(st: Settings) {
  syncTask();
  const g = gradeTask(st);
  $('taskPanel').hidden = st.task.kind === 'none';
  if (st.task.kind === 'none') return;
  if (!g) {
    $('taskTitle').textContent = T('Design task {n}: {name}', { n: st.task.n, name: T(TASK_NAMES[st.task.kind]) });
    $('taskInfo').innerHTML = '';
    return;
  }
  const d = g.def,
    model = modelOf(d.setup.model),
    p = d.setup.params[d.setup.model],
    params = (model?.params ?? []).map(q => `${q.sym} = ${fmt(p[q.sym])}${q.unit ? ` ${q.unit}` : ''}`).join(', '),
    specRows = g.checks
      .map(
        c =>
          `<tr><th>${esc(T(c.label))}${c.nl ? ` <span class="note">(${esc(T('before linearization'))})</span>` : ''}</th>` +
          `<td>≤ ${fmt(c.limit)}</td><td>${value(c.value, c.limit)}</td><td>${mark(c.ok)}</td></tr>`,
      )
      .join('');
  $('taskTitle').textContent = T('Design task {n}: {name}', { n: d.n, name: T(TASK_NAMES[d.kind]) });
  $('taskInfo').innerHTML =
    `<p>${esc(T(d.goal, d.vars))}</p>` +
    `<p class="note">${esc(T('Plant: {name} ({params})', { name: model ? T(model.name) : '', params }))}</p>` +
    (g.fixed
      ? ''
      : `<p class="err">${esc(T('The plant or the conditions of the task have been changed. Press “Start the task” to set them again.'))}</p>`) +
    `<table class="facts task"><tr class="head"><th colspan="4">${esc(T('Requirements'))}</th></tr>` +
    g.require.map(r => `<tr><th colspan="3">${esc(T(r.label))}</th><td>${mark(r.ok)}</td></tr>`).join('') +
    `<tr class="head"><th>${esc(T('Specifications'))}</th><td>${esc(T('Limit'))}</td><td>${esc(T('Value'))}</td><td></td></tr>` +
    specRows +
    `</table>` +
    `<p class="verdict ${g.passed ? 'stable' : 'unstable'}" id="taskVerdict">${esc(
      g.passed ? T('All the requirements and specifications are met.') : T('Not all are met yet.'),
    )}</p>`;
}

// the menu Exercises and the number and buttons of the panel (436-task-settings.ts)
addView('taskPanel', { draw: (_r, _run, st) => drawTask(st), init: ({ change }) => initTask(change) });
