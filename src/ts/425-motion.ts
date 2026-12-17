// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The motion of the example systems, drawn at one time of their response =================
   Each example system that can be pictured has a scene in SCENES: it draws the system in the state x[k] of a response
   (and, pale, in the state of a second response: the model before linearization). The scale is chosen from the whole
   response, so that it does not change while the motion plays. */
import { LANGUAGES } from './015-languages.ts';
import { LANG } from './020-i18n.ts';
import { fmt } from './045-format.ts';
import { type ModelKey, MODELS } from './050-models.ts';
import type { Response } from './070-response.ts';
import { COLORS } from './410-plot.ts';

type Ctx = CanvasRenderingContext2D;
interface Scene {
  draw: (g: Ctx, W: number, H: number, p: Record<string, number>, r: Response, k: number, ghost?: Response) => void;
}
const INK = '#1b1d22',
  GHOST = 'rgba(120,124,132,0.55)';

// the values of state i over the responses (to choose the scale)
const values = (rs: (Response | undefined)[], i: number) => rs.flatMap(r => (r ? r.x.map(x => x[i]) : []));

function label(g: Ctx, text: string, x: number, y: number, align: CanvasTextAlign = 'left') {
  g.fillStyle = INK;
  g.font = `12px ${LANGUAGES[LANG].font}`;
  g.textAlign = align;
  g.textBaseline = 'top';
  g.fillText(text, x, y);
}

const pendulum: Scene = {
  draw(g, W, H, p, r, k, ghost) {
    const { l } = p,
      xs = values([r, ghost], 0).filter(Number.isFinite),
      lo = Math.min(0, ...xs) - 1.3 * l,
      hi = Math.max(0, ...xs) + 1.3 * l,
      // room for the pendulum above and below the pivot (it may fall)
      sc = Math.min(W / (hi - lo), (H * 0.86) / (2.5 * l)),
      ground = H * 0.47 + 0.36 * l * sc,
      X = (x: number) => W / 2 + (x - (lo + hi) / 2) * sc,
      cw = 0.7 * l * sc,
      ch = 0.28 * l * sc;
    // the track and its ticks: every metre, or a power of ten of metres for a long track (at most about 20)
    const step = 10 ** Math.max(0, Math.ceil(Math.log10((hi - lo) / 20)));
    g.strokeStyle = '#9a9ea6';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, ground);
    g.lineTo(W, ground);
    for (let m = Math.ceil(lo / step) * step; m <= hi; m += step) {
      g.moveTo(X(m), ground);
      g.lineTo(X(m), ground + 5);
    }
    g.stroke();
    const one = (x: number, th: number, color: string, fill: string) => {
      const cx = X(x),
        top = ground - ch - 0.08 * l * sc,
        bx = cx + l * sc * Math.sin(th),
        by = top - l * sc * Math.cos(th);
      g.lineWidth = 2;
      g.strokeStyle = color;
      g.fillStyle = fill;
      g.fillRect(cx - cw / 2, top, cw, ch);
      g.strokeRect(cx - cw / 2, top, cw, ch);
      for (const d of [-0.3, 0.3]) {
        g.beginPath();
        g.arc(cx + d * cw, ground - 0.04 * l * sc, 0.04 * l * sc, 0, 2 * Math.PI);
        g.stroke();
      }
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx, top);
      g.lineTo(bx, by);
      g.stroke();
      g.beginPath();
      g.arc(bx, by, Math.max(5, 0.09 * l * sc), 0, 2 * Math.PI);
      g.fillStyle = color;
      g.fill();
    };
    const gk = ghost?.x[Math.min(k, ghost.x.length - 1)];
    if (gk) one(gk[0], gk[1], GHOST, 'rgba(255,255,255,0.4)');
    one(r.x[k][0], r.x[k][1], COLORS[0], '#e8eef8');
    label(g, `x = ${fmt(r.x[k][0], 3)} m   θ = ${fmt(r.x[k][1], 3)} rad`, 8, 6);
  },
};

const msd: Scene = {
  draw(g, W, H, _p, r, k) {
    const xs = values([r], 0).filter(Number.isFinite),
      big = Math.max(1e-9, ...xs.map(Math.abs)),
      wall = 30,
      rest = W * 0.55,
      sc = (W * 0.3) / big,
      bw = Math.min(90, W * 0.14),
      cy = H * 0.52,
      x = rest + r.x[k][0] * sc;
    g.strokeStyle = INK;
    g.lineWidth = 2;
    // the wall and the floor
    g.beginPath();
    g.moveTo(wall, cy - 50);
    g.lineTo(wall, cy + 50);
    g.moveTo(wall, cy + 46);
    g.lineTo(W - 10, cy + 46);
    g.stroke();
    // the spring above and the damper below the centre line
    const sy = cy - 16,
      dy = cy + 16,
      turns = 9,
      end = x - bw / 2;
    g.beginPath();
    g.moveTo(wall, sy);
    for (let i = 1; i < 2 * turns; i++) g.lineTo(wall + ((end - wall) * i) / (2 * turns), sy + (i % 2 ? -8 : 8));
    g.lineTo(end, sy);
    g.stroke();
    const mid = wall + (end - wall) * 0.45;
    g.beginPath();
    g.moveTo(wall, dy);
    g.lineTo(mid, dy);
    g.moveTo(mid - 14, dy - 9);
    g.lineTo(mid + 14, dy - 9);
    g.lineTo(mid + 14, dy + 9);
    g.lineTo(mid - 14, dy + 9);
    g.moveTo(mid + 6, dy - 7);
    g.lineTo(mid + 6, dy + 7);
    g.moveTo(mid + 6, dy);
    g.lineTo(end, dy);
    g.stroke();
    g.fillStyle = '#e8eef8';
    g.strokeStyle = COLORS[0];
    g.fillRect(x - bw / 2, cy - 40, bw, 80);
    g.strokeRect(x - bw / 2, cy - 40, bw, 80);
    // the position of rest
    g.strokeStyle = '#9a9ea6';
    g.setLineDash([4, 4]);
    g.beginPath();
    g.moveTo(rest, cy - 58);
    g.lineTo(rest, cy + 58);
    g.stroke();
    g.setLineDash([]);
    label(g, `x = ${fmt(r.x[k][0], 3)} m`, 8, 6);
  },
};

const dcmotor: Scene = {
  draw(g, W, H, _p, r, k) {
    // the angle: the integral of the angular velocity (trapezoidal rule)
    let phi = 0;
    for (let i = 1; i <= k; i++) phi += ((r.x[i][0] + r.x[i - 1][0]) / 2) * (r.t[i] - r.t[i - 1]);
    const cx = W / 2,
      cy = H / 2 + 6,
      R = Math.min(W, H) * 0.32;
    g.lineWidth = 2;
    g.strokeStyle = INK;
    g.fillStyle = '#e8eef8';
    g.beginPath();
    g.arc(cx, cy, R, 0, 2 * Math.PI);
    g.fill();
    g.stroke();
    // a spoke that turns counterclockwise for a positive angle
    g.strokeStyle = COLORS[0];
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + R * Math.cos(phi), cy - R * Math.sin(phi));
    g.stroke();
    g.fillStyle = INK;
    g.beginPath();
    g.arc(cx, cy, 4, 0, 2 * Math.PI);
    g.fill();
    label(g, `ω = ${fmt(r.x[k][0], 3)} rad/s   i = ${fmt(r.x[k][1], 3)} A   φ = ${fmt(phi, 3)} rad`, 8, 6);
  },
};

// the four-tank system: tanks 3 and 4 above tanks 1 and 2, the levels (operating point + deviation) to a common
// scale, the pipes of the two pumps (pump 1 feeds tanks 1 and 4, pump 2 feeds tanks 2 and 3)
const fourtank: Scene = {
  draw(g, W, H, p, r, k, ghost) {
    const h0 = MODELS.fourtank.operating(p),
      level = (x: number[], i: number) => Math.max(0, h0[i] + x[i]),
      top = Math.max(
        ...h0.map(h => h * 1.3),
        ...[r, ghost].flatMap(q => (q ? q.x.flatMap(x => x.map((_, i) => level(x, i))) : [])).filter(Number.isFinite),
      ),
      tw = Math.min(W * 0.16, 90),
      th = (H - 46) / 2 - 10,
      cols = [W * 0.32, W * 0.62],
      // tank i: its column and row (0: upper, 1: lower)
      place = [
        [0, 1],
        [1, 1],
        [0, 0],
        [1, 0],
      ],
      box = (i: number) => {
        const [c, row] = place[i];
        return { x: cols[c] - tw / 2, y: 22 + row * (th + 16), w: tw, h: th };
      };
    for (let i = 0; i < 4; i++) {
      const b = box(i),
        fill = (x: number[], color: string) => {
          const hh = (Math.min(level(x, i), top) / top) * b.h;
          g.fillStyle = color;
          g.fillRect(b.x + 2, b.y + b.h - hh, b.w - 4, hh);
        };
      fill(r.x[k], 'rgba(31,95,191,0.35)');
      if (ghost?.x[k]) {
        const hh = (Math.min(level(ghost.x[k], i), top) / top) * b.h;
        g.strokeStyle = 'rgba(120,124,132,0.9)';
        g.setLineDash([3, 3]);
        g.beginPath();
        g.moveTo(b.x, b.y + b.h - hh);
        g.lineTo(b.x + b.w, b.y + b.h - hh);
        g.stroke();
        g.setLineDash([]);
      }
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.strokeRect(b.x, b.y, b.w, b.h);
      // the outlet: an upper tank flows into the tank below it
      g.beginPath();
      g.moveTo(b.x + b.w / 2, b.y + b.h);
      g.lineTo(b.x + b.w / 2, b.y + b.h + 8);
      g.stroke();
      label(g, `h${i + 1} = ${fmt(h0[i] + r.x[k][i], 3)} cm`, b.x + b.w + 6, b.y + b.h - 14);
    }
    // the pumps and their pipes
    const pump = (j: number, color: string) => {
      const own = box(j),
        other = box(j === 0 ? 3 : 2),
        px = j === 0 ? cols[0] - tw : cols[1] + tw,
        py = H - 14;
      g.strokeStyle = color;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px, own.y + 6);
      g.lineTo(own.x + (j === 0 ? 8 : own.w - 8), own.y + 6);
      // the pipes of the two pumps to the upper tanks at different heights, so that they do not overlap
      const yo = other.y - (j === 0 ? 12 : 5);
      g.moveTo(px, yo);
      g.lineTo(other.x + other.w / 2 + (j === 0 ? -6 : 6), yo);
      g.lineTo(other.x + other.w / 2 + (j === 0 ? -6 : 6), other.y + 4);
      g.moveTo(px, own.y + 6);
      g.lineTo(px, yo);
      g.stroke();
      g.fillStyle = color;
      g.beginPath();
      g.arc(px, py, 6, 0, 2 * Math.PI);
      g.fill();
      label(g, `v${j + 1} = ${fmt(p.v0 + r.u[k][j], 3)} V`, j === 0 ? 8 : W - 8, py - 14, j === 0 ? 'left' : 'right');
    };
    pump(0, COLORS[0]);
    pump(1, COLORS[1]);
  },
};

/** The scenes, by the key of the model */
// one scene for each example system: a new model of MODELS needs its scene (the type checker asks for it)
const SCENES: Record<keyof typeof MODELS, Scene> = { pendulum, msd, dcmotor, fourtank };
const sceneOf = (model: ModelKey): Scene | undefined => (SCENES as Partial<Record<ModelKey, Scene>>)[model];
/** Whether a system can be pictured: an example system (not matrices or a transfer function) */
export const hasScene = (model: ModelKey) => !!sceneOf(model);

/** Draws the scene of a model at the sample k of a response (sized to the canvas on the page) */
export function drawScene(
  canvas: HTMLCanvasElement,
  model: ModelKey,
  p: Record<string, number>,
  r: Response,
  k: number,
  ghost?: Response,
) {
  // (none for a system given as matrices or a transfer function)
  const scene = sceneOf(model);
  if (!scene) return;
  const dpr = window.devicePixelRatio || 1,
    W = canvas.clientWidth || 600,
    H = canvas.clientHeight || 220;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const g = canvas.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  scene.draw(g, W, H, p, r, Math.min(k, r.x.length - 1), ghost);
}
