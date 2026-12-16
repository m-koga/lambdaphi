// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The format of numbers on the page and in the exported text ================= */
/** A number with sig significant digits, without trailing zeros, and −0 as 0 */
export function fmt(x: number, sig = 4): string {
  if (!Number.isFinite(x)) return String(x);
  if (Math.abs(x) < 1e-12) return '0';
  const a = Math.abs(x);
  if (a >= 1e5 || a < 1e-3) return x.toExponential(sig - 1).replace(/\.?0+e/, 'e');
  return String(Number(x.toPrecision(sig)));
}
/** A measured value with its unit, or — when there is none (NaN: not measured) */
export const fmtValue = (x: number, sig = 4, unit = ''): string => (Number.isFinite(x) ? `${fmt(x, sig)}${unit}` : '—');
/** A complex number a ± bj */
export const fmtComplex = (re: number, im: number, sig = 4): string =>
  Math.abs(im) < 1e-12 ? fmt(re, sig) : `${fmt(re, sig)} ${im < 0 ? '−' : '+'} ${fmt(Math.abs(im), sig)}j`;
