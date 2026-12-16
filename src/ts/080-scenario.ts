// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Scenarios: the settings as data, in a file or in a link =================
   A scenario is { format, name, ...settings } (JSON). A link holds it after '#', in base64url: #lang=ja&s=…
   (the textbook's links are made the same way, book.config.mjs of lambdaphi-textbook). Reading one takes the fields
   it has and gives the others their default values (applySettings). Also the format of numbers on the page. */
import { applySettings, S, type Settings } from './060-state.ts';

const SCENARIO_FORMAT = 1;
interface Scenario extends Partial<Settings> {
  format: number;
  name?: string;
}
/** The scenario of the settings */
export const scenarioOf = (name = '', st: Settings = S): Scenario => ({
  format: SCENARIO_FORMAT,
  name,
  ...(JSON.parse(JSON.stringify(st)) as Settings),
});
/** Puts a scenario into the settings; throws if it is not one */
export function applyScenario(d: unknown, st: Settings = S) {
  if (!d || typeof d !== 'object' || typeof (d as Scenario).format !== 'number') throw new Error('not a scenario');
  if ((d as Scenario).format > SCENARIO_FORMAT) throw new Error('a scenario of a newer version');
  applySettings(d, st);
}

/** Text ↔ base64url (UTF-8) */
export function b64urlEncode(text: string): string {
  let bin = '';
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64urlDecode(s: string): string {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}
/** The part of a link after '#' that opens the settings in a language */
export const linkHash = (lang: string, st: Settings = S): string =>
  `#lang=${lang}&s=${b64urlEncode(JSON.stringify(scenarioOf('', st)))}`;
/** The scenario held by the part of a link after '#', or null */
export function scenarioInHash(hash: string): unknown {
  const m = hash.match(/[#&]s=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    return JSON.parse(b64urlDecode(m[1]));
  } catch (e) {
    return null;
  }
}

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
