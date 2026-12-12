// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Change log: one entry per version, the newest first ================= */
// en: English, ja: Japanese (the same number of items, in the same order)
export const CHANGELOG: { v: string; d: string; en: string[]; ja: string[] }[] = [
  {
    v: '0.3.0',
    d: '2026-12-12',
    en: [
      'Transfer function: the transfer function from an input to an output, with its poles and zeros (also in the complex plane), its gain at s = 0 and, for a stable system, the measures of its step response: final value, rise time (10–90 %), overshoot relative to the final value, peak time and settling time (2 %). A pole and a zero at the same place are pointed out.',
      'Controllability and observability: the ranks of the controllability and observability matrices, the test of each eigenvalue (whether its mode is moved by the inputs and seen in the outputs), and, for one input and one output, the controllable and observable canonical forms, which "Use these matrices" turns into the matrices of the system.',
      'A system written as a transfer function N(s)/D(s) (coefficients in descending powers of s), realized in the controllable or observable canonical form.',
    ],
    ja: [
      '伝達関数：入力から出力までの伝達関数と、その極と零点（複素平面の図にも）、s = 0 のゲイン、安定な系ではステップ応答の指標（最終値、立ち上がり時間（10〜90 %）、最終値に対する行き過ぎ量、行き過ぎ時間、整定時間（2 %））。極と零点が同じ位置にあるときは、そのことを示す。',
      '可制御性と可観測性：可制御行列と可観測行列のランク、固有値ごとの判定（そのモードが入力で動き、出力に現れるか）、1 入力 1 出力の系では可制御正準形と可観測正準形。「この行列を使う」でそれを系の行列にできる。',
      '伝達関数 N(s)/D(s)（係数を s の降べきの順に書く）で系を入れる。可制御正準形か可観測正準形で実現する。',
    ],
  },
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
