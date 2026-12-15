// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Moving the panels and changing their sizes (the layout on the page) =================
   As SigmaOmega: the handle ⠿ at the top left of a panel moves it (drag it to another row, beside another panel, or
   between two rows for a row of its own; or the arrow keys), the border between two panels side by side shares their
   widths, the bottom edge of a panel sets the height of its drawing (or of its body), and the right edge of the settings their width
   (drag, the arrow keys; a double-click goes back to the first size; Esc stops a drag). Above the settings, as in
   SigmaOmega, ≪ folds them into a narrow button (≫ shows them again) and ⇔ widens them. The layout (115-layout.ts) is
   kept in the browser, and "Reset the layout" brings back the first one. The menu Plots to show chooses the panels
   shown, a setting (S.panels: kept in links and files; shown by 426-shown-panels.ts). */
import {
  defaultLayout,
  type Layout,
  layoutOf,
  movePanel,
  resetBorder,
  resizeBorder,
  setHeight,
  setFolded,
  setSide,
  stepPanel,
  wideSide,
  weightOf,
} from './115-layout.ts';
import {
  ANALYSIS_NAMES,
  ANALYSIS_PANELS,
  PANEL_IDS,
  PANEL_MIN_WIDTH,
  PANEL_NAMES,
  type PanelId,
} from './057-panels.ts';
import { S } from './060-state.ts';
import { setPanel } from './110-settings-changes.ts';
import { $, applyI18n } from './400-dom.ts';
import { dropdown } from './405-menu.ts';

// v2: the block diagram at the top of the first layout (1.1.17)
const KEY = 'lambdaphi-layout-v2';
// T: the names of the handles (the title and the label of each)
const HANDLES = {
  move: 'Move the panel (drag, or the arrow keys)',
  height: 'Height of the drawing (drag, or the arrow keys; double-click: back)',
  width: 'Widths of the panels side by side (drag, or the arrow keys; double-click: back)',
  side: 'Width of the settings (drag, or the arrow keys; double-click: back)',
};
/** The room the views keep beside the settings (px) */
const VIEWS_MIN = 420;
let layout: Layout = defaultLayout(),
  redraw: () => void = () => {};

function load(): Layout {
  try {
    return layoutOf(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return defaultLayout();
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(layout));
  } catch {
    // the browser keeps nothing: the layout lasts until the page is closed
  }
}
const panelEl = (id: PanelId) => $(id),
  viewsEl = () => document.querySelector<HTMLElement>('main > .views')!,
  mainEl = () => document.querySelector<HTMLElement>('main')!,
  // what a panel's bottom edge sets the height of: its drawing (a plot, the motion, the block diagram) or, in a panel
  // of text and tables, its body (scrolled when shorter than its content)
  drawingOf = (id: PanelId) => panelEl(id).querySelector<HTMLElement>('canvas.plot, canvas.scene, .diagram, .pbody'),
  // a panel on the page: shown in the menu Plots to show, and used by the settings
  isShown = (el: HTMLElement) => !el.hidden && !el.classList.contains('off');

// the sizes of the layout written into the page: the share of each panel in its row, the height of its drawing, the
// width of the settings
function applySizes() {
  for (const id of PANEL_IDS) {
    const el = panelEl(id),
      h = layout.heights[id];
    // a basis in proportion to the share makes the widths those shares of the row, paddings included (as the
    // columns of a grid), whether the row grows or shrinks
    el.style.flex = `${weightOf(layout, id)} 1 ${300 * weightOf(layout, id)}px`;
    // its smallest width (or its content's, if wider: 020-layout.css)
    el.style.setProperty('--minw', `${PANEL_MIN_WIDTH[id]}px`);
    if (h) el.style.setProperty('--ph', `${h}px`);
    else el.style.removeProperty('--ph');
    el.classList.toggle('sized', !!h);
  }
  if (layout.side) mainEl().style.setProperty('--side', `${layout.side}px`);
  else mainEl().style.removeProperty('--side');
  mainEl().classList.toggle('side-folded', layout.folded);
  $('sideWide').setAttribute('aria-pressed', String(!!layout.side && layout.side >= wideNow() - 1));
  fitRows();
}
// the panels of a row side by side when their smallest widths fit in the width of the views, else one above the other
// (the class stack); true when a row changed
function fitRows() {
  const width = viewsEl().clientWidth;
  let changed = false;
  for (const row of [...viewsEl().children] as HTMLElement[]) {
    const was = row.classList.contains('stack');
    row.classList.remove('stack');
    const shown = ([...row.children] as HTMLElement[]).filter(isShown),
      need = shown.reduce((s, el) => s + smallest(el), 0) + 14 * (shown.length - 1);
    row.classList.toggle('stack', shown.length > 1 && need > width);
    changed ||= was !== row.classList.contains('stack');
  }
  return changed;
}
// the rows fitted again when the panels shown change (a panel the settings use or not) or the window changes; the
// views drawn again at their new sizes
function watchRows() {
  new MutationObserver(records => {
    if (records.some(r => (r.target as HTMLElement).tagName === 'SECTION') && fitRows()) redraw();
  }).observe(viewsEl(), { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  addEventListener('resize', () => fitRows());
}
// the width of the widened settings at the size of the window now
const wideNow = () => wideSide(window.innerWidth, VIEWS_MIN);
// the layout written into the page: the rows, each a flex box of its panels
function apply() {
  viewsEl().replaceChildren(
    ...layout.rows.map(r => {
      const row = document.createElement('div');
      row.className = 'prow';
      row.append(...r.map(panelEl));
      return row;
    }),
  );
  applySizes();
}
// a new layout: written into the page, kept, and the views drawn again at their new sizes
function commit(l: Layout, moved = false) {
  if (l === layout && !moved) return;
  layout = l;
  if (moved) apply();
  else applySizes();
  save();
  redraw();
}

/* A drag of a handle: move(dx, dy) as the pointer moves, end() when it is let go; Esc (or a lost pointer) puts back
   the layout of the start */
function dragFrom(
  handle: HTMLElement,
  start: (e: PointerEvent) => { move(dx: number, dy: number, e: PointerEvent): void; end(): void },
) {
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    const before = layout,
      x0 = e.clientX,
      y0 = e.clientY,
      d = start(e);
    handle.setPointerCapture(e.pointerId);
    handle.classList.add('dragging');
    const onMove = (ev: PointerEvent) => d.move(ev.clientX - x0, ev.clientY - y0, ev),
      stop = (keep: boolean) => {
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('lostpointercapture', lost);
        removeEventListener('keydown', esc, true);
        handle.classList.remove('dragging');
        if (keep) d.end();
        else {
          layout = before;
          apply();
          hideMark();
        }
      },
      up = () => stop(true),
      lost = () => stop(false),
      esc = (ev: KeyboardEvent) => {
        if (ev.key !== 'Escape') return;
        ev.preventDefault();
        handle.removeEventListener('lostpointercapture', lost);
        if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
        stop(false);
      };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('lostpointercapture', lost);
    addEventListener('keydown', esc, true);
  });
}
// the arrow keys on a handle: a step (dir), then the handle keeps the focus
function onArrows(handle: HTMLElement, step: (dir: 'left' | 'right' | 'up' | 'down') => void) {
  handle.addEventListener('keydown', e => {
    const dir = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const)[
      e.key as 'ArrowLeft'
    ];
    if (!dir) return;
    e.preventDefault();
    step(dir);
    handle.focus();
  });
}
function handleEl(cls: string, name: keyof typeof HANDLES, tag: 'button' | 'div' = 'div') {
  const el = document.createElement(tag);
  el.className = cls;
  el.dataset.i18nTitle = HANDLES[name];
  if (tag === 'button') {
    el.setAttribute('type', 'button');
    el.textContent = '⠿';
  } else {
    el.tabIndex = 0;
    el.setAttribute('role', 'separator');
  }
  return el;
}

// where a panel dragged to (x, y) goes: into a row before a panel (or at its end), or into a new row between two
function dropAt(x: number, y: number): { row: number; at?: number; newRow?: boolean } {
  const rows = [...viewsEl().children] as HTMLElement[];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i].getBoundingClientRect();
    if (r.height === 0) continue;
    if (y < r.top) return { row: i, newRow: true };
    if (y > r.bottom) continue;
    const edge = Math.min(24, r.height / 4);
    if (y < r.top + edge) return { row: i, newRow: true };
    if (y > r.bottom - edge) return { row: i + 1, newRow: true };
    const shown = ([...rows[i].children] as HTMLElement[]).filter(isShown),
      before = shown.find(c => x < c.getBoundingClientRect().left + c.getBoundingClientRect().width / 2);
    return { row: i, at: before ? layout.rows[i].indexOf(before.id as PanelId) : layout.rows[i].length };
  }
  return { row: rows.length, newRow: true };
}
// the mark of the place a panel would go: a line between rows, or before a panel in a row
let mark: HTMLElement | null = null;
function showMark(to: ReturnType<typeof dropAt>) {
  mark ??= Object.assign(document.createElement('div'), { className: 'dropmark' });
  if (!mark.isConnected) document.body.append(mark);
  const rows = [...viewsEl().children] as HTMLElement[],
    v = viewsEl().getBoundingClientRect();
  let box: { left: number; top: number; width: number; height: number };
  if (to.newRow) {
    const shown = rows.filter(r => r.getBoundingClientRect().height > 0),
      next = rows[to.row],
      y =
        next && next.getBoundingClientRect().height > 0
          ? next.getBoundingClientRect().top - 7
          : (shown.at(-1)?.getBoundingClientRect().bottom ?? v.top) + 7;
    box = { left: v.left, top: y - 2, width: v.width, height: 4 };
  } else {
    const row = rows[to.row].getBoundingClientRect(),
      id = layout.rows[to.row][to.at!],
      at = id && isShown(panelEl(id)) ? panelEl(id).getBoundingClientRect().left - 7 : row.right + 7;
    box = { left: at - 2, top: row.top, width: 4, height: row.height };
  }
  Object.assign(mark.style, {
    left: `${box.left + scrollX}px`,
    top: `${box.top + scrollY}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
  });
}
const hideMark = () => mark?.remove();

// the handle ⠿ of a panel: dragged to its new place, or moved a step with the arrow keys
function addMover(id: PanelId) {
  const grip = handleEl('grip', 'move', 'button');
  // last in the panel (placed at its top left by the style), so that its title stays its first child
  panelEl(id).append(grip);
  dragFrom(grip, () => {
    let to: ReturnType<typeof dropAt> | null = null;
    panelEl(id).classList.add('moving');
    return {
      move(_dx, _dy, e) {
        // near the top or bottom of the window: the page scrolled, to reach the panels above or below
        if (e.clientY < 40) scrollBy(0, -24);
        else if (e.clientY > innerHeight - 40) scrollBy(0, 24);
        to = dropAt(e.clientX, e.clientY);
        showMark(to);
      },
      end() {
        hideMark();
        panelEl(id).classList.remove('moving');
        if (to) commit(movePanel(layout, id, to), true);
      },
    };
  });
  grip.addEventListener('lostpointercapture', () => panelEl(id).classList.remove('moving'));
  onArrows(grip, dir => commit(stepPanel(layout, id, dir), true));
}
// the bottom edge of a panel: the height of its drawing (or of its body)
function addHeight(id: PanelId) {
  const edge = handleEl('hgrip', 'height');
  panelEl(id).append(edge);
  const set = (h: number | null) => commit(setHeight(layout, id, h));
  dragFrom(edge, () => {
    const h0 = drawingOf(id)!.getBoundingClientRect().height;
    return {
      move(_dx, dy) {
        layout = setHeight(layout, id, h0 + dy);
        applySizes();
      },
      end: () => {
        save();
        redraw();
      },
    };
  });
  edge.addEventListener('dblclick', () => set(null));
  onArrows(edge, dir => {
    if (dir === 'up' || dir === 'down') set(drawingOf(id)!.getBoundingClientRect().height + (dir === 'up' ? -10 : 10));
  });
}
// the smallest width of a panel on the page: its own, or its content's if wider (measured at that width)
function smallest(el: HTMLElement) {
  const { flex, width } = el.style;
  el.style.flex = 'none';
  el.style.width = 'min-content';
  const w = el.getBoundingClientRect().width;
  el.style.flex = flex;
  el.style.width = width;
  return w;
}
// the next panel shown in the row of a panel
const nextShown = (el: HTMLElement) => {
  let n = el.nextElementSibling as HTMLElement | null;
  while (n && !isShown(n)) n = n.nextElementSibling as HTMLElement | null;
  return n;
};
// the border at the right of a panel (shown when another panel is beside it): the shares of the two panels
function addBorder(id: PanelId) {
  const border = handleEl('wgrip', 'width');
  panelEl(id).append(border);
  // the next panel shown beside it, and the share of this one when the border is moved by dx
  const share = (dx: number) => {
    const b = nextShown(panelEl(id));
    if (!b) return null;
    const wa = panelEl(id).getBoundingClientRect().width,
      wb = b.getBoundingClientRect().width;
    return {
      b: b.id as PanelId,
      f: (wa + dx) / (wa + wb),
      lo: smallest(panelEl(id)) / (wa + wb),
      hi: 1 - smallest(b) / (wa + wb),
      wa,
      wb,
    };
  };
  dragFrom(border, () => {
    const start = layout,
      s0 = share(0);
    return {
      move(dx) {
        if (!s0) return;
        layout = resizeBorder(start, id, s0.b, (s0.wa + dx) / (s0.wa + s0.wb), s0.lo, s0.hi);
        applySizes();
      },
      end: () => {
        save();
        redraw();
      },
    };
  });
  border.addEventListener('dblclick', () => {
    const b = nextShown(panelEl(id));
    if (b) commit(resetBorder(layout, id, b.id as PanelId));
  });
  onArrows(border, dir => {
    const s = share(dir === 'left' ? -20 : dir === 'right' ? 20 : 0);
    if (s && (dir === 'left' || dir === 'right')) commit(resizeBorder(layout, id, s.b, s.f, s.lo, s.hi));
  });
}
// the right edge of the settings: their width, leaving room for the views
// the bar above the settings: ≪ folds them, ⇔ widens them (or back to the first width); ≫ of the folded panel unfolds
function addSideTools() {
  $('sideHide').addEventListener('click', () => commit(setFolded(layout, true)));
  $('sideOpen').addEventListener('click', () => commit(setFolded(layout, false)));
  $('sideWide').addEventListener('click', () => {
    const w = wideNow();
    commit(setSide(layout, layout.side && layout.side >= w - 1 ? 0 : w));
  });
}
/** Shows the settings panel when it is folded (a section of the settings chosen or a part of the block diagram
 *  clicked) */
export function showSide() {
  commit(setFolded(layout, false));
}

function addSide() {
  const edge = handleEl('sgrip', 'side'),
    settings = $('settings'),
    width = () => settings.getBoundingClientRect().width,
    room = () => mainEl().getBoundingClientRect().width - VIEWS_MIN - 58;
  settings.append(edge);
  dragFrom(edge, () => {
    const w0 = width();
    return {
      move(dx) {
        layout = setSide(layout, w0 + dx, room());
        applySizes();
      },
      end: () => {
        save();
        redraw();
      },
    };
  });
  edge.addEventListener('dblclick', () => commit(setSide(layout, 0)));
  onArrows(edge, dir => {
    if (dir === 'left' || dir === 'right') commit(setSide(layout, width() + (dir === 'left' ? -10 : 10), room()));
  });
}

// a menu of panels to show (Plots to show, Analysis and design): an item checked for each panel shown; the list stays
// open while several are chosen
function panelMenu(menu: 'plotMenu' | 'analysisMenu', ids: PanelId[], names: Partial<Record<PanelId, string>>) {
  const list = $(`${menu}List`),
    items = () => [...list.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')],
    check = () =>
      items().forEach(b => b.setAttribute('aria-checked', String(S.panels.includes(b.dataset.panel as PanelId))));
  for (const id of ids) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitemcheckbox');
    b.dataset.panel = id;
    b.dataset.i18n = '';
    b.textContent = names[id] ?? id;
    b.addEventListener('click', () => {
      setPanel(id, !S.panels.includes(id));
      check();
      redraw();
    });
    list.append(b);
  }
  applyI18n(list);
  dropdown(menu, `${menu}Btn`, `${menu}List`, items, undefined, true);
  $(`${menu}Btn`).addEventListener('click', check);
  check();
}

/** Sets up the layout of the page (once, at start-up, before the first drawing): the saved layout, the handles of the
 *  panels and of the settings, and the button "Reset the layout"; redraw draws the views again after a change */
export function initLayout(draw: () => void) {
  redraw = draw;
  layout = load();
  for (const id of PANEL_IDS) {
    addMover(id);
    addHeight(id);
    addBorder(id);
  }
  addSide();
  addSideTools();
  apply();
  watchRows();
  panelMenu(
    'plotMenu',
    PANEL_IDS.filter(id => !ANALYSIS_PANELS.includes(id)),
    PANEL_NAMES,
  );
  panelMenu('analysisMenu', ANALYSIS_PANELS, ANALYSIS_NAMES);
  dropdown('viewMenu', 'viewMenuBtn', 'viewMenuList', () => [
    ...$('viewMenuList').querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ]);
  $('resetLayout').addEventListener('click', () => commit(defaultLayout(), true));
}
