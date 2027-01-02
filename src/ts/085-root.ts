// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= A root of a function in an interval =================
   The measures of a response and the stability margins are found first on the points of a grid, then exactly between
   two of them: the time at which the step response reaches a level, at which its derivative is zero (the peak), the
   frequency at which the gain of the loop is 1 or its phase −180°. The function changes sign on the interval; the
   root is found by the Illinois method (regula falsi that halves the value kept at an end twice in a row), which
   converges superlinearly and never leaves the interval, to a relative width of 1e-13 or within 100 evaluations. */

/** A root of f in [a, b], where f(a) and f(b) have opposite signs (or one is 0); NaN if they have the same sign */
export function rootIn(f: (x: number) => number, a: number, b: number): number {
  let fa = f(a),
    fb = f(b);
  if (fa === 0) return a;
  if (fb === 0) return b;
  if (!(Math.sign(fa) !== Math.sign(fb))) return NaN;
  let side = 0;
  for (let k = 0; k < 100 && Math.abs(b - a) > 1e-13 * Math.max(Math.abs(a), Math.abs(b), 1e-300); k++) {
    const c = (a * fb - b * fa) / (fb - fa),
      fc = f(c);
    if (fc === 0) return c;
    if (Math.sign(fc) === Math.sign(fb)) {
      b = c;
      fb = fc;
      // the end a kept twice in a row: its value halved (Illinois)
      if (side === -1) fa /= 2;
      side = -1;
    } else {
      a = c;
      fa = fc;
      if (side === 1) fb /= 2;
      side = 1;
    }
  }
  return (a * fb - b * fa) / (fb - fa);
}
