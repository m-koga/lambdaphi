// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The frequency response: the Bode plot and the stability margins =================
   G(jω) = C (jωI − A)⁻¹ B + D, computed for each ω by solving (jωI − A) X = B (as a real system of twice the size),
   at log-spaced ω around the eigenvalues. Of the plant (from an input to an output), of the closed loop (from the
   input v of a state feedback, or from the reference of a servo system, to an output) and of the loop broken at the
   input of a plant of one input, L(s) = K (sI − A)⁻¹ B (with the integrator, of the augmented system; with an
   observer, −C(s) P(s) with the controller C(s) from the outputs to the input), whose crossings give the gain and
   phase margins. Digital control: the plant only (the loops are of the continuous-time design). The crossings are
   found between two points of the plot, then exactly (085-root.ts, in log ω) from L(jω) itself. */
import { type Complex, eig, type Mat, mul, solve, zeros } from './030-matrix.ts';
import { traitsOf } from './059-kinds.ts';
import type { Settings, System } from './060-state.ts';
import { servoLoop } from './097-servo.ts';
import { rootIn } from './085-root.ts';
import { controllerSystem } from './098-observer-loop.ts';
import type { Result } from './102-results.ts';

/** What a Bode plot is drawn of */
export type BodeKind = 'plant' | 'closed' | 'loop';
// T: the names of what a Bode plot is drawn of
export const BODE_NAMES = { plant: 'Plant P(s)', closed: 'Closed loop', loop: 'Loop L(s) (broken at the input)' };
/** A Bode plot: the angular frequencies, the gain (dB) and the phase (degrees, unwrapped) */
export interface Bode {
  w: number[];
  mag: number[];
  phase: number[];
  /** of the loop: the gain margin (dB) at the phase crossover and the phase margin (degrees) at the gain crossover
   *  (NaN: no crossing in the range) */
  margins: { gm: number; wpc: number; pm: number; wgc: number } | null;
}

// G(jω) of a system: every output by every input (complex, as re and im)
function responseAt(sys: Pick<System, 'A' | 'B' | 'C' | 'D'>, w: number): { re: Mat; im: Mat } {
  const { A, B, C, D } = sys,
    n = A.length,
    m = B[0]?.length ?? 0;
  if (!n) return { re: D.map(r => r.slice()), im: D.map(r => r.map(() => 0)) };
  // [−A, −ωI; ωI, −A] [Xr; Xi] = [B; 0]
  const big = zeros(2 * n, 2 * n);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      big[i][j] = -A[i][j];
      big[n + i][n + j] = -A[i][j];
    }
  for (let i = 0; i < n; i++) {
    big[i][n + i] = -w;
    big[n + i][i] = w;
  }
  const X = solve(big, [...B, ...zeros(n, m)]),
    Xr = X.slice(0, n),
    Xi = X.slice(n);
  return {
    re: mul(C, Xr).map((r, i) => r.map((x, j) => x + D[i][j])),
    im: mul(C, Xi),
  };
}

/** The angular frequencies of a plot: 400 log-spaced from two decades below the slowest eigenvalue (but 0) to two
 *  above the fastest */
export function frequencies(eigs: Complex[], count = 400): number[] {
  const mags = eigs.map(z => Math.hypot(z.re, z.im)).filter(x => x > 1e-9),
    lo = Math.floor(Math.log10(mags.length ? Math.min(...mags) : 1)) - 2,
    hi = Math.ceil(Math.log10(mags.length ? Math.max(...mags) : 1)) + 2,
    a = Math.max(-5, lo),
    b = Math.min(7, Math.max(hi, a + 2));
  return Array.from({ length: count }, (_, k) => 10 ** (a + ((b - a) * k) / (count - 1)));
}
// the phase in degrees, unwrapped (no jump of more than 180° between neighbours)
function unwrapped(re: number[], im: number[]): number[] {
  const out: number[] = [];
  re.forEach((x, k) => {
    let p = (Math.atan2(im[k], x) * 180) / Math.PI;
    if (k) while (p - out[k - 1] > 180) p -= 360;
    if (k) while (p - out[k - 1] < -180) p += 360;
    out.push(p);
  });
  // the phase at low frequencies in (−180°, 180°]: a whole number of turns removed
  const turn = Math.round(out[0] / 360) * 360;
  return out.map(p => p - turn);
}
/** The gain and phase margins of a loop from its plot: interpolated in log ω between two points, or, given the loop
 *  L(jω) itself, found exactly there */
export function marginsOf(
  w: number[],
  mag: number[],
  phase: number[],
  loop?: (w: number) => Complex,
): NonNullable<Bode['margins']> {
  const at = (k: number, f: number) => 10 ** (Math.log10(w[k]) + f * (Math.log10(w[k + 1]) - Math.log10(w[k]))),
    exact = loop && crossings(w, phase, loop);
  let pm = NaN,
    wgc = NaN,
    gm = NaN,
    wpc = NaN;
  for (let k = 0; k + 1 < w.length; k++) {
    if (Number.isNaN(wgc) && mag[k] >= 0 && mag[k + 1] < 0) {
      const f = mag[k] / (mag[k] - mag[k + 1]);
      wgc = at(k, f);
      pm = 180 + phase[k] + f * (phase[k + 1] - phase[k]);
      const e = exact?.gain(k);
      // exactly, unless the loop does not cross there (a crossing the plot's points only suggest)
      if (e && Number.isFinite(e.w)) ({ w: wgc, pm } = e);
    }
    // the phase crossing −180° (modulo 360°): phase + 180° crossing a multiple of 360°
    const a = phase[k] + 180,
      b = phase[k + 1] + 180,
      na = Math.floor(a / 360),
      nb = Math.floor(b / 360);
    if (Number.isNaN(wpc) && na !== nb && Math.abs(a - b) < 180) {
      const c = 360 * Math.max(na, nb),
        f = (a - c) / (a - b);
      wpc = at(k, f);
      gm = -(mag[k] + f * (mag[k + 1] - mag[k]));
      const e = exact?.phase(k, c - 180);
      if (e && Number.isFinite(e.w)) ({ w: wpc, gm } = e);
    }
  }
  pm = ((((pm + 180) % 360) + 360) % 360) - 180;
  return { gm, wpc, pm, wgc };
}

// the crossings of a loop between the points k and k + 1 of its plot, found exactly in log ω: of the gain 1 (with the
// phase margin) and of the phase target (with the gain margin); the phase unwrapped near that of the plot
function crossings(w: number[], phase: number[], loop: (w: number) => Complex) {
  const dB = (x: number) => {
      const z = loop(10 ** x);
      return 20 * Math.log10(Math.hypot(z.re, z.im));
    },
    deg = (x: number, k: number) => {
      const z = loop(10 ** x),
        p = (Math.atan2(z.im, z.re) * 180) / Math.PI,
        lo = Math.log10(w[k]),
        ref = phase[k] + ((x - lo) / (Math.log10(w[k + 1]) - lo)) * (phase[k + 1] - phase[k]);
      return p + 360 * Math.round((ref - p) / 360);
    },
    span = (k: number) => [Math.log10(w[k]), Math.log10(w[k + 1])] as const;
  return {
    gain(k: number) {
      const x = rootIn(dB, ...span(k));
      return { w: 10 ** x, pm: 180 + deg(x, k) };
    },
    phase(k: number, target: number) {
      const x = rootIn(y => deg(y, k) - target, ...span(k));
      return { w: 10 ** x, gm: -dB(x) };
    },
  };
}

// the closed loop from v (state feedback) or from the reference (a servo) to the outputs, and its input of the plot
function closedOf(r: Result, st: Settings): { sys: Pick<System, 'A' | 'B' | 'C' | 'D'>; input: number } | null {
  const { sys, servo } = r;
  if (!servo?.K || r.dig) return null;
  const input = !traitsOf(servo.mode).servo
    ? Math.min(st.io.in, sys.m - 1)
    : Math.max(0, servo.tracks.indexOf(servo.track));
  return { sys: servoLoop(sys, servo as typeof servo & { K: Mat }), input };
}
// L(jω) at the input of a plant of one input (null: no loop)
function loopAt(r: Result): ((w: number) => Complex) | null {
  const { sys, servo, obs } = r;
  if (!servo?.K || r.dig || sys.m !== 1) return null;
  if (obs) {
    const ctrl = controllerSystem(sys, servo, obs);
    return w => {
      const P = responseAt(sys, w),
        Cc = responseAt(ctrl, w);
      // −C(jω) P(jω): 1 × p by p × 1
      let re = 0,
        im = 0;
      for (let k = 0; k < sys.p; k++) {
        re -= Cc.re[0][k] * P.re[k][0] - Cc.im[0][k] * P.im[k][0];
        im -= Cc.re[0][k] * P.im[k][0] + Cc.im[0][k] * P.re[k][0];
      }
      return { re, im };
    };
  }
  const l = servoLoop(sys, servo as typeof servo & { K: Mat }),
    loop = { A: l.design.A, B: l.design.B, C: l.gain, D: [[0]] };
  return w => {
    const g = responseAt(loop, w);
    return { re: g.re[0][0], im: g.im[0][0] };
  };
}

/** What the Bode plot can be drawn of for the results */
export function bodeKinds(r: Result, st: Settings): BodeKind[] {
  return ['plant', ...(closedOf(r, st) ? ['closed' as const] : []), ...(loopAt(r) ? ['loop' as const] : [])];
}

/** The Bode plot of the results: of the plant or the closed loop to output st.io.out, or of the loop */
export function bodeOf(r: Result, st: Settings, kind: BodeKind): Bode | null {
  let at: ((w: number) => Complex) | null = null,
    eigs = r.eigs;
  if (kind === 'loop') at = loopAt(r);
  else {
    const c = kind === 'closed' ? closedOf(r, st) : { sys: r.sys, input: Math.min(st.io.in, r.sys.m - 1) },
      i = Math.min(st.io.out, r.sys.p - 1);
    if (c) {
      if (kind === 'closed') eigs = eig(c.sys.A);
      at = w => {
        const g = responseAt(c.sys, w);
        return { re: g.re[i][c.input], im: g.im[i][c.input] };
      };
    }
  }
  if (!at) return null;
  if (kind === 'loop') eigs = [...r.eigs, ...(r.closedEigs ?? [])];
  const w = frequencies(eigs),
    g: Complex[] = [];
  try {
    for (const x of w) g.push(at(x));
  } catch {
    // ω at an eigenvalue on the imaginary axis: the plot is not drawn
    return null;
  }
  const mag = g.map(z => 20 * Math.log10(Math.hypot(z.re, z.im) || 1e-300)),
    phase = unwrapped(
      g.map(z => z.re),
      g.map(z => z.im),
    );
  return { w, mag, phase, margins: kind === 'loop' ? marginsOf(w, mag, phase, at) : null };
}
