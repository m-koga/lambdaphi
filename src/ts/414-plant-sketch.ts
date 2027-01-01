// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The sketch of the plant in the card Plant =================
   Each physical model (MODELS of 050-models.ts) has a schematic drawing in SVG shown under the choice of the model:
   the machine or the process with the symbols of its parameters, its inputs (red) and its outputs (blue), as in
   GammaDelta. A new model is an entry of SKETCHES (tests/plant-sketch.test.ts checks that every model has one). The
   systems written by the user (matrices, a transfer function) have none. The words are English keys of the dictionary
   (T). */
import { T } from './020-i18n.ts';

// a symbol with a subscript written after an underscore, as SVG text: γ_1 → γ with a subscript 1
function sym(s: string): string {
  const [base, sub] = s.split('_');
  return sub ? `${base}<tspan class="sub" dy="3">${sub}</tspan><tspan dy="-3"> </tspan>` : base;
}
// a text at (x, y): a label (class) and its anchor
const text = (x: number, y: number, t: string, cls = '', anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${t}</text>`;
// an arrow from (x1, y1) to (x2, y2)
const arrow = (x1: number, y1: number, x2: number, y2: number, cls = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ar ${cls}" marker-end="url(#psArrow)"/>`;
// a coil spring from x1 to x2 at height y
function spring(x1: number, x2: number, y: number, turns = 6): string {
  const d = (x2 - x1) / (turns * 2 + 2);
  let p = `M${x1},${y} l${d},0`;
  for (let i = 0; i < turns * 2; i++) p += ` l${d},${i % 2 ? 7 : -7}`;
  return `<path d="${p} L${x2},${y}" class="ln"/>`;
}
// a dashpot (damper) from x1 to x2 at height y
const damper = (x1: number, x2: number, y: number) => {
  const m = (x1 + x2) / 2;
  return `<path d="M${x1},${y} H${m - 6} M${m - 12},${y - 7} H${m + 4} V${y + 7} H${m - 12} M${m - 2},${y - 5} V${y + 5} M${m - 2},${y} H${x2}" class="ln"/>`;
};
// a resistor (zigzag) from x1 to x2 at height y
function resistor(x1: number, x2: number, y: number): string {
  const d = (x2 - x1) / 8;
  let p = `M${x1},${y} l${d},0`;
  for (let i = 0; i < 6; i++) p += ` l${d},${i % 2 ? 6 : -6}`;
  return `<path d="${p} L${x2},${y}" class="ln"/>`;
}
// an inductor (four loops) from x1 to x2 at height y
function inductor(x1: number, x2: number, y: number): string {
  const r = (x2 - x1) / 8;
  let p = `M${x1},${y}`;
  for (let i = 0; i < 4; i++) p += ` a${r},${r} 0 0 1 ${2 * r},0`;
  return `<path d="${p}" class="ln"/>`;
}
// a block with a text
const block = (x: number, y: number, w: number, h: number, t: string, cls = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" class="blk ${cls}"/>` + text(x + w / 2, y + h / 2 + 4, t);

// T: voltage
// T: force
// T: position
// T: angle
// T: Cart
// T: Pump 1
// T: Pump 2
// T: level
// the DC motor: the circuit of the armature (the voltage v, R, L, the current i) and the shaft of inertia J with the
// friction b; the output is the angular velocity ω
function dcMotor(): string {
  return (
    // the source v on the left, the wires, R and L on the top
    `<circle cx="24" cy="58" r="12" class="ln in"/>` +
    text(24, 62, 'v', 'in') +
    text(4, 106, `v: ${T('voltage')}`, 'small in', 'start') +
    `<path d="M24,46 V22 H40 M132,22 H150 V46 M24,70 V94 H150 V70" class="ln"/>` +
    resistor(40, 82, 22) +
    text(61, 12, sym('R')) +
    inductor(86, 132, 22) +
    text(109, 12, sym('L')) +
    arrow(150, 86, 150, 74, 'cur') +
    text(140, 84, 'i', 'small', 'end') +
    // the motor (constant K) and its shaft to the inertia J with the friction b
    `<circle cx="150" cy="58" r="12" class="blk b1"/>` +
    text(150, 62, 'M') +
    text(150, 108, sym('K'), 'small') +
    `<path d="M162,58 H214" class="ln shaft"/>` +
    `<rect x="214" y="30" width="16" height="56" rx="3" class="blk b2"/>` +
    text(222, 102, sym('J')) +
    `<path d="M282,52 V98" class="wall"/>` +
    damper(230, 282, 76) +
    text(256, 96, sym('b'), 'small') +
    // the output: the angular velocity
    `<path d="M210,22 a14,9 0 0 1 24,0" class="ar out" marker-end="url(#psArrow)"/>` +
    text(240, 20, `ω = y`, 'out', 'start')
  );
}
// the mass-spring-damper: the force f on the mass m, its position x
function massSpringDamper(): string {
  return (
    `<path d="M14,15 V95" class="wall"/>` +
    spring(14, 92, 38, 5) +
    text(53, 28, sym('k')) +
    damper(14, 92, 74) +
    text(53, 96, sym('c')) +
    block(92, 22, 64, 66, sym('m'), 'b2') +
    arrow(156, 55, 200, 55, 'in') +
    text(162, 44, `f (${T('force')})`, 'in', 'start') +
    `<path d="M124,102 H200" class="ar out" marker-end="url(#psArrow)"/>` +
    text(206, 106, `x (${T('position')}) = y`, 'out', 'start')
  );
}
// the cart inverted pendulum: the cart M pushed by the force f, the pendulum of mass m and length l at the angle θ from
// the upright position; the outputs are the position x and the angle θ
function pendulum(): string {
  // the pendulum leans by 20° to the right of the upright position
  const px = 150,
    py = 66,
    tip = [px + 50 * Math.sin(Math.PI / 9), py - 50 * Math.cos(Math.PI / 9)];
  return (
    `<path d="M20,94 H300" class="ln ground"/>` +
    `<path d="M20,94 l-6,6 M40,94 l-6,6 M60,94 l-6,6 M240,94 l-6,6 M260,94 l-6,6 M280,94 l-6,6 M300,94 l-6,6" class="ln thin"/>` +
    block(112, 62, 76, 22, `${T('Cart')} ${sym('M')}`, 'b1') +
    `<circle cx="128" cy="88" r="6" class="ln"/><circle cx="172" cy="88" r="6" class="ln"/>` +
    // the pendulum and the upright position (dashed)
    `<path d="M${px},${py} V8" class="ln dash"/>` +
    `<path d="M${px},${py} L${tip[0].toFixed(1)},${tip[1].toFixed(1)}" class="ln rod"/>` +
    `<circle cx="${tip[0].toFixed(1)}" cy="${tip[1].toFixed(1)}" r="7" class="blk b2"/>` +
    text(tip[0] + 12, tip[1] + 2, sym('m'), '', 'start') +
    text(px + 18, py - 14, sym('l'), 'small', 'start') +
    `<path d="M${px},${py - 28} A28,28 0 0 1 ${(px + 28 * Math.sin(Math.PI / 9)).toFixed(1)},${(py - 28 * Math.cos(Math.PI / 9)).toFixed(1)}" class="ar out" marker-end="url(#psArrow)"/>` +
    text(px - 5, py - 24, 'θ', 'out', 'end') +
    // the force on the cart, the position of the cart, the gravity
    arrow(62, 73, 110, 73, 'in') +
    text(58, 66, `f (${T('force')})`, 'in', 'end') +
    `<path d="M150,108 H206" class="ar out" marker-end="url(#psArrow)"/>` +
    `<path d="M150,102 V112" class="ln thin"/>` +
    text(212, 112, `x (${T('position')})`, 'out small', 'start') +
    text(4, 16, `y = (x, θ)`, 'out', 'start') +
    text(4, 30, `θ: ${T('angle')}`, 'out small', 'start') +
    arrow(270, 20, 270, 46) +
    text(276, 38, sym('g'), 'small', 'start')
  );
}
// the four-tank system: the pumps (constant k) share their flows by γ_1, γ_2 between the lower tanks 1, 2 and the upper
// tanks 3, 4, which drain into them; the outputs are the levels of the lower tanks
function fourTank(): string {
  const tank = (x: number, y: number, n: number, lvl: number) =>
    `<rect x="${x}" y="${y}" width="34" height="30" class="blk"/>` +
    `<rect x="${x + 1}" y="${y + 30 - lvl}" width="32" height="${lvl - 1}" class="water"/>` +
    text(x + 17, y + 20, String(n), 'small');
  return (
    tank(100, 12, 3, 16) +
    tank(186, 12, 4, 12) +
    tank(100, 68, 1, 20) +
    tank(186, 68, 2, 18) +
    // the outlets: 3 into 1, 4 into 2
    `<path d="M117,42 V66 M203,42 V66" class="ln dash"/>` +
    // pump 1: γ_1 to tank 1, 1 − γ_1 to tank 4; pump 2: γ_2 to tank 2, 1 − γ_2 to tank 3
    block(8, 70, 50, 22, T('Pump 1'), 'b1') +
    block(262, 70, 50, 22, T('Pump 2'), 'b1') +
    `<path d="M58,80 H90 V64 M90,64 H107" class="ln in"/>` +
    `<path d="M58,80 H72 V6 H210 V10" class="ln in"/>` +
    `<path d="M262,80 H240 V64 M240,64 H210" class="ln in2"/>` +
    `<path d="M262,80 H250 V2 H120 V10" class="ln in2"/>` +
    text(33, 64, `${sym('v_1')} (${sym('γ_1')})`, 'in small') +
    text(287, 64, `${sym('v_2')} (${sym('γ_2')})`, 'in2 small') +
    text(160, 110, `${sym('h_1')}, ${sym('h_2')}: ${T('level')} 1, 2 = y`, 'out small')
  );
}

/** The sketch of each physical model: the inside of its SVG (viewBox 0 0 320 115) */
const SKETCHES: Record<string, () => string> = {
  dcmotor: dcMotor,
  msd: massSpringDamper,
  pendulum,
  fourtank: fourTank,
};
/** The SVG of the sketch of a model ('' for a system written by the user) */
export function plantSketch(model: string): string {
  const draw = SKETCHES[model];
  if (!draw) return '';
  return (
    `<svg viewBox="0 0 320 115" xmlns="http://www.w3.org/2000/svg" class="plant-sketch-svg" role="img">` +
    `<defs><marker id="psArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>` +
    draw() +
    `</svg>`
  );
}
