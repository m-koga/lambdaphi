// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The system defined by the settings =================
   systemOf() reads the system from the settings: the matrices of an example model with its parameters, of a
   transfer function in a canonical form, or written by the user, with their sizes and the names of the states,
   inputs and outputs, or the errors of the texts, by field; initialState() reads x(0). */
import { eye, type Mat, rows, cols, zeros } from './030-matrix.ts';
import { asError, InputError, parseMatrix } from './040-parser.ts';
import { modelOf } from './050-models.ts';
import { realize } from './055-poly.ts';
import { type Errors, MAX_STATES, S, type Settings, type System } from './060-state.ts';

type SystemOf = { sys: System | null; errors: Errors };
// the names x1, x2, … of k signals (x alone for one)
const names = (s: string, k: number) => Array.from({ length: k }, (_, i) => `${s}${k > 1 ? i + 1 : ''}`);
// an example system with the parameters of the settings
function modelSystem(model: NonNullable<ReturnType<typeof modelOf>>, st: Settings): SystemOf {
  const errors: Errors = {};
  const p = { ...Object.fromEntries(model.params.map(q => [q.sym, q.def])), ...st.params[st.model] };
  const bad = model.params.find(q => !Number.isFinite(p[q.sym]) || (q.positive && !(p[q.sym] > 0)));
  if (bad) {
    errors.param = new InputError('{sym} must be a number greater than 0', { sym: bad.sym });
    return { sys: null, errors };
  }
  const { A, B, C, D } = model.matrices(p);
  const sys = { A, B, C, D, n: A.length, m: cols(B), p: C.length };
  return {
    sys: {
      ...sys,
      states: [...model.states],
      inputs: [...model.inputs],
      outputs: [...model.outputs],
      ...(model.nonlinear ? { nonlinear: model.nonlinear(p) } : {}),
    },
    errors,
  };
}
// a transfer function N(s)/D(s) written as two rows of coefficients, realized in the canonical form chosen
function tfSystem(st: Settings): SystemOf {
  const errors: Errors = {};
  const poly = (f: 'num' | 'den'): number[] | null => {
    try {
      const M = parseMatrix(st[f]);
      if (rows(M) !== 1) throw new InputError('Write the coefficients in one row, as [1 3 2]');
      return M[0];
    } catch (e) {
      errors[f] = asError(e);
      return null;
    }
  };
  const num = poly('num'),
    den = poly('den');
  if (!num || !den) return { sys: null, errors };
  const dd = den.findIndex(c => c !== 0),
    nd = num.findIndex(c => c !== 0);
  if (dd < 0 || den.length - dd < 2) errors.den = new InputError('The denominator must be of degree 1 or more');
  else if (den.length - dd - 1 > MAX_STATES) errors.den = new InputError('At most {max} states', { max: MAX_STATES });
  else if (nd >= 0 && num.length - nd > den.length - dd)
    errors.num = new InputError('The numerator must not be of higher degree than the denominator');
  if (errors.den || errors.num) return { sys: null, errors };
  const r = realize(nd < 0 ? [0] : num, den, st.realization),
    n = r.A.length;
  return { sys: { ...r, n, m: 1, p: 1, states: names('x', n), inputs: ['u'], outputs: ['y'] }, errors };
}
// the matrices A, B, C, D written by the user
function matrixSystem(st: Settings): SystemOf {
  const errors: Errors = {};
  const read = (f: 'A' | 'B' | 'C' | 'D'): Mat | null => {
    try {
      return parseMatrix(st[f]);
    } catch (e) {
      errors[f] = asError(e);
      return null;
    }
  };
  const A = read('A'),
    B0 = read('B'),
    C0 = read('C'),
    D0 = read('D');
  if (!A) return { sys: null, errors };
  const n = rows(A);
  if (!n || cols(A) !== n) errors.A = new InputError('A must be a square matrix');
  else if (n > MAX_STATES) errors.A = new InputError('At most {max} states', { max: MAX_STATES });
  if (errors.A || !B0 || !C0 || !D0) return { sys: null, errors };
  // an empty B is one input with no effect, an empty C gives the states as the outputs, an empty D is zero
  const B = rows(B0) ? B0 : zeros(n, 1),
    C = rows(C0) ? C0 : eye(n),
    m = cols(B),
    p = rows(C);
  if (rows(B) !== n) errors.B = new InputError('B must have {n} rows (the number of states)', { n });
  if (cols(C) !== n) errors.C = new InputError('C must have {n} columns (the number of states)', { n });
  const D = rows(D0) ? D0 : zeros(p, m);
  if (!errors.B && !errors.C && (rows(D) !== p || cols(D) !== m))
    errors.D = new InputError('D must be {p} × {m} (outputs × inputs)', { p, m });
  if (Object.keys(errors).length) return { sys: null, errors };
  return {
    sys: { A, B, C, D, n, m, p, states: names('x', n), inputs: names('u', m), outputs: names('y', p) },
    errors,
  };
}

/** The system of the settings, or the errors of its texts */
export function systemOf(st: Settings = S): SystemOf {
  const model = modelOf(st.model);
  return model ? modelSystem(model, st) : st.model === 'tf' ? tfSystem(st) : matrixSystem(st);
}

/** The initial state x(0) of a system of n states (an empty text is zero) */
export function initialState(n: number, st: Settings = S): number[] {
  if (!st.x0.trim()) return new Array<number>(n).fill(0);
  const M = parseMatrix(st.x0),
    v = rows(M) === 1 ? M[0] : M.map(r => (r.length === 1 ? r[0] : NaN));
  if (v.length !== n || v.some(x => Number.isNaN(x)))
    throw new InputError('x(0) must have {n} elements (the number of states)', { n });
  return v;
}
