// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of controllability and observability =================
   The ranks of the controllability and observability matrices, the test of each eigenvalue, and the controllable and
   observable canonical forms (with "Use these matrices"). */
import { $, esc } from './400-dom.ts';
import type { System } from './060-state.ts';
import { T } from './020-i18n.ts';
import { addView } from './411-panel-views.ts';
import { editMatrices } from './422-settings-input.ts';
import { fmtComplex } from './045-format.ts';
import { coFacts } from './094-system-facts.ts';
import type { Complex } from './030-matrix.ts';
import { factRow, matHtml } from './413-view-html.ts';

/** The controllability and observability of the system: the ranks of its matrices, each eigenvalue, and, for one
 *  input and one output, its canonical forms */
function drawCo(sys: System, eigs: Complex[]) {
  const f = coFacts(sys, eigs),
    { Co, Ob, rc, ro } = f,
    n = sys.n,
    yes = (ok: boolean) => `<span class="${ok ? 'yes' : 'no'}">${ok ? '○' : '×'}</span>`,
    verdict = (ok: boolean, good: string, bad: string, r: number) =>
      `<span class="${ok ? 'yes' : 'no'}">${esc(ok ? good : bad)}</span> (${esc(T('rank {r} of {n}', { r, n }))})`;
  let html =
    `<table class="facts">${factRow(T('Controllability'), verdict(rc === n, T('Controllable'), T('Not controllable'), rc))}` +
    `${factRow(T('Observability'), verdict(ro === n, T('Observable'), T('Not observable'), ro))}</table>` +
    `<table class="eig"><tr><th>λ</th><th>${esc(T('Controllable'))}</th><th>${esc(T('Observable'))}</th></tr>` +
    f.modes
      .map(
        o =>
          `<tr><td>${esc(fmtComplex(o.lam.re, o.lam.im).replace(/ \+ /, ' ± '))}</td><td>${yes(o.controllable)}</td><td>${yes(o.observable)}</td></tr>`,
      )
      .join('') +
    `</table>` +
    (rc < n || ro < n
      ? `<p class="note">${esc(T('An eigenvalue that is not controllable stays where it is whatever K is, and one that is not observable whatever L is: pole placement keeps it (write it among the poles), and the plot of the poles frames it.'))}</p>`
      : '') +
    `<div class="mats" style="margin-top:10px">${matHtml(T('Controllability matrix'), Co)}${matHtml(T('Observability matrix'), Ob)}</div>`;
  const forms: { key: 'controllable' | 'observable'; title: string; note: string; not: string; ok: boolean }[] = [
    {
      key: 'controllable',
      title: T('Controllable canonical form'),
      note: T('Equivalent to this system when it is controllable.'),
      not: T('This system is not controllable: this form only has the same transfer function.'),
      ok: rc === n,
    },
    {
      key: 'observable',
      title: T('Observable canonical form'),
      note: T('Equivalent to this system when it is observable.'),
      not: T('This system is not observable: this form only has the same transfer function.'),
      ok: ro === n,
    },
  ];
  if (f.forms) {
    const fs = f.forms,
      made = forms.map(form => ({ ...form, r: fs[form.key] }));
    html +=
      `<div class="forms">` +
      made
        .map(
          m =>
            `<div><h3>${esc(m.title)}</h3><div class="mats">${matHtml('A', m.r.A)}${matHtml('B', m.r.B)}${matHtml('C', m.r.C)}${matHtml('D', m.r.D)}</div>` +
            `<p class="note">${esc(m.ok ? m.note : m.not)}</p>` +
            `<button type="button" data-form="${m.key}">${esc(T('Use these matrices'))}</button></div>`,
        )
        .join('') +
      `</div>`;
    $('coInfo').innerHTML = html;
    $('coInfo')
      .querySelectorAll<HTMLButtonElement>('button[data-form]')
      .forEach(b => b.addEventListener('click', () => editMatrices(made.find(m => m.key === b.dataset.form)!.r)));
  } else
    $('coInfo').innerHTML =
      html + `<p class="note">${esc(T('The canonical forms are shown for a system of one input and one output.'))}</p>`;
}
// the transfer function and the controllability and observability need a system: hidden when the settings have an error
addView('coPanel', {
  draw: r => {
    $('coPanel').hidden = !r;
    if (r) drawCo(r.sys, r.eigs);
  },
});
