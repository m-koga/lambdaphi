// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The views of the analysis: the transfer function, controllability and observability, and the
   state feedback ================= */
import { T } from './020-i18n.ts';
import { type Complex, eig, inv, type Mat, mul, sub } from './030-matrix.ts';
import { charPoly, fromRoots, type Poly, realize } from './055-poly.ts';
import type { Settings, System } from './060-state.ts';
import { fmt, fmtComplex } from './080-scenario.ts';
import {
  ctrbMatrix,
  modes,
  obsvMatrix,
  rank,
  stepMeasures,
  type TransferFunction,
  transferFunction,
} from './090-analysis.ts';
import type { Servo, ServoMeasures } from './097-servo.ts';
import { controllerSystem, type Observer, type ObserverResponse } from './098-observer.ts';
import { controllerCode, type Digital, radius } from './099-digital.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, drawPlot } from './410-plot.ts';
import { useMatrices } from './420-settings.ts';
import { matHtml, OBS_COLOR, OPEN_COLOR } from './430-views.ts';

/** A polynomial in s as HTML: 2s<sup>2</sup> − 3s + 1 */
export function polyHtml(p: Poly, v = 's'): string {
  const n = p.length - 1,
    terms = p
      .map((c, k) => ({ c, e: n - k }))
      .filter(t => t.c !== 0)
      .map((t, i) => {
        const a = Math.abs(t.c),
          sign = t.c < 0 ? (i ? ' − ' : '−') : i ? ' + ' : '',
          coef = a === 1 && t.e > 0 ? '' : fmt(a),
          pow = t.e === 0 ? '' : t.e === 1 ? v : `${v}<sup>${t.e}</sup>`;
        return sign + coef + pow;
      });
  return terms.length ? terms.join('') : '0';
}
const list = (zs: Complex[]) => (zs.length ? zs.map(z => esc(fmtComplex(z.re, z.im))).join(', ') : esc(T('none')));
const row = (name: string, value: string) => `<tr><th>${esc(name)}</th><td>${value}</td></tr>`;

/** The transfer function chosen in the settings: its formula, poles and zeros (also in the complex plane), its gain
 *  at s = 0 and the measures of its step response */
export function drawTf(sys: System, eigs: Complex[], st: Settings) {
  const i = Math.min(st.io.out, sys.p - 1),
    j = Math.min(st.io.in, sys.m - 1),
    g = transferFunction(sys, i, j),
    name = sys.m * sys.p > 1 ? `G<sub>${i + 1}${j + 1}</sub>(s)` : 'G(s)',
    near = (a: Complex, b: Complex) => Math.hypot(a.re - b.re, a.im - b.im) < 1e-6 * (1 + Math.hypot(b.re, b.im)),
    cancel = g.zeros.some(z => g.poles.some(p => near(z, p))),
    m = stepMeasures(sys, eigs, i, j);
  drawPlot($<HTMLCanvasElement>('pzPlot'), {
    marks: [
      ...g.poles.map(p => ({ x: p.re, y: p.im, color: COLORS[1] })),
      ...g.zeros.map(z => ({ x: z.re, y: z.im, color: COLORS[0], ring: true })),
    ],
    xLabel: T('Real part'),
    yLabel: T('Imaginary part'),
    plane: true,
  });
  const gain = Number.isFinite(g.dcGain) ? fmt(g.dcGain) : Number.isNaN(g.dcGain) ? '—' : '∞';
  $('tfInfo').innerHTML =
    `<div class="tf">${name} = <span class="frac"><span>${polyHtml(g.num)}</span><span>${polyHtml(g.den)}</span></span></div>` +
    `<table class="facts">${row(T('Poles (×)'), list(g.poles))}${row(T('Zeros (○)'), list(g.zeros))}${row(T('Gain at s = 0'), gain)}` +
    (m
      ? row(T('Final value of the step response'), fmt(m.final)) +
        row(T('Rise time (10–90 %)'), `${fmt(m.rise, 3)} s`) +
        row(T('Overshoot (relative to the final value)'), `${fmt(m.overshoot, 3)} %`) +
        row(T('Peak time'), m.overshoot > 0 ? `${fmt(m.peakTime, 3)} s` : '—') +
        row(T('Settling time (2 %)'), `${fmt(m.settling, 3)} s`)
      : '') +
    `</table>` +
    (m
      ? ''
      : `<p class="note">${esc(T('The measures of the step response are shown for a stable system with a nonzero final value.'))}</p>`) +
    (cancel
      ? `<p class="note">${esc(T('A pole and a zero are at the same place: a part of the system is not moved by this input or not seen in this output (Chapter 6).'))}</p>`
      : '') +
    (sys.m * sys.p > 1 ? tfMatrixHtml(sys) : '');
}

/** The transfer function matrix of a system of several inputs or outputs (each G_ij(s) with its common factors
 *  left), its DC gains G(0), and for as many inputs as outputs the relative gain array Λ = G(0) ∘ (G(0)⁻¹)ᵀ */
export function tfMatrixHtml(sys: System): string {
  const gs = sys.outputs.map((_, i) => sys.inputs.map((_, j) => transferFunction(sys, i, j))),
    clean = (p: Poly) => {
      const big = Math.max(...p.map(Math.abs));
      return p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c));
    },
    // each element with the poles and zeros it shares cancelled (a common factor of the realization)
    near = (a: Complex, b: Complex) => Math.hypot(a.re - b.re, a.im - b.im) < 1e-6 * (1 + Math.hypot(b.re, b.im)),
    frac = (g: TransferFunction) => {
      const k = g.num.findIndex(c => Math.abs(c) > 1e-12 * Math.max(1, ...g.num.map(Math.abs)));
      if (k < 0) return '0';
      const zs = [...g.zeros],
        ps = g.poles.filter(p => {
          const i = zs.findIndex(z => near(z, p));
          if (i < 0) return true;
          zs.splice(i, 1);
          return false;
        }),
        lead = g.num[k] / g.den[0],
        num = fromRoots(zs).map(c => c * lead),
        den = fromRoots(ps);
      return `<span class="frac"><span>${polyHtml(clean(num))}</span><span>${polyHtml(clean(den))}</span></span>`;
    },
    G0 = gs.map(r => r.map(g => g.dcGain)),
    head = `<tr><th></th>${sys.inputs.map(u => `<th>${esc(u)}</th>`).join('')}</tr>`,
    table = `<table class="facts tfm">${head}${gs
      .map((r, i) => `<tr><th>${esc(sys.outputs[i])}</th>${r.map(g => `<td>${frac(g)}</td>`).join('')}</tr>`)
      .join('')}</table>`;
  let rga = '';
  if (sys.m === sys.p && G0.flat().every(Number.isFinite))
    try {
      const Gi = inv(G0);
      if (Gi.flat().every(Number.isFinite))
        rga = matHtml(
          'Λ',
          G0.map((r, i) => r.map((x, j) => x * Gi[j][i])),
        );
    } catch {
      rga = '';
    }
  return (
    `<h3 class="sub">${esc(T('Transfer function matrix G(s)'))}</h3>${table}` +
    `<div class="mats">${matHtml('G(0)', G0)}${rga}</div>` +
    (rga
      ? `<p class="note">${esc(T('Λ: the relative gain array. A diagonal of 1 means little interaction; elements far from 0 and 1 off the diagonal mean strong interaction.'))}</p>`
      : '')
  );
}

/** The controllability and observability of the system: the ranks of its matrices, each eigenvalue, and, for one
 *  input and one output, its canonical forms */
export function drawCo(sys: System, eigs: Complex[]) {
  const Co = ctrbMatrix(sys.A, sys.B),
    Ob = obsvMatrix(sys.A, sys.C),
    rc = rank(Co),
    ro = rank(Ob),
    n = sys.n,
    yes = (ok: boolean) => `<span class="${ok ? 'yes' : 'no'}">${ok ? '○' : '×'}</span>`,
    verdict = (ok: boolean, good: string, bad: string, r: number) =>
      `<span class="${ok ? 'yes' : 'no'}">${esc(ok ? good : bad)}</span> (${esc(T('rank {r} of {n}', { r, n }))})`;
  let html =
    `<table class="facts">${row(T('Controllability'), verdict(rc === n, T('Controllable'), T('Not controllable'), rc))}` +
    `${row(T('Observability'), verdict(ro === n, T('Observable'), T('Not observable'), ro))}</table>` +
    `<table class="eig"><tr><th>λ</th><th>${esc(T('Controllable'))}</th><th>${esc(T('Observable'))}</th></tr>` +
    modes(sys, eigs)
      .map(
        o =>
          `<tr><td>${esc(fmtComplex(o.lam.re, o.lam.im).replace(/ \+ /, ' ± '))}</td><td>${yes(o.controllable)}</td><td>${yes(o.observable)}</td></tr>`,
      )
      .join('') +
    `</table><div class="mats" style="margin-top:10px">${matHtml(T('Controllability matrix'), Co)}${matHtml(T('Observability matrix'), Ob)}</div>`;
  const forms: { key: 'controllable' | 'observable'; title: string; note: string; not: string; ok: boolean }[] = [
    {
      key: 'controllable',
      title: T('Controllable canonical form'),
      note: T('Equivalent to this system when it is controllable.'),
      not: T('This system is not controllable: this form only has the same transfer function.'),
      ok: rc === n,
    },
    {
      key: 'observable',
      title: T('Observable canonical form'),
      note: T('Equivalent to this system when it is observable.'),
      not: T('This system is not observable: this form only has the same transfer function.'),
      ok: ro === n,
    },
  ];
  if (sys.m === 1 && sys.p === 1) {
    const g = transferFunction(sys, 0, 0),
      made = forms.map(f => ({ ...f, r: realize(g.num, g.den, f.key) }));
    html +=
      `<div class="forms">` +
      made
        .map(
          f =>
            `<div><h3>${esc(f.title)}</h3><div class="mats">${matHtml('A', f.r.A)}${matHtml('B', f.r.B)}${matHtml('C', f.r.C)}${matHtml('D', f.r.D)}</div>` +
            `<p class="note">${esc(f.ok ? f.note : f.not)}</p>` +
            `<button type="button" data-form="${f.key}">${esc(T('Use these matrices'))}</button></div>`,
        )
        .join('') +
      `</div>`;
    $('coInfo').innerHTML = html;
    $('coInfo')
      .querySelectorAll<HTMLButtonElement>('button[data-form]')
      .forEach(b => b.addEventListener('click', () => useMatrices(made.find(f => f.key === b.dataset.form)!.r)));
  } else
    $('coInfo').innerHTML =
      html + `<p class="note">${esc(T('The canonical forms are shown for a system of one input and one output.'))}</p>`;
}

/** Shows the state feedback: the gain K, the poles of the closed loop and its characteristic polynomial, and the
 *  largest input of the response (of the model before linearization too, if shown) */
export function drawFeedback(
  sys: System,
  K: Mat,
  closedEigs: Complex[],
  maxU: number[],
  maxUnl: number[] | null,
  servo = false,
  lqr: LqrInfo | null = null,
  sampled = false,
) {
  // with the integrator the poles are those of the augmented system, and so is the polynomial
  const p = servo ? fromRoots(closedEigs) : charPoly(sub(sys.A, mul(sys.B, K))),
    big = Math.max(...p.map(Math.abs)),
    clean = p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c)),
    rowsU = sys.inputs
      .map(
        (u, i) =>
          `<tr><th>max |${esc(u)}|</th><td>${fmt(maxU[i])}</td>${maxUnl ? `<td>${fmt(maxUnl[i])}</td>` : ''}</tr>`,
      )
      .join('');
  const lqrRows = lqr
    ? `<tr><th>${esc(T('Least cost J = x(0)ᵀP x(0)'))}</th><td colspan="2">${fmt(lqr.J)}</td></tr>` +
      (lqr.rd
        ? `<tr><th>${esc(T('Smallest |1 + K(jωI − A)⁻¹B|'))}</th><td colspan="2">${fmt(lqr.rd.min)}${
            Number.isFinite(lqr.rd.w) ? ` (ω = ${fmt(lqr.rd.w)})` : ' (ω → ∞)'
          }</td></tr>`
        : '')
    : '';
  $('fbInfo').innerHTML =
    `<div class="mats">${lqr ? matHtml('P', lqr.P) : ''}${matHtml('K', K)}</div>` +
    `<table class="facts">` +
    lqrRows +
    (sampled
      ? `<tr><th></th><td colspan="2">${esc(T('The poles are in the panel of the digital control.'))}</td></tr>`
      : `<tr><th>${esc(T('Poles of the closed loop'))}</th><td colspan="2">${list(closedEigs)}</td></tr>` +
        `<tr><th>${servo ? esc(T('Characteristic polynomial')) : 'det(sI − A + BK)'}</th><td colspan="2">${polyHtml(clean)}</td></tr>`) +
    (maxUnl ? `<tr><th></th><td>${esc(T('linear model'))}</td><td>${esc(T('before linearization'))}</td></tr>` : '') +
    rowsU +
    `</table>`;
}

/** What the panel shows of an optimal regulator: the solution P of the Riccati equation, the least cost for the
 *  initial state, and for one input the smallest return difference with the ω where it is least */
export interface LqrInfo {
  P: Mat;
  J: number;
  rd: { min: number; w: number } | null;
}

/** Adds the servo to the panel of the state feedback: N or the gain of the integrator, the output followed, and the
 *  measures of its response with the specifications met (✓) or not (✗) */
export function drawServo(
  sys: System,
  s: Servo,
  m: ServoMeasures,
  st: Settings,
  nl: ServoMeasures | null,
  others: { name: string; v: number; nl: number | null }[] | null = null,
) {
  const many = sys.m > 1 || s.tracks.length > 1,
    out = s.tracks.length > 1 ? s.tracks.map(i => sys.outputs[i]).join(', ') : sys.outputs[s.track],
    gain = many
      ? `<tr><th></th><td colspan="2"><div class="mats">${
          s.mode === 'precomp'
            ? matHtml('N', s.Nm!)
            : matHtml(
                'K<sub>I</sub> = −K<sub>z</sub>',
                s.Kz!.map(r => r.map(x => -x)),
              )
        }</div></td></tr>`
      : s.mode === 'precomp'
        ? `<tr><th>N</th><td colspan="2">${fmt(s.N!)}</td></tr>`
        : `<tr><th>k<sub>I</sub> = −k<sub>z</sub></th><td colspan="2">${fmt(-s.kz!)}</td></tr>`,
    cell = (v: number, unit = '') => (Number.isFinite(v) ? `${fmt(v)}${unit}` : '—'),
    check = (v: number, lim: number) =>
      Number.isFinite(lim) ? (Number.isFinite(v) && v <= lim ? ' <b class="ok">✓</b>' : ' <b class="ng">✗</b>') : '',
    row = (name: string, f: (x: ServoMeasures) => number, lim = NaN, unit = '') =>
      `<tr><th>${name}</th><td>${cell(f(m), unit)}${check(f(m), lim)}</td>${
        nl ? `<td>${cell(f(nl), unit)}${check(f(nl), lim)}</td>` : ''
      }</tr>`;
  $('fbInfo').insertAdjacentHTML(
    'beforeend',
    `<table class="facts servo">` +
      gain +
      `<tr><th>${esc(T('Output followed'))}</th><td colspan="2">${esc(out)}${
        s.tracks.length > 1 ? ` (${esc(T('the reference to {name}', { name: sys.outputs[s.track] }))})` : ''
      }</td></tr>` +
      (nl ? `<tr><th></th><td>${esc(T('linear model'))}</td><td>${esc(T('before linearization'))}</td></tr>` : '') +
      row(esc(T('Final value')), x => x.final) +
      (others ?? [])
        .map(
          o =>
            `<tr><th>${esc(T('Final value of {name}', { name: o.name }))}</th><td>${fmt(o.v)}</td>${o.nl !== null ? `<td>${fmt(o.nl)}</td>` : ''}</tr>`,
        )
        .join('') +
      // an error below the accuracy of the response is shown as 0
      row(esc(T('Error r − y at the end')), x =>
        Math.abs(x.error) < 1e-6 * Math.max(1, Math.abs(x.final)) ? 0 : x.error,
      ) +
      row(esc(T('Overshoot (%)')), x => x.overshoot, st.spec.overshoot) +
      row(esc(T('Rise time (s)')), x => x.rise) +
      row(esc(T('Settling time (s)')), x => x.settling, st.spec.settling) +
      sys.inputs.map((u, j) => row(`max |${esc(u)}|`, x => x.maxU[j], st.spec.umax)).join('') +
      `</table>` +
      `<p class="note">${esc(T('Measured over the response shown, before the disturbance starts: the overshoot and the settling time against its value at the end (— : not settled by then).'))}</p>`,
  );
}

/** Shows the observer: its gain L (and the weights of the outputs used), its poles and characteristic polynomial,
 *  the largest estimation error at the end; with a control, the poles of the whole loop and the controller from
 *  each measured output to the input as a transfer function */
export function drawObserver(sys: System, o: Observer, s: Servo | null, loop: Complex[] | null, r: ObserverResponse) {
  const p = fromRoots(eig(o.Ao)),
    big = Math.max(...p.map(Math.abs)),
    clean = p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c)),
    // an error below the accuracy of the response (relative to the size of the state) is shown as 0
    err = sys.states.map((_, i) => {
      const e = Math.abs(r.x.at(-1)![i] - r.xhat.at(-1)![i]),
        size = Math.max(1, ...r.x.map(x => Math.abs(x[i])));
      return e < 1e-6 * size ? 0 : e;
    }),
    rowsTf =
      s && s.K
        ? (() => {
            const c = controllerSystem(sys, s, o);
            return sys.outputs
              .map((y, j) => {
                const tf = transferFunction(c, 0, j);
                return `<tr><th>${esc(T('Controller from {y} to {u}', { y, u: sys.inputs[0] }))}</th><td colspan="2"><span class="frac"><span>${polyHtml(tf.num)}</span><span>${polyHtml(tf.den)}</span></span></td></tr>`;
              })
              .join('');
          })()
        : '';
  $('obsInfo').innerHTML =
    `<div class="mats">${matHtml('L', o.L)}</div>` +
    `<table class="facts">` +
    `<tr><th>${esc(T('Kind'))}</th><td colspan="2">${esc(o.kind === 'full' ? T('Full-order observer') : T('Reduced-order observer'))} (${esc(T('{n} states', { n: o.no }))})</td></tr>` +
    (o.g.length > 1
      ? `<tr><th>${esc(T('Weights of the outputs'))}</th><td colspan="2">[${o.g.map(v => fmt(v)).join(', ')}]</td></tr>`
      : '') +
    `<tr><th>${esc(T('Poles of the observer'))}</th><td colspan="2">${list(eig(o.Ao))}</td></tr>` +
    `<tr><th>${esc(T('Characteristic polynomial'))}</th><td colspan="2">${polyHtml(clean)}</td></tr>` +
    `<tr><th>${esc(T('|x − x̂| at the end'))}</th><td colspan="2">${err.map((e, i) => `${esc(sys.states[i])}: ${fmt(e)}`).join(', ')}</td></tr>` +
    (loop ? `<tr><th>${esc(T('Poles of the whole loop'))}</th><td colspan="2">${list(loop)}</td></tr>` : '') +
    rowsTf +
    `</table>`;
}

/** Shows the digital control: the z-plane (the eigenvalues of A_d, the poles of the sampled loop and of the
 *  observer, the unit circle), A_d and B_d, the pulse transfer function, the gains, the poles with their largest |z|
 *  (also with a plant of its own), and the update equations of the controller as a program */
export function drawDigital(
  sys: System,
  dig: Digital,
  loop: Complex[] | null,
  withPlant: Complex[] | null,
  st: Settings,
) {
  const open = eig(dig.sysd.A),
    control = !!dig.K,
    marks = [
      ...open.map(e => ({ x: e.re, y: e.im, color: loop ? OPEN_COLOR : COLORS[1] })),
      ...(loop ?? []).map(e => ({ x: e.re, y: e.im, color: COLORS[1] })),
      ...(dig.obsPoles ?? []).map(e => ({ x: e.re, y: e.im, color: OBS_COLOR })),
    ];
  drawPlot($<HTMLCanvasElement>('zPlot'), {
    marks,
    xLabel: T('Real part'),
    yLabel: T('Imaginary part'),
    plane: true,
    unit: true,
  });
  $('zNote').textContent = loop
    ? T(
        'Grey ×: the eigenvalues of A_d (e^(λT) of those of A). Red ×: the poles of the digital control system. Blue ×: the poles of the observer. Stable when every pole is inside the unit circle.',
      )
    : T('Red ×: the eigenvalues of A_d (e^(λT) of those of A). Stable when every one is inside the unit circle.');
  const i = Math.min(st.io.out, sys.p - 1),
    j = Math.min(st.io.in, sys.m - 1),
    g = transferFunction(dig.sysd, i, j),
    name = sys.m * sys.p > 1 ? `G<sub>${i + 1}${j + 1}</sub>(z)` : 'G(z)',
    clean = (p: Poly) => {
      const big = Math.max(...p.map(Math.abs));
      return p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c));
    },
    radiusRow = (zs: Complex[]) => {
      const rho = radius(zs);
      return `${fmt(rho)} <b class="${rho < 1 ? 'ok' : 'ng'}">${rho < 1 ? '✓' : '✗'}</b>`;
    },
    rowsHtml =
      row(T('Sampling period T (s)'), fmt(dig.T)) +
      row(T('Eigenvalues of A_d'), list(open)) +
      row(
        T('Pulse transfer function'),
        `${name} = <span class="frac"><span>${polyHtml(clean(g.num), 'z')}</span><span>${polyHtml(clean(g.den), 'z')}</span></span>`,
      ) +
      (control
        ? row(
            T('Design'),
            esc(
              T(
                dig.design === 'continuous'
                  ? 'In continuous time, then sampled'
                  : 'For the discrete-time model (poles as z)',
              ),
            ),
          ) + (dig.poles ? row(T('Poles of the design (z)'), list(dig.poles)) : '')
        : '') +
      (loop
        ? row(T('Poles of the digital control system'), list(loop)) +
          row(T('Largest |z| (stable below 1)'), radiusRow(loop))
        : row(T('Largest |z| (stable below 1)'), radiusRow(open))) +
      (withPlant
        ? row(T('Poles with the plant simulated'), list(withPlant)) +
          row(T('Largest |z| with the plant'), radiusRow(withPlant))
        : '');
  $('dtInfo').innerHTML =
    `<div class="mats">${matHtml('<span>A<sub>d</sub></span>', dig.sysd.A)}${matHtml('<span>B<sub>d</sub></span>', dig.sysd.B)}${
      dig.L ? matHtml('L', dig.L) : ''
    }</div>` + `<table class="facts">${rowsHtml}</table>`;
  $('codeBox').hidden = !control;
  if (control)
    $('code').textContent = controllerCode(
      dig,
      $<HTMLSelectElement>('codeLang').value === 'python' ? 'python' : 'c',
      sys,
    );
}
