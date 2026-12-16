// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The name and task of a scenario: the section that writes them, the banner that shows them =========
   The section Name and task of the scenario of the settings (opened from the menu File) writes S.scenario; the
   banner above the panels shows them whenever one is not empty, so that a scenario opened from a file or a link
   shows its problem. The banner hidden by × stays hidden until the name or the task changes. */
import { S } from './060-state.ts';
import { setScenario } from './112-settings-actions.ts';
import { $, esc } from './400-dom.ts';
import { openCardOf } from './424-settings-cards.ts';

// the name and task whose banner was hidden by ×
let hiddenFor = '';
const input = (id: 'scTitle' | 'scText') => $<HTMLInputElement | HTMLTextAreaElement>(id);
const keyOf = () => `${S.scenario.title}\n${S.scenario.text}`;

// the task as paragraphs (separated by blank lines), its other line breaks kept
const paragraphs = (text: string) =>
  text
    .trim()
    .split(/\n\s*\n/)
    .map(p => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('');

/** Shows the name and task of the settings: in the inputs of their section (unless one is being written) and in the
 *  banner above the panels */
export function drawScenario() {
  const { title, text } = S.scenario;
  if (document.activeElement !== input('scTitle')) input('scTitle').value = title;
  if (document.activeElement !== input('scText')) input('scText').value = text;
  const banner = $('scenarioBanner'),
    empty = !title.trim() && !text.trim();
  banner.hidden = empty || hiddenFor === keyOf();
  $('sbTitle').textContent = title.trim();
  $('sbText').innerHTML = paragraphs(text);
  $('sbText').hidden = !text.trim();
}

/** Opens the section of the name and task, its name ready to write */
export function editScenario() {
  openCardOf(input('scTitle'));
  // after the menu has closed and given the focus back to its button
  setTimeout(() => input('scTitle').focus(), 0);
}

/** Connects the section and the banner (once, at start-up) */
export function initScenario() {
  const write = () => {
    setScenario(input('scTitle').value, input('scText').value);
    drawScenario();
  };
  input('scTitle').addEventListener('input', write);
  input('scText').addEventListener('input', write);
  $('scClear').addEventListener('click', () => {
    setScenario('', '');
    drawScenario();
  });
  $('sbEdit').addEventListener('click', editScenario);
  $('sbClose').addEventListener('click', () => {
    hiddenFor = keyOf();
    drawScenario();
  });
  drawScenario();
}
