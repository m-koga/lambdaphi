// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Panels in separate windows (as in SigmaOmega) =================
   ⧉ in the title of a panel moves it into a new window of the browser: the same panel of the same page, kept up to
   date with the settings, its plots zoomed and dragged as in the page (412-plot-zoom.ts sets up every document).
   ↩ in the window, or closing it, brings the panel back to its place; so does hiding it (the menu Plots to show, or
   the settings no longer using it). The views keep one panel. The windows close with the page; the places of those
   open when it is left are kept in the browser, and View settings › Reopen the separate windows opens them again. */
import { T } from './020-i18n.ts';
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import { $, addDocument, applyI18n, toast } from './400-dom.ts';
import { inWindow, openWindows, setWindow, windowOf } from './406-windows.ts';
import { mayLeave, relayout } from './490-panel-layout.ts';

const KEY = 'lambdaphi-windows-v1';
/** The place of a window on the screen, kept to open it again */
interface Place {
  id: PanelId;
  x: number;
  y: number;
  w: number;
  h: number;
}
let draw: () => void = () => {},
  // the page is being left: its windows close, their places kept
  leaving = false;

// the places kept: known panels, finite numbers, each panel once
function places(): Place[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(v)) return [];
    return (v as Partial<Place>[]).filter(
      (p, i, a) =>
        PANEL_IDS.includes(p?.id as PanelId) &&
        [p.x, p.y, p.w, p.h].every(n => typeof n === 'number' && Number.isFinite(n)) &&
        a.findIndex(o => o?.id === p.id) === i,
    ) as Place[];
  } catch {
    return [];
  }
}
function keep(list: Place[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // the browser keeps nothing: the windows are not opened again
  }
}
const remember = (id: PanelId, w: Window) =>
  keep([...places().filter(p => p.id !== id), { id, x: w.screenX, y: w.screenY, w: w.innerWidth, h: w.innerHeight }]);
const forget = (id: PanelId) => keep(places().filter(p => p.id !== id));
// a panel on the page: chosen to be shown, and used by the settings
const isShown = (el: HTMLElement) => !el.hidden && !el.classList.contains('off');

// a new window with the styles of the page, at the size of the panel (or at a kept place); null when the browser
// does not open it
function newWindow(el: HTMLElement, at?: Place): Window | null {
  const r = el.getBoundingClientRect(),
    where = at
      ? `left=${at.x},top=${at.y},width=${at.w},height=${at.h}`
      : `width=${Math.round(Math.max(r.width, 360) + 24)},height=${Math.round(Math.max(r.height, 240) + 24)}`,
    // a new window each time (a named one may still be closing)
    w = window.open('', '_blank', `popup,${where}`);
  if (!w) return null;
  const d = w.document;
  d.title = `${el.querySelector('h2')?.textContent?.trim() ?? ''} — LambdaPhi`;
  d.documentElement.lang = document.documentElement.lang;
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach(s => d.head.append(s.cloneNode(true)));
  d.body.className = `${document.body.className} popwin`;
  return w;
}
/** Opens a panel in a new window (at a kept place), or brings its window to the front; false when the browser did not
 *  open it */
function openPanel(id: PanelId, at?: Place): boolean {
  const open = windowOf(id);
  if (open && !open.closed) {
    open.focus();
    return true;
  }
  const el = $(id);
  if (!isShown(el) || !mayLeave(id)) return true;
  const w = newWindow(el, at);
  if (!w) return false;
  setWindow(id, w);
  el.classList.add('popped');
  w.document.body.append(el);
  addDocument(w.document);
  applyI18n(w.document);
  let timer = 0;
  w.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      draw();
      remember(id, w);
    }, 100);
  });
  w.addEventListener('pagehide', () => returnPanel(id));
  remember(id, w);
  markReopen();
  relayout();
  return true;
}
// opens a panel from its button: a message when the browser blocks the window
function openFromButton(id: PanelId) {
  if (!openPanel(id)) toast(T('The browser did not open a new window (pop-up windows are blocked here).'));
}
/** Brings a panel back from its window to its place in the page, and closes the window (its place kept to open it
 *  again when the page itself is being left) */
function returnPanel(id: PanelId) {
  const w = windowOf(id);
  if (!w) return;
  setWindow(id, null);
  if (!leaving) forget(id);
  const el = $(id);
  addDocument(w.document, false);
  el.classList.remove('popped');
  document.adoptNode(el);
  // (put in its place by the layout)
  document.querySelector('main > .views')?.append(el);
  if (!w.closed) w.close();
  markReopen();
  relayout();
}

// T: the names of the buttons of a separate window
const WIN = { out: 'Open in a separate window', back: 'Return to the page' };
// the buttons ⧉ (in the page: a new window) and ↩ (in the window: back to the page) of a panel; the panel back when
// it is hidden in its window
function addButtons(id: PanelId) {
  for (const [cls, sign, title, act] of [
    ['pwin-out', '⧉', WIN.out, () => openFromButton(id)],
    ['pwin-in', '↩', WIN.back, () => returnPanel(id)],
  ] as const) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: `pside ${cls}` });
    b.textContent = sign;
    b.dataset.i18nTitle = title;
    b.addEventListener('click', act);
    $(id).append(b);
  }
  new MutationObserver(() => {
    if (inWindow(id) && !isShown($(id))) returnPanel(id);
  }).observe($(id), { attributes: true, attributeFilter: ['hidden', 'class'] });
}

// the windows open when the page was left, not open now
const pending = () => places().filter(p => !inWindow(p.id));
// the item of the menu shown while there are some
const markReopen = () => ($('reopenWindows').hidden = !pending().length);
// opens them again (a browser may open only one window per click: the rest wait for the next)
function reopen() {
  for (const p of pending().filter(q => isShown($(q.id))))
    if (!openPanel(p.id, p)) {
      toast(T('The browser did not open a new window (pop-up windows are blocked here).'));
      break;
    }
  markReopen();
}

/** Sets up the separate windows (once, at start-up, after the menus of the panels): the buttons of the panels, the
 *  item of the menu View settings, and the windows closed with the page; redraw draws the views again */
export function initPanelWindows(redraw: () => void) {
  draw = redraw;
  for (const id of PANEL_IDS) addButtons(id);
  applyI18n();
  $('reopenWindows').addEventListener('click', reopen);
  markReopen();
  // the buttons ⧉ disabled for the last panel in the views
  relayout(false);
  addEventListener('pagehide', () => {
    leaving = true;
    for (const [id, w] of openWindows()) {
      if (!w.closed) remember(id as PanelId, w);
      w.close();
    }
  });
}
