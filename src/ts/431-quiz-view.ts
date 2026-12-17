// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of a self-check exercise: the problem, the entries, the check, the steps =================
   The exercise chosen in the menu Exercises (436-task-settings.ts) is shown here: its number (another number, or a
   new problem at random), what is asked and the data of the problem, an entry for each answer, Check (each entry
   right or wrong), Show the answer, the steps of the solution one at a time, and Try it in the simulator (the
   problem put in the settings, with the panel that shows its answer). The problems, answers and steps:
   125-quiz.ts, 126-quiz-steps.ts. */
import { LANG, T } from './020-i18n.ts';
import type { Mat } from './030-matrix.ts';
import { fmt } from './045-format.ts';
import { QUIZ_NAMES, type QuizKind } from './056-quiz-kinds.ts';
import type { Settings } from './060-state.ts';
import { applySettings } from './063-settings-read.ts';
import { setPanel, setQuiz } from './112-settings-actions.ts';
import { parseEntry, type QuizAnswer, quizAnswers, quizAsk, quizOk, quizProblem, quizSettings } from './125-quiz.ts';
import { quizSteps } from './126-quiz-steps.ts';
import { $, esc } from './400-dom.ts';
import { addView } from './411-panel-views.ts';
import { fillSettings } from './422-settings-input.ts';
import { matHtml } from './413-view-html.ts';

type Kind = Exclude<QuizKind, 'none'>;
// the exercise and language the panel shows (kind:number:language), whether the answer is shown, the steps shown
let shownKey = '',
  answerShown = false,
  stepN = 0,
  // the exercise the panel shows (taken from the settings when it is drawn)
  shown: { kind: Kind; n: number } = { kind: 'eig', n: 1 };
const kind = () => shown.kind,
  problem = () => quizProblem(kind(), shown.n),
  answers = () => quizAnswers(kind(), problem());
// a number of the problem, with the minus sign
const num = (x: number) => fmt(x).replace('-', '−');

// the data of the problem: a statement in words, its matrices (a first-order system as ẋ = ax + bu), the gains given,
// the DC gain matrix, the initial state and time, the poles wanted, the weights, T
function dataHtml(): string {
  const p = problem(),
    one = p.A.length === 1,
    shown = p.shown ?? ['A', 'B', 'C'],
    mats: [string, Mat | undefined][] = [
      ['A', p.A],
      ['B', p.B],
      ['C', p.C],
    ];
  const parts = p.eq
    ? [
        esc(
          T(
            p.eq.t,
            Object.fromEntries(Object.entries(p.eq.v).map(([k, v]) => [k, typeof v === 'number' ? num(v) : v])),
          ),
        ),
      ]
    : [];
  if (shown.length)
    parts.push(
      ...(one
        ? [`ẋ = ax + bu: a = ${num(p.A[0][0])}, b = ${num(p.B![0][0])}`]
        : mats.filter(([n, M]) => M && shown.includes(n as 'A')).map(([n, M]) => matHtml(n, M!))),
    );
  if (p.K) parts.push(matHtml('K', p.K));
  if (p.L) parts.push(matHtml('L', p.L));
  if (p.G0) parts.push(matHtml('G(0)', p.G0));
  if (p.x0) parts.push(`x(0) = (${p.x0.map(num).join(', ')})ᵀ, t = ${num(p.t!)}`);
  if (p.poles) parts.push(esc(T('The poles wanted: {p}', { p: p.poles.map(num).join(', ') })));
  if (p.q !== undefined) parts.push(`q = ${num(p.q)}, r = ${num(p.r!)}`);
  if (p.T !== undefined) parts.push(`T = ${num(p.T)} s`);
  return parts.map(x => `<div>${x}</div>`).join('');
}
// an answer as text
const answerText = (a: QuizAnswer) => [a.v].flat().map(num).join(', ');

// the entries of the answers, emptied
function buildInputs() {
  $('quizInputs').innerHTML = answers()
    .map(
      (a, i) =>
        `<label for="quizIn${i}">${esc(T(a.label))}</label><input type="text" id="quizIn${i}" inputmode="decimal" spellcheck="false">`,
    )
    .join('');
}
// the steps shown so far, and the button: Show the steps, then Next step while some remain
function renderSteps() {
  const steps = quizSteps(kind(), problem());
  $('quizSteps').innerHTML = steps
    .slice(0, stepN)
    .map(
      s =>
        `<li>${esc(T(s.t, s.v))}${(s.mats ?? []).map(m => `<div class="quiz-mat">${matHtml(m.name, m.M, m.tex)}</div>`).join('')}</li>`,
    )
    .join('');
  $('quizStepsBtn').textContent = stepN === 0 ? T('Show the steps') : T('Next step');
  ($('quizStepsBtn') as HTMLButtonElement).disabled = stepN >= steps.length;
}
// Check: each entry right or wrong (with the true values once the answer is shown)
function check() {
  const rows = answers().map((a, i) => {
    const e = parseEntry($<HTMLInputElement>(`quizIn${i}`).value);
    return { ok: e !== null && quizOk(a, e), a };
  });
  const n = rows.filter(r => r.ok).length;
  $('quizOut').innerHTML =
    rows
      .map(
        r =>
          `${r.ok ? '<b class="ok">✓</b>' : '<b class="ng">✗</b>'} ${esc(T(r.a.label))}${answerShown ? `${esc(T(': '))}${answerText(r.a)}` : ''}`,
      )
      .join('<br>') +
    `<br><b>${n === rows.length ? esc(T('All right: well done!')) : esc(T('{n} of {m} right.', { n, m: rows.length }))}</b>`;
}
// Show the answer: every true value
function showAnswer() {
  answerShown = true;
  $('quizOut').innerHTML =
    `<b>${esc(T('Answer'))}</b><br>` +
    answers()
      .map(a => `${esc(T(a.label))}${esc(T(': '))}${answerText(a)}`)
      .join('<br>');
}

/** Draws the panel of the self-check exercise (hidden without one); the entries are kept while the exercise and the
 *  language stay the same */
function drawQuiz(st: Settings) {
  $('quizPanel').hidden = st.quiz.kind === 'none';
  if (st.quiz.kind === 'none') return;
  shown = { kind: st.quiz.kind, n: st.quiz.n };
  if (document.activeElement !== $('quizN')) $<HTMLInputElement>('quizN').value = String(shown.n);
  const key = `${shown.kind}:${shown.n}:${LANG}`;
  if (key === shownKey) return;
  const sameProblem = shownKey.startsWith(`${shown.kind}:${shown.n}:`);
  shownKey = key;
  $('quizTitle').textContent = T('Self-check exercise {n}: {name}', { n: shown.n, name: T(QUIZ_NAMES[kind()]) });
  $('quizAsk').textContent = T(quizAsk(kind()));
  $('quizData').innerHTML = dataHtml();
  if (!sameProblem) {
    answerShown = false;
    stepN = 0;
    buildInputs();
    $('quizOut').innerHTML = '';
  } else {
    // another language: the labels, the result and the steps in it, the entries kept
    answers().forEach((a, i) => {
      const l = $('quizPanel').querySelector(`label[for="quizIn${i}"]`);
      if (l) l.textContent = T(a.label);
    });
    if (answerShown) showAnswer();
    else if ($('quizOut').innerHTML) check();
  }
  renderSteps();
}

// the controls of the panel (st: the settings they change; change: what to do after)
function initQuiz(st: Settings, change: () => void) {
  $('quizN').addEventListener('change', () => {
    setQuiz(st.quiz.kind, Math.round(Number($<HTMLInputElement>('quizN').value)), st);
    $<HTMLInputElement>('quizN').value = String(st.quiz.n);
    change();
  });
  $('quizNew').addEventListener('click', () => {
    let n = st.quiz.n;
    while (n === st.quiz.n) n = 1 + Math.floor(Math.random() * 9999);
    setQuiz(st.quiz.kind, n, st);
    change();
  });
  $('quizCheck').addEventListener('click', check);
  $('quizShow').addEventListener('click', showAnswer);
  $('quizStepsBtn').addEventListener('click', () => {
    stepN++;
    renderSteps();
  });
  // the problem in the settings, its exercise and the panels kept, the panel with the answer shown
  $('quizUse').addEventListener('click', () => {
    if (st.quiz.kind === 'none') return;
    const q = quizSettings(st.quiz.kind, st.quiz.n, st);
    applySettings(q.st, st);
    setPanel(q.panel, true);
    fillSettings();
    change();
  });
}

addView('quizPanel', {
  draw: (_r, _run, st) => drawQuiz(st),
  init: ({ settings, change }) => initQuiz(settings, change),
});
