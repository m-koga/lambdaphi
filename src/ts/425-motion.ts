// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The motion of the example systems, drawn at one time of their response =================
   Each example system that can be pictured has a scene in SCENES: it draws the system in the state x[k] of a response
   (and, pale, in the state of a second response: the model before linearization). The scale is chosen from the whole
   response, so that it does not change while the motion plays. */
import { LANGUAGES } from './015-languages.ts';
import { LANG } from './020-i18n.ts';
import type { ModelKey } from './050-models.ts';
import type { Response } from './070-response.ts';
import { fmt } from './080-scenario.ts';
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

/** The scenes, by the key of the model */
export const SCENES: Partial<Record<ModelKey, Scene>> = { pendulum, msd, dcmotor };

/** Draws the scene of a model at the sample k of a response (sized to the canvas on the page) */
export function drawScene(
  canvas: HTMLCanvasElement,
  model: ModelKey,
  p: Record<string, number>,
  r: Response,
  k: number,
  ghost?: Response,
) {
  const scene = SCENES[model];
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
