// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The frequency response: the Bode plot and the stability margins =================
   G(jω) = C (jωI − A)⁻¹ B + D, computed for each ω by solving (jωI − A) X = B (as a real system of twice the size),
   at log-spaced ω around the eigenvalues. Of the plant (from an input to an output), of the closed loop (from the
   input v of a state feedback, or from the reference of a servo system, to an output) and of the loop broken at the
   input of a plant of one input, L(s) = K (sI − A)⁻¹ B (with the integrator, of the augmented system; with an
   observer, −C(s) P(s) with the controller C(s) from the outputs to the input), whose crossings give the gain and
   phase margins. Digital control: the plant only (the loops are of the continuous-time design). */
import { type Complex, eig, type Mat, mul, solve, sub, zeros } from './030-matrix.ts';
import type { Settings, System } from './060-state.ts';
import { augmented } from './097-servo.ts';
import { controllerSystem } from './098-observer.ts';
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
/** The gain and phase margins of a loop from its plot (interpolated in log ω) */
export function marginsOf(w: number[], mag: number[], phase: number[]): NonNullable<Bode['margins']> {
  const at = (k: number, f: number) => 10 ** (Math.log10(w[k]) + f * (Math.log10(w[k + 1]) - Math.log10(w[k])));
  let pm = NaN,
    wgc = NaN,
    gm = NaN,
    wpc = NaN;
  for (let k = 0; k + 1 < w.length; k++) {
    if (Number.isNaN(wgc) && mag[k] >= 0 && mag[k + 1] < 0) {
      const f = mag[k] / (mag[k] - mag[k + 1]);
      wgc = at(k, f);
      pm = 180 + phase[k] + f * (phase[k + 1] - phase[k]);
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
    }
  }
  pm = ((((pm + 180) % 360) + 360) % 360) - 180;
  return { gm, wpc, pm, wgc };
}

// the closed loop from v (state feedback) or from the reference (a servo) to the outputs, and its input of the plot
function closedOf(r: Result, st: Settings): { sys: Pick<System, 'A' | 'B' | 'C' | 'D'>; input: number } | null {
  const { sys, servo } = r;
  if (!servo?.K || r.dig) return null;
  const K = servo.K;
  if (servo.mode === 'statefb') return { sys: r.closed ?? sys, input: Math.min(st.io.in, sys.m - 1) };
  const input = Math.max(0, servo.tracks.indexOf(servo.track));
  if (servo.mode !== 'integral') {
    const Nm = servo.Nm!;
    return {
      sys: { A: sub(sys.A, mul(sys.B, K)), B: mul(sys.B, Nm), C: sub(sys.C, mul(sys.D, K)), D: mul(sys.D, Nm) },
      input,
    };
  }
  const aug = augmented(sys, servo.tracks),
    q = servo.tracks.length,
    KK = K.map((row, i) => [...row, ...servo.Kz![i]]),
    B = zeros(sys.n + q, q);
  for (let l = 0; l < q; l++) B[sys.n + l][l] = 1;
  return {
    sys: {
      A: sub(aug.A, mul(aug.B, KK)),
      B,
      C: sub(
        sys.C.map(row => [...row, ...new Array<number>(q).fill(0)]),
        mul(sys.D, KK),
      ),
      D: zeros(sys.p, q),
    },
    input,
  };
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
  const integral = servo.mode === 'integral',
    plant = integral ? augmented(sys, servo.tracks) : sys,
    K = integral ? servo.K.map((row, i) => [...row, ...servo.Kz![i]]) : servo.K,
    loop = { A: plant.A, B: plant.B, C: K, D: [[0]] };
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
  return { w, mag, phase, margins: kind === 'loop' ? marginsOf(w, mag, phase) : null };
}
