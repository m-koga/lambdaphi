// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Hooks: the named moments where a file adds what it does, without the file that runs them knowing it ================= */
// A file may import only from the files before it. When a later file has to act at a moment an earlier one knows
// (the settings changed, the panels were laid out again, an exercise was chosen), the later file adds a handler here
// with on(), and the earlier file runs them with emit(). Handlers run in the order they were added, which is the
// order of the files. tests/modules.test.ts checks that every hook is run by a file and added to by another.
import type { PanelId } from './057-panels.ts';

/** The hooks and the arguments of their handlers */
export interface Hooks {
  /** the settings changed (420-settings.ts): compute and draw again */
  settingsChanged: [];
  /** the panels were shown, hidden, moved or resized (the layout, its menus and windows, the bar of a smartphone):
   *  draw the views again */
  viewsChanged: [];
  /** another exercise was chosen (436-task-settings.ts): show its panel at the top of the views */
  exerciseChosen: [id: PanelId];
}
type HookName = keyof Hooks;
const handlers: { [K in HookName]?: ((...a: Hooks[K]) => void)[] } = {};
/** Runs fn at the moment name */
export function on<K extends HookName>(name: K, fn: (...a: Hooks[K]) => void) {
  ((handlers[name] ??= []) as ((...a: Hooks[K]) => void)[]).push(fn);
}
/** Runs the handlers of the moment name, in the order they were added */
export function emit<K extends HookName>(name: K, ...a: Hooks[K]) {
  (handlers[name] as ((...a: Hooks[K]) => void)[] | undefined)?.forEach(fn => fn(...a));
}
