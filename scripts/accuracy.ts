// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Numerical accuracy of LambdaPhi: every computation compared with an exact solution or with an independent reference
// (scripts/accuracy-cases.ts). Prints the tables of the section "Results" of ACCURACY.md (or, with --lang=ja, of
// ACCURACY.ja.md) as Markdown.
// Usage: npm run accuracy [-- --lang=ja]   (a few seconds)
import * as A from './accuracy-cases.ts';
import { REF, referenceErrors } from '../tests/reference/compare.ts';

const ja = process.argv.includes('--lang=ja');
const e = (x: number) =>
  x === 0
    ? '0'
    : x
        .toExponential(1)
        .replace('e', '×10^')
        .replace(/\^(-?\d+)$/, '<sup>$1</sup>');
const tr = (en: string, j: string) => (ja ? j : en);
const out: string[] = [];
// a table: its title, its head and its rows
function table(title: string, head: string[], rows: string[][]) {
  // a | in a cell is written \|
  const cells = (r: string[]) => `| ${r.map(x => x.replace(/\|/g, '\\|')).join(' | ')} |`;
  out.push(`### ${title}`, '', cells(head), `| ${head.map(() => '---').join(' | ')} |`);
  for (const r of rows) out.push(cells(r));
  out.push('');
}
const case_ = tr('Case', '例'),
  err = tr('Relative error', '相対誤差');

table(
  tr('Matrix exponential e^{At}', '行列指数関数 e^{At}'),
  [case_, err],
  A.EXPM_CASES.map(k => [k.name, e(A.expmError(k))]),
);
table(
  tr('Time response (against the analytic solution)', '時間応答（解析解と比べる）'),
  [case_, tr('Largest error / largest |y|', '最大誤差 / |y| の最大値')],
  A.TIME_CASES.map(k => [k.name, e(A.timeError(k))]),
);
table(
  tr('Eigenvalues (against the known spectrum)', '固有値（既知の固有値と比べる）'),
  [case_, tr('Largest error / max(1, |λ|)', '最大誤差 / max(1, |λ|)')],
  A.EIG_CASES.map(k => [k.name, e(A.eigError(k))]),
);
const tf = A.tfError();
table(
  tr(
    'Transfer function of (s + 3)/((s + 1)(s + 2)(s + 4)) in a random state basis',
    '状態の基底を変えた (s + 3)/((s + 1)(s + 2)(s + 4)) の伝達関数',
  ),
  [tr('Quantity', '量'), err],
  [
    [tr('Coefficients of N(s), D(s)', 'N(s)、D(s) の係数'), e(tf.coef)],
    [tr('Zero', '零点'), e(tf.zero)],
    [tr('Gain at s = 0', 's = 0 のゲイン'), e(tf.dc)],
  ],
);
table(
  tr('Measures of the step response of ωn²/(s² + 2ζωn s + ωn²)', 'ωn²/(s² + 2ζωn s + ωn²) のステップ応答の指標'),
  [
    case_,
    tr('Overshoot (percentage points)', '行き過ぎ量（ポイント）'),
    tr('Peak time', '行き過ぎ時間'),
    tr('Rise time', '立ち上がり時間'),
    tr('Settling time', '整定時間'),
  ],
  A.MEASURE_CASES.map(k => {
    const m = A.measureError(k);
    return [k.name, e(m.overshoot), e(m.peak), e(m.rise), e(m.settling)];
  }),
);
table(
  tr('Pole placement (the eigenvalues of A − BK against the poles asked for)', '極配置（A − BK の固有値と指定した極）'),
  [case_, tr('Largest error / |pole|', '最大誤差 / |極|')],
  [
    ...A.PLACE_CASES.map(k => [k.name, e(A.placeError(k))]),
    [
      tr('observer of the cart inverted pendulum → −6, −7, −8, −9', '台車型倒立振子のオブザーバ → −6, −7, −8, −9'),
      e(A.observerError()),
    ],
  ],
);
const lq = A.lqrErrors();
table(
  tr('Optimal control (LQR)', '最適制御（LQR）'),
  [case_, err],
  [
    [tr('scalar a = b = q = r = 1: P = 1 + √2', 'スカラー a = b = q = r = 1：P = 1 + √2'), e(lq.scalar)],
    [
      tr(
        'double integrator, Q = I, R = 1: P = [√3 1; 1 √3], K = [1 √3]',
        '二重積分器、Q = I、R = 1：P = [√3 1; 1 √3]、K = [1 √3]',
      ),
      e(lq.double),
    ],
    [
      tr(
        'cart inverted pendulum, Q = I, R = 1: residual of the Riccati equation / max |P|',
        '台車型倒立振子、Q = I、R = 1：リッカチ方程式の残差 / |P| の最大値',
      ),
      e(lq.riccati),
    ],
  ],
);
const bd = A.bodeError(),
  mg = A.marginError();
table(
  tr('Discretization, frequency response and margins', '離散化、周波数応答と余裕'),
  [tr('Quantity', '量'), tr('Error', '誤差')],
  [
    [
      tr(
        'Zero-order hold A_d, B_d (double integrator, 1/(s + 2), T = 0.1), relative',
        '零次ホールドの A_d、B_d（二重積分器、1/(s + 2)、T = 0.1）、相対',
      ),
      e(A.c2dError()),
    ],
    [tr('Bode plot of ζ = 0.1, ωn = 2: gain (dB)', 'ζ = 0.1、ωn = 2 のボード線図：ゲイン (dB)'), e(bd.mag)],
    [tr('Bode plot of ζ = 0.1, ωn = 2: phase (°)', 'ζ = 0.1、ωn = 2 のボード線図：位相 (°)'), e(bd.phase)],
    [tr('L = 2/(s(s + 1)(s + 2)): gain margin (dB)', 'L = 2/(s(s + 1)(s + 2))：ゲイン余裕 (dB)'), e(mg.gm)],
    [tr('… its phase crossover ω, relative', '… 位相交差の ω、相対'), e(mg.wpc)],
    [tr('… phase margin (°)', '… 位相余裕 (°)'), e(mg.pm)],
    [tr('… its gain crossover ω, relative', '… ゲイン交差の ω、相対'), e(mg.wgc)],
  ],
);
table(
  tr('Modes, eigenvectors and the model before linearization', 'モード、固有ベクトル、線形化前のモデル'),
  [case_, err],
  [
    [
      tr(
        'sum of the modes against e^{At} x(0) (7 × 7, real and complex modes)',
        'モードの和と e^{At} x(0)（7 × 7、実数と複素数のモード）',
      ),
      e(A.modesError()),
    ],
    [tr('eigenvector of −1 of [0 1; −2 −3]', '[0 1; −2 −3] の −1 の固有ベクトル'), e(A.eigenvectorError())],
    [
      tr(
        'cart inverted pendulum before linearization against 16 times the steps',
        '線形化前の台車型倒立振子と 16 倍の刻み',
      ),
      e(A.nonlinearError()),
    ],
  ],
);
// against python-control and slycot (tests/reference, npm run reference)
const refs = referenceErrors(),
  d = (x: number | undefined) => (x === undefined ? '—' : e(x)),
  v = REF.versions;
table(
  tr(
    `Against python-control ${v.control} (slycot ${v.slycot}, NumPy ${v.numpy}, SciPy ${v.scipy}): matrices and designs`,
    `python-control ${v.control}（slycot ${v.slycot}、NumPy ${v.numpy}、SciPy ${v.scipy}）と比べる：行列と設計`,
  ),
  [
    case_,
    tr('Eigenvalues', '固有値'),
    'e^A',
    'G(jω)',
    'G(0)',
    tr('LQR K', 'LQR の K'),
    tr('LQR P', 'LQR の P'),
    tr('LQR poles', 'LQR の極'),
    tr('Zero-order hold', '零次ホールド'),
    tr('Ackermann K', 'アッカーマンの K'),
    tr('Ranks', 'ランク'),
  ],
  refs.map(r => [
    r.name,
    e(r.eig),
    e(r.expm),
    e(r.freq),
    d(r.dcgain),
    e(r.lqrK),
    e(r.lqrP),
    e(r.lqrPoles),
    e(r.c2d),
    d(r.place),
    r.ranks ? tr('same', '同じ') : tr('differ (tolerance)', '異なる（許容誤差）'),
  ]),
);
table(
  tr(
    'Against python-control: step response (its 2 000 001 points) and stability margins',
    'python-control と比べる：ステップ応答（2 000 001 点）と安定余裕',
  ),
  [
    case_,
    tr('Overshoot (points)', '行き過ぎ量（ポイント）'),
    tr('Peak time', '行き過ぎ時間'),
    tr('Rise time', '立ち上がり時間'),
    tr('Settling time', '整定時間'),
    tr('Spacing of its points / settling time', '点の間隔 / 整定時間'),
    tr('Gain margin (dB)', 'ゲイン余裕 (dB)'),
    tr('Phase margin (°)', '位相余裕 (°)'),
    tr('Crossovers', '交差周波数'),
  ],
  refs.map(r => [
    r.name,
    d(r.overshoot),
    d(r.peakTime),
    d(r.rise),
    d(r.settling),
    d(r.stepGrid),
    d(r.gm),
    d(r.pm),
    d(r.crossovers),
  ]),
);
console.log(out.join('\n'));
