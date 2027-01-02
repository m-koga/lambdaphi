<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
<img src="src/icon.svg" width="96" alt="LambdaPhi のアイコン">

# LambdaPhi — 現代制御シミュレーター

[English](README.md) | 日本語

LambdaPhi は、ブラウザで動く状態方程式のシミュレーターです。現代制御（状態空間法）の講義と、その教科書『動かしてわかる現代制御』のために作りました。名前は固有値 λ と遷移行列 Φ に由来します。古典制御の [SigmaOmega](https://github.com/m-koga/sigmaomega) の姉妹のアプリで、同じ作り方・同じ画面です。公開するページは `index.html` 1 ファイルで完結しています（数式の組版に MathJax を CDN から読み込みます）。このファイルは `src/` のソースからビルドします。

## 主な機能

### 系の設定

- **制御対象**：物理パラメータと概略図をもつ例の系（直流モーター、質量・ばね・ダンパ系、倒立位置で線形化した台車型倒立振子、動作点で線形化した 2 つのポンプの 4 タンク系）、または行列 A, B, C, D を `[0 1; -2 -3]` の形で入力（式と `pi` が使える）。「行列として編集」で例の系の行列を写して編集できます。伝達関数 N(s)/D(s) で入力し、正準形で実現することもできます。
- **制御器**：なし、状態フィードバック u = −Kx + v、またはサーボ系（前置補償か積分器）。K は極配置、直接入力、LQR で決めます。オブザーバとディジタル制御を加えられます（[設計](#設計)）。
- **目標値（入力）**：初期状態 x(0) からの、入力なし・ステップ・インパルス・正弦波（1 つの入力に加える）。サーボ系ではステップ・ランプ・正弦波の目標値。
- **外乱・観測ノイズ・操作量の飽和**：制御対象の入力に加わるステップか正弦波の外乱、出力の観測ノイズ、制御器が計算した各入力を ±u_max に制限（すべてのシミュレーションで。アンチワインドアップなし）。
- **メニュー「系の設定」**：SigmaOmega と同じく、設定の区画を 1 つずつ表示します（制御対象、制御器、目標値（入力）、外乱、観測ノイズ、操作量の飽和、設計仕様）。
- **ブロック線図**：系全体（制御対象、状態フィードバックとオブザーバを含む制御器、目標値、外乱、ノイズ、零次ホールド）を、設定が使う部分だけで描きます。部分をクリックするとその設定を表示します。

### 時間応答と動き

- **時間応答**：状態・出力・入力。標本時刻での解は厳密です（入力の生成器とつないだ系の行列指数関数）。
- **線形化の前**：台車型倒立振子の運動方程式そのものの応答（ルンゲ・クッタ法）を、線形化したモデルの応答の横に点線で描きます（制御をかけたときも）。
- **アニメーション**：振子、質量・ばね・ダンパ系、直流モーターを応答のある時刻の姿で描きます（スライダー、再生）。
- **位相面**：2 つの状態の軌跡。状態が 2 つのときは dx/dt の矢印と固有ベクトルの方向も。
- **比較・リセット**（SigmaOmega と同じ）：時間応答を名前を付けて 4 つまで保持し、今の応答の下に灰色で描きます。

### 解析

- **極と零点**：1 つの複素平面に A の固有値（×）と、選んだ伝達関数の零点（○）。固有値の表とその意味する安定性、零点の表。可制御でない固有値は破線の四角、可観測でない固有値は破線のひし形で囲みます（カルマンの正準分解）。
- **伝達関数**：1 つの入力から 1 つの出力への伝達関数と、多入力多出力の伝達関数行列。
- **可制御性と可観測性**：2 つの行列のランク、固有値ごとの判定、可制御正準形と可観測正準形（「この行列を使う」）。
- **モード（固有モード）**：x(0) からの自由運動（A、A − BK、または積分器を含むループの）をモードの和 cᵢ e^{λᵢt} vᵢ で表します。固有値・固有ベクトル・係数 c = V⁻¹ x(0) の表、状態か出力の各モードの動きとその和の図、固有ベクトルを x(0) にするボタン。ジョルダンブロックを見分けます。
- **周波数応答（ボード線図）**：制御対象、閉ループ、入力で切ったループ（状態フィードバック、積分型サーボ系、オブザーバ）のゲインと位相、ループのゲイン余裕と位相余裕。
- **計算の途中（手計算）**：ほかの区画の結果を手で求める道筋を、設定の系の数値で 1 段ずつ示します。特性多項式と固有値、余因子行列による伝達関数 C(sI − A)⁻¹B + D（打ち消し合う根を明示）、ブロックごとの可制御行列・可観測行列とそのランク、アッカーマンの公式による極配置と同一次元オブザーバのゲイン（閉ループの多項式の確かめ付き）。手計算の確かめに使います。
- **座標変換 x = Tz**：モード正準形、可制御・可観測正準形、または入力した T。z での行列、変わらない固有値・伝達関数・ランク、応答の状態 z(t) = T⁻¹x(t)。
- **リアプノフ関数 V(x) = xᵀPx**：A または閉ループについて FᵀP + PF = −Q から P、その固有値と判定、自由運動に沿った V、状態が 2 つのときはその等高線。
- **区画の数式**（行列・多項式・伝達関数）は SigmaOmega と同じく MathJax で TeX として組みます（ネットワークがないときは HTML のまま表示）。

### 設計

- **状態フィードバック** u = −Kx + v：K を閉ループの極から配置（アッカーマンの公式、1 入力）するか直接入力。閉ループをすべての表示に反映し（線形化の前のモデルにも）、図の上で極をドラッグでき、K・det(sI − A + BK)・最大の |u| を区画に表示します。どのゲインでも動かない固有値は、極の中に書いてあればそのまま残して残りを配置します。そのような極はドラッグできません。
- **サーボ系**：前置補償 u = −Kx + Nr、または拡大系で設計した積分器 u = −Kx + kI∫(r − y)dt。パラメータがモデルと異なる**制御対象**も使えます。
- **最適制御（LQR）**：重み Q, R（対角の行か行列。多入力も）から K を求め、リカッチ方程式の解 P、最小のコスト x(0)ᵀP x(0)、1 入力では最小の還送差 |1 + K(jωI − A)⁻¹B| を表示します。積分器を含む場合も、誤差の積分に重みを付けて設計できます。
- **オブザーバ**：同一次元と最小次元（推定値を状態と並べて描き、極をドラッグできる）、推定値を使う制御（全体のループの極、伝達関数としての制御器）、推定誤差 e = x − x̂ の時間変化、全体のループの極の分離。
- **多入力多出力**：伝達関数行列と直流ゲイン G(0)、相対ゲイン行列。多入力の極配置（最小のゲインを探す、または教科書と同じく重み g で入力をまとめる）。複数の出力に追従するサーボ系（直流ゲインの逆行列による前置補償、または出力ごとの積分器）を、極配置・直接入力・LQR で設計。
- **ディジタル制御**：零次ホールドで標本化した制御対象（A_d, B_d、単位円とともに z 平面に描く固有値 e^{λT}、パルス伝達関数）。標本時刻ごとに動く制御器を、連続時間で設計して標本化するか、離散時間のモデルで設計（z での極、有限整定、離散時間の LQR、同一次元オブザーバ）。1 標本の遅れと A/D 変換の分解能。標本化したループの極。連続時間の制御の応答を並べて表示。制御器の更新式を C か Python のプログラムとして出力。
- **設計仕様**：オーバーシュート、立ち上がり時間、整定時間、最後の誤差、最大の |u|、極の減衰比 ζ と実部（≤ −σ）を、区画「設計仕様」で ✓ か ✗ で判定します。許される極の領域を固有値の図に、オーバーシュートと整定時間の限界をサーボ系の時間応答に描きます。
- **代表極（2 次系近似）**：閉ループの代表極の ζ・ωn から 2 次系の公式が予測するオーバーシュート・行き過ぎ時間・整定時間・立ち上がり時間を、応答のものと並べて表示します。近似が成り立つか（ほかの極がどれだけ遠いか）、近似の応答の図。ζ・ωn（または設計仕様）から配置する極を求め、ボタン 1 つで状態フィードバックで配置します。
- **パラメータを変えたときの極の軌跡**：1 つのパラメータを 1/100 倍から 100 倍まで変えたときの閉ループの極（SigmaOmega のパラメータ根軌跡に当たる）。設計を保ったゲイン K × k、ρ ごとに設計し直す LQR の重み R × ρ、または制御器を保った例の系のパラメータ（ロバスト性）。軌跡を指すと値と極を読み、クリックで設定に入れます。
- **パラメータの掃引**：1 つのパラメータ（ゲイン K × k、LQR の重み R × ρ、例の系のパラメータ）の 8 個までの値で設定を実行し、応答を重ねて描き、極・安定性・オーバーシュート・整定時間・最大の |u|・設計仕様の表を作ります。行をクリックするとその値を設定に入れます。

### 演習

メニュー「演習」は、すべての演習を話題ごとに講義の順で並べます。選ぶとその区画を図の区画の一番上に表示します。どの演習も演習の番号から作ります（同じ番号なら同じ問題）。

- **自己採点の演習**（15 種類）：平衡点まわりの線形化、行列指数関数と零入力応答、固有値と安定性、状態方程式の伝達関数、2 次系の仕様、可制御性と可観測性、状態フィードバックによる極配置、積分型サーボ系のゲイン、オブザーバのゲイン、オブザーバを使うループの極、1 次系の LQR、零次ホールドによる離散化、離散時間系の安定性、有限整定制御、相対ゲイン行列。番号ごとに手で解く問題を作り、答えを判定し、解き方を数値とともに 1 段ずつ示し、「シミュレーターで確かめる」で問題の系を設定に入れます。
- **設計課題**（採点付き）：直流モーターの積分型サーボ系、オブザーバを使う状態フィードバック、台車型倒立振子（線形化の前のモデルでも確かめる）、ディジタル制御。番号ごとに制御対象と条件が変わり、課題の区画が変更のたびに要求と仕様を判定し（✓/✗）、「参考の設計」で課題を満たす設計を入れます。

### ファイルと書き出し

- **リンクとファイル**（メニュー「ファイル」、SigmaOmega と同じ）：「リンクをコピー」で設定をアドレス（`#lang=…&s=…`）に入れ、「ファイルに保存」「ファイルを開く」で JSON ファイルを使い、「初期値に戻す」。もう一度開いたリンクは、動いているページを切り替えます。
- **例題の名前と課題文**：設定と一緒に名前と問題文を書き、ファイルとリンクに保存し、例題を開くとページ上部の帯に表示します。
- **結果の書き出し**（メニュー「ファイル」）：時間応答・固有値と極・周波数応答の CSV、設定と設計の行列の MATLAB/Octave か Python（NumPy）のスクリプト、ブロック線図の PNG か SVG、どの図も PNG 画像（指している図のボタン）。

### 画面と配置

- **メニューバー**：SigmaOmega と同じ順（ファイル、表示する図、系の設定、解析・設計、演習、表示の設定）。すべてが 1 行に収まるときはメニューのアイコンを表示し、狭い画面では短い名前にします。
- **区画**：「表示する図」で表示する区画を選びます（初めは時間応答、ブロック線図、状態方程式。リンクとファイルに保存）。解析と設計の区画は「解析・設計」で選びます。区画の × で閉じます。
- **配置**：SigmaOmega と同じく、⠿ で区画を動かし（1 段に横 4 つまで）、区画の下の縁で図の高さを、2 つの区画の境で幅を、設定パネルの右の縁でその幅を変えます。≪ で設定パネルを細いボタンにたたみ、⇔ でウィンドウの半分まで広げます。⇤（または設定パネルへのドラッグ）で区画を設定パネルの下に置き、⇥ で戻します。⧉ で区画・設定の区画・利用者マニュアルをブラウザの別のウィンドウに出し、そこでも更新します（↩ で戻す）。プリセットの 1 列・2 列・横一列。配置はブラウザに保存し、「表示の設定」の「配置を元に戻す」で最初の配置に戻します。ウィンドウが許す限り、区画は設定パネルの右に置きます（先に設定パネルが狭くなる）。
- **図の拡大とツールチップ**：ホイールで拡大（Shift で横だけ、Alt で縦だけ）、ドラッグで移動、ダブルクリックで全体表示。指している図に ＋ − 全体表示 PNG のボタン。ポインターに近い点の値と線の名前をツールチップに表示します。
- **スマートフォン**：下のバーで設定と図を切り替えます。
- **アイコン**：濃い青緑に Λ と Φ（`src/icon.svg`）。ヘッダー、ファビコン、ホーム画面のアイコン。

### 使い方と言語

- **利用者マニュアル**：ページ（メニューバーの右端の「使い方」）と、Markdown の [docs/manual](docs/manual/)。はじめての操作、画面、系の設定、区画の読み方、制御の設計、設計課題と自己採点の演習、保存と共有、教科書について、それぞれの言語のページのスクリーンショットとともに説明しています：[manual.ja.md](docs/manual/manual.ja.md)、[manual.en.md](docs/manual/manual.en.md)、[manual.fr.md](docs/manual/manual.fr.md)、[manual.de.md](docs/manual/manual.de.md)、[manual.es.md](docs/manual/manual.es.md)、[manual.pt.md](docs/manual/manual.pt.md)、[manual.ru.md](docs/manual/manual.ru.md)、[manual.zh.md](docs/manual/manual.zh.md)、[manual.ko.md](docs/manual/manual.ko.md)、[manual.th.md](docs/manual/manual.th.md)。
- **多言語**：日本語、英語、中国語（簡体字）、韓国語、タイ語、フランス語、ドイツ語、スペイン語、ポルトガル語、ロシア語。SigmaOmega と同じ 10 言語です（右上で切り替え。初めはブラウザの言語に合わせ、対応していなければ英語。選んだ言語はブラウザに保存）。
- **教科書**：教科書『動かしてわかる現代制御』（`m-koga/lambdaphi-textbook`）のリンクは、例題や問題の状態でページを開きます。教科書の Web 版は LambdaPhi の計算の層（`lambdaphi-core.js`）で計算します。

## 使い方

LambdaPhi は次の 3 つの方法で使えます。

- **オンライン**：<https://m-koga.github.io/lambdaphi/>（GitHub Pages。リリースごとに更新）。スマートフォンやパソコンでは、アプリとしてインストールできます（ホーム画面に追加、またはブラウザのメニューの「インストール」）。
- **ダウンロード**：各[リリース](https://github.com/m-koga/lambdaphi/releases)に、シミュレーター全体を 1 ファイルにした `index.html` があります。保存してブラウザで開きます。`lambdaphi-site-vX.Y.Z.zip` は自分のサーバーに置くためのサイト一式（ページ、マニフェスト、アイコン）、`lambdaphi-core.js`・`.mjs`（とその型 `.d.ts`・`.d.mts`）はほかのページやプログラムで使う計算の層です（[REUSE.md](REUSE.md)）。
- **ソースから**：`npm ci && npm run build` の後、`index.html` を開きます。

ページはフォントと数式の組版（MathJax）をインターネットから読み込みます。接続がなくても動きますが、フォントはパソコンのものになり、数式は HTML のまま表示されます。

### ほかのツールとの比較

LambdaPhi は現代制御の学習のためのシミュレーターです。インストールなしにブラウザで動き、すべての区画が設定と連動し、手計算の道筋を系の数値で示し、演習を自動で採点します。対象は講義で扱う小さな系（状態が 8 つ程度まで）です。大きな系、データからのモデル同定、非線形の設計、カルマンフィルタ、H∞ 制御やモデル予測制御、実機のためのコード生成には、MATLAB（Control System Toolbox）、GNU Octave（control パッケージ）、Python（python-control）、Julia（ControlSystems.jl）、Scilab などの汎用のツールを使ってください。設定と設計の行列は MATLAB/Octave か Python のスクリプトとして、ディジタル制御器の更新式は C か Python のプログラムとして書き出せます。

### LambdaPhi の引用

文献として引用するときは [CITATION.cff](CITATION.cff) を使ってください（GitHub では *Cite this repository* として表示されます）。リリースごとの版番号と日付で生成しています。

仕様の全体（画面、設定、表示、演習、ファイル、計算方法、非機能要件、開発とテスト）は [SPEC.ja.md](SPEC.ja.md)（[English](SPEC.md)）にあります。書かれている動作が変わる変更をしたら、両方の言語で更新してください。

数値精度（計算方法、厳密解や独立した参照値との比べ方、その結果）は [ACCURACY.ja.md](ACCURACY.ja.md)（[English](ACCURACY.md)）にあります。

時間効率（ページを開くまで、変更に応えるまでの時間を、Chrome で通常の速さと処理を 4 倍遅くした状態で測ったもの）は [PERFORMANCE.ja.md](PERFORMANCE.ja.md)（[English](PERFORMANCE.md)）にあります。

### 参考文献

シミュレーターの方法は、現代制御と数値線形代数の標準的な文献に従っています（計算ごとの方法は [SPEC.ja.md の 9 章](SPEC.ja.md)）。主なものを挙げます。教科書『動かしてわかる現代制御』も引用しています。

- 教科書：K. J. Åström and R. M. Murray, *Feedback Systems: An Introduction for Scientists and Engineers*, 2nd ed., Princeton University Press, 2021; K. Ogata, *Modern Control Engineering*, 5th ed., Prentice Hall, 2010; G. F. Franklin, J. D. Powell and A. Emami-Naeini, *Feedback Control of Dynamic Systems*, 8th ed., Pearson, 2019; B. D. O. Anderson and J. B. Moore, *Optimal Control: Linear Quadratic Methods*, Prentice Hall, 1990.
- 状態空間、可制御性と可観測性：R. E. Kalman, "On the general theory of control systems," *IFAC Proceedings Volumes*, vol. 1, no. 1, pp. 491–502, 1960.
- 極配置とオブザーバ：J. Ackermann, "Der Entwurf linearer Regelungssysteme im Zustandsraum," *Regelungstechnik*, vol. 20, no. 7, pp. 297–300, 1972（アッカーマンの公式）; W. M. Wonham, "On pole assignment in multi-input controllable linear systems," *IEEE Transactions on Automatic Control*, vol. 12, no. 6, pp. 660–665, 1967; D. G. Luenberger, "Observing the state of a linear system," *IEEE Transactions on Military Electronics*, vol. 8, no. 2, pp. 74–80, 1964.
- 最適制御：R. E. Kalman, "Contributions to the theory of optimal control," *Boletín de la Sociedad Matemática Mexicana*, vol. 5, pp. 102–119, 1960; R. E. Kalman, "When is a linear control system optimal?," *Journal of Basic Engineering*, vol. 86, no. 1, pp. 51–60, 1964（還送差）; J. C. Doyle, "Guaranteed margins for LQG regulators," *IEEE Transactions on Automatic Control*, vol. 23, no. 4, pp. 756–757, 1978.
- 多入力多出力：K. H. Johansson, "The quadruple-tank process: a multivariable laboratory process with an adjustable zero," *IEEE Transactions on Control Systems Technology*, vol. 8, no. 3, pp. 456–465, 2000（4 タンク系）; E. H. Bristol, "On a new measure of interaction for multivariable process control," *IEEE Transactions on Automatic Control*, vol. 11, no. 1, pp. 133–134, 1966（相対ゲイン行列）.
- 計算：C. Moler and C. Van Loan, "Nineteen dubious ways to compute the exponential of a matrix, twenty-five years later," *SIAM Review*, vol. 45, no. 1, pp. 3–49, 2003; N. J. Higham, "The scaling and squaring method for the matrix exponential revisited," *SIAM Journal on Matrix Analysis and Applications*, vol. 26, no. 4, pp. 1179–1193, 2005.

## 自動テスト

Node.js 22.18 以上が必要です。最初に一度 `npm ci` を実行してください（型チェック用の TypeScript、ビルド用の esbuild、ブラウザのテスト用の Playwright がインストールされます）。

```
npm test          # index.html をビルドし、src/ts・スクリプト・テストの型チェックをしてから、すべての単体テストを実行
npm run test:ui   # ブラウザでの操作テスト
npm run test:all  # 両方
```

単体テストは `src/ts` の計算の層（400 未満）のファイルを直接 import するので、ビルドもブラウザも要りません。設定を変えて実行する共通の準備は `tests/helpers.ts`（`settingsWith`・`runWith`・`SECOND_ORDER`）にあります。便利な実行のしかた：

```
node --test tests/observer.test.ts               # 1 ファイルだけ
node --test --test-name-pattern="Riccati"        # 名前が合うテストだけ
```

次のことを確かめています（`tests/` フォルダ）。

| ファイル | 確かめること |
|---|---|
| `matrix.test.ts` | 行列：連立方程式、行列指数関数、固有値を既知の結果と比べる |
| `parser.test.ts` | 式と行列の構文解析 |
| `response.test.ts` | 時間応答を解析解と比べる、固有値による安定性 |
| `analysis.test.ts` | 多項式、実現、伝達関数、ステップ応答の指標、ランク、可制御性と可観測性を既知の結果と比べる |
| `state.test.ts` | 設定、例の系、設定の系、例題とリンク |
| `settings.test.ts` | 設定の変更（`110-settings-changes.ts`）：設定の種類ごとに表を通した読み書き、受け付けない値、変更に伴う補完（極・ゲイン・重み、s と z の間の極の移し替え） |
| `system-facts.test.ts` | 区画が表示するもので、ページの下で計算するもの：共通因子を約した伝達関数行列、直流ゲインと相対ゲイン。可制御性・可観測性の階数、モード、正準形。不可観測な固有値。ループの特性多項式。座標変換で変わらない固有値と階数。相平面の固有ベクトルの方向。Q を省いたときは Q = I とするリアプノフ方程式 |
| `core-api.test.ts` | コア（SigmaOmega と共有）：公開 API のすべての名前がスクリプトと ES モジュールにあり、ページにはそのグローバルがある。モジュールは Node で動いてページと同じ値を計算し、その型でプログラムとページのスクリプトの型検査が通る |
| `shared.test.ts` | SigmaOmega と共有するスクリプト：どれもここにあり、どちらか一方のアプリの名前を含まない。アプリの記述（`scripts/app.ts`） |
| `settings-read.test.ts` | 設定の 1 つの表（`SETTING_FIELDS`）：どの設定にも項目がある（または `applySettings` が自分で読む）、どの項目も設定である、既定値はその項目の取る値である、範囲外の値は受け取らない |
| `run.test.ts` | 設定の実行（ページが描くもの）：制御の種類ごとに選ぶ道筋、どの道筋でも目標値のインパルス、線形化の前のモデルとの比較、文字の誤り |
| `feedback.test.ts` | 状態フィードバックと極配置：文字で書いた極、アッカーマンの公式を手計算と比べる、閉ループとその応答、誤り |
| `servo.test.ts` | サーボ系：前置補償 N を手計算と比べる、一定外乱と誤ったモデルに対する積分器、拡大系、つないだシミュレーションを普通のものと比べる、指標 |
| `observer.test.ts` | オブザーバ：ゲイン L を手計算と比べる、推定値を厳密な誤差 e^{(A−LC)t} e0 と比べる、最小次元、複数の出力、分離定理、伝達関数としての制御器、ノイズ、誤り |
| `lqr.test.ts` | 最適制御（LQR）：リカッチ方程式を手計算と比べる（スカラーと 2 次の系）、例の系での残差、コストを応答の積分と比べる、還送差、誤り |
| `digital.test.ts` | ディジタル制御：零次ホールドの離散化を手計算と比べる、標本時刻の応答、有限整定制御、標本化したループの極（設計、分離、遅れ）、積分器、設定、Python と C のプログラムとして書いた更新式をシミュレーションと比べる |
| `fourtank.test.ts` | 4 タンク系：動作点、線形化したモデルを線形化の前の方程式のヤコビ行列と比べる、伝達関数行列と相対ゲイン γ1γ2 / (γ1 + γ2 − 1)、両方の水位に追従する積分型サーボ系 |
| `saturation.test.ts` | 入力の飽和（各 \|u_i\| は u_max 以下）：解析解と比べる、届かない限界では飽和なしと同じ、どの道筋（状態フィードバック、サーボ系、オブザーバ、ディジタル制御）でも限界の内 |
| `frequency.test.ts` | 周波数応答：固有値のまわりの周波数、1/(s + 1) のボード線図（ω = 1 で −3 dB と −45°）、K/(s(s+1)(s+2)) の余裕、状態フィードバック・積分型サーボ系・オブザーバのループ（1 + L(s) が閉ループの極をもつ）、LQR のループの位相余裕は 60° 以上 |
| `modes.test.ts` | モード：相異なる実固有値（固有ベクトル、係数、動きの和）、1 つの実モードとしての複素共役の対、固有ベクトル上の初期状態、重複固有値とジョルダンブロック、A・A − BK・積分器を含む自由運動の行列 |
| `dominant.test.ts` | 代表極：虚軸に最も近い対か実極と次の極までの遠さ、公式を 2 次系の厳密なステップ応答と比べる、仕様からの ζ と ωn、配置する極 |
| `locus.test.ts` | 極の軌跡：選べるパラメータ、ゲイン K × k、LQR の重み R × ρ、制御器を保った例の系のパラメータ |
| `sweep.test.ts` | パラメータの掃引：書いた値、各実行での例の系のパラメータ（設定そのものは変えない）、eig(A − k BK) としてのゲイン、値ごとの仕様 |
| `specs.test.ts` | 設計仕様：2 次系のステップ応答と極を公式と比べる、サーボ系、ディジタル制御（ループの極を s に戻す）、限界の値、表の各項目がそろっていること |
| `coordinates.test.ts` | 座標変換（`128-coordinates.ts`）：作る形と、変わらないもの（固有値、伝達関数、ランク、出力） |
| `lyapunov.test.ts` | リアプノフの方法（`129-lyapunov.ts`）：P が FᵀP + PF = −Q を満たし、F が安定のときに限り正定値で、V = xᵀPx が自由運動に沿って −xᵀQx の速さで減ること。等高線は楕円 V = c |
| `calc-steps.test.ts` | 計算の途中（`127-calc-steps.ts`）：設定がどの計算を許すか、途中の数値がほかの区画の表示（伝達関数、ランク、極配置とオブザーバのゲイン）と同じであること |
| `quiz.test.ts` | 自己採点の演習：どの種類にも名前・問い・答え・解き方があり、同じ番号なら同じ問題。答えをシミュレーターの計算の層と比べ、確かめる系でも同じ答え。入力の判定（順不同、許容誤差、空や数でないもの） |
| `task.test.ts` | 設計課題：同じ番号なら同じ課題、どの課題も参考の設計が満たし、採点が足りないものを見つけること |
| `block.test.ts` | 系全体のブロック線図（`120-block-diagram.ts`）：設定が使う部分、使うときだけ描くこと、制御器を囲むディジタル制御器、各部分が開く設定の欄 |
| `held.test.ts` | 比較のために保持した応答（比較・リセット）：4 つまで、名前付き、表示している系列の種類ごとに描く |
| `export.test.ts` | 書き出し：時間応答の CSV（サーボ系、オブザーバ、線形化の前のモデルも）、ζ と ωn 付きの極、MATLAB と Python の行列、周波数応答 |
| `scenario-name.test.ts` | 例題の名前と課題文：ファイルとリンクに保存し、文字列として最大の長さで読む |
| `tex.test.ts` | 区画の数式の TeX：ページの書き方の数、行列、多項式、分数 |
| `layout.test.ts` | 区画の配置（`115-layout.ts`）：最初の配置、保存した配置の読み込み、区画の移動（段へ、新しい段へ、矢印キーで 1 つ）、段の中の幅、高さ、設定パネルの幅とたたみ、設定パネルの下の区画（`121-layout-under.ts`） |
| `saved-formats.test.ts` | LambdaPhi が保存したものを、以前と同じ意味に読み続けること：ファイルとリンクの例題（教科書のものも）と、ブラウザに保存した配置。意味とともに `saved-formats.json` に記録 |
| `kinds.test.ts` | 拡張するための表（新しい種類は表の 1 項目）：各表のどの項目もそろっていて使われていること。信号（値と生成器が一致）、設定の選択肢（例題がそれぞれを保ち、ほかは保たない）、設計課題の種類、制御器のプログラムの言語 |
| `i18n.test.ts` | 辞書：ページのすべての文字列にすべての言語の訳があり、使われない項目がないこと |
| `language.test.ts` | 言語の追加（`scripts/language.ts`）：`LANGUAGES` への項目の書き込み、足りない文字列の一覧 |
| `manual.test.ts` | 利用者マニュアル：生成部分が最新、表示するスクリーンショットがあり、節へのリンクが見出しに届き、ページに各言語の HTML があること |
| `leftovers.test.ts` | なくした機能の残り：もう使われていないスタイルの規則と保存した配置の項目 |
| `modules.test.ts` | スクリプトの層：各ファイルは番号の小さいファイルだけを import し、計算の層（400 未満）はページに触れない。1 ファイル 1 話題で題を書き、長すぎない。関数も長すぎない。1 ファイルの import は 14 個まで、export は 16 個まで。設定を変えるのは `110` と `112` だけ。ページは `030-matrix`・`055-poly`・`090-analysis` から値を import しない。2 つのファイルが同じ名前を export しない（型も）。フック。`MODULES.md` が最新。`$(id)` には HTML の id だけを渡し、その型を決める `src/ts/element-ids.d.ts` が最新である |
| `accuracy.test.ts` | 数値精度（ACCURACY.md）：厳密解や独立した参照値に対し、そこに書いた範囲に収まること |
| `reference.test.ts` | 計算の層を 7 つの系で python-control・slycot と比べる（`tests/reference/`、`npm run reference`）：固有値、e^A、G(jω)、LQR、零次ホールド、アッカーマンのゲイン、ステップ応答の指標、余裕 |
| `performance.test.ts` | 時間効率（PERFORMANCE.md）：どの場合の計算も、そこで測った最も遅い機器の 1 コマの時間よりずっと短いこと |
| `build.test.ts` | ページと計算の層：版、辞書、`LambdaPhiCore` としての計算の層 |
| `pages.test.ts` | GitHub Pages のファイル（`scripts/pages.ts`）：ページは `index.html` とマニフェストのリンクとテーマの色だけが違い、マニフェストがアプリと、正しい大きさで存在するアイコンを指すこと。更新履歴から作るリリースの説明 |
| `publish-edits.test.ts` | 文字列の置き換えによる新しい版の公開（`scripts/publish-edits.ts`） |
| `citation.test.ts` | `CITATION.cff` が最新：更新履歴の最新の項目の版と日付 |
| `license-headers.test.ts` | すべてのソースファイルがライセンスと著作権の行で始まること |

### ブラウザでの操作テスト

ページそのものは、[Playwright](https://playwright.dev/) でブラウザを動かしてテストします（`ui/` フォルダ）。最初に一度インストールが要ります。

```
npm ci
npx playwright install chromium    # Chrome（/usr/bin/google-chrome）があれば省略可
npm run test:ui
```

テストの前に `src/` から `index.html` をビルドします。テストはネットワークから何も読み込みません（数式は HTML のままか、MathJax の代役が組む）。テストは並列に動き、ページでエラーが起きると失敗します（`ui/fixtures.ts`）。便利な実行のしかた：

```
npx playwright test ui/observer.spec.ts          # 1 ファイルだけ
npx playwright test -g "smartphone"              # 名前が合うテストだけ
npx playwright test --headed                     # ブラウザを表示して見る
```

| ファイル | 確かめること |
|---|---|
| `page.spec.ts` | ページ：例の系、行列とその誤り、入力、言語、リンクと教科書のチャンネル |
| `toolbar.spec.ts` | メニュー「ファイル」（項目とその順）、リンクのコピー（またはアドレスバーへ）、ファイルへの保存と読み込み、開けないファイルやリンク、初期値に戻す。動いているページでのアドレスの追従。訳のない言語のブラウザ |
| `cards.spec.ts` | メニュー「系の設定」：初めは制御対象、1 度に 1 つの区画、メニューのキー操作、リンクに保存した区画、ブロック線図の部分から開く区画、入力の飽和 |
| `settings.spec.ts` | 設定パネル：制御を選んだときの極・重み・ゲインの補完（z でも）、誤った文字列でも変えないもの、多入力多出力の行、実現、入力とディジタル制御の数値、プログラムのコピー、固有値の図での極のドラッグ |
| `block.spec.ts` | ブロック線図：設定が使う部分から描き直し、ページの言語で描き、部分から設定の欄へ（クリックか Enter） |
| `feedback.spec.ts` | 状態フィードバック：極の配置、K の入力、誤り、極のドラッグ、リンクのフィードバック |
| `servo.spec.ts` | サーボ系：前置補償、積分器、ステップ外乱、モデルと違う制御対象、仕様の判定、制御を変えたときの極の合わせ直し |
| `observer.spec.ts` | オブザーバ：同一次元と最小次元、推定値、全体のループの極、オブザーバの極のドラッグ、観測ノイズ、誤り |
| `fixed-modes.spec.ts` | どの K でも動かない固有値（囲み、極配置で保つ、ドラッグできない）。推定誤差と極の分離 |
| `lqr.spec.ts` | 最適制御：重みの補完、区画（P、最小のコスト、還送差）、重みの誤り、n + 1 行の重みをもつ積分器、リンクの重み |
| `digital.spec.ts` | ディジタル制御：標本化をオン（区画、z 平面、更新式）、設計のしかたによる s と z の間の極の移し替え、有限整定制御、誤り |
| `mimo.spec.ts` | 多入力多出力：4 タンク系（終わりの時刻、伝達関数行列）、2 入力の極配置（最小のゲインか重み）、両方の水位に追従するサーボ系 |
| `bode.spec.ts` | ボード線図：制御対象、閉ループ、余裕付きのループ。rad/s のツールチップ |
| `modes.spec.ts` | モード：モードごとの行、固有ベクトルを x(0) に、ジョルダンブロックは扱わない |
| `dominant.spec.ts` | 代表極：応答と並べた公式、ζ・ωn か仕様から配置する極 |
| `locus.spec.ts` | 極の軌跡：設定のパラメータ、指した値、クリックで設定に入れる |
| `sweep.spec.ts` | パラメータの掃引：値ごとの行と線、書いた値、クリックした行を設定に入れる |
| `specs.spec.ts` | 設計仕様：区画で設定し、区画で ✓ か ✗、極の図に領域 |
| `steps.spec.ts` | 計算の途中：区画で選ぶ、極を書くと極配置を選べる、その K |
| `coord-lyap.spec.ts` | 座標変換（モード正準形、書いた T、変わらないもの、この行列を使う）とリアプノフ関数（P、判定、動きに沿った V、等高線。不安定な系） |
| `quiz.spec.ts` | 自己採点の演習：メニューで選び、判定し、答えと解き方を表示、シミュレーターで確かめる、どの種類も真の値で正解、小さなウィンドウに収まるメニュー「演習」、図の区画の一番上の演習の区画 |
| `task.spec.ts` | 設計課題：課題を始めると制御対象と条件を設定し、区画が変更のたびに採点し、参考の設計が課題を満たし、変えた制御対象を見つけ、課題をリンクに保存 |
| `scenario.spec.ts` | 例題の名前と課題文：メニュー「ファイル」で書き、帯に表示し、× で隠し、リンクに保存 |
| `export.spec.ts` | メニュー「ファイル」からの書き出し（時間応答、極、行列、周波数応答、図の PNG、ブロック線図の PNG と SVG）、メニュー、比較・リセット |
| `zoom.spec.ts` | ホイールとボタンで拡大、ドラッグで移動、ダブルクリックで全体。ツールチップ。極の軌跡のドラッグは設定を変えない |
| `tex.spec.ts` | 区画の数式：MathJax がなければ HTML で表示（それぞれの TeX をもつ）、MathJax があれば HTML に代えて組む |
| `layout.spec.ts` | 区画の配置：⠿ でほかの区画の横か新しい段へ、矢印キーで移動。図の高さ・並んだ区画の幅・設定パネルの幅の変更（ドラッグ、キー、ダブルクリックで元に）、Esc でドラッグをやめる。再読み込み後も保ち、元に戻す |
| `screen.spec.ts` | × で閉じた区画をメニューで再表示、「表示の設定」のプリセット、メニューバー（アイコン、短い名前）、スマートフォン（下のバー）、アイコン、狭いウィンドウ、ヘッダーと更新履歴 |
| `windows.spec.ts` | 区画を別のウィンドウに：⧉ で新しいウィンドウに出し、ページと同じく更新・拡大。↩ かウィンドウを閉じると戻る。ページを離れたときに開いていたウィンドウを「表示の設定」から開き直す |
| `manual.spec.ts` | 利用者マニュアル：ボタンでページの言語のマニュアルを開き、中のリンクはアドレス（設定を保持）を変えずに移動し、閉じる |

### カバレッジ

```
npm run coverage            # 単体テストとブラウザでの操作テスト
npm run coverage -- --unit  # 単体テストだけ（ブラウザ不要）
```

### 画素の比較

```
cp index.html /tmp/index.before.html          # 変更の前
npm run build && npm run pixcmp -- /tmp/index.before.html
```

前の版と新しい版を同じ設定の 26 の場合（すべての例のモデル、制御、オブザーバ、サーボ系、デジタル制御、設計課題、演習。`scripts/pixcmp.ts` の `CASES`）で描き、すべての canvas とすべての区画の HTML を完全に比べる（`identical`、または違いごと）。表示を変えないはずの変更（作り直し、テストの変更）はこれで確かめる。

テストを実行しながら `src/ts/*.ts` のどこが実行されたかを記録し、ファイルごとに、単体テスト・ブラウザのテスト・両方で実行したコードの行の割合と、実行した関数の数を表にします（`scripts/coverage.ts`）。一度も実行しなかった関数は `coverage/uncovered.txt`、行は `coverage/uncovered-lines.txt` に一覧します。版 1.35.1 では、テスト全体でコードの行の 99.6 %（単体テスト 63.5 %、ブラウザのテスト 95.9 %）、関数 1953 個のうち 1933 個を実行しています（テストがページを読み込み直したり移ったりする前に、それまでの記録を書き出す。`ui/fixtures.ts`。そうしないと失われる）。

機能を追加・変更したら、公開する前に `npm test`（ページの変更なら `npm run test:ui` も）を実行し、すべてのテストが通ることを確かめてください。GitHub に push するたびに、GitHub Actions（`.github/workflows/test.yml`）が同じテストを実行します（版のタグを push するとリリースも始まります。`.github/workflows/release.yml`、[版の管理と更新履歴](#版の管理と更新履歴)）。結果はリポジトリの「Actions」タブで見られます。

## 開発（ソースファイルとビルド）

貢献するときは、準備と変更の決まりを [CONTRIBUTING.ja.md](CONTRIBUTING.ja.md) で見てください。

ページは `src/` で編集し、1 つのファイル `index.html` にビルドします。公開・配布するのはこのファイルです。`index.html` を直接編集しないでください。

| パス | 内容 |
|---|---|
| `src/index.html` | ページのひな形。版・著作権・アイコン・スタイルシート・スクリプトの置き場所と、区画の中身の `<template data-panel>`（枠と見出しはビルドが作る、`scripts/panels.ts`） |
| `src/css/NNN-*.css` | スタイルシート。ページの部分ごとに 1 ファイル（ページの配置、メニュー、区画、設定、取っ手、表示、設定パネルの帯、区画の大きさ、解析・設計、演習、マニュアル、最後に画面の幅の `@media` 規則）。ビルドが番号の順につなぐ。各 200 行まで |
| `src/i18n.json` | 辞書（キーは英語の文字列） |
| `src/ts/010–399` | 計算の層（ページに触れない）：更新履歴、言語、翻訳、行列（連立方程式、`expm`、`eig`）、構文解析、数の表記、例の系、多項式と実現、入力と外乱の信号、設定の種類と名前、設定、応答、例題、解析（伝達関数、ステップ応答の指標、ランク、可制御性と可観測性）、状態フィードバック、サーボ系、オブザーバ、LQR、ディジタル制御、設定の実行とその結果、設計課題と採点、仕様、代表極、周波数応答、書き出し、掃引、モード、極の軌跡、ブロック線図、自己採点の演習と解き方、計算の途中（`127-calc-steps.ts`）、座標変換、リアプノフの方法、設定のすべての変更（ページは `110-settings-changes.ts` と `112-settings-actions.ts` を通してだけ設定を変える） |
| `src/ts/400–990` | ページ：要素、フック、メニュー、図、区画の表示、拡大、設定パネル、動きの絵、`update()`、極のドラッグ、保存と書き出し、リンクとファイル、言語、教科書のチャンネル、マニュアル、取っ手、スマートフォンのバー、配置、別のウィンドウ、起動 |
| `src/icon.svg` | アイコン（濃い青緑に Λ と Φ）。ビルドがヘッダーに入れ、ファビコンにする |
| `src/icon-180.png` | ホーム画面のアイコン（apple-touch-icon、180×180、角は丸めない）。`npm run icon`（`scripts/icon-png.ts`）で `src/icon.svg` から作る |
| `src/icon-192.png`、`src/icon-512.png`、`src/icon-maskable-512.png` | Web アプリのマニフェストのアイコン（角を丸める。maskable は Android 用に全面で図を 80 % に）。これも `npm run icon` で作る |
| `src/manifest.webmanifest`、`scripts/pages.ts` | GitHub Pages のサイトの Web アプリのマニフェストと、`npm run pages` が `site/` に書き出すサイト（マニフェストへのリンクを入れたページ、マニフェスト、アイコン） |
| `docs/manual/` | 利用者マニュアル（言語ごとの `manual.<lang>.md`）とスクリーンショット `img/` |
| `scripts/build.ts`、`scripts/panels.ts` | `index.html` をビルドする（`npm run build`）。マニュアルの HTML と、`PANELS` とひな形から作る区画を含む |
| `scripts/manual*.ts` | マニュアルの生成部分（版、目次）を埋め、スクリーンショットを撮り（`npm run manual`、`-- --shots`）、HTML にする |
| `scripts/language.ts`、`scripts/ui-texts.ts` | 言語：それぞれに足りないもの、言語の追加と訳（`npm run language`） |
| `scripts/build-core.ts`、`scripts/core-api.ts` | ほかのページやプログラムで使う計算の層（コア）を作る（`npm run core`。コミットせず、リリースごとに添付）：`core/lambdaphi-core.js`（`LambdaPhiCore` を設定する）、`.mjs`（ES モジュール。Node でも使える）、その型 `.d.mts`・`.d.ts`。`scripts/core-api.ts` は版が変わっても保つ名前（公開 API）の一覧。教科書『動かしてわかる現代制御』の数値と Web 版が使う（[REUSE.md](REUSE.md)） |
| `scripts/app.ts`、`scripts/shared.ts`、`REUSE.md` | SigmaOmega と共有するスクリプト（`SHARED`。2 つのアプリで同じファイル）は、LambdaPhi に固有のことを `scripts/app.ts` から取る。`node scripts/shared.ts` は `../sigmaomega` と違うものを一覧にし、`--copy` でそちらに写す |
| `MODULES.md`、`scripts/modules.ts` | `src/ts` の層と各ファイル：持つもの、import と export、使うファイル（`npm run docs`。手で直さない） |
| `CITATION.cff`、`scripts/gen-docs.ts` | LambdaPhi の引用のしかた。`npm run docs` が更新履歴から作る。`node scripts/gen-docs.ts --notes` はリリースの説明を書く |
| `scripts/pixcmp.ts` | 前の版と新しい版を同じ場合で描き、すべての canvas と区画を完全に比べる（`npm run pixcmp -- <前の index.html>`） |
| `src/ts/element-ids.d.ts`、`scripts/gen-element-ids.ts` | HTML のすべての id の要素の型（`$(id)` のため）。ビルドが書く（手で直さない） |
| `scripts/coverage.ts` | 単体とブラウザのテストによる `src/ts` のカバレッジ（`npm run coverage`、`-- --unit`。`coverage/` に書く） |
| `scripts/publish-edits.ts` | 公開中のページを新しいページにする置き換え。アーティファクトを編集できるが所有していないアカウントから公開するときに使う（`npm run edits -- <公開中の版>`） |
| `scripts/browser.ts` | 開発用スクリプトのブラウザ（スクリーンショット、アイコン、時間の測定）：`CHROME_PATH`、あれば `/usr/bin/google-chrome`、なければ Playwright の Chromium。複数のページを同時に扱う（`JOBS`） |
| `SPEC.md`、`SPEC.ja.md` | 仕様書：画面、設定、表示、演習、ファイル、計算方法、非機能要件、開発 |
| `ACCURACY.md`、`ACCURACY.ja.md`、`scripts/accuracy*.ts` | 厳密解に対する数値精度（`npm run accuracy` が表を出す） |
| `PERFORMANCE.md`、`PERFORMANCE.ja.md`、`scripts/performance.ts` | Chrome で通常の速さと 4 倍遅くして測った時間効率（`npm run performance`） |
| `PLAN.md` | アプリの計画（日本語）：章ごとの機能、数値計算の方法、版の順と進み具合 |
| `CLAUDE.md`、`.claude/` | メンテナー専用：一緒に作業する AI のコーディングアシスタント（Claude Code）のための手順（スキルは日本語）。使うにも貢献するにも不要 |
| `tests/`、`ui/` | 単体テストとブラウザでの操作テスト（[自動テスト](#自動テスト)） |
| `CONTRIBUTING.md`、`CONTRIBUTING.ja.md` | 準備、ビルド、テスト、貢献のしかたと変更の決まり |
| `.github/` | GitHub Actions（push ごとの `workflows/test.yml`、版のタグでの `workflows/release.yml`）と Dependabot（`dependabot.yml`） |
| `LICENSE`、`NOTICE` | Apache License 2.0 と、複製に添えて渡す著作権と帰属の表示 |

```
npm run build       # src/ から index.html をビルド
npm run check       # index.html が最新か確かめる
npm run typecheck   # src/ts、スクリプト、テストを TypeScript で型チェック
npm run format      # TypeScript のファイルを Prettier で整形（npm run format:check は確かめるだけ）
npm test            # ビルド、型チェック、単体テスト
npm run docs        # MODULES.md と CITATION.cff
npm run core        # core/lambdaphi-core.{js,mjs,d.mts,d.ts}（ほかのページやプログラムで使う計算の層）
npm run accuracy    # 厳密解と比べ、ACCURACY.md の表を出す
npm run performance # Chrome で時間を測り、PERFORMANCE.md の表を出す（約 3 分）
npm run edits -- 1.34.0   # 公開中の版 1.34.0 から index.html への置き換え
npm run icon        # src/icon.svg から PNG のアイコンを作り直す（その後 npm run build）
npm run pages       # GitHub Pages のサイトを site/ に書き出す
npm run manual      # docs/manual/manual.<lang>.md の生成部分を埋める（-- --shots：先にスクリーンショット）
npm run language    # 言語ごとに足りないもの（-- add <コード> <tag> <名前>：言語を足す）
```

ビルド（`scripts/build.ts`）は、`src/ts` のモジュールを [esbuild](https://esbuild.github.io/) でファイル名の順に 1 つのスクリプトにまとめます。型は取り除き、コードは読める形のまま（縮めない）です。GitHub Actions は、コミットした `index.html` が `src/` のビルドと一致すること、型チェックが通ることを確かめます。

### スクリプトの構成

```
利用者の操作 ──▶ 110/112（S を変える）──▶ フック settingsChanged ──▶ update()（440）
                                                                   │  設定を実行（100）：応答、解析、設計
                                                                   ▼
                                                     drawViews(r, run, S)（411）──▶ 表示中の各区画：draw(r, run, st)
配置（115、490：段、幅、高さ、たたみ）──▶ フック viewsChanged ──▶ drawViews
```

ファイルは層に分かれ、それぞれ下の層だけを使います（`tests/modules.test.ts` が確かめます。[MODULES.md](MODULES.md) が層の間の import をグラフで、各ファイルが持つものを表で示します）。

| ファイル | 層 | 持つもの |
| --- | --- | --- |
| 010–049 | 基礎 | 更新履歴、言語、翻訳（`T()`）、行列（`solve`、`expm`、`eig`）、構文解析、数の表記 |
| 050–069 | モデル | 例の系（`MODELS`）、設計仕様・演習・区画（`PANELS`）の表、信号、設定の種類と名前、設定 `S` と設定の系 |
| 070–399 | 計算 | 応答、例題、解析、LQR、状態フィードバック、サーボ系、オブザーバ、ディジタル制御、設定の実行とその結果、制御器のプログラム、設計課題と採点、仕様、設定の変更（`110`、`112`）、代表極、極の軌跡、配置、モード、掃引、書き出し、周波数応答、ブロック線図、自己採点の演習、計算の途中、座標変換、リアプノフの方法。ページには触れない |
| 400–419 | ページの基礎 | ページの要素と翻訳、フック（`401-hooks.ts`）、メニュー、図、区画の表示の表（`411-panel-views.ts`）、拡大とツールチップ |
| 420–989 | ページ | 設定パネル、各区画の表示（1 ファイル 1 区画、`addView` で登録）、`update()`、極のドラッグ、例題の帯、保存と書き出し、リンクとファイル、言語、教科書のチャンネル、マニュアル、取っ手、スマートフォンのバー、配置と区画のメニュー、別のウィンドウ |
| 990 | 起動 | ページを組み立てる |

- **設定を変える道は 1 つ。** 設定 `S`（`060-state.ts`）を変えるのは `110-settings-changes.ts`（1 つの値。表 `CHOICE_SETTINGS`・`NUMBER_SETTINGS`・`FLAG_SETTINGS`・`INDEX_SETTINGS`、`setText`。極・ゲイン・重みなど変更に伴う補完もここ）と `112-settings-actions.ts`（まとまった変更：モデル、行列、課題、演習、区画、初期化）の関数だけです。ページのファイルは設定に代入しません。
- **計算の層はページに触れない。** 設定を受け取って結果を返すので、単体テストと教科書（`LambdaPhiCore`）が直接使えます。`update()`（`440-update.ts`）が設定を 1 度実行し、その結果で表示中の区画を描きます。
- **区画は表示し、計算の層が計算する。** 区画が表示するものは 400 未満で求めます（系の性質は `094-system-facts.ts`、設計のものはそれぞれのファイル：`095`、`098`、`099`、`116`、`128`、`129`）。ページは行列・多項式・解析（`030`、`055`、`090`）から値を import しません（型はよい。`tests/modules.test.ts`）。区画に新しい数を出すときは、計算の層の関数と単体テストを書き、表示から呼びます。
- **区画は 1 ファイル。** 各区画は `addView(区画, { draw(r, run, st), init(ctx) })` で表示を登録します（`411-panel-views.ts`）。`S` を import せず、結果・実行・設定を引数で受け取り、操作の準備は `init` で行います（その context が設定・`change`・`apply` を渡す）。`drawViews` と `initViews` は区画の名前を知らずにすべてを描き、準備します。
- **上を呼ぶ代わりにフック。** ある時点を知るファイルが `401-hooks.ts` のフック（`settingsChanged`・`viewsChanged`・`exerciseChosen`）を `emit` し、それに応じるファイルが `on` で加わります。ほかのファイルの関数を設定することはしません。
- **ファイルの限度。** 1 ファイル 600 行まで（更新履歴を除く）、関数は 80 行まで、import は 14 ファイルまで、export は 16 個まで（共通の道具 `030` を除く）、export はファイルの外で使うものだけ、ページの要素は 1 つのファイルか、表示するファイルと操作を受けるファイルの組だけが使う（`tests/modules.test.ts`）。

### 拡張

LambdaPhi のほとんどは表から作られています。新しい種類は表の 1 項目で、ページの残り（メニュー、設定、保存した例題、検査）はそれに従います。どれを足した後も、名前の訳を足し（`src/i18n.json`。`npm run language` が足りないものを示す）、すべてのマニュアル（`docs/manual/manual.<lang>.md`）に説明を書き、`SPEC.md` / `SPEC.ja.md` を更新し、`npm test` と `npm run test:ui` を実行します。足りないものは型検査とテストが名指しします：ほかの表の項目（型の誤り）、訳（`tests/i18n.test.ts`）、マニュアルでの名前（`tests/manual.test.ts`）、不完全な定義（`tests/kinds.test.ts`、`tests/state.test.ts`）。

- **例の系（モデル）**：`MODELS`（`src/ts/050-models.ts`）の 1 項目。名前、パラメータ（記号、名前、単位、既定値、正の値か）、状態・入力・出力の記号、各状態が何で単位は何か（`stateInfo`）、パラメータからの行列、必要なら線形化の前の方程式（`nonlinear`。線形の応答の横に点線で描く）、終わりの時刻と動作点。その後 `SCENES`（`425-motion.ts`、区画「アニメーション」）に絵を足します（型検査が求めます）。
- **区画**：`PANELS`（`057-panels.ts`）の 1 項目。見出し、違うときは項目の名前（`item`）、メニュー（`analysis: true` なら「解析・設計」、ほかは「表示する図」。`exercise: true` ならどちらにも出さない）、「表示する図」での位置（`plot`）、最小の幅、初めに表示するか（`first`）、どの区画の横から始めるか（`beside`）。中身は `src/index.html` に `<template data-panel="ID">…</template>` で書きます（見出しの横に置く操作は先頭の `<!--head-->…<!--/head-->`）。区画・見出し・置き場所はビルドが作ります（`scripts/panels.ts`）。描き方はそのためのファイルで `addView('ID', { draw: (r, run, st) => … })` と登録します（共通の HTML は `413-view-html.ts`）。メニューの項目、×、⇤、⧉、配置での置き場所はそれに従います。
- **ほかのファイルが動く時点**：`Hooks`（`401-hooks.ts`）のフック。その時点を知るファイルが `emit` で実行し、動くファイルが `on` で加わります（`tests/modules.test.ts` が両方を確かめ、`MODULES.md` が一覧にします）。
- **設定の区画**：`CARD_NAMES`（`059-kinds.ts`）の 1 項目と、`src/index.html` の `<div class="scard" data-card="KEY" hidden>`。メニュー「系の設定」に並びます（`424-settings-cards.ts`。`scenario` と `compare` のようにメニュー「ファイル」から開く区画はそこに並べない）。
- **設定**：`Settings` の欄と `defaultSettings` の既定値（`060-state.ts`）、`SETTING_FIELDS`（`063-settings-read.ts`）の 1 項目：その道筋（`'tEnd'`、`'dist.amp'`）と、種類と取る値（`text`、`number(ok)`、`whole(ok)`、`flag`、`choice(names)`）。ファイルやリンクからの読み込み（`applySettings`）はこれに従います。`tests/settings-read.test.ts` が、どの設定にも項目があり、既定値がその項目の取る値であることを確かめます。ページの入力から変えるなら、`110-settings-changes.ts` の `number('道筋')`、`choice('道筋')`、`flag('道筋')` がそこから範囲や名前を取ります（ほかのものも埋める変更、たとえば制御が極を埋めるときは、その関数を添える）。保存した例題のキーは `tests/saved-formats.json` に記録してあります。新しいキーはそこに足します。キーを変えたりなくしたりするときは、古いデータを元の意味で読む手順が要ります（保存した項目は決して書き換えない）。
- **制御・ゲイン・オブザーバ・ディジタル制御の設計の種類**：`CONTROL_NAMES`、`GAIN_BY_NAMES`、`PLACE_BY_NAMES`、`OBSERVER_NAMES`、`DESIGN_NAMES`、`REALIZATION_NAMES`（`059-kinds.ts`）の 1 項目と、`CHOICE_SETTINGS`（`110`）での設定の変更。制御の種類は名前でなく性質（`traitsOf`：フィードバック、サーボ、前置補償、積分器）で扱うので、既存の種類と同じ性質なら、ほかに変えるものはありません。
- **入力・外乱の種類**：`INPUT_NAMES` か `DIST_NAMES` の 1 項目と、`SIGNALS`（`058-signals.ts`）の信号（値と生成器。`tests/kinds.test.ts` が一致を確かめます）。
- **設計仕様**：`SPEC_KINDS`（`054-spec-kinds.ts`：群、ラベル、名前、≤ か ≥、id、設定）の 1 項目と、`109-specs.ts` の測り方。設定、入力、判定、保存した例題はそれに従います。
- **自己採点の演習**：`QUIZ_NAMES`（`056-quiz-kinds.ts`。`QUIZ_KINDS` はこれに従う）と `QUIZZES`（`125-quiz.ts`：種、問題を作る `make`、問い `ask`、答え、シミュレーターでの見せ方 `use`、答えを示す区画 `panel`）の 1 項目、`quizSteps`（`126-quiz-steps.ts`）の解き方、`EXER_TOPICS`（`061-topics.ts`、メニュー「演習」）での話題の中の位置（`tests/kinds.test.ts` がどの種類も 1 度だけあることを確かめます）。確かめに使う手計算の公式は `124-quiz-formulas.ts` に置きます。
- **設計課題**：`TaskKindDef` をもつファイル（`104-task-motor.ts` のように：名前、目標、種、仕様、課題の作り方）、`TASK_KINDS`（`059-kinds.ts`）と `TASKS`（`107-task.ts`）の 1 項目、`EXER_TOPICS` での位置。採点は `108-task-grade.ts` を使います。
- **書き出し**：`EXPORTS`（`448-export.ts`）の 1 項目。「ファイル › 結果の書き出し」でのラベルと作るファイル（名前、文字か画像、種類）。結果から作る文字列は `118-export.ts` に置きます（ページなしでテストする）。
- **制御器のプログラムの言語**：`CODE_LANGS`（`101-controller-code.ts`）の 1 項目。
- **言語**：`npm run language -- add <コード> <tag> <名前> [フォント]` で `LANGUAGES`（`015-languages.ts`）に足します。`npm run language -- missing <コード> lacks.json` が訳す文字列を書き出し、`npm run language -- fill <コード> lacks.json` が訳を辞書に入れます。`npm run language` が言語ごとに足りないものを示します。マニュアルがない言語は英語のマニュアルを表示します。教科書も言語を `LANGUAGES` から取ります（スクリーンショットとリンクはアプリの言語で）。

### コードの書き方

- TypeScript のファイルは [Prettier](https://prettier.io/) で整形します（`.prettierrc.json`：120 桁、シングルクォート、Babel のパーサー `babel-ts`）。コミットの前に `npm run format` を実行してください。GitHub Actions が `npm run format:check` で確かめます。
- どのソースファイルも `SPDX-License-Identifier: Apache-2.0` と `Copyright 2026 Masanobu Koga` で始め、`src/ts` のファイルはその後に題（`/* ===== 題 ===== */`）を書きます。1 ファイル 1 話題です。
- 長い処理は名前を付けた部分に分け、それぞれ何をするかをコメントに書きます。入力の誤りは `asError`（`040`）で `InputError` にし、その欄の横に表示します。
- UI の文字列は英語で `T('…')`（HTML では `data-i18n`）と書きます。表に置いて後で訳す文字列は、表の前の行に `// T: …` と書きます（`tests/i18n.test.ts` がそこから拾います）。

### TypeScript

- スクリプトは TypeScript で書き、`npm run typecheck`（`npm test` にも含む）で型を確かめます。厳しい検査はすべてオンです（`"strict": true`、`noUnusedLocals`、`noUnusedParameters`）。
- 取り除くだけで JavaScript になる TypeScript だけを使います（`erasableSyntaxOnly`）：型、インターフェース、`as`、省略できる引数。`enum`、`namespace`、引数のプロパティは使いません。
- 各ファイルは ES モジュールで、使うものを番号の小さいファイルから import します（`import { … } from './NNN-name.ts'`、型だけなら `import type`）。ファイルの依存は先頭を読めばわかり、循環はありません。
- ビルドのスクリプト、単体テスト、ブラウザのテストも TypeScript で、Node.js（型の取り除き）と Playwright が直接実行し、`tsconfig.node.json` で型を確かめます。

## 翻訳

- UI の文字列は英語で書き、`src/i18n.json` の辞書（キーは英語の文字列）で日本語、中国語、韓国語、タイ語、フランス語、ドイツ語、スペイン語、ポルトガル語、ロシア語に訳します。
- 初めて開いたときの表示言語はブラウザの言語に合わせます（対応していなければ英語）。選んだ言語はブラウザに保存します。
- 文字列を足したり変えたりしたら、同じ英語のキーで辞書に訳を足してください（`npm run language` が言語ごとに足りないものを示し、`npm test` が訳の欠けを報告します）。
- 利用者マニュアルは言語ごとに書いてあります（`docs/manual/manual.<lang>.md`）。画面の名前はその言語のもの、スクリーンショットもその言語のページです。

## 版の管理と更新履歴

- 版番号は `src/ts/010-changelog.ts` の配列 `CHANGELOG` の最初の項目で、ページの右上に表示します（クリックで更新履歴を開く。`npm run build` が `<meta name="version">` にも書きます）。
- 新しい版は `CHANGELOG` の先頭に、英語の項目を `en`、日本語の項目を `ja` に書きます（同じ数・同じ順）。
- `npm run docs` が [CITATION.cff](CITATION.cff)（最新の項目の版と日付）と `MODULES.md` を作ります。直接編集しないでください。
- README は英語（[README.md](README.md)）と日本語（このファイル）があります。内容が変わったら両方を更新してください。
- **リリース。** メンテナーが最新の版のタグを手で push してリリースします：`git tag v1.34.0 && git push origin v1.34.0`。するとワークフロー `.github/workflows/release.yml` が、タグが更新履歴の最新の版であることを確かめ、単体テストを実行し、`index.html`、コア `lambdaphi-core.js`・`.mjs`・`.d.mts`・`.d.ts`（`npm run core`）、サイトの zip を付けた GitHub のリリースを作ります。説明は更新履歴の英語と日本語から作ります（`node scripts/gen-docs.ts --notes`）。GitHub Pages の公開元が GitHub Actions のとき（Settings › Pages › Source: GitHub Actions）は、続けて `main` で自分をもう一度動かし、タグのサイト（`npm run pages`）を <https://m-koga.github.io/lambdaphi/> に置きます（環境 `github-pages` はタグからでなく `main` からだけ配置を許すため）。ワークフローを手で動かすと（Actions › Release › Run workflow）、今の `main`、または *tag* に指定した版のタグを、リリースなしで Pages に置きます。
- **DOI。** リポジトリを [Zenodo](https://zenodo.org/) に結び付けると（GitHub でサインインし、リポジトリをオンにする）、リリースごとに DOI が付きます。Zenodo は `CITATION.cff` を読みます。

## 使っているもの

`index.html` にはほかの人が書いたコードは入っていません。ページを開くと、ブラウザが次のものをインターネットから読み込みます。ほかの Web ページと同じく、これらのサービス（とページのサーバー）は訪問者の IP アドレスとブラウザを知ります。シミュレーター自身は設定も結果もどこにも送りません。「リンクをコピー」で作るリンクは設定を `#` の後に置き、ブラウザはこれをサーバーに送りません。

| ソフトウェア | ライセンス | 使い方 |
| --- | --- | --- |
| [MathJax](https://www.mathjax.org/) 3 | Apache-2.0 | 数式を組む。jsDelivr の CDN から読み込む |
| [Noto Sans JP, SC, KR, Thai](https://fonts.google.com/noto) | SIL Open Font License 1.1 | 画面のフォント。Google Fonts から読み込む |
| [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | SIL Open Font License 1.1 | 数字のフォント。Google Fonts から読み込む |

開発だけに使うもの（ページには含まない）：

| ソフトウェア | ライセンス | 用途 |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) 22.18 以上 | MIT | ビルドと単体テスト（組み込みの型の取り除きでスクリプトとテストを実行） |
| [TypeScript](https://www.typescriptlang.org/) | Apache-2.0 | 型チェック |
| [esbuild](https://esbuild.github.io/) | MIT | `src/ts` のモジュールをページのスクリプトにまとめる |
| [Playwright](https://playwright.dev/) | Apache-2.0 | ブラウザのテスト、マニュアルのスクリーンショット、PNG のアイコン、時間の測定 |
| [Prettier](https://prettier.io/) | MIT | 整形 |
| [@types/node](https://www.npmjs.com/package/@types/node) | MIT | Node.js の型 |
| [Pillow](https://python-pillow.org/)（Python） | MIT-CMU | PNG のアイコンを小さくする |

版は `package.json` / `package-lock.json` のとおりです。

## 作成者と著作権

古賀 雅伸（九州工業大学）

Copyright © 2026 Masanobu Koga。この表示はビルドが `package.json` の `author` と更新履歴の年から作り、ページのソースの先頭に入れます。

## ライセンス

[Apache License 2.0](LICENSE)（`Apache-2.0`）で公開しています。[NOTICE](NOTICE) も見てください。どのソースファイルも `SPDX-License-Identifier: Apache-2.0` と `Copyright 2026 Masanobu Koga` の行で始まります（そのファイルのコメントの書き方で）。新しいファイルにも必要です（`tests/license-headers.test.ts` が確かめます）。著作権の表示とライセンスを残し、変更した点を示し、NOTICE のファイルを渡せば、改変したものも含めて使用・複製・改変・配布できます。ソフトウェアは「現状のまま」提供され、いかなる保証もありません。大事な結果はほかの方法でも確かめてください。

## AI の支援を受けた開発

LambdaPhi は、Anthropic の AI モデル [Claude](https://www.anthropic.com/claude) の支援を受けて開発しました。機能、制御工学の内容、設計は作成者が決め、結果を確かめました。コード、テスト、文書の多くは、作成者の指示のもとで Claude が書きました（コミットに `Co-Authored-By: Claude` と記しています）。計算は解析解と手計算の結果に対して自動テストで確かめ、数値精度は厳密解と独立した参照値に対して確かめています（ACCURACY.ja.md）。
