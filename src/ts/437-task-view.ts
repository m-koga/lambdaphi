// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design tasks on the page =================
   The section "Design task" of the settings (the kind, the number, the buttons to start a task and to show its
   reference design) and the panel of the task: its statement, the plant, the requirements and the specifications,
   each met (✓) or not (✗) by the current settings, graded after every change (drawTask, called by update()). */
import { T } from './020-i18n.ts';
import { modelOf } from './050-models.ts';
import { applySettings, S } from './060-state.ts';
import { TASK_KINDS } from './059-kinds.ts';
import { fmt } from './080-scenario.ts';
import { gradeTask, referenceDesign, startTask, TASK_NAMES, type TaskType } from './105-task.ts';
import { $, esc } from './400-dom.ts';
import { setTask } from './110-settings-changes.ts';
import { fillSettings } from './422-settings-input.ts';

const kindSel = () => $<HTMLSelectElement>('taskKind'),
  numIn = () => $<HTMLInputElement>('taskN');

/** Writes the task of the settings into the section of the settings (the names of the kinds are translated with
 *  the page, applyI18n) */
function syncTask() {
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
  const put = (f: (k: TaskType, n: number) => typeof S) => {
    if (S.task.kind === 'none') return;
    applySettings(f(S.task.kind, S.task.n), S);
    fillSettings();
    change();
  };
  $('taskStart').addEventListener('click', () => put(startTask));
  $('taskRef').addEventListener('click', () => put(referenceDesign));
}

// a value far below its limit (an error below the accuracy of the response) is shown as 0
const value = (v: number, limit: number) => (!Number.isFinite(v) ? '—' : fmt(Math.abs(v) < 1e-3 * limit ? 0 : v));
const mark = (ok: boolean) => (ok ? '<b class="ok">✓</b>' : '<b class="ng">✗</b>');

/** Draws the panel of the task graded with the current settings (hidden without a task) */
export function drawTask() {
  syncTask();
  const g = gradeTask(S);
  $('taskPanel').hidden = !g;
  if (!g) return;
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
