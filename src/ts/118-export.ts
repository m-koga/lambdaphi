// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The results as files: the time response, the poles, the matrices =================
   The texts of the files the menu File exports (448-export.ts saves them): the time response as CSV (the time, the
   states, outputs and inputs, with the reference and disturbance of a servo, the estimates of an observer and the
   outputs of the model before linearization), the eigenvalues and poles as CSV (with |λ|, ζ and ωn), and the
   matrices of the settings and of the design for MATLAB/Octave or Python (NumPy), and the frequency response of the
   Bode plot as CSV. Words in a file (the headings of
   the poles) are given in English and translated by tr. */
import { CHANGELOG } from './010-changelog.ts';
import type { Complex, Mat } from './030-matrix.ts';
import { parseMatrix } from './040-parser.ts';
import { type Settings } from './060-state.ts';
import { initialState } from './062-system-of.ts';
import type { Result } from './102-results.ts';

type Tr = (s: string) => string;
const same: Tr = s => s;
// a number in a file: up to 10 significant digits, no −0
const num = (x: number) => (Number.isFinite(x) ? String(Number(x.toPrecision(10)) + 0) : '');
// a field of a CSV line, quoted when it holds a comma, a quote or a line break
const field = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
// the CSV text: a byte order mark (so that spreadsheets read UTF-8), the lines ended by CRLF
const csv = (lines: string[][]) => '﻿' + lines.map(l => l.map(field).join(',')).join('\r\n') + '\r\n';

/** The time response as CSV: t, x:…, y:…, u:… (and r, d of a servo, x̂:… of an observer, y:… (nonlinear)) */
export function timeCSV(r: Result): string {
  const { response: res, sys, nonlinear } = r,
    servo = r.time.servo,
    n = res.t.length,
    xhat = (res as { xhat?: number[][] }).xhat,
    nl = nonlinear && nonlinear.t.length === n ? nonlinear : null,
    cols: [string, (k: number) => number][] = [
      ['t', k => res.t[k]],
      ...sys.states.map((s, i): [string, (k: number) => number] => [`x:${s}`, k => res.x[k][i]]),
      ...sys.outputs.map((s, i): [string, (k: number) => number] => [`y:${s}`, k => res.y[k][i]]),
      ...sys.inputs.map((s, i): [string, (k: number) => number] => [`u:${s}`, k => res.u[k][i]]),
    ];
  if (servo && servo.r.length === n) cols.push(['r', k => servo.r[k]], ['d', k => servo.d[k]]);
  if (xhat && xhat.length === n && xhat[0]?.length === sys.n)
    sys.states.forEach((s, i) => cols.push([`x̂:${s}`, k => xhat[k][i]]));
  if (nl) sys.outputs.forEach((s, i) => cols.push([`y:${s} (nonlinear)`, k => nl.y[k][i]]));
  return csv([cols.map(c => c[0]), ...Array.from({ length: n }, (_, k) => cols.map(c => num(c[1](k))))]);
}

/** The frequency response of a Bode plot as CSV: the angular frequency, the gain and the phase */
export function bodeCSV(b: { w: number[]; mag: number[]; phase: number[] }): string {
  return csv([
    ['omega (rad/s)', 'gain (dB)', 'phase (deg)'],
    ...b.w.map((w, k) => [num(w), num(b.mag[k]), num(b.phase[k])]),
  ]);
}

// T: the kinds of poles in the CSV file and its headings
const POLE_KINDS = {
  eigs: 'Eigenvalues of A',
  closed: 'Poles of the closed loop',
  obs: 'Poles of the observer',
  loop: 'Poles of the whole loop',
  digital: 'Poles of the digital loop (z)',
  plant: 'Poles of the plant sampled (z)',
  kind: 'Kind',
};
/** The eigenvalues and the poles as CSV: the kind, the real and imaginary parts, |λ|, and ζ and ωn of those in s */
export function polesCSV(r: Result, tr: Tr = same): string {
  const groups: [keyof typeof POLE_KINDS, Complex[] | null, boolean][] = [
      ['eigs', r.eigs, false],
      ['closed', r.closedEigs, false],
      ['obs', r.obsEigs, false],
      ['loop', r.loopEigs, false],
      ['digital', r.dPoles, true],
      ['plant', r.dPlant, true],
    ],
    lines = [[tr(POLE_KINDS.kind), 'Re', 'Im', '|λ|', 'ζ', 'ωn']];
  for (const [key, ps, z] of groups)
    for (const p of ps ?? []) {
      const mag = Math.hypot(p.re, p.im);
      lines.push([
        tr(POLE_KINDS[key]),
        num(p.re),
        num(p.im),
        num(mag),
        z || mag === 0 ? '' : num(-p.re / mag),
        z ? '' : num(mag),
      ]);
    }
  return csv(lines);
}

/** The languages of the file of matrices */
export type MatrixLanguage = 'matlab' | 'python';
// a matrix as the language writes it
function matrixIn(M: Mat, lang: MatrixLanguage): string {
  if (lang === 'matlab') return `[${M.map(r => r.map(num).join(' ')).join('; ')}]`;
  return `np.array([${M.map(r => `[${r.map(num).join(', ')}]`).join(', ')}])`;
}
// a matrix of a text of the settings (null: empty or not read)
function settingMatrix(text: string): Mat | null {
  if (!text.trim()) return null;
  try {
    return parseMatrix(text);
  } catch {
    return null;
  }
}
// the initial state of the settings (zero when it has an error)
function initial(n: number, st: Settings): number[] {
  try {
    return initialState(n, st);
  } catch {
    return new Array<number>(n).fill(0);
  }
}
// the matrices of the results with their comments (those that are not there left out)
function matricesOf(r: Result, st: Settings): [string, Mat | number, string][] {
  const { sys, servo, obs, lqr, dig } = r,
    out: [string, Mat | number | null | undefined, string][] = [
      ['A', sys.A, 'the state equation dx/dt = A x + B u, y = C x + D u'],
      ['B', sys.B, ''],
      ['C', sys.C, ''],
      ['D', sys.D, ''],
      ['x0', initial(sys.n, st).map(v => [v]), 'the initial state x(0)'],
      ['K', servo?.K, 'the state feedback u = -K x (+ ...)'],
      ['Kz', servo?.Kz, 'the gain of the integrator: u = -K x - Kz z, dz/dt = r - y'],
      ['Nm', servo?.Nm, 'the precompensation: u = -K x + Nm r'],
      ['L', obs?.L, 'the gain of the observer'],
      ['Q', lqr ? settingMatrix(st.Q) : null, 'the weights of the LQR'],
      ['R', lqr ? settingMatrix(st.R) : null, ''],
      ['P', lqr?.P, 'the solution of the Riccati equation'],
      ['Ts', dig?.T, 'digital control: the sampling period (s)'],
      ['Ad', dig?.sysd.A, 'the discrete-time model x[k+1] = Ad x[k] + Bd u[k]'],
      ['Bd', dig?.sysd.B, ''],
      ['Kd', dig?.K, 'the gain of the digital state feedback'],
      ['Ld', dig?.L, 'the gain of the digital observer'],
    ];
  return out.filter((e): e is [string, Mat | number, string] => e[1] !== null && e[1] !== undefined);
}

/** The matrices of the settings and of the design as a script of MATLAB/Octave or of Python (NumPy) */
export function matricesText(r: Result, st: Settings, lang: MatrixLanguage): string {
  const c = lang === 'matlab' ? '%' : '#',
    lines = [`${c} LambdaPhi ${CHANGELOG[0].v}: the matrices of the settings and of the design`];
  if (lang === 'python') lines.push('import numpy as np');
  for (const [name, M, note] of matricesOf(r, st)) {
    if (note) lines.push('', `${c} ${note}`);
    const value = typeof M === 'number' ? num(M) : matrixIn(M, lang);
    lines.push(lang === 'matlab' ? `${name} = ${value};` : `${name} = ${value}`);
  }
  return lines.join('\n') + '\n';
}
