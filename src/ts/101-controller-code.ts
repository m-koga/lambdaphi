// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The digital controller as a program (Chapter 12) =================
   The update equations of a digital controller (099-digital.ts) written as a program to run once every sampling
   period: in C (for a microcontroller) or in Python (to check them). A new language is an entry of CODE_LANGS (its
   name and the function that writes the program from the parts both languages share). */
import { traitsOf } from './059-kinds.ts';
import { type Mat, zeros } from './030-matrix.ts';
import type { System } from './060-state.ts';
import type { Digital } from './099-digital.ts';

// what the programs in both languages share: the sizes, the numbers as text, the matrices, how r enters, the header
function codeParts(dig: Digital, lang: CodeLang, sys: System) {
  const { n, m, p } = dig.sysd,
    num = (v: number) => {
      const s = Number(v.toPrecision(10)).toString();
      return lang === 'c' && /^-?\d+$/.test(s) ? `${s}.0` : s;
    },
    obs = !!dig.L,
    q = traitsOf(dig.mode).integrator,
    K = dig.K ?? zeros(m, n),
    rIn = new Array<number>(m).fill(0);
  if (!traitsOf(dig.mode).servo) rIn[0] = 1;
  if (traitsOf(dig.mode).precomp) rIn[0] = dig.N!;
  const mats: [string, Mat][] = [['K', K]];
  if (obs) mats.push(['Ad', dig.sysd.A], ['Bd', dig.sysd.B], ['C', dig.sysd.C], ['D', dig.sysd.D], ['L', dig.L!]);
  const ins = obs ? `y[${p}] (${sys.outputs.join(', ')})` : `x[${n}] (${sys.states.join(', ')})`,
    head = [
      `LambdaPhi: digital controller, sampling period T = ${num(dig.T)} s`,
      `design: ${dig.design === 'continuous' ? 'in continuous time, then sampled' : 'for the discrete-time model'}` +
        (dig.delay ? '; the input is applied at the next sample' : ''),
      `call step() once every T with the measurements ${ins} and the reference r;`,
      `it returns the input u[${m}] (${sys.inputs.join(', ')}) to hold until the next call`,
    ];
  return { n, m, p, num, obs, q, rIn, mats, head };
}
type CodeParts = ReturnType<typeof codeParts>;
// the controller as a class in Python
function pythonCode(dig: Digital, { n, m, p, num, obs, q, rIn, mats, head }: CodeParts): string {
  const mat = (M: Mat) => '[' + M.map(r => '[' + r.map(num).join(', ') + ']').join(', ') + ']';
  return [
    ...head.map(l => `# ${l}`),
    ...mats.map(([k, M]) => `${k} = ${mat(M)}`),
    `N_REF = ${mat([rIn])}[0]  # how r enters each input`,
    ...(q ? [`KZ = ${num(dig.kz!)}`, `T = ${num(dig.T)}`, `TRACK = ${dig.track}`] : []),
    '',
    '',
    'class Controller:',
    '    def __init__(self):',
    `        self.xh = [0.0] * ${n}  # the estimate of the state`,
    '        self.z = 0.0  # the integral of the error',
    `        self.u_prev = [0.0] * ${m}  # the input computed at the last sample`,
    '',
    `    def step(self, ${obs ? 'y' : 'x'}, r):`,
    `        e = ${obs ? 'self.xh' : 'x'}`,
    `        uc = [-sum(K[i][j] * e[j] for j in range(${n}))${q ? ' - KZ * self.z' : ''} + N_REF[i] * r for i in range(${m})]`,
    `        u = ${dig.delay ? 'self.u_prev' : 'uc'}`,
    ...(obs
      ? [
          `        yh = [sum(C[i][j] * self.xh[j] for j in range(${n})) + sum(D[i][j] * u[j] for j in range(${m})) for i in range(${p})]`,
          `        self.xh = [sum(Ad[i][j] * self.xh[j] for j in range(${n})) + sum(Bd[i][j] * u[j] for j in range(${m}))`,
          `                   + sum(L[i][j] * (y[j] - yh[j]) for j in range(${p})) for i in range(${n})]`,
        ]
      : []),
    ...(q ? [`        self.z += T * (r - ${obs ? 'y[TRACK]' : `(${C_row(dig, num)})`})`] : []),
    '        self.u_prev = uc',
    '        return u',
    '',
  ].join('\n');
}
// the controller as a function step() in C
function cCode(dig: Digital, { n, m, p, num, obs, q, rIn, mats, head }: CodeParts): string {
  const arr = (k: string, M: Mat) =>
    `static const double ${k}[${M.length}][${M[0]?.length ?? 0}] = {${M.map(r => '{' + r.map(num).join(', ') + '}').join(', ')}};`;
  return [
    '/*',
    ...head.map(l => ` * ${l}`),
    ' */',
    `#define NX ${n}`,
    `#define NU ${m}`,
    `#define NY ${p}`,
    ...mats.map(([k, M]) => arr(k, M)),
    `static const double N_REF[NU] = {${rIn.map(num).join(', ')}}; /* how r enters each input */`,
    ...(q ? [`static const double KZ = ${num(dig.kz!)}, T = ${num(dig.T)};`] : []),
    '',
    ...(obs ? ['static double xh[NX];     /* the estimate of the state */'] : []),
    ...(q ? ['static double z;          /* the integral of the error */'] : []),
    'static double u_prev[NU]; /* the input computed at the last sample */',
    '',
    `void step(const double ${obs ? 'y[NY]' : 'x[NX]'}, double r, double u[NU])`,
    '{',
    `    const double *e = ${obs ? 'xh' : 'x'};`,
    '    double uc[NU];',
    '    int i, j;',
    '    for (i = 0; i < NU; i++) {',
    `        uc[i] = N_REF[i] * r${q ? ' - KZ * z' : ''};`,
    '        for (j = 0; j < NX; j++) uc[i] -= K[i][j] * e[j];',
    '    }',
    `    for (i = 0; i < NU; i++) u[i] = ${dig.delay ? 'u_prev[i]' : 'uc[i]'};`,
    ...(obs
      ? [
          '    {',
          '        double yh[NY], next[NX];',
          '        for (i = 0; i < NY; i++) {',
          '            yh[i] = 0.0;',
          '            for (j = 0; j < NX; j++) yh[i] += C[i][j] * xh[j];',
          '            for (j = 0; j < NU; j++) yh[i] += D[i][j] * u[j];',
          '        }',
          '        for (i = 0; i < NX; i++) {',
          '            next[i] = 0.0;',
          '            for (j = 0; j < NX; j++) next[i] += Ad[i][j] * xh[j];',
          '            for (j = 0; j < NU; j++) next[i] += Bd[i][j] * u[j];',
          '            for (j = 0; j < NY; j++) next[i] += L[i][j] * (y[j] - yh[j]);',
          '        }',
          '        for (i = 0; i < NX; i++) xh[i] = next[i];',
          '    }',
        ]
      : []),
    ...(q ? [`    z += T * (r - ${obs ? `y[${dig.track}]` : `(${C_row(dig, num)})`});`] : []),
    '    for (i = 0; i < NU; i++) u_prev[i] = uc[i];',
    '}',
    '',
  ].join('\n');
}
/** The languages of the program of the controller: the name on the page and the writer (a new language is a new
 *  entry, with its writer from the parts of codeParts) */
export const CODE_LANGS = {
  c: { name: 'C', write: cCode },
  python: { name: 'Python', write: pythonCode },
};
type CodeLang = keyof typeof CODE_LANGS;
/** The language of a name, or the first one (C) */
export const codeLangOf = (k: string): CodeLang =>
  Object.hasOwn(CODE_LANGS, k) ? (k as CodeLang) : (Object.keys(CODE_LANGS)[0] as CodeLang);
/** The update equations of the controller as a program, in C (for a microcontroller) or in Python (to check them) */
export function controllerCode(dig: Digital, lang: CodeLang, sys: System): string {
  return CODE_LANGS[lang].write(dig, codeParts(dig, lang, sys));
}
// the output followed as a sum of the measured states (no observer, no feedthrough)
const C_row = (dig: Digital, num: (v: number) => string) =>
  dig.sysd.C[dig.track]
    .map((c, j) => (c ? `${num(c)} * x[${j}]` : ''))
    .filter(s => s)
    .join(' + ') || '0';
