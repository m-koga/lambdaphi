// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Moving the panels and changing their sizes (the layout on the page) =================
   As SigmaOmega: the handle ⠿ at the top left of a panel moves it (drag it to another row, beside another panel, or
   between two rows for a row of its own; or the arrow keys), the border between two panels side by side shares their
   widths, the bottom edge of a panel sets the height of its drawing (or of its body), and the right edge of the settings their width
   (drag, the arrow keys; a double-click goes back to the first size; Esc stops a drag). Above the settings, as in
   SigmaOmega, ≪ folds them into a narrow button (≫ shows them again) and ⇔ widens them. The layout (115-layout.ts) is
   kept in the browser, and "Reset the layout" brings back the first one. The handles themselves: 488-panel-handles.ts;
   the menus that choose the panels shown: 492-panel-menus.ts. */
import {
  defaultLayout,
  type Layout,
  layoutOf,
  movePanel,
  type Preset,
  presetLayout,
  resetBorder,
  resizeBorder,
  setHeight,
  setFolded,
  setSide,
  stepPanel,
  wideSide,
  weightOf,
} from './115-layout.ts';
import { minWidth, PANEL_IDS, type PanelId } from './057-panels.ts';
import { S } from './060-state.ts';
import { $ } from './400-dom.ts';
import { initCards } from './424-settings-cards.ts';
import { dragFrom, handleEl, onArrows, smallest } from './488-panel-handles.ts';
import { initPhoneBar, settingsOnPhone } from './489-phone-bar.ts';

// v2: the block diagram at the top of the first layout (1.1.17)
const KEY = 'lambdaphi-layout-v2';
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
    el.style.setProperty('--minw', `${minWidth(id)}px`);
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

// a drag of a handle that changes the layout: Esc (or a lost pointer) puts back the layout of its start
function dragLayout(handle: HTMLElement, start: Parameters<typeof dragFrom>[1]) {
  dragFrom(handle, e => {
    const before = layout,
      d = start(e);
    return {
      ...d,
      cancel() {
        layout = before;
        apply();
        hideMark();
      },
    };
  });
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
  dragLayout(grip, () => {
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
  dragLayout(edge, () => {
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
  dragLayout(border, () => {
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
// the settings panel shown when it is folded (a section of the settings chosen or a part of the block diagram clicked)
function showSide() {
  commit(setFolded(layout, false));
  settingsOnPhone();
}

function addSide() {
  const edge = handleEl('sgrip', 'side'),
    settings = $('settings'),
    width = () => settings.getBoundingClientRect().width,
    room = () => mainEl().getBoundingClientRect().width - VIEWS_MIN - 58;
  settings.append(edge);
  dragLayout(edge, () => {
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

/** Sets up the layout of the page (once, at start-up, before the first drawing): the saved layout, the handles of the
 *  panels and of the settings (with its sections), the button "Reset the layout" and the presets of the menu View
 *  settings, and the bar of a smartphone (489-phone-bar.ts); redraw draws the views again after a change */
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
  // the sections of the settings, the folded panel shown when one is chosen
  initCards(showSide);
  apply();
  watchRows();
  $('resetLayout').addEventListener('click', () => commit(defaultLayout(), true));
  // the presets of the menu View settings: the panels shown one a row, two side by side, or all side by side
  for (const b of document.querySelectorAll<HTMLElement>('#viewMenuList [data-preset]'))
    b.addEventListener('click', () => commit(presetLayout(layout, b.dataset.preset as Preset, S.panels), true));
  initPhoneBar(draw, () => commit(setFolded(layout, false)));
}
