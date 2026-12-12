// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Change log: one entry per version, the newest first ================= */
// en: English, ja: Japanese (the same number of items, in the same order)
export const CHANGELOG: { v: string; d: string; en: string[]; ja: string[] }[] = [
  {
    v: '0.2.0',
    d: '2026-12-12',
    en: [
      'The cart inverted pendulum before linearization: "Compare with the model before linearization" draws its response (dotted) with that of the linearized model, so that the two can be compared for small and large angles.',
      'Motion: the cart inverted pendulum, the mass-spring-damper and the DC motor drawn in the state at a time of the response, with a slider for the time and a Play button (the model before linearization drawn pale behind).',
      'Phase plane: the trajectory of two states chosen on its axes; for a system of two states, also the arrows of dx/dt without input and the directions of the eigenvectors of the real eigenvalues.',
    ],
    ja: [
      '線形化する前の台車型倒立振子：「線形化する前のモデルと比べる」で、その応答（点線）を線形化したモデルの応答と重ねて描く。小さい角度と大きい角度で比べられる。',
      '動き：台車型倒立振子、ばね・質量・ダンパ、DC モーターを、応答のある時刻の状態で描く。時刻のスライダーと再生ボタンがある（線形化する前のモデルは後ろに薄く描く）。',
      '位相面：軸に選んだ 2 つの状態の軌道。状態が 2 つの系では、入力がないときの dx/dt の矢印と、実数の固有値の固有ベクトルの向きも描く。',
    ],
  },
  {
    v: '0.1.0',
    d: '2026-12-12',
    en: [
      'First version: enter the matrices A, B, C, D of a state equation (or pick an example system and its parameters), and see the time response of the states and outputs and the eigenvalues of A in the complex plane.',
      'The example systems: a DC motor, a mass-spring-damper and a cart inverted pendulum (linearized about the upright position).',
      'Inputs: none (zero-input response from the initial state), step, impulse and sine, applied to one input of the system.',
      'Links: the address of the page (#lang=…&s=…) holds the language and the settings, so that a link opens the same state; a page of the textbook can open a state in a running page.',
    ],
    ja: [
      '最初の版：状態方程式の行列 A・B・C・D を入れる（または例の系とそのパラメータを選ぶ）と、状態と出力の時間応答と、A の固有値の複素平面の図が見える。',
      '例の系：DC モーター、ばね・質量・ダンパ、台車型倒立振子（直立の位置で線形化）。',
      '入力：なし（初期状態からの零入力応答）、ステップ、インパルス、正弦波。系の 1 つの入力に加える。',
      'リンク：ページのアドレス（#lang=…&s=…）が言語と設定を持つので、リンクで同じ状態を開ける。教科書のページから、開いているページに状態を送れる。',
    ],
  },
];
