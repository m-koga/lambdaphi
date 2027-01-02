// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Change log: one entry per version, the newest first ================= */
// en: English, ja: Japanese (the same number of items, in the same order)
export const CHANGELOG: { v: string; d: string; en: string[]; ja: string[] }[] = [
  {
    v: '1.36.0',
    d: '2027-01-02',
    en: [
      'The measures of the step response and the stability margins are found exactly, not read on points. The peak time, rise time and settling time: between the two of the 4000 points of the response around each crossing, the time it reaches its level or the time its derivative is zero, from the response at any time (one matrix exponential), by the Illinois method (085-root.ts); errors from 0.2 % to the rounding (10⁻¹⁵). The measures of a servo system likewise when its loop is linear (no sampling, noise, observer or limit of u), starts at rest and follows a step; before, its settling time was the next of the 501 points of the response. The gain and phase margins: each crossing found between two of the 400 points of the Bode plot, then exactly from L(jω); errors from 0.005 dB and 0.001° to the rounding.',
      'Fix: placing poles for a system whose controllability matrix is badly scaled (its singular values spread over more than ten decades, as a stiff system) no longer stops the page (the controllable part, found to be every state, was split again without end).',
      'Development: the comparison with python-control 0.10.2 and slycot (SLICOT) on seven systems (npm run reference writes tests/reference/values.json; tests/reference.test.ts; two tables of ACCURACY.md); ACCURACY.md and PERFORMANCE.md measured again for this version.',
    ],
    ja: [
      'ステップ応答の指標と安定余裕を点で読まず厳密に求める。行き過ぎ時間・立ち上がり時間・整定時間は、応答の 4000 点のうち横切る所の前後 2 点の間で、その値に達する時刻や導関数が 0 になる時刻を、任意の時刻の応答（行列指数関数 1 つ）からイリノイ法（085-root.ts）で求める。誤差は 0.2 % から丸め誤差（10⁻¹⁵）に。サーボ系の指標も、ループが線形（サンプリング・雑音・オブザーバ・u の制限がない）で静止から始まりステップに追従するときは同じように求める（これまで整定時間は応答の 501 点の次の点だった）。ゲイン余裕・位相余裕は、ボード線図の 400 点の 2 点の間で交差を見つけ、L(jω) から厳密に求める。誤差は 0.005 dB・0.001° から丸め誤差に。',
      '修正：可制御行列の尺度が悪い系（硬い系のように特異値が 10 桁より広くばらつく）に極を配置するとページが止まっていた（すべての状態だった可制御な部分をいつまでも分け直していた）。',
      '開発：7 つの系で python-control 0.10.2・slycot（SLICOT）と比べる（npm run reference が tests/reference/values.json を書く。tests/reference.test.ts、ACCURACY.md の 2 つの表）。この版で ACCURACY.md と PERFORMANCE.md を測り直した。',
    ],
  },
  {
    v: '1.35.1',
    d: '2027-01-02',
    en: [
      'Development: the test coverage measured correctly: the browser tests write the coverage of a page before it is reloaded or left (it was lost, so that code run before a reload looked untested, as in GammaDelta). The code lines run by the tests: 99.2 % → 99.6 %; the functions never run: 28 → 20.',
    ],
    ja: [
      '開発：テストの網羅率を正しく測る。ブラウザのテストはページを読み込み直す・移る前にその記録を書き出す（これまでは失われ，読み込み直しの前に実行したコードが試されていないように見えていた。GammaDelta と同じ）。テストで実行するコードの行：99.2 % → 99.6 %，一度も実行しない関数：28 → 20。',
    ],
  },
  {
    v: '1.35.0',
    d: '2027-01-01',
    en: [
      'The card Plant shows a schematic sketch of the physical model under the choice of the model, as in GammaDelta: the armature circuit (v, R, L, i) and the shaft (K, J, b) of the DC motor, the mass-spring-damper (f, x), the cart inverted pendulum (f, x, θ from the upright position, l, g) and the four-tank system (the pumps with their shares γ₁, γ₂, the levels h₁, h₂), with the symbols of the parameters, the inputs in red and the outputs in blue. The systems written as matrices or as a transfer function have none.',
    ],
    ja: [
      'カード「制御対象」で、モデルの選択の下に物理モデルの概略図を示す（GammaDelta と同じ）：DC モーターの電機子回路（v、R、L、i）と軸（K、J、b）、ばね・質量・ダンパ（f、x）、台車型倒立振子（f、x、倒立位置からの θ、l、g）、4 タンク系（配分 γ₁、γ₂ をもつポンプ、水位 h₁、h₂）。パラメータの記号を書き、入力を赤、出力を青で示す。行列や伝達関数で入れた系には図はない。',
    ],
  },
  {
    v: '1.34.9',
    d: '2027-01-01',
    en: [
      'Development: the helpers zeros, eye, add, sub, scale and transpose of the matrices (030-matrix.ts, the same file as in GammaDelta) are plain loops, faster than Array.from and map, with the same arithmetic and results.',
    ],
    ja: [
      '開発：行列の基本の関数 zeros・eye・add・sub・scale・transpose（030-matrix.ts、GammaDelta と同じファイル）を、Array.from と map より速い単純なループにした。計算の順と結果は同じ。',
    ],
  },
  {
    v: '1.34.8',
    d: '2026-12-31',
    en: [
      "Development: more files are the same as GammaDelta's: the dialog of the user manual (480), the handles of the panels (488) and the test of the site for GitHub Pages (its names from scripts/app.ts). The rows of the text of a matrix are read by one function of the shared parser (matrixRows of 040-parser.ts, with its test).",
    ],
    ja: [
      '開発：GammaDelta と同じファイルを増やした：利用者マニュアルのダイアログ（480）、パネルの取っ手（488）、GitHub Pages のサイトのテスト（名前は scripts/app.ts から）。行列の文字列の行は共有の構文解析の 1 つの関数（040-parser.ts の matrixRows、テストつき）で読む。',
    ],
  },
  {
    v: '1.34.7',
    d: '2026-12-31',
    en: [
      'Development: the double QR step of the eigenvalues (030-matrix.ts, the same file as in GammaDelta) is split into named parts, its start and its reflections of the rows and the columns, in place of one function of 72 lines; the page is drawn as before (npm run pixcmp: identical).',
    ],
    ja: [
      '開発：固有値の 2 重 QR ステップ（030-matrix.ts、GammaDelta と同じファイル）を、72 行の 1 つの関数から、名前のある部分（はじめ、行と列の鏡映）に分けた。ページの描画は変わらない（npm run pixcmp：一致）。',
    ],
  },
  {
    v: '1.34.6',
    d: '2026-12-31',
    en: [
      'Development: the reader of expressions is a class on a reader of a text (TextReader of 040-parser.ts, the same file as in GammaDelta, where its reader of transfer functions in s uses it too), in place of one function of 77 lines; with a test of the reader (tests/parser.test.ts, shared with GammaDelta).',
    ],
    ja: [
      '開発：式の読み取りを、77 行の 1 つの関数から、テキストを読む道具（040-parser.ts の TextReader。GammaDelta と同じファイルで、GammaDelta では s の伝達関数の読み取りもこれを使う）の上のクラスにした。その道具のテストを加えた（tests/parser.test.ts、GammaDelta と共有）。',
    ],
  },
  {
    v: '1.34.5',
    d: '2026-12-28',
    en: [
      'Fix: in Japanese, the units and marks after a name are in full-width parentheses everywhere, as most names already were (angular frequency, end time, time t, rise time ≤, peak time, gain, phase, and the tables of the poles and the zeros).',
    ],
    ja: [
      '修正：日本語の表示で、名前の後ろに付く単位や記号の括弧をすべて全角にした（多くの項目はすでに全角だった。角周波数、終了時刻、時間 t、立ち上がり時間 ≤、行き過ぎ時間、ゲイン、位相、極と零点の表の名前）。',
    ],
  },
  {
    v: '1.34.4',
    d: '2026-12-24',
    en: [
      'Development: the core for other pages and programs is also an ES module (lambdaphi-core.mjs, for a page or Node) with its types (lambdaphi-core.d.mts, and lambdaphi-core.d.ts for the global LambdaPhiCore), attached to every release. Its public API, the names kept from one version to the next, is listed in scripts/core-api.ts; tests/core-api.test.ts checks that it is there, that the module computes as the page does in Node, and that its types check a program (REUSE.md).',
      'Development: no two files export the same name, types included, so that the core is one module (three types renamed; tests/modules.test.ts).',
      'Development: code written twice is one function: A·x + B·u (affine), the reference signal of the simulations, the poles no gain moves (for the gain and the observer), the TeX and HTML of a polynomial, the rows of the parameters, the pictures as PNG on white, and the handles that size a panel or the settings.',
      'Development: the development scripts shared with SigmaOmega (the build of the core, the browser of the scripts, the types of the ids, the icons, the site, publishing as replacements, and their tests) are the same file in both apps; what is particular to LambdaPhi is in scripts/app.ts. node scripts/shared.ts lists what differs from ../sigmaomega and --copy copies it there (tests/shared.test.ts, REUSE.md).',
    ],
    ja: [
      '開発：ほかのページやプログラムで使うコアを ES モジュール（lambdaphi-core.mjs。ページでも Node でも使える）としても作り、その型（lambdaphi-core.d.mts と、グローバル LambdaPhiCore 用の lambdaphi-core.d.ts）とともにリリースに添付する。版が変わっても保つ名前（公開 API）を scripts/core-api.ts に一覧にした。tests/core-api.test.ts が、その名前があること、モジュールが Node でページと同じ値を計算すること、その型でプログラムの型検査が通ることを確かめる（REUSE.md）。',
      '開発：2 つのファイルが同じ名前を export しないようにした（型も）。コアを 1 つのモジュールにするため（3 つの型の名前を変えた。tests/modules.test.ts）。',
      '開発：2 度書いていたコードを 1 つの関数にした：A·x + B·u（affine）、シミュレーションの目標値の信号、ゲインで動かない極の扱い（ゲインとオブザーバ）、多項式の TeX と HTML、パラメータの行、白地の PNG の画像、区画と設定パネルの大きさを変える取っ手。',
      '開発：SigmaOmega と共有する開発用スクリプト（コアのビルド、スクリプトのブラウザ、id の型、アイコン、サイト、置き換えによる公開、そのテスト）を 2 つのアプリで同じファイルにした。LambdaPhi に固有のことは scripts/app.ts にある。node scripts/shared.ts が ../sigmaomega との違いを一覧にし、--copy でそちらに写す（tests/shared.test.ts、REUSE.md）。',
    ],
  },
  {
    v: '1.34.3',
    d: '2026-12-24',
    en: [
      'Development: the panels show what the computing layer works out. What they computed with matrices and polynomials themselves is now below the page, where the unit tests and the textbook reach it: the transfer function matrix with its relative gains, the ranks and canonical forms of controllability and observability (094-system-facts.ts), the observer’s poles and controller, the loop polynomial, the pulse transfer function, the coordinates, the unobservable eigenvalues and the eigen directions of the phase plane (tests/system-facts.test.ts).',
      'Development: no file of the page imports a value from the matrices, the polynomials or the analysis (030, 055, 090; types only), checked by tests/modules.test.ts.',
    ],
    ja: [
      '開発：区画は計算の層が求めたものを表示するようにした。区画が行列や多項式で自分で計算していたものを、単体テストと教科書が使えるページの下の層に移した：伝達関数行列と相対ゲイン、可制御性・可観測性の階数と正準形（094-system-facts.ts）、オブザーバの極と制御器、ループの特性多項式、パルス伝達関数、座標変換、不可観測な固有値、相平面の固有ベクトルの方向（tests/system-facts.test.ts）。',
      '開発：ページのファイルは行列・多項式・解析（030、055、090）から値を import しない（型だけ）。tests/modules.test.ts が確かめる。',
    ],
  },
  {
    v: '1.34.2',
    d: '2026-12-24',
    en: [
      'Development: one table of the settings, SETTING_FIELDS (063-settings-read.ts): each setting by its path with its kind and the values it takes. Reading a file or a link and the page’s changes of a number, a choice or an on/off setting (110-settings-changes.ts) take their limits and names from it, so a new setting is its field, its default and one entry (tests/settings-read.test.ts checks every setting has one).',
      'Development: the list of the kinds of self-check exercise follows from their names (QUIZ_NAMES), one place fewer for a new exercise.',
    ],
    ja: [
      '開発：設定の 1 つの表 SETTING_FIELDS（063-settings-read.ts）。各設定をその道筋で、種類と取る値とともに書く。ファイルやリンクの読み込みと、ページでの数・選択・オンオフの設定の変更（110-settings-changes.ts）は範囲と名前をここから取るので、新しい設定は欄と既定値と 1 項目で足りる（tests/settings-read.test.ts がすべての設定に項目があることを確かめる）。',
      '開発：自己採点の演習の種類の一覧を、その名前（QUIZ_NAMES）から作るようにした。新しい演習で書く場所が 1 つ減った。',
    ],
  },
  {
    v: '1.34.1',
    d: '2026-12-24',
    en: [
      'Development: the ids of the page are typed. $(id) takes only an id of the HTML, with the type of its element, from src/ts/element-ids.d.ts that the build makes (scripts/gen-element-ids.ts, as in SigmaOmega); an id made from data is looked up with byId (tests/modules.test.ts).',
      'Development: npm run pixcmp -- <old index.html> renders an old and a new build in 26 cases (every example model, the controls, observers, servo systems, digital control, tasks and exercises) and compares every canvas and the HTML of every panel exactly, to check that a refactoring changes nothing shown.',
      'Development: duplicated code removed: a change of the locus or the sweep is put in the settings in one place (putChange), a canvas is sized in one place (sizeCanvas), and the design tasks use the one seeded random generator (uniformOf).',
    ],
    ja: [
      '開発：ページの要素の id に型を付けた。$(id) は HTML にある id だけを受け取り、その要素の型はビルドが作る src/ts/element-ids.d.ts から決まる（scripts/gen-element-ids.ts。SigmaOmega と同じ）。データから作る id は byId で探す（tests/modules.test.ts）。',
      '開発：npm run pixcmp -- <前の index.html> で、前の版と新しい版を 26 の場合（すべての例のモデル、制御、オブザーバ、サーボ系、デジタル制御、設計課題、自己採点の演習）で描き、すべての canvas とすべての区画の HTML を完全に比べる。作り直しで表示が変わらないことを確かめる。',
      '開発：重複したコードを除いた：軌跡と掃引の値を設定に入れる処理を 1 か所に（putChange）、canvas の大きさを合わせる処理を 1 か所に（sizeCanvas）、設計課題の乱数を共通の生成器に（uniformOf）。',
    ],
  },
  {
    v: '1.34.0',
    d: '2026-12-18',
    en: [
      'The user manual (Help) in all ten languages: Chinese (Simplified), Korean, Thai, French, German, Spanish, Portuguese and Russian added to Japanese and English, with the names of the screen of each language and screenshots of the page in that language.',
    ],
    ja: [
      '利用者マニュアル（使い方）を 10 言語すべてで書いた：日本語と英語に、中国語（簡体字）、韓国語、タイ語、フランス語、ドイツ語、スペイン語、ポルトガル語、ロシア語を加えた。画面の名前はそれぞれの言語のもの、スクリーンショットもその言語のページ。',
    ],
  },
  {
    v: '1.33.0',
    d: '2026-12-18',
    en: [
      'Ten languages, as SigmaOmega: Chinese (Simplified), Korean, Thai, French, German, Spanish, Portuguese and Russian added to Japanese and English (the user manual stays in Japanese and English; the other languages show the English one). Chinese, Korean and Thai are set in their own Noto fonts.',
      'Fix: on a phone (480 px or less) the header no longer widens the page: the version and the subtitle are hidden, and the menu of the languages narrowed.',
    ],
    ja: [
      'SigmaOmega と同じ 10 言語：日本語と英語に、中国語（簡体字）、韓国語、タイ語、フランス語、ドイツ語、スペイン語、ポルトガル語、ロシア語を加えた（利用者マニュアルは日本語と英語のまま。ほかの言語では英語のマニュアルを表示する）。中国語・韓国語・タイ語はそれぞれの Noto フォントで表示する。',
      '修正：スマートフォン（幅 480 px 以下）でヘッダーがページの幅を広げないようにした。版番号と副題を隠し、言語のメニューを細くした。',
    ],
  },
  {
    v: '1.32.0',
    d: '2026-12-17',
    en: [
      'Change of coordinates x = Tz (menu Analysis and design): T of the modal form (eigenvectors; a complex pair as a block [σ ω; −ω σ]), of the controllable or observable canonical form, or written; the matrices in z, what does not change (eigenvalues, transfer function, ranks) side by side with ✓, the states z(t) = T⁻¹x(t) of the response, and Use these matrices.',
      'Lyapunov function V(x) = xᵀPx (menu Analysis and design): P from FᵀP + PF = −Q for A or the closed loop and the Q written, its eigenvalues and the verdict, V(x(t)) along the free motion, and for two states the level curves of V crossed inwards by the motion.',
    ],
    ja: [
      '座標変換 x = Tz（メニュー「解析・設計」）：モード形（固有ベクトル。複素共役の対はブロック [σ ω; −ω σ]）、可制御正準形、可観測正準形、または書いた T。z での行列、変わらないもの（固有値、伝達関数、ランク）を ✓ で並べ、応答の状態 z(t) = T⁻¹x(t) を描く。「この行列を使う」。',
      'リアプノフ関数 V(x) = xᵀPx（メニュー「解析・設計」）：A または閉ループと書いた Q について FᵀP + PF = −Q の解 P、その固有値と判定、自由運動に沿った V(x(t))、状態が 2 つなら運動が内向きに横切る V の等高線。',
    ],
  },
  {
    v: '1.31.2',
    d: '2026-12-17',
    en: ['The row Separation of the English page shortened further (Control poles ∪ observer poles).'],
    ja: ['英語の画面の行「分離」をさらに短くした（Control poles ∪ observer poles）。'],
  },
  {
    v: '1.31.1',
    d: '2026-12-17',
    en: ['The row Separation of the panel Observer shortened, so that it fits a narrow panel.'],
    ja: ['「オブザーバ」の区画の行「分離」を短くし、狭い区画にも収まるようにした。'],
  },
  {
    v: '1.31.0',
    d: '2026-12-17',
    en: [
      'Modes that no gain moves: the plot of Poles and zeros frames an eigenvalue that is not controllable (dashed square: no K moves it) or not observable (dashed diamond: no L moves it); such a pole cannot be dragged and says why when pressed. Pole placement and the observer place the controllable (observable) part when these eigenvalues are written among the poles (Kalman’s decomposition), instead of refusing; the text of the poles names them when they are missing.',
      'The panel Observer draws the error of the estimate e = x − x̂ against time, with the poles it goes to zero with (ė = (A − LC)e, whatever the control), and checks the separation: the poles of the whole loop are those of the control and those of the observer.',
    ],
    ja: [
      'どのゲインでも動かないモード：「極と零点」の図で、可制御でない固有値（破線の □：どの K でも動かない）と可観測でない固有値（破線の ◇：どの L でも動かない）を枠で囲む。その極はドラッグできず、押すと理由を示す。極配置とオブザーバは、これらの固有値を極の中に書けば可制御（可観測）な部分を配置する（カルマンの正準分解）。書かなければ極の欄にその固有値を示す。',
      '「オブザーバ」の区画に推定誤差 e = x − x̂ の時間変化を描き、0 に近づくときの極（制御によらず ė = (A − LC)e）を示す。閉ループ全体の極が制御の極とオブザーバの極を合わせたものであること（分離）を確かめる。',
    ],
  },
  {
    v: '1.30.0',
    d: '2026-12-17',
    en: [
      'Calculation steps (by hand) (menu Analysis and design): how a result of the other panels is found by hand, step by step, with the numbers of the system of the settings: the characteristic polynomial and eigenvalues; the transfer function C(sI − A)⁻¹B + D through the adjugate, with the roots that cancel; the controllability and observability matrices block by block, with their ranks; pole placement and the observer gain by Ackermann’s formula, checked by the closed-loop polynomial.',
    ],
    ja: [
      '計算の途中（手計算）（メニュー「解析・設計」）：ほかの区画の結果を手で求める道筋を、設定の系の数値で 1 段ずつ示す。特性多項式と固有値、余因子行列による伝達関数 C(sI − A)⁻¹B + D（約分で消える根も）、可制御行列・可観測行列をブロックごとに求めたランク、アッカーマンの式による極配置とオブザーバのゲイン（閉ループの特性多項式で確かめる）。',
    ],
  },
  {
    v: '1.29.4',
    d: '2026-12-17',
    en: [
      'The menu Plots to show lists its panels in the order Block diagram, State equation, Transfer function, Time response, Bode plot, Phase plane, Animation, Pole locus (their place in the table PANELS: plot).',
    ],
    ja: [
      'メニュー「表示する図」の並びを、ブロック線図、状態方程式、伝達関数、時間応答、ボード線図、位相面、アニメーション、極の軌跡の順にした（表 PANELS の plot で決める）。',
    ],
  },
  {
    v: '1.29.3',
    d: '2026-12-17',
    en: [
      'Development: one panel, one file: the drawing of each panel and its helpers are in a file of their own (413-view-html.ts holds the shared HTML; 416–418, 430, 438 and 441 one panel each), and a test lets a file register at most one view.',
      'Development: the views take the settings as an argument (draw(r, run, st) and the settings of their context) instead of reading the shared S; a test forbids a file that registers a view to import S.',
      'Development: 060-state.ts split: the settings and their defaults stay there, the system of the settings is in 062-system-of.ts and reading settings in 063-settings-read.ts.',
      'Development: the files tell each other of a moment through the hooks of 401-hooks.ts (settingsChanged, viewsChanged, exerciseChosen) instead of functions set by another file; a test checks that every hook is run by a file and added to by another, and MODULES.md lists them.',
    ],
    ja: [
      '開発：1 区画 1 ファイル：各区画の描画と補助関数をそれぞれのファイルに分けた（共通の HTML は 413-view-html.ts、416–418・430・438・441 が各 1 区画）。1 ファイルが登録する区画は 1 つまでとするテストを足した。',
      '開発：区画は共有の S を読まず、設定を引数で受け取る（draw(r, run, st) と初期化の context の settings）。区画を登録するファイルが S を import しないことをテストで確かめる。',
      '開発：060-state.ts を分けた：設定と既定値はそのまま、設定から系を作る処理は 062-system-of.ts、設定の読み込みは 063-settings-read.ts。',
      '開発：ファイル間の連絡を、別のファイルが設定する関数ではなく 401-hooks.ts のフック（settingsChanged・viewsChanged・exerciseChosen）で行う。各フックが 1 つのファイルで実行され別のファイルで追加されることをテストで確かめ、MODULES.md に一覧を載せた。',
    ],
  },
  {
    v: '1.29.2',
    d: '2026-12-17',
    en: [
      'Development: the panels are made by the build from the table PANELS and the templates of their contents in src/index.html (scripts/panels.ts): a new panel is an entry of the table, its contents and the function that draws it.',
      'Development: npm run language lists what each language lacks, adds a language and puts translations into the dictionary.',
      'Development: the tests name what a new entry of a table lacks: its name in the manuals (models, panels, sections, exercises, design tasks, exports), and the type checker its scene of the animation; README explains how to extend each table (Extending).',
    ],
    ja: [
      '開発：区画は、表 PANELS と src/index.html の中身のひな形からビルドが作る（scripts/panels.ts）：新しい区画は表の 1 項目と中身と描く関数だけ。',
      '開発：npm run language で、各言語に足りないものの一覧、言語の追加、辞書への訳の取り込みができる。',
      '開発：表に新しい項目を足したときに足りないもの（マニュアルでの名前：例の系、区画、設定の区画、演習、設計課題、書き出し。アニメーションの場面は型検査）をテストが名指しする。README に各表の足し方を書いた（Extending）。',
    ],
  },
  {
    v: '1.29.1',
    d: '2026-12-17',
    en: [
      'Development: files, links and the layout saved by earlier versions are checked to read as they were meant (tests/saved-formats.json: scenarios of every kind with their poles, gains and responses).',
      'Development: tests find style rules and layout items that nothing uses any more; the style sheet keeps its parts under 200 lines with the @media rules in its last file, and the development scripts start the browser through scripts/browser.ts (as in SigmaOmega).',
      'Development: tests for branches no test reached: the CSV of the time response with an observer and the model before linearization, an impulse with digital control, the frequency of a sine disturbance, and the width of the settings panel by the keys.',
    ],
    ja: [
      '開発：前の版が保存したファイル・リンク・レイアウトが同じ意味に読めることを確かめるテスト（tests/saved-formats.json：いろいろな種類の例題と、その極・ゲイン・応答）。',
      '開発：使われなくなった CSS の規則とレイアウトの項目を見つけるテスト。スタイルシートは 1 ファイル 200 行までで @media は最後のファイルに置き、開発用スクリプトは scripts/browser.ts でブラウザを起動する（SigmaOmega と同じ）。',
      '開発：テストが通っていなかった枝のテスト：オブザーバと線形化する前のモデルのある時間応答の CSV、ディジタル制御でのインパルス、正弦波の外乱の周波数、キーでの設定パネルの幅。',
    ],
  },
  {
    v: '1.29.0',
    d: '2026-12-17',
    en: [
      'Compare & reset, as in SigmaOmega (menu File): holds the time response of the moment with a label, up to four, drawn in grey under the current one (states solid, outputs and inputs dashed) with an entry each in the legend; the labels can be changed, Clear held forgets them, and Reset to defaults puts the settings back to their first values.',
    ],
    ja: [
      'SigmaOmega と同じ「比較・リセット」（メニュー「ファイル」）：その時の時間応答をラベル付きで 4 個まで保持し、現在の応答の下に灰色で描く（状態は実線、出力と入力は破線）。凡例にも示し、ラベルを変えられ、「保持を消去」で消し、「初期値に戻す」で設定を初めに戻す。',
    ],
  },
  {
    v: '1.28.0',
    d: '2026-12-17',
    en: [
      'The menu Plots to show no longer has Design task and Self-check exercise: their panels are shown by the menu Exercises.',
      'Frequency response (Bode plot) and Pole locus as a parameter changes moved from the menu Analysis and design to Plots to show.',
      'File › Export results saves the block diagram as an image (PNG at twice its size, or SVG) and the frequency response of the Bode plot (what its panel shows) as CSV: ω, the gain in dB and the phase in degrees.',
    ],
    ja: [
      'メニュー「表示する図」から「設計課題」と「自己採点の演習」を外した：その区画はメニュー「演習」で表示する。',
      '「周波数応答（ボード線図）」と「パラメータを変えたときの極の軌跡」を、メニュー「解析・設計」から「表示する図」に移した。',
      '「ファイル › 結果の書き出し」で、ブロック線図を画像（2 倍の大きさの PNG か SVG）として、ボード線図の周波数応答（区画が示すもの）を CSV（ω、ゲイン dB、位相 °）として保存できる。',
    ],
  },
  {
    v: '1.27.0',
    d: '2026-12-17',
    en: [
      'The menus of the menu bar are in the order of SigmaOmega: File, Plots to show, System setup, Analysis and design, Exercises, View settings, Help.',
      'The menu bar shows the icons of its menus whenever they all fit on one line (as in SigmaOmega); when they do not, it leaves out the icons, then uses the short names.',
      'The section Plant says what each state of a physical model is, with its unit (as the angular velocity of the shaft and the current of the armature of the DC motor).',
    ],
    ja: [
      'メニューバーのメニューを SigmaOmega と同じ順にした：ファイル、表示する図、系の設定、解析・設計、演習、表示の設定、使い方。',
      'メニューバーは、すべてのメニューが 1 行に収まるときにアイコンを表示する（SigmaOmega と同じ）。収まらなければアイコンを消し、さらに短い名前にする。',
      '制御対象の区画に、物理モデルの各状態が何か（DC モーターなら軸の角速度と電機子電流など）を単位とともに示す。',
    ],
  },
  {
    v: '1.26.0',
    d: '2026-12-17',
    en: [
      'The tables of the panel Poles and zeros give only the real and imaginary parts, under the names Poles (×) and Zeros (○): the columns λ and Zeros, which repeated them, are removed.',
    ],
    ja: [
      '極と零点の区画の表は実部と虚部だけを示し、表の名前を「極(×)」と「零点(○)」にした：同じ値を繰り返していた列「λ」と「零点」を削除した。',
    ],
  },
  {
    v: '1.25.1',
    d: '2026-12-17',
    en: [
      'Fix: the table of the zeros is set apart from that of the eigenvalues, and its “none” is read from the left.',
    ],
    ja: ['修正：零点の表を固有値の表から少し離し、「なし」を左から読めるようにした。'],
  },
  {
    v: '1.25.0',
    d: '2026-12-17',
    en: [
      'The panel Poles and zeros has one complex plane: the eigenvalues (or the poles of the closed loop) as ×, and the zeros of the transfer function chosen as ○.',
      'Its zeros are listed in a table like that of the eigenvalues (real and imaginary parts); the list of the poles of the transfer function, the gain at s = 0, the measures of the step response and the headings Eigenvalues of A and Transfer function G(s) are removed.',
      'G(0) and the relative gain array of a system of several inputs or outputs are shown only when the gains are finite.',
    ],
    ja: [
      '極と零点の区画の複素平面を 1 つにした：固有値（または閉ループの極）を ×、選んだ伝達関数の零点を ○ で描く。',
      '零点は固有値と同じ形の表（実部と虚部）で示す。伝達関数の極の値、s = 0 のゲイン、ステップ応答の指標、見出し「A の固有値」と「伝達関数 G(s)」を削除した。',
      '多入出力系の G(0) と相対ゲイン配列は、ゲインが有限のときだけ示す。',
    ],
  },
  {
    v: '1.24.0',
    d: '2026-12-17',
    en: [
      'The panel Transfer function shows only the transfer function (and the transfer function matrix of several inputs and outputs).',
      'The item Stability (poles) of the menu Analysis and design, and its panel, are named Poles and zeros: after the eigenvalues of A (or the poles of the closed loop), it shows the poles and zeros of the transfer function chosen in the complex plane, its gain at s = 0, the measures of its step response, and for several inputs and outputs G(0) and the relative gain array, moved from the panel Transfer function.',
    ],
    ja: [
      '伝達関数の区画には伝達関数だけを示す（多入出力系では伝達関数行列も）。',
      'メニュー「解析・設計」の「安定性（極）」とその区画の名前を「極と零点」に変えた：A の固有値（または閉ループの極）に続けて、選んだ伝達関数の極と零点（複素平面にも）、s = 0 のゲイン、ステップ応答の指標、多入出力系では G(0) と相対ゲイン配列を示す（伝達関数の区画から移した）。',
    ],
  },
  {
    v: '1.23.0',
    d: '2026-12-17',
    en: [
      'The panel of an exercise chosen (a design task or a self-check exercise, by the menu Exercises, a link or a file) is shown at the top of the views on the right, in a row of its own above the others, instead of under the settings panel (1.22.0); moved elsewhere, it stays there until another exercise is chosen.',
    ],
    ja: [
      '選んだ演習（設計課題か自己採点の演習。メニュー「演習」、リンク、ファイルのいずれでも）の区画を、設定パネルの下（1.22.0）ではなく、右側の図の区画の一番上に 1 段を占めて表示する。ほかの場所へ動かすと、別の演習を選ぶまでそこに置いたまま。',
    ],
  },
  {
    v: '1.22.1',
    d: '2026-12-17',
    en: [
      'Fix: in the narrow panel of a design task, a limit and a value are kept on one line (“≤ 0.052” was broken after ≤).',
    ],
    ja: ['修正：幅の狭い設計課題の区画で、上限と値を 1 行に収める（「≤ 0.052」が ≤ の後で折り返していた）。'],
  },
  {
    v: '1.22.0',
    d: '2026-12-17',
    en: [
      'The panel of an exercise chosen (a design task or a self-check exercise, by the menu Exercises, a link or a file) is shown in the settings panel on the left, as the exercise cards of SigmaOmega: first under the settings, which unfold; ⇥ returns it to the views, where it stays until another exercise is chosen.',
      'The long names of the answers of a self-check exercise wrap, so that the entries fit the narrow panel.',
    ],
    ja: [
      '選んだ演習（設計課題か自己採点の演習。メニュー「演習」、リンク、ファイルのいずれでも）の区画を、SigmaOmega の演習のカードと同じように左の設定パネルに表示する：設定の下の先頭に置き、たたんだ設定パネルは開く。⇥ で図の区画に戻すと、別の演習を選ぶまでそこに置いたまま。',
      '自己採点の演習の答えの欄の長い名前を折り返し、幅の狭い区画にも欄が収まるようにした。',
    ],
  },
  {
    v: '1.21.0',
    d: '2026-12-17',
    en: [
      'The menu Exercises, as in SigmaOmega: the self-check exercises and design tasks under nine topics numbered in the order of the chapters of the textbook, side by side in as many columns as fit the screen.',
      'Every menu stays on the screen: no lower than its bottom (above the bar at the bottom of a phone), the rest scrolling, and moved left when it would pass the right edge.',
    ],
    ja: [
      'SigmaOmega と同じように、メニュー「演習」で自己採点の演習と設計課題を、教科書の章の順に番号を付けた 9 つの話題に分け、ウィンドウに入るだけの列に並べるようにした。',
      'どのメニューもウィンドウの中に収まるようにした：下端（スマートフォンでは下のバーの上）より下には出さず、残りはスクロールし、右端からはみ出すときは左にずらす。',
    ],
  },
  {
    v: '1.20.0',
    d: '2026-12-17',
    en: [
      'Eight new kinds of self-check exercise, fifteen in all, one or two for each chapter of the textbook from the second: linearization about an equilibrium, the matrix exponential and the zero-input response, the specifications of a second-order system, the gains of an integral servo system, the poles of the loop with an observer, the stability of a discrete-time system, deadbeat control and the relative gain array. Each has its steps of the solution with the numbers of the problem, and Try it in the simulator puts its system in the settings with the panel that shows the answer.',
      'Development: the formulas of the hand solutions in a module of their own (124-quiz-formulas.ts).',
    ],
    ja: [
      '自己採点の演習に 8 種類を加え、15 種類にした（教科書の第 2 章から各章に 1〜2 種類）：平衡点のまわりの線形化、行列指数関数と零入力応答、2 次系の応答の仕様、積分型サーボ系のゲイン、オブザーバを使う閉ループの極、離散時間系の安定性、有限整定制御、相対ゲイン行列。どれも解き方を問題の数値で示し、「シミュレーターで確かめる」で問題の系を設定に入れ、答えを示す区画を表示する。',
      '開発：手で解く公式を別のモジュールにした（124-quiz-formulas.ts）。',
    ],
  },
  {
    v: '1.19.1',
    d: '2026-12-17',
    en: ['Fix: more room between the rows of the transfer function matrix and below it, for the typeset fractions.'],
    ja: ['修正：組んだ分数のために、伝達関数行列の行の間とその下を広げた。'],
  },
  {
    v: '1.19.0',
    d: '2026-12-17',
    en: [
      'The formulas of the panels are typeset in TeX, as in SigmaOmega: the matrices (A, B, C, D, K, P, L, A_d, B_d, G(0), Λ, the controllability and observability matrices, the canonical forms), the polynomials, and the transfer functions and pulse transfer functions (also the transfer function matrix and the controller with an observer). MathJax is loaded from jsDelivr; each formula is shown at once as before and typeset when the changes stop for a moment, at once when typeset before. Without the network the formulas stay as before. The names of the screen, the menus, the plots and the exported files stay text.',
    ],
    ja: [
      'SigmaOmega と同じように、区画の数式を TeX で組むようにした：行列（A、B、C、D、K、P、L、A_d、B_d、G(0)、Λ、可制御行列と可観測行列、正準形）、多項式、伝達関数とパルス伝達関数（伝達関数行列とオブザーバを使う制御器も）。MathJax は jsDelivr から読み込む。各式はまず今までどおり表示し、変更が少し止まったところで組む（一度組んだ式はすぐに）。ネットワークがなければ今までどおりの表示のまま。画面の名前、メニュー、図、書き出すファイルは文字のまま。',
    ],
  },
  {
    v: '1.18.0',
    d: '2026-12-16',
    en: [
      'The English subtitle is now Modern Control Simulator (the title of the page too).',
      'The user manual can be opened in a pop-up of its own too: ⧉ in the bar of its dialog; Help then shows it there, and ↩ brings it back to its dialog.',
    ],
    ja: [
      '英語の副題を Modern Control Simulator にした（ページの題名も）。',
      '使い方も別のウィンドウに出せるようにした：使い方の上の帯の ⧉。そのあいだ「使い方」はそのウィンドウを表示し、↩ で元に戻る。',
    ],
  },
  {
    v: '1.17.1',
    d: '2026-12-16',
    en: [
      'The header: the Japanese subtitle is now 現代制御シミュレーター (modern control simulator), the line of description is removed, and the version number at the top right opens the change log.',
    ],
    ja: [
      'ヘッダー：副題を「現代制御シミュレーター」にし、説明の 1 行を削除した。右上の版番号をクリックすると更新履歴を表示する。',
    ],
  },
  {
    v: '1.17.0',
    d: '2026-12-16',
    en: [
      'An icon of its own: Λ and Φ in white on deep teal, with a trajectory of the phase plane spiralling into the origin inside Φ. It is in the header, the favicon of the page and its home-screen icon (src/icon.svg; npm run icon makes the PNG icons from it).',
      'On a narrow screen the panels stay at the right of the settings panel as long as they can: the settings panel narrows first (down to 220 px) so that the panels keep at least 300 px beside it; only a smartphone (640 px or less) shows one column, chosen in the bar at the bottom.',
    ],
    ja: [
      'アイコンを作った：濃い青緑に白い Λ と Φ、Φ の中に原点へ渦を巻いて収束する位相面の軌道。ヘッダー、ページのファビコン、ホーム画面のアイコンになる（src/icon.svg。npm run icon で PNG を作る）。',
      '狭い画面でも、区画はできる限り設定パネルの右に置く：まず設定パネルを狭くして（220 px まで）、区画にはその右に少なくとも 300 px を残す。1 列にするのはスマートフォン（640 px 以下）だけで、下のバーで選ぶ。',
    ],
  },
  {
    v: '1.16.0',
    d: '2026-12-16',
    en: [
      'A new look of the menu bar, as in SigmaOmega but in colours of its own: a dark bar in deep teal under the header, the open menu lit and underlined in amber, its list rounded and fading in below it, Help at the right end.',
    ],
    ja: [
      'メニューバーの見た目を、SigmaOmega と同じ作りで色を変えて新しくした。ヘッダーの下の濃い青緑の帯で、開いたメニューは明るくなって下に琥珀色の線が付き、角の丸い一覧が下にふわりと現れる。使い方は右端に置く。',
    ],
  },
  {
    v: '1.15.1',
    d: '2026-12-16',
    en: [
      'Fix: a panel in a pop-up of its own is as tall as the pop-up, and its drawings grow and shrink with its height as with its width (they kept the height of the page).',
    ],
    ja: [
      '修正：別のウィンドウに出した区画を、ウィンドウの高さに合わせる。ウィンドウの高さを変えると、幅と同じように図も縦に伸び縮みする（ページでの高さのままだった）。',
    ],
  },
  {
    v: '1.15.0',
    d: '2026-12-16',
    en: [
      'The sections of the settings panel (Plant, Controller, Reference, …) can be opened in pop-ups of their own too, by the ⧉ at their top right, as the panels: their inputs are the settings of the page. Each leaves a note in the settings panel, seen when it is chosen in System setup, with buttons to show its pop-up or bring it back.',
    ],
    ja: [
      '設定パネルの区画（制御対象、制御器、参照入力など）も、右上の ⧉ で別のウィンドウに出せるようにした。そこでの入力はページの設定になる。設定パネルのその場所には、系の設定でその区画を選んだときに見える、ウィンドウを表示するボタンと元に戻すボタンを残す。',
    ],
  },
  {
    v: '1.14.0',
    d: '2026-12-16',
    en: [
      'As in SigmaOmega, a panel can be opened in a pop-up of its own (the button ⧉ in its title). There it is drawn again as the settings change, and its plots zoom, move and show tooltips as in the page. ↩ in the pop-up, closing it, or hiding the panel brings it back to its place; the views always keep one panel. The pop-ups close with the page; those open then are opened again at their places by a new item of View settings.',
    ],
    ja: [
      'SigmaOmega と同じように、区画をブラウザの別のウィンドウで開けるようにした（区画の題の ⧉）。そこでも設定に合わせて描き直し、図の拡大・移動・ツールチップも使える。ウィンドウの ↩、ウィンドウを閉じる、区画を隠すのいずれかで元の場所に戻る。図の区画には常に 1 つの区画が残る。ページを閉じるとウィンドウも閉じ、そのとき開いていたウィンドウは「表示の設定 › 別のウィンドウを開き直す」で同じ場所に開き直せる。',
    ],
  },
  {
    v: '1.13.0',
    d: '2026-12-16',
    en: [
      'As in SigmaOmega, a panel can be placed under the settings panel, at its width: the button ⇤ in its title, or dragging ⠿ onto the settings panel. There ⇥, or dragging it into the views, returns it to its place in the rows, and the arrow keys order the panels under the settings. The views always keep one panel; the panels under the settings panel are hidden while it is folded; the placement is kept with the layout in the browser.',
    ],
    ja: [
      'SigmaOmega と同じように、区画を設定パネルの下に、設定パネルの幅で置けるようにした。区画の題の ⇤ か、⠿ で設定パネルへドラッグする。そこでは ⇥ か図の区画へのドラッグで段の元の場所に戻り、矢印キーで設定パネルの下の順番を変える。図の区画には常に 1 つの区画が残る。設定パネルをたたむと、その下の区画も隠れる。置き場所は配置とともにブラウザに保存する。',
    ],
  },
  {
    v: '1.12.7',
    d: '2026-12-16',
    en: [
      'Development: more modular. The observers are two files: their design (096-observer.ts: the gain L, the estimate x̂(0), the poles) and the loop of the control that uses their estimate (098-observer-loop.ts: its matrices and response); the digital control now imports only the design. The format of numbers is a file of its own among the basics (045-format.ts), so the views no longer import the scenarios to write a number. The imports of every file are in the order of the layers.',
    ],
    ja: [
      '開発：モジュール性の改善。オブザーバを 2 つのファイルに分けた：設計（096-observer.ts：ゲイン L、推定値の初期値、極）と、その推定値を使う制御の閉ループ（098-observer-loop.ts：行列と応答）。ディジタル制御は設計だけを import する。数の表記を基礎の層の独立したファイル（045-format.ts）にし、表示が数を書くために例題のファイルを import しなくてよくした。各ファイルの import を層の順に並べた。',
    ],
  },
  {
    v: '1.12.6',
    d: '2026-12-16',
    en: [
      'Development: extensibility. The computations and views ask a kind of control for its traits (traitsOf in 059-kinds.ts: has a gain, follows the reference, precompensation, integrators) instead of comparing its name: the names of the kinds are left only in the data of the design tasks and exercises and in the design of the gains (097, 099).',
    ],
    ja: [
      '開発：拡張性の改善。計算と表示は制御の種類を名前で比べず、その性質（059-kinds.ts の traitsOf：ゲインがある、参照入力に追従する、前置補償、積分器）で分ける。種類の名前が残るのは設計課題と演習のデータと、ゲインの設計（097、099）だけにした。',
    ],
  },
  {
    v: '1.12.5',
    d: '2026-12-16',
    en: [
      'Development: extensibility. The design specifications are one table (054-spec-kinds.ts) from which their type, defaults, reading from a scenario, numbers of the settings and inputs in the settings panel are made; a new specification is an entry there and its measure (109-specs.ts). The items of Export results are made from the table of the exports (448-export.ts). The closed loop of every kind of control (the plant designed for, the whole gain, and the system from the reference) is built in one place (servoLoop, 097-servo.ts), from which the poles, the modes, the frequency response and the information of the LQR are made.',
      'Fix: the modes panel shows an output with the feedthrough D of the closed loop (y = (C − DK)x); it left D out.',
    ],
    ja: [
      '開発：拡張性の改善。設計仕様を 1 つの表（054-spec-kinds.ts）にし、型、初期値、例題の読み込み、設定の数、設定パネルの入力をそこから作る。新しい設計仕様は表の 1 項目とその測り方（109-specs.ts）で足せる。「結果の書き出し」の項目を書き出しの表（448-export.ts）から作る。すべての種類の制御の閉ループ（設計する系、ゲイン全体、目標値からの系）を 1 か所（097-servo.ts の servoLoop）で作り、極、モード、周波数応答、LQR の情報をそこから作る。',
      '修正：モードの区画で出力を示すとき、閉ループの直達項 D を含める（y = (C − DK)x）。D を落としていた。',
    ],
  },
  {
    v: '1.12.4',
    d: '2026-12-16',
    en: [
      'Development: the start-up (990-init.ts) no longer names the menu Exercises, the animation or the dragging of the poles: they are set up by the table of the views (the init of their panels, or addSetup for a set-up that belongs to no one panel), and the dragging of the poles draws the page again through it. The view of the observer has a file of its own (439-observer-view.ts), apart from that of the state feedback (432-control-views.ts); the HTML of an error of a text is shared (430-views.ts).',
    ],
    ja: [
      '開発：起動（990-init.ts）が「演習」メニュー、アニメーション、極のドラッグを名指ししなくてよくした。これらはビューの表が初期化する（区画の init、区画に属さないものは addSetup）。極のドラッグもその表を通して描き直す。オブザーバの表示を状態フィードバックの表示（432-control-views.ts）から分けて専用のファイル（439-observer-view.ts）にし、入力の誤りの HTML を共通にした（430-views.ts）。',
    ],
  },
  {
    v: '1.12.3',
    d: '2026-12-16',
    en: [
      'Development: every panel now registers its view in the one table of 411-panel-views.ts (the time response, animation, block diagram, phase plane, eigenvalues, controllability and observability, state feedback, observer, digital control, transfer function, state equation, design task and self-check exercise too); each empties or hides itself when the settings have an error. 439-panel-drawings.ts is gone: update() draws the table, and a new panel is its file, its entry of PANELS and its section in the page.',
    ],
    ja: [
      '開発：すべての区画が 411-panel-views.ts の 1 つの表にビューを登録するようにした（時間応答、アニメーション、ブロック線図、位相面、固有値、可制御性と可観測性、状態フィードバック、オブザーバ、ディジタル制御、伝達関数、状態方程式、設計課題、自己採点の演習も）。設定に誤りがあるときは各区画が自分を空にするか隠す。439-panel-drawings.ts はなくなり、update() が表を描く。新しい区画は、そのファイル、PANELS の 1 項目、ページの区画の 3 つで足せる。',
    ],
  },
  {
    v: '1.12.2',
    d: '2026-12-16',
    en: [
      'Development: maintainability. The panels drawn from the results alone (design specifications, dominant poles, pole locus, modes, frequency response, parameter sweep) register their views in one table (411-panel-views.ts), so that the drawing of the panels and the start-up no longer name each of them and 429-spec-view.ts holds only its own panel; the limits of the specifications drawn on the plots are computed in 109-specs.ts. A measured value or — is written by one function (fmtValue); the colours of the rows of the modes and of the sweep share one style; the tests share their settings and runs (tests/helpers.ts).',
    ],
    ja: [
      '開発：保守性の改善。結果だけで描く区画（設計仕様、代表極、極の軌跡、モード、周波数応答、パラメータの掃引）は 1 つの表（411-panel-views.ts）にビューを登録し、区画の描画と起動がそれぞれの名前を知らなくてよくし、429-spec-view.ts は自分の区画だけをもつようにした。図に描く設計仕様の限界は 109-specs.ts で計算する。測った値か — を書くのを 1 つの関数（fmtValue）にし、モードと掃引の行の色のスタイルを 1 つにし、テストの設定と実行の準備を共通にした（tests/helpers.ts）。',
    ],
  },
  {
    v: '1.12.1',
    d: '2026-12-16',
    en: [
      'Development: the specification (SPEC.md, SPEC.ja.md); the numerical accuracy against exact solutions (ACCURACY.md, ACCURACY.ja.md, npm run accuracy, checked by tests/accuracy.test.ts); the time efficiency measured in Chrome at normal speed and 4× slower (PERFORMANCE.md, PERFORMANCE.ja.md, npm run performance, tests/performance.test.ts); and CITATION.cff, written by npm run docs from the change log.',
    ],
    ja: [
      '開発：仕様書（SPEC.md、SPEC.ja.md）、厳密解と比べた数値精度（ACCURACY.md、ACCURACY.ja.md、npm run accuracy。tests/accuracy.test.ts が確かめる）、Chrome で通常の速さと 4 分の 1 の速さで測った時間効率（PERFORMANCE.md、PERFORMANCE.ja.md、npm run performance、tests/performance.test.ts）、npm run docs が更新履歴から作る CITATION.cff。',
    ],
  },
  {
    v: '1.12.0',
    d: '2026-12-16',
    en: [
      'A button × at the top right of each panel closes it (shown again from its menu).',
      'Presets in View settings: 1 column, 2 columns and Side by side (the panels shown in rows of one, two or four, the block diagram on top, the widths made equal). A row now holds up to four panels.',
      'On a smartphone, a bar at the bottom shows either the settings or the views; a section of the settings chosen shows the settings, a panel chosen shows the views.',
      'Icons on the buttons of the menu bar; on a narrow screen the icons go, and narrower still the menus have short names and Help is an icon.',
    ],
    ja: [
      '各区画の右上の × で区画を閉じる（メニューからまた表示できる）。',
      '「表示の設定」に並べ方のプリセット：1 列，2 列，横一列（表示中の区画を 1 段に 1 つ・2 つ・4 つまで並べ，ブロック線図はいちばん上，幅は等しく）。1 段に並べられる区画を 4 つまでにした。',
      'スマートフォンでは，画面の下のバーで設定と図のどちらかを表示する。設定の区画を選ぶと設定に，図の区画を選ぶと図に切り替わる。',
      'メニューバーのボタンにアイコン。窓が狭いとアイコンを消し，さらに狭いとメニューを短い名前にし，「使い方」はアイコンだけにする。',
    ],
  },
  {
    v: '1.11.0',
    d: '2026-12-16',
    en: [
      'Frequency response (Bode plot), a panel of Analysis and design: the gain (dB) and phase (°) of G(jω) against ω on a log axis, of the plant (from the input to the output chosen), of the closed loop (from v of a state feedback or from the reference of a servo system) or of the loop broken at the input of a plant of one input, L(s) = K(sI − A)⁻¹B (with the integrator, of the augmented system; with an observer, −C(s)P(s)). For the loop, the gain and phase margins with their crossover frequencies, dashed on the plots. The plots can have a log horizontal axis, and their tooltips give ω in rad/s.',
    ],
    ja: [
      '「周波数応答（ボード線図）」の区画（「解析・設計」）：G(jω) のゲイン（dB）と位相（°）を対数の ω 軸で描く。対象は制御対象（選んだ入力から出力まで），閉ループ（状態フィードバックの v，またはサーボ系の目標値から），1 入力の制御対象の入力で切った一巡伝達関数 L(s) = K(sI − A)⁻¹B（積分器があれば拡大系，オブザーバがあれば −C(s)P(s)）。一巡伝達関数ではゲイン余裕と位相余裕を交差周波数とともに示し，図に破線で描く。図は横軸を対数にでき，ツールチップは ω を rad/s で示す。',
    ],
  },
  {
    v: '1.10.0',
    d: '2026-12-16',
    en: [
      'A name and a task for a scenario: File › Name and task of the scenario opens a section of the settings panel where they are written (blank lines separate paragraphs). They are kept with the settings in files and links and shown in a banner at the top of the page when one is not empty, so that a scenario given as a file or a link shows its problem. The banner has Edit and × (hidden until the name or the task changes); Reset to defaults clears them.',
    ],
    ja: [
      '例題に名前と課題文：「ファイル」›「例題の名前と課題文」で設定パネルの区画を開いて書く（空行で段落を分ける）。設定と一緒にファイルとリンクに入り，どちらかが空でなければページの上に帯で表示するので，ファイルやリンクで配った例題が課題を示す。帯には「編集」と ×（名前か課題文が変わるまで隠す）。「初期値に戻す」で消える。',
    ],
  },
  {
    v: '1.9.0',
    d: '2026-12-16',
    en: [
      'Zoom and tooltips of the plots: on every plot the wheel zooms about the pointer (Shift: horizontally only, Alt: vertically only; the complex plane and the phase plane keep their scale), a drag moves the plot, and a double-click shows the whole plot again; the range zoomed is kept when the settings change. The buttons on the plot under the pointer are now ＋, −, Fit (it stands out while the plot is zoomed) and PNG. The pointer near a point of a curve or a mark shows its values and the name of its curve in a tooltip. A drag of a pole on the eigenvalues still moves the pole, and the click that ends a drag on the pole locus puts nothing in the settings.',
    ],
    ja: [
      'グラフの拡大とツールチップ：どの図でも，ホイールでマウスの位置を中心に拡大・縮小（Shift：横方向だけ，Alt：縦方向だけ。複素平面と位相面は縦横の比を保つ），ドラッグで移動，ダブルクリックで全体表示。拡大した範囲は設定を変えても保つ。マウスを重ねた図のボタンを ＋，−，全体表示（拡大中は強調），PNG にした。線の点や印に近づけると，その値と線の名前をツールチップで示す。固有値の図で極をドラッグすると従来どおり極が動き，極の軌跡でドラッグを終えたクリックは設定に入れない。',
    ],
  },
  {
    v: '1.8.0',
    d: '2026-12-16',
    en: [
      'Export of the results, under Export results in the menu File: the time response as CSV (the time, the states, outputs and inputs, with the reference and disturbance of a servo, the estimates of an observer and the outputs of a nonlinear model), the eigenvalues and poles as CSV (with |λ|, ζ and ωn), and the matrices of the settings and of the design (A, B, C, D, x(0), K, Kz, Nm, L, Q, R, P, and Ts, Ad, Bd, Kd, Ld of digital control) as a script of MATLAB/Octave or Python (NumPy). A button PNG on the plot under the pointer saves that plot as an image.',
    ],
    ja: [
      '結果の書き出し（メニュー「ファイル」の「結果の書き出し」）：時間応答の CSV（時刻，状態，出力，入力。サーボ系の目標値と外乱，オブザーバの推定値，非線形モデルの出力も），固有値と極の CSV（|λ|，ζ，ωn も），設定と設計の行列（A，B，C，D，x(0)，K，Kz，Nm，L，Q，R，P，ディジタル制御の Ts，Ad，Bd，Kd，Ld）の MATLAB/Octave か Python（NumPy）のスクリプト。マウスを重ねた図の PNG のボタンでその図を画像で保存する。',
    ],
  },
  {
    v: '1.7.0',
    d: '2026-12-16',
    en: [
      'Parameter sweep, a panel of Analysis and design (as the parameter sweep of SigmaOmega): up to 8 values of one parameter — the gain K × k or the weight R × ρ of LQR as factors of the values now, or a parameter of the example model as its value — and the settings run for each. The time responses of an output or an input are drawn together in the colours of the values, and a table gives for each value the poles, the stability, the overshoot and settling time, the largest |u| and whether the design specifications are met. A row clicked puts its value in the settings.',
    ],
    ja: [
      '「パラメータの掃引」の区画（「解析・設計」。SigmaOmega のパラメータの掃引にあたる）：1 つのパラメータ（今の値の倍率としてのゲイン K × k と LQR の重み R × ρ，または例の系のパラメータの値）に最大 8 個の値を与え，値ごとに設定を実行する。出力か入力の時間応答を値ごとの色で重ねて描き，値ごとの極，安定性，行き過ぎ量と整定時間，|u| の最大値，設計仕様を満たすかを表にする。行をクリックするとその値を設定に入れる。',
    ],
  },
  {
    v: '1.6.0',
    d: '2026-12-16',
    en: [
      'Modes (eigenmodes), a panel of Analysis and design: the free motion from x(0) (of A without control, of A − BK with a state feedback, of the loop with the integrator and z(0) = 0) as a sum of modes x(t) = Σ cᵢ e^(λᵢt) vᵢ. A table of each eigenvalue (with τ, or ζ and ωn of a complex pair, which is one oscillating mode), its eigenvector and its coefficient c = V⁻¹ x(0); the motion of a state or an output in each mode drawn with their sum; x(0) = v in a row puts that eigenvector in x(0), so that the motion is that mode alone. A repeated eigenvalue with too few eigenvectors (a Jordan block) is recognized and only the eigenvalues are given.',
      'Fix: with a repeated eigenvalue (as two equal poles placed for one input) the page stopped drawing, because the eigenvectors of the phase plane could not be found.',
    ],
    ja: [
      '「モード（固有モード）への分解」の区画（「解析・設計」）：x(0) からの自由運動（制御がなければ A，状態フィードバックなら A − BK，積分器を含むループなら z(0) = 0）をモードの和 x(t) = Σ cᵢ e^(λᵢt) vᵢ に分ける。固有値（τ，または複素共役の対の ζ と ωn。対は振動する 1 つのモード），固有ベクトル，係数 c = V⁻¹ x(0) の表，状態か出力の各モードの動きとその和の図。行の「x(0) = v」でその固有ベクトルを x(0) に入れ，動きがそのモードだけになることを確かめられる。固有ベクトルが足りない重複した固有値（ジョルダンブロック）を見分け，固有値だけを示す。',
      '修正：重複した固有値（1 入力の系に同じ極を 2 つ配置したときなど）で，位相面の固有ベクトルが求まらずページの描画が止まっていた。',
    ],
  },
  {
    v: '1.5.0',
    d: '2026-12-16',
    en: [
      'Pole locus as a parameter changes, a panel of Analysis and design (the counterpart of the parameter root locus of SigmaOmega): the poles of the closed loop (without control, the eigenvalues of A) as one parameter goes from 1/100 to 100 times its value, pale for small values and dark for large ones, with the present poles as red ×. The parameter is the gain K × k (the design kept), the weight R × ρ of LQR (designed again for each ρ) or a parameter of the example model (the controller kept: how robust the design is). Point at the locus to read the value and its poles; click to put the value in the settings.',
    ],
    ja: [
      '「パラメータを変えたときの極の軌跡」の区画（「解析・設計」。SigmaOmega のパラメータ根軌跡にあたる）：1 つのパラメータを今の値の 1/100 倍から 100 倍まで変えたときの閉ループの極（制御がなければ A の固有値）を，小さい値ほど薄く，大きい値ほど濃い点で描き，今の極を赤い × で示す。パラメータは，ゲイン K × k（設計は変えない），LQR の重み R × ρ（ρ ごとに設計し直す），例の系のパラメータ（制御器はそのまま。設計の頑健さ）から選ぶ。軌跡を指すと値と極を示し，クリックでその値を設定に入れる。',
    ],
  },
  {
    v: '1.4.0',
    d: '2026-12-16',
    en: [
      'Dominant poles (second-order approximation), a panel of Analysis and design: the poles of the loop nearest the imaginary axis (a pair with ζ and ωn, or a real pole with τ), the overshoot, peak time, settling time and rise time that the formulas of the second-order (or first-order) system predict beside those of the response, whether the approximation holds (the other poles at least 5 times as far), and the response drawn with the approximation. Below, the poles for ζ and ωn (written, or found from the overshoot and the settling time of the design specifications), placed by state feedback with one button.',
    ],
    ja: [
      '「代表極による 2 次系近似」の区画（「解析・設計」）：虚軸にいちばん近いループの極（ζ・ωn の対か，τ の実数の極），2 次系（または 1 次系）の公式で予測した行き過ぎ量・行き過ぎ時間・整定時間・立ち上がり時間と応答の値，近似が成り立つか（ほかの極が 5 倍以上遠いか），応答と近似の応答を重ねた図。下で ζ と ωn（入れるか，設計仕様の行き過ぎ量と整定時間から求める）から極を求め，ボタン 1 つで状態フィードバックの極にする。',
    ],
  },
  {
    v: '1.3.0',
    d: '2026-12-16',
    en: [
      'Design specifications: a section of their own in System setup (the overshoot, rise time, settling time, error |r − y| at the end and largest |u| of the response, the damping ratio ζ of the poles and their real parts ≤ −σ; blank: not checked), and a panel Design specifications (Analysis and design) that shows each value with ✓ or ✗ and whether all are met. A servo system is measured on the output followed, otherwise the step response from the input to the output of the panel Transfer function; the poles are those of the closed loop (of the whole loop with an observer, mapped back to s with digital control). The region of the poles allowed is drawn on the eigenvalues, and the limits of the overshoot and of the settling time on the time response of a servo. The three specifications of the servo move from the section Controller to this section.',
    ],
    ja: [
      '設計仕様：「系の設定」に専用の区画（応答の行き過ぎ量，立ち上がり時間，整定時間，終端の偏差 |r − y|，|u| の最大値，極の減衰係数 ζ と実部 ≤ −σ。空欄は判定しない）を作り，「設計仕様」の区画（「解析・設計」）で値ごとに ✓／✗ と，すべて満たすかを示す。サーボ系は追従する出力で，それ以外は「伝達関数」の区画の入力から出力へのステップ応答で測る。極は閉ループの極（オブザーバがあれば全体，ディジタル制御では s に戻した極）。固有値の図に極の許される領域を，サーボ系の時間応答に行き過ぎ量と整定時間の限界を描く。サーボ系の 3 つの仕様は「制御器」の区画からこの区画に移した。',
    ],
  },
  {
    v: '1.2.0',
    d: '2026-12-16',
    en: [
      'Self-check exercises in the menu Exercises, under a heading of their own beside the design tasks: eigenvalues and stability, the transfer function of a state equation, controllability and observability, pole placement by state feedback, the gain of an observer, the LQR of a first-order system and discretization with a zero-order hold. Each number gives a problem to solve by hand (New problem: a number at random); Check marks each answer right or wrong, Show the answer gives the true values, the steps of the solution are shown one at a time with the numbers of the problem, and Try it in the simulator puts the system of the problem in the settings with the panel that shows its answer. One exercise at a time: a design task or a self-check exercise.',
      'Development: the answers of the exercises are checked against the computing layers of the simulator (tests/quiz.test.ts); the pseudo-random numbers of the noise and of the exercises come from one function (uniformOf).',
    ],
    ja: [
      'メニュー「演習」に，設計課題と並べて「自己採点の演習」を作った：固有値と安定性，状態方程式の伝達関数，可制御性と可観測性，状態フィードバックによる極配置，オブザーバのゲイン，1 次系の最適制御（LQR），零次ホールドによる離散化。番号ごとに手で解ける問題を作り（「新しい問題」で乱数の番号），「答え合わせ」で答えごとに正誤を示し，「答えを見る」で正解を，「解き方を見る」で解き方をその数値で 1 手順ずつ示す。「シミュレーターで確かめる」で問題の系を設定に入れ，答えを示す区画を表示する。演習は 1 つずつ（設計課題か自己採点の演習）。',
      '開発：演習の答えをシミュレーターの計算と比べるテスト（tests/quiz.test.ts）。雑音と演習の乱数を 1 つの関数（uniformOf）にまとめた。',
    ],
  },
  {
    v: '1.1.21',
    d: '2026-12-16',
    en: [
      'Development (modularity): the changes of a whole part of the settings (the model, the matrices, the task, the panels, a reset) in a file of their own (112-settings-actions.ts), so that 110-settings-changes.ts keeps to the changes of one value and needs no exception to the limit of 16 exported names; the drawing of each panel in a file of its own (439-panel-drawings.ts), so that update() needs 7 files instead of 14; the language of the link chosen by 460-language.ts. The page draws the same, pixel for pixel.',
    ],
    ja: [
      '開発（モジュール性）：設定のまとまった変更（モデル，行列，課題，区画，初期化）を別のファイル（112-settings-actions.ts）に分け，110-settings-changes.ts は 1 つの値の変更だけにして，export する名前の上限 16 の例外をなくした。区画ごとの描き方を別のファイル（439-panel-drawings.ts）に分け，update() が使うファイルを 14 個から 7 個にした。リンクの言語は 460-language.ts が選ぶようにした。ページの描画はピクセル単位で同じ。',
    ],
  },
  {
    v: '1.1.20',
    d: '2026-12-16',
    en: [
      'Development (extensibility): a panel is one entry of the table PANELS (057-panels.ts): its heading, its item in the menu Analysis and design, its smallest width, whether it is shown at first and its place in the first layout; the menus, the first layout and the settings follow from it. update() draws each panel from a table (DRAW). A new panel is that entry, its section in the page and its drawing. The tests check the table, and the test of the translations reads the names of a table of objects.',
      'The panel Controllability and observability comes after the eigenvalues in the first layout, in the order of the menu Analysis and design.',
    ],
    ja: [
      '開発（拡張性）：区画を表 PANELS（057-panels.ts）の 1 項目にした：見出し，メニュー「解析・設計」の項目名，最小の幅，初めに表示するか，初めの配置。メニュー，初めの配置，設定はこの表から作る。update() は区画ごとの描き方を表（DRAW）から呼ぶ。新しい区画は，この 1 項目とページの区画と描き方だけで足せる。テストが表を確かめ，翻訳のテストはオブジェクトの表の名前も読む。',
      '初めの配置で，「可制御性と可観測性」の区画を固有値の次に置いた（メニュー「解析・設計」の順）。',
    ],
  },
  {
    v: '1.1.19',
    d: '2026-12-16',
    en: [
      'Development (maintainability): the programs of the digital controller in a file of their own (101-controller-code.ts), the noise of the measurements with the signals (058); the handles of the panels (488-panel-handles.ts, knowing nothing of the layout) and the menus of the panels (492-panel-menus.ts) out of the layout of the page (490); the style sheet in eleven files by topic instead of one of 680 lines. The page draws the same, pixel for pixel.',
      'The title of the bottom edge of a panel says Height of the panel (every panel has one).',
    ],
    ja: [
      '開発（保守性）：ディジタル制御器のプログラムを別のファイル（101-controller-code.ts）に，観測ノイズを信号のファイル（058）に移した。区画の取っ手（488-panel-handles.ts，配置を知らない）と区画のメニュー（492-panel-menus.ts）を，ページの配置（490）から分けた。680 行のスタイルシートを話題ごとの 11 個のファイルに分けた。ページの描画はピクセル単位で同じ。',
      '区画の下の縁の説明を「区画の高さ」にした（どの区画にもあるので）。',
    ],
  },
  {
    v: '1.1.18',
    d: '2026-12-16',
    en: [
      'Fix: every panel has a height set by its bottom edge, not only those with a plot: the block diagram is drawn at that height, and the body of a panel of text and tables scrolls within it.',
      'Fix: panels side by side on a page narrower than 1100 px too: a row puts its panels one above the other only when they do not fit at their smallest widths. While a panel is moved, the page scrolls near its top or bottom edge.',
      'The item Stability (eigenvalues of A) of the menu Analysis and design is named Stability (poles), and the panel Motion is named Animation.',
    ],
    ja: [
      '修正：時間応答などの図のある区画だけでなく，どの区画も下の縁で高さを変えられるようにした。ブロック線図はその高さで描き，文と表の区画は本体をその高さにして中でスクロールする。',
      '修正：幅が 1100 px より狭い窓でも区画を横に並べられるようにした。段の区画が最小の幅で並ばないときだけ，その段を縦に並べる。区画を動かしている間，窓の上端か下端に近づけるとページがスクロールする。',
      'メニュー「解析・設計」の「安定性（A の固有値）」を「安定性（極）」に，区画「動き」を「アニメーション」にした。',
    ],
  },
  {
    v: '1.1.17',
    d: '2026-12-16',
    en: [
      'The block diagram is at the top of the first layout (a layout saved by an earlier version starts again from it).',
      'Each panel has a smallest width of its own, as small as its drawing, table or controls allow (or its content, if wider), instead of one share for all: a border between two panels stops there.',
      'Names in the settings: Kind for the heading System of the plant and for the choices of the control and the observer; Standard deviation of the measurement noise.',
    ],
    ja: [
      '初めの配置で，ブロック線図をいちばん上にした（前の版が保存した配置は，この配置から始め直す）。',
      '区画の最小の幅を一律の割合でなく区画ごとにし，図・表・入力欄が読める範囲でできるだけ小さくした（中身のほうが広ければ中身の幅）。2 つの区画の境はそこで止まる。',
      '設定の名前：制御対象の「系」，制御器の「制御」と「オブザーバ」の選択を「種類」に，「観測ノイズ（標準偏差）」を「観測ノイズの標準偏差」にした。',
    ],
  },
  {
    v: '1.1.16',
    d: '2026-12-15',
    en: [
      'The settings panel as in SigmaOmega: the section chosen in System setup is shown in it under a bar where ≪ folds the panel into a narrow button (≫ Settings shows it again) and ⇔ widens it to half the width of the page (pressed again: the first width). A section chosen, or a part of the block diagram clicked, shows the folded panel. The folding is kept in the browser with the layout.',
      'Development: the test of the translations reads the titles (data-i18n-title) of the page too.',
    ],
    ja: [
      'SigmaOmega と同じ設定パネルにした：「系の設定」で選んだ区画をその中に表示し，上の帯の ≪ でパネルを細いボタンにたたみ（「≫ 設定」で戻す），⇔ で窓の半分の幅に広げる（もう一度押すと初めの幅）。たたんだまま区画を選ぶか，ブロック線図の部分をクリックするとパネルが開く。たたんだ状態は配置とともにブラウザに保存する。',
      '開発：翻訳のテストがページの title（data-i18n-title）も読むようにした。',
    ],
  },
  {
    v: '1.1.15',
    d: '2026-12-15',
    en: [
      'The menu Controller design is named Exercises, and the button Manual is named Help, as in SigmaOmega. Reset the layout is in the new menu View settings.',
    ],
    ja: [
      'SigmaOmega と同じように，メニュー「制御器の設計」の名前を「演習」に，ボタン「マニュアル」の名前を「使い方」にした。「配置を元に戻す」は新しいメニュー「表示の設定」に入れた。',
    ],
  },
  {
    v: '1.1.14',
    d: '2026-12-15',
    en: [
      'The menu Analysis and design, as in SigmaOmega: it chooses the panels Stability (eigenvalues of A), Controllability and observability, State feedback, Observer and Digital control, which are no longer in the menu Plots to show.',
    ],
    ja: [
      'SigmaOmega と同じように，メニュー「解析・設計」を作った：「安定性（A の固有値）」「可制御性と可観測性」「状態フィードバック」「オブザーバ」「ディジタル制御」の区画を選ぶ。これらはメニュー「表示する図」からなくした。',
    ],
  },
  {
    v: '1.1.13',
    d: '2026-12-15',
    en: [
      'A design task chosen in the menu Controller design, or a new number of the task, is started at once: the plant and the conditions of the task (reference, disturbance, initial state, noise, sampling, end time) are set and the control is removed. Start the task sets them again.',
    ],
    ja: [
      'メニュー「制御器の設計」で設計課題を選ぶか，課題の番号を変えると，すぐにその課題を始めるようにした：課題の制御対象と条件（目標値，外乱，初期状態，雑音，サンプリング，終了時刻）を設定し，制御を外す。「課題を始める」はそれらを設定し直す。',
    ],
  },
  {
    v: '1.1.12',
    d: '2026-12-15',
    en: [
      'The menu Controller design, as in SigmaOmega: it chooses the design task (its four kinds, or none). A task chosen shows the panel Design task, which now holds the number of the task and the buttons Start the task and Reference design; the section Design task of the settings is removed.',
    ],
    ja: [
      'SigmaOmega と同じように、メニュー「制御器の設計」を作った：設計課題（4 つの種類か、なし）を選ぶ。課題を選ぶと「設計課題」の区画を表示し、その中に課題の番号と「課題を始める」「参考の設計」のボタンを置いた。設定パネルの「設計課題」の欄はなくした。',
    ],
  },
  {
    v: '1.1.11',
    d: '2026-12-15',
    en: [
      'At first only the panels Time response, Block diagram and State equation are shown (the menu Plots to show adds the others). The panels shown are a setting now (S.panels), as the section of the settings: kept in links and files, and brought back by Reset to defaults; a link may show every panel (panels: all, as the links of the textbook). A design task started shows its panel and keeps the others.',
    ],
    ja: [
      '初めは「時間応答」「ブロック線図」「状態方程式」の区画だけを表示するようにした（ほかはメニュー「表示する図」で足す）。表示する図は、設定の区画と同じく設定にした（S.panels）：リンクとファイルに保存し、「初期値に戻す」で初めに戻る。リンクはすべての区画を表示することもできる（panels: all。教科書のリンク）。設計課題を始めると、課題の区画を表示し、ほかの表示は保つ。',
    ],
  },
  {
    v: '1.1.10',
    d: '2026-12-15',
    en: [
      'The menu Plots to show, as in SigmaOmega: it chooses the panels shown (its list stays open while several are chosen); every panel, the block diagram among them, is shown at first. A panel the settings do not use still appears only when they use it. The choice is kept in the browser with the layout, and Reset the layout shows every panel again.',
    ],
    ja: [
      'SigmaOmega と同じように、メニュー「表示する図」を作った：表示する図の区画を選ぶ（一覧は開いたままで、いくつでも選べる）。初めはブロック線図を含むすべての区画を表示する。設定が使わない区画は、これまでどおり使うときだけ現れる。選択は配置とともにブラウザに保存し、「配置を元に戻す」ですべて表示に戻る。',
    ],
  },
  {
    v: '1.1.9',
    d: '2026-12-15',
    en: [
      'The menu File, as in SigmaOmega: Open file, Save to file, Copy link and Reset to defaults, which were buttons of the toolbar, are its items. The menus File and System setup share one way of working (405-menu.ts: the button opens the list, a choice, a click elsewhere or Escape closes it, the arrow keys move between the items).',
    ],
    ja: [
      'SigmaOmega と同じように、メニュー「ファイル」を作った：ツールバーのボタンだった「ファイルを開く」「ファイルに保存」「リンクをコピー」「初期値に戻す」をその項目にした。メニュー「ファイル」と「系の設定」は同じ仕組みで動く（405-menu.ts：ボタンで一覧を開き、項目を選ぶか、外をクリックするか、Esc で閉じる。矢印キーで項目を移る）。',
    ],
  },
  {
    v: '1.1.8',
    d: '2026-12-15',
    en: [
      'The menu System setup, as in SigmaOmega: it chooses the section of the settings shown under the design task (Plant, Controller, Reference (input), Disturbance, Measurement noise, Actuator saturation); only that one is shown, Plant at first. The section shown is kept in links and files, and a part of the block diagram shows the section of its settings.',
      'The saturation of the input (Actuator saturation): each input the controller computes is limited to ±u_max before it enters the plant, in every simulation (state feedback, servo systems, observers, digital control, the model before linearization); the observer and the response use the limited input, with no anti-windup. The block diagram shows it.',
    ],
    ja: [
      'SigmaOmega と同じように、メニュー「系の設定」を作った：設計課題の下に表示する設定の区画（制御対象、制御器、目標値（入力）、外乱、観測ノイズ、操作量の飽和）を選び、その区画だけを表示する。初めは制御対象。表示している区画はリンクとファイルに保存し、ブロック線図の部分はその設定のある区画を表示する。',
      '操作量の飽和を足した：制御器が計算した各入力を、制御対象に入る前に ±u_max に制限する。すべてのシミュレーション（状態フィードバック、サーボ系、オブザーバ、ディジタル制御、線形化する前のモデル）で使え、オブザーバと応答は制限した入力を使う（アンチワインドアップなし）。ブロック線図にも描く。',
    ],
  },
  {
    v: '1.1.7',
    d: '2026-12-15',
    en: [
      'A new panel, Block diagram: the whole system of the plant (A, B, C, D), the controller (the state feedback with its precompensator or integrator, the observer), the reference, the disturbance, the noise and the zero-order hold, drawn with the parts the settings use (digital control: the controller in a dashed box with its sampling period, and samplers where the measurements enter it). A click on a part (or Enter) shows its settings.',
    ],
    ja: [
      '区画「ブロック線図」を足した：制御対象（A、B、C、D）、制御器（前置補償か積分器を伴う状態フィードバック、オブザーバ）、目標値、外乱、雑音、零次ホールドからなる全体システムを、設定が使う部分だけで描く（ディジタル制御では制御器を点線で囲んでサンプリング周期を添え、測った値が入るところにサンプラーを描く）。部分をクリック（または Enter）すると、その設定に移る。',
    ],
  },
  {
    v: '1.1.6',
    d: '2026-12-15',
    en: [
      'The panels can be moved and resized as in SigmaOmega: drag ⠿ at the top left of a panel beside another panel (up to three in a row) or between two rows for a row of its own, or move it with the arrow keys; the bottom edge of a panel with a drawing sets its height, the border between two panels side by side their widths, and the right edge of the settings their width (also with the arrow keys; a double-click goes back; Esc stops a drag). The layout is kept in the browser, and "Reset the layout" in the toolbar brings back the first one.',
      'The measurement noise has a section of its own in the settings: Noise.',
    ],
    ja: [
      'SigmaOmega と同じように、区画を動かしたり大きさを変えたりできるようにした：区画の左上の ⠿ をほかの区画の横（1 段に 3 つまで）か 2 つの段の間（その区画だけの段）へドラッグするか、矢印キーで動かす。図のある区画の下の縁で図の高さ、横に並んだ区画の境でその幅、設定パネルの右の縁でその幅を変える（矢印キーでも。ダブルクリックで元に戻る。ドラッグ中の Esc で取りやめ）。配置はブラウザに保存し、ツールバーの「配置を元に戻す」で初めの配置に戻る。',
      '測定ノイズを設定の独立した区画「雑音」にした。',
    ],
  },
  {
    v: '1.1.5',
    d: '2026-12-15',
    en: [
      'The settings panel is in the four parts of a control system: Plant (System, Initial state, Plant simulated), Controller (Control, Observer, Digital control), Reference (input) and Disturbance, under Design task. The end time moved to the panel Time response, next to its heading. The manual and its screenshots follow.',
    ],
    ja: [
      '設定パネルを制御系の 4 つの部分に分けた：設計課題の下に、制御対象（系、初期状態、シミュレーションする制御対象）、制御器（制御、オブザーバ、ディジタル制御）、目標値（入力）、外乱。終了時刻は「時間応答」のパネルの見出しの横に移した。マニュアルとそのスクリーンショットも合わせた。',
    ],
  },
  {
    v: '1.1.4',
    d: '2026-12-15',
    en: [
      'Development: the design tasks split by topic. What a task is and the parts every kind uses (103), each kind of task in a file of its own with its name, goal, seed, specifications and how it is made (104 DC motor: servo and digital, 105 observer, 106 pendulum), the table of the kinds and a task made from its number (107), and the grading (108); on the page, the section of the settings (436) and the panel of the task (437). A new kind of task is a new file and an entry of TASKS. The pages, the tasks and every number of the textbook are unchanged.',
    ],
    ja: [
      '開発：設計課題を話題ごとに分けた。課題とは何かと各種類が使う共通の部分（103）、課題の種類ごとのファイル（名前、目標、種、仕様、作り方。104 DC モーター：サーボ系とディジタル制御、105 オブザーバ、106 倒立振子）、種類の表と番号から課題を作る部分（107）、採点（108）。ページでは設定の区画（436）と課題のパネル（437）。新しい種類の課題はファイルを 1 つ足し、TASKS に 1 項目足せばよい。画面、課題、教科書のすべての数値は変わらない。',
    ],
  },
  {
    v: '1.1.3',
    d: '2026-12-15',
    en: [
      'Development: more modular. Every change of the settings is made below the page, in 110-settings-changes.ts (a table for each kind of setting, with the poles, gains and weights a change fills in), tested without the page (tests/settings.test.ts); the files of the page only call it. The results of a run are computed below the page too (102-results.ts), so that update() only draws them. The tables of choices moved to 059-kinds.ts, the views of the control and of the digital control to files of their own (432, 433). No file imports more than 14 files or exports more than 16 names (but the matrices), every export is used outside its file, and an element of the page belongs to one file (or to the pair that shows and handles it); tests/modules.test.ts checks, and MODULES.md (npm run docs) shows the layers and the files. The pages and every number of the textbook are unchanged.',
    ],
    ja: [
      '開発：モジュール性を高めた。設定の変更はすべてページの下の層の 110-settings-changes.ts で行う（設定の種類ごとの表。変更に伴って埋める極・ゲイン・重みも含む）。ページなしでテストする（tests/settings.test.ts）。ページのファイルはそれを呼ぶだけにした。実行の結果もページの下の層で求め（102-results.ts）、update() は描くだけにした。選択肢の表は 059-kinds.ts に、制御とディジタル制御の表示はそれぞれのファイル（432、433）に分けた。import するファイルは 14 個まで、export する名前は 16 個まで（行列を除く）、export はすべてファイルの外で使い、ページの要素は 1 つのファイル（または表示と操作の組）に属する。tests/modules.test.ts が確かめ、MODULES.md（npm run docs）が層とファイルを示す。画面と教科書のすべての数値は変わらない。',
    ],
  },
  {
    v: '1.1.2',
    d: '2026-12-15',
    en: [
      'Development: easier to extend. A new kind is a new entry of a table: the signals of the input and the disturbance (their value and generator, used by every simulation), the choices of the settings (control, gain, placement, observer, design, realization: the lists of the panel are built from them), the languages of the program of the controller, and the kinds of design task. The input bindings of the settings panel moved to a file of their own. tests/kinds.test.ts checks every table. The pages and every number of the textbook are unchanged.',
    ],
    ja: [
      '開発：拡張しやすくした。新しい種類は表に 1 項目を足せばよい：入力と外乱の信号（値と生成器。すべてのシミュレーションが使う）、設定の選択肢（制御、ゲイン、極配置、オブザーバ、設計、実現。設定パネルのリストはこれから作る）、制御器のプログラムの言語、設計課題の種類。設定パネルの入力の結び付けを別のファイルにした。tests/kinds.test.ts がすべての表を確かめる。画面と教科書のすべての数値は変わらない。',
    ],
  },
  {
    v: '1.1.1',
    d: '2026-12-15',
    en: [
      'Development: easier to maintain. No function is longer than 80 lines (the 13 longer ones split into named parts: the settings panel, the plots, update(), the eigenvalues, the simulations of the servo, the observer and the digital control, the program of the controller, the design tasks, the run of the settings, the system and the scenario of the settings), each file has a title and at most 600 lines (tests/modules.test.ts checks, as in SigmaOmega), and code written twice is written once (the error of a text, the linear solve of the digital DC gain). The pages and every number of the textbook are unchanged.',
    ],
    ja: [
      '開発：保守しやすくした。80 行を超える関数をなくし（13 個を名前の付いた部分に分けた：設定パネル、図、update()、固有値、サーボ系・オブザーバ・ディジタル制御のシミュレーション、制御器のプログラム、設計課題、設定の実行、設定の系とシナリオ）、各ファイルに題を付けて 600 行以内にし（tests/modules.test.ts が確かめる。SigmaOmega と同じ）、二度書いていたコード（入力の誤りの扱い、ディジタルの直流ゲインの連立方程式）を一つにした。画面と教科書のすべての数値は変わらない。',
    ],
  },
  {
    v: '1.1.0',
    d: '2026-12-15',
    en: [
      '"Save" works in the artifact viewer of claude.ai too: the file is saved through the viewer, which asks first. A viewer that cannot save says so. Elsewhere the file is downloaded as before.',
    ],
    ja: [
      'claude.ai のアーティファクトの中でも「ファイルに保存」が使えるようにした：ファイルはビューアーを通して、確かめてから保存される。保存できないビューアーでは、そのことを知らせる。ほかのところでは、これまでどおりダウンロードする。',
    ],
  },
  {
    v: '1.0.1',
    d: '2026-12-15',
    en: [
      'Development: test coverage measured (npm run coverage: the unit tests and the browser tests, by file, with the lines and functions never run). New tests of the toolbar (link, save, open, reset), the settings panel (default poles as z, the rows of several inputs, the digital control, dragging a pair of complex poles), the run of the settings (an impulse through every kind of controller, the comparison with the model before linearization, the errors) and of the branches of state feedback and digital control; the lines of src/ts run by the tests went from 95.3 % to 99.6 %. Code never used removed.',
    ],
    ja: [
      '開発：テストのカバレッジを測れるようにした（npm run coverage：単体テストとブラウザのテスト、ファイルごと、実行されない行と関数の一覧）。ツールバー（リンク、保存、開く、初期値に戻す）、設定パネル（z で書く初期の極、入力が複数の系の欄、ディジタル制御、共役な複素極の対のドラッグ）、設定の実行（あらゆる制御器へのインパルス、線形化する前のモデルとの比較、エラー）、状態フィードバックとディジタル制御の分岐のテストを足し、テストが実行する src/ts の行を 95.3 % から 99.6 % にした。使われていないコードを除いた。',
    ],
  },
  {
    v: '1.0.0',
    d: '2026-12-13',
    en: [
      'Design tasks with grading, in a new section of the settings: an integral servo of a DC motor, a state feedback with an observer (only the position measured, with noise), the cart inverted pendulum moved by an integral servo (also checked on the model before linearization), and digital control of a DC motor with a delay of one sample. Each number gives a plant and conditions of its own, so that each student can have a task of their own.',
      'The panel of a task gives its statement, the requirements (the structure of the control) and the specifications (overshoot, settling time, largest |u|, error at the end, largest |θ|, time to come back within 5 %), each met (✓) or not (✗), graded again at every change. A changed plant or condition is reported. "Reference design" puts a design that meets the task; the specifications are its performance with some slack. The task is kept in links and files.',
      'The user manual (Japanese and English): the button "Manual" opens it in the page; on GitHub it is docs/manual/manual.<lang>.md, with screenshots.',
      'Development: the run of the settings (system, controller, observer, digital control and response) is one function of the computing layers, shared by the page and the grading.',
    ],
    ja: [
      '採点つきの設計課題（設定パネルの新しい区画）：DC モーターの積分型サーボ系、オブザーバを使う状態フィードバック（位置だけを雑音つきで測る）、積分型サーボ系で台車型倒立振子の台車を動かす課題（線形化する前のモデルでも調べる）、1 サンプルの遅れがある DC モーターのディジタル制御。番号ごとに制御対象と条件が変わるので、学生ごとに違う課題を出せる。',
      '課題のパネルに、課題の文、求める構成、仕様（行き過ぎ量、整定時間、|u| の最大値、終端の偏差、|θ| の最大値、5 % 以内に戻るまでの時間）を示し、満たせば ✓、満たさなければ ✗ を付けて、変更のたびに採点し直す。制御対象や条件を変えると知らせる。「参考の設計」は課題を満たす設計を入れる。仕様はその応答に余裕を持たせて決める。課題はリンクとファイルにも入る。',
      '利用者マニュアル（日本語と英語）：ボタン「マニュアル」でページの中に開く。GitHub では docs/manual/manual.<lang>.md（スクリーンショットつき）。',
      '開発：設定から系、制御器、オブザーバ、ディジタル制御と応答を求める処理を計算の層の 1 つの関数にまとめ、ページと採点で共有する。',
    ],
  },
  {
    v: '0.9.0',
    d: '2026-12-13',
    en: [
      'The four-tank system: two pumps fill four tanks (each pump its lower tank and the upper tank on the other side), linearized about its operating point, with the model before linearization and its picture. Choosing it sets the end time to 300 s.',
      'The panel of the transfer function shows, for several inputs or outputs, the transfer function matrix (common factors cancelled), its DC gains G(0) and the relative gain array.',
      'Pole placement for several inputs: the smallest gain found (also by the Sylvester equation), or the inputs joined by weights g into one (u = g w, K = g k), the method of the textbook.',
      'Servo systems following several outputs ("All outputs"): precompensation by the inverse of the DC gains of the closed loop, or an integrator for each output, by pole placement, K written or LQR. The reference goes to the output chosen, and the panel shows the final values of the others. With an observer or digital control a servo still has one input and follows one output.',
    ],
    ja: [
      '4 タンク系：2 台のポンプが 4 つのタンクに水を送る（それぞれ自分の側の下のタンクと、反対側の上のタンク）。動作点で線形化したモデルと、線形化する前のモデル、その図。選ぶと終了時刻を 300 s にする。',
      '伝達関数のパネルに、入力や出力が複数のときは伝達関数行列（共通の因子を約分）、直流ゲイン G(0)、相対ゲイン行列を示す。',
      '多入力の極配置：見つかった最小のゲイン（シルベスタ方程式による方法も含む）、または教科書の方法で入力を重み g で 1 つにまとめる（u = g w、K = g k）。',
      '複数の出力を追従させるサーボ系（「すべての出力」）：閉ループの直流ゲインの逆行列による前置補償、または出力ごとの積分器を、極配置、K の直接入力、LQR で設計する。目標値は選んだ出力に加え、パネルには他の出力の最終値も示す。オブザーバやディジタル制御を使うサーボ系は、これまでどおり入力 1 つで出力 1 つを追従させる。',
    ],
  },
  {
    v: '0.8.1',
    d: '2026-12-13',
    en: ['The names A_d and B_d of the panel of digital control keep their subscripts next to their letters.'],
    ja: ['ディジタル制御のパネルの A_d、B_d の添字を文字から離さない。'],
  },
  {
    v: '0.8.0',
    d: '2026-12-13',
    en: [
      'Digital control: the plant sampled with a zero-order hold of period T. A new panel shows A_d and B_d, the eigenvalues of A_d (e^{λT}) in the z-plane with the unit circle, and the pulse transfer function.',
      'The controller acts at the sampling times and holds its input; the plant moves in continuous time between them. It is designed in continuous time and sampled (the poles of the observer become e^{pT}), or for the discrete-time model with the poles written as z (deadbeat with every pole at 0), discrete LQR, or K written. The full-order observer is used in its prediction form.',
      'A delay of one sample and the resolution of the A/D conversion of the measurements. The panel lists the poles of the sampled loop with the largest |z| (also with a plant of its own), and the time plot shows the values at the samples and, for a continuous design, the response of the continuous-time control.',
      'The update equations of the controller written as a program in C (for a microcontroller) or Python, to copy.',
    ],
    ja: [
      'ディジタル制御：制御対象を周期 T の零次ホールドでサンプリングする。新しいパネルに A_d と B_d、単位円を描いた z 平面の A_d の固有値（e^{λT}）、パルス伝達関数を示す。',
      '制御器はサンプリング時刻に動いて入力を保ち、その間、制御対象は連続時間で動く。連続時間で設計してサンプリングする（オブザーバの極は e^{pT} になる）か、離散時間のモデルで設計する（極を z で書く。すべて 0 で有限整定）。離散時間の LQR、K の直接入力も使える。同一次元オブザーバは予測形で使う。',
      '1 サンプルの遅れと、測定の A/D 変換の分解能。パネルにはサンプリングした閉ループの極と |z| の最大値（制御対象が設計のモデルと違うときはその値も）を示し、時間応答にはサンプル点の値と、連続時間で設計したときは連続時間の制御の応答を重ねる。',
      '制御器の更新式を C（マイコン向け）と Python のプログラムとして書き出し、コピーできる。',
    ],
  },
  {
    v: '0.7.1',
    d: '2026-12-13',
    en: ['The smallest return difference reached only as ω grows without bound is marked (ω → ∞).'],
    ja: ['還送差の最小値が ω を限りなく大きくしたときにだけ近づく値のときは、(ω → ∞) と示す。'],
  },
  {
    v: '0.7.0',
    d: '2026-12-13',
    en: [
      'Optimal control (LQR): "LQR (weights Q, R)" as the way of the gain K. K minimizes J = ∫(xᵀQx + uᵀRu)dt; Q and R are written as matrices or as the rows of their diagonals, for one input or several. The Riccati equation is solved by the sign function of the Hamiltonian matrix, refined by two steps of Kleinman\'s iteration.',
      'The panel of the feedback shows the solution P, the least cost J = x(0)ᵀP x(0) and, for one input, the smallest return difference |1 + K(jωI − A)⁻¹B| (at least 1 for every LQR).',
      'With the integrator, Q weights the states and the integral of the error (n + 1 rows); a Q of n rows is made to fit when the integrator is turned on.',
    ],
    ja: [
      '最適制御（LQR）：ゲイン K の決め方に「LQR（重み Q，R）」を加えた。K は J = ∫(xᵀQx + uᵀRu)dt を最小にする。Q と R は行列か対角要素の行で書き、多入力でもよい。リカッチ方程式はハミルトン行列の符号関数で解き、クラインマンの反復 2 回で精度を上げる。',
      'フィードバックのパネルに、解 P、最小の評価関数 J = x(0)ᵀP x(0)、1 入力では還送差 |1 + K(jωI − A)⁻¹B| の最小値（LQR では必ず 1 以上）を示す。',
      '積分器のサーボ系では、Q は状態と偏差の積分の重み（n + 1 行）。積分器を選ぶと n 行の Q を合わせる。',
    ],
  },
  {
    v: '0.6.1',
    d: '2026-12-13',
    en: ['An estimation error below the accuracy of the response is shown as 0.'],
    ja: ['応答の精度より小さい推定誤差は 0 と表示する。'],
  },
  {
    v: '0.6.0',
    d: '2026-12-13',
    en: [
      'Observers: of full order (n poles) and of reduced order (n − p poles), with the initial estimate x̂(0). The estimates are drawn with the states (dash-dot), and the poles of the observer in blue in the plot of the poles, where they can be dragged. With several outputs, L is the smallest found by joining the outputs with weights (the method of the textbook) or by the Sylvester equation.',
      'Control with the observer: the controller uses x̂ in place of x (state feedback, precompensation, integrator). The table lists the poles of the whole loop (the separation theorem), and the panel of the observer shows L, its poles and the controller from each measured output to the input as a transfer function.',
      'Measurement noise: a normal noise of a given standard deviation on every measured output, the same for the same settings.',
      'The poles of a servo system can be dragged too.',
    ],
    ja: [
      'オブザーバ：同一次元（極 n 個）と最小次元（極 n − p 個）。推定値の初期値 x̂(0) を設定できる。推定値は状態と同じ図に一点鎖線で描き、オブザーバの極は極の図に青で示してドラッグできる。出力が複数のときの L は、出力を重みでまとめる方法（教科書の方法）とシルベスタ方程式から求めたもののうち、最も小さいもの。',
      'オブザーバを使った制御：制御器は x の代わりに x̂ を使う（状態フィードバック、前置補償、積分器）。表には閉ループ全体の極を示し（分離定理）、オブザーバのパネルには L、オブザーバの極、各出力から入力までの制御器の伝達関数を示す。',
      '測定ノイズ：指定した標準偏差の正規分布のノイズを、測定するすべての出力に加える。同じ設定なら同じノイズになる。',
      'サーボ系の極もドラッグできるようにした。',
    ],
  },
  {
    v: '0.5.1',
    d: '2026-12-13',
    en: [
      'The choices of the control are shorter (the laws of the servo systems are in the note below them), so that they fit the menu.',
      'An error r − y below the accuracy of the response is shown as 0.',
    ],
    ja: [
      '制御の選択肢を短くした（サーボ系の制御則はその下の説明に書く）。メニューに収まるようにするため。',
      '応答の精度より小さい偏差 r − y は 0 と表示する。',
    ],
  },
  {
    v: '0.5.0',
    d: '2026-12-13',
    en: [
      'Servo systems (Control): precompensation u = −Kx + Nr, with N the inverse of the DC gain of the closed loop, and an integrator u = −Kx + kI∫(r − y)dt, designed by pole placement for the augmented system (n + 1 poles). The input set is the reference r of the output followed; switching between the controls adds or drops the pole of the integrator.',
      'A ramp input (a reference of constant slope).',
      'Disturbance: a step or a sine from a given time, added to the input of the plant.',
      'Plant: its parameters can differ from those of the model used in the design (DC motor, mass-spring-damper, cart inverted pendulum).',
      'Specifications of a servo (overshoot, settling time, largest |u|), checked with ✓ or ✗ in the panel, with the final value and the error at the end, measured before the disturbance starts; also for the model before linearization.',
    ],
    ja: [
      'サーボ系（制御）：前置補償 u = −Kx + Nr（N は閉ループの直流ゲインの逆数）と、積分器 u = −Kx + kI∫(r − y)dt（拡大系の極配置、極は n + 1 個）。設定した入力が追従させる出力の目標値 r になる。制御を切り替えると、積分器の分の極を足したり除いたりする。',
      'ランプ入力（傾きが一定の目標値）。',
      '外乱：指定した時刻からのステップまたは正弦波を、制御対象の入力に加える。',
      '制御対象：パラメータを設計に使うモデルと別にできる（DC モーター、ばね・質量・ダンパ、台車型倒立振子）。',
      'サーボ系の仕様（行き過ぎ量、整定時間、|u| の最大値）を、パネルで ✓ か ✗ で調べる。最後の値と偏差も示す。外乱が加わる前の部分で測り、線形化する前のモデルについても示す。',
    ],
  },
  {
    v: '0.4.0',
    d: '2026-12-12',
    en: [
      "State feedback u = −Kx + v (Control): the gain K is placed from the poles of the closed loop, written as -2, -3, -1±2j (Ackermann's formula, one input), or entered. The time response, the motion and the phase plane show the closed loop; the input shown is the input of the plant, v − Kx. The model before linearization gets the same feedback, so the cart inverted pendulum can be stood up from a tilted angle.",
      'The plot of the poles shows the eigenvalues of A in grey and the poles of the closed loop in red; a red × can be dragged (a complex pair moves together), and the response follows.',
      'The panel of the state feedback: K, the poles of the closed loop, det(sI − A + BK) and the largest |u|. A system that is not controllable names the eigenvalues that no K moves.',
    ],
    ja: [
      '状態フィードバック u = −Kx + v（制御）：ゲイン K を閉ループの極（-2, -3, -1±2j のように書く）から求めるか（アッカーマンの式、1 入力）、直接入れる。時間応答・動き・位相面は閉ループを示し、入力の図は制御対象の入力 v − Kx を示す。線形化する前のモデルにも同じフィードバックをかけるので、傾いた倒立振子を立て直せる。',
      '極の図は、A の固有値を灰色、閉ループの極を赤で示す。赤い × はドラッグで動かせ（複素数の組は一緒に動く）、応答が追いかける。',
      '状態フィードバックのパネル：K、閉ループの極、det(sI − A + BK)、|u| の最大値。可制御でない系では、どの K でも動かない固有値を示す。',
    ],
  },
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
