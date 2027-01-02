<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# LambdaPhi — Modern Control Simulator: Specification

English | [日本語](SPEC.ja.md)

LambdaPhi (Modern Control Simulator) is teaching software for modern (state-space) control that runs entirely in the browser. When you enter a state equation, or choose an example system, and a controller, the time response, the eigenvalues and the analyses are computed and drawn again at once. It is the sister app of SigmaOmega (classical control) and is built on the same principles. This document describes version 1.18.0 (16 December 2026).

## 1. Overview

| Item | Description |
| --- | --- |
| Name | LambdaPhi, with the subtitle Modern Control Simulator (translated with the page; the name is not). From the eigenvalues λ and the transition matrix Φ. The keys of the browser storage and the channel of the textbook's links are `lambdaphi` |
| Author | Masanobu Koga, Kyushu Institute of Technology |
| License | Apache License 2.0 (`LICENSE`); every source file starts with `SPDX-License-Identifier: Apache-2.0` and the copyright line |
| Copyright | Copyright © 2026 Masanobu Koga (at the bottom of the page and of the user manual) |
| Purpose | Let students try the analysis and design of state-space control systems in lectures and exercises: a 15-lecture course and its textbook "Hands-On Modern Control" (`m-koga/lambdaphi-textbook`) |
| Main users | Students of modern control; teachers showing examples in lectures |
| How it is used | Open one HTML file (`index.html`) in a browser. No server-side computation or sign-in |
| Publication | A claude.ai artifact (shared within the organization); source on GitHub (`m-koga/lambdaphi`); `CITATION.cff` gives the reference |
| Systems covered | Linear time-invariant systems in state-space form, continuous time, of up to 20 states, with one or several inputs and outputs; the cart inverted pendulum also by its equations of motion before linearization |

Terms: ẋ = Ax + Bu, y = Cx + Du is the state equation; K is the gain of a state feedback u = −Kx + v; L the gain of an observer; a "panel" is a frame of the views that shows one plot or table, a "section" a group of inputs in the settings panel, and a "scenario" the whole of the settings (in a file or a link).

## 2. Screen layout

From top to bottom the screen has the header, the menu bar, the banner of a scenario (when it has a name or a task) and the settings panel (left) beside the panels (right). The header holds the icon (Λ and Φ in white on deep teal, a phase-plane trajectory spiralling into the origin inside Φ; `src/icon.svg`, also the favicon and, as `src/icon-180.png` made by `npm run icon`, the home-screen icon), the name with its subtitle, the language selector and the version number, which opens the change log (newest first, in the language of the page).

### 2.1 Menu bar

A dark tool bar in deep teal (as in SigmaOmega, in colours of its own), its menus in the order of SigmaOmega: each menu has a line icon, shown whenever all the menus fit on one line with their icons (else without icons, else with short names), the open menu is lit and underlined in amber, and its list fades in below it; Help is at the right end.

| Menu | Items |
| --- | --- |
| File | Open file, Save to file, Copy link, Name and task of the scenario, Compare & reset (a section of the settings, as in SigmaOmega: holds the time response of the moment with a label, at most four, drawn in grey under the current one with an entry each in the legend; Clear held; Reset to defaults; the held responses are not kept in files or links), Reset to defaults; Export results: Time response (CSV), Eigenvalues and poles (CSV), Frequency response (CSV) (of what the panel Frequency response shows), Block diagram (PNG), Block diagram (SVG), Matrices (MATLAB/Octave), Matrices (Python/NumPy) |
| Plots to show | The other panels: Time response, Animation, Block diagram, Phase plane, Frequency response (Bode plot), Pole locus as a parameter changes, Transfer function, State equation (the panels of the exercises are shown by the menu Exercises only) |
| System setup | The section of the settings shown: Plant, Controller, Reference (input), Disturbance, Measurement noise, Actuator saturation, Design specifications (one at a time) |
| Analysis and design | The panels of analysis and design (several may be chosen; the list stays open): Poles and zeros, Modes (eigenmodes), Controllability and observability, State feedback, Observer, Digital control, Design specifications, Dominant poles (second-order approximation), Parameter sweep, Change of coordinates x = Tz, Lyapunov function V(x) = xᵀPx, Calculation steps (by hand) |
| Exercises | The self-check exercises (fifteen kinds) and the design tasks (four kinds), under nine numbered topics in the order of the chapters of the textbook, side by side in as many columns as fit; None |
| View settings | Arrangement of the panels: 1 column, 2 columns, Side by side; Reset the layout; Reopen the separate windows (when there are some) |
| Help | Opens the user manual in a dialog |

Each menu button has a line icon. Below 1100 px wide the icons are left out; below 760 px the menus have short names (System, Analysis, Plots, View) and Help is a ? icon. The menus are drop-down lists operated by mouse, touch or keyboard (arrows, Enter, Esc).

### 2.2 Settings panel

The settings panel shows one section at a time, chosen in System setup (or in the menu File for the name and task of the scenario, or by clicking a part of the block diagram). Its bar holds ≪ (fold the panel into a narrow button; ≫ unfolds it) and ⇔ (widen it to half the window, again for the first width). Its right edge sets its width.

### 2.3 Panels

The panels are in rows of up to four side by side. Each has ⠿ at its top left (drag to move it into another row or a new row; with the arrow keys, one step), a × at its top right (close it), a bottom edge (the height of its drawing or body) and a border with its neighbour (the share of their widths). As in SigmaOmega, ⇤ beside × (or dragging ⠿ onto the settings panel) places a panel under the settings panel, at its width; there ⇥ (or dragging it into the views) returns it to its place in the rows, and the arrow keys order the panels there. The views always keep one panel, and the panels under the settings panel are hidden while it is folded. When an exercise (a design task or a self-check exercise) is chosen, by the menu Exercises, a link or a file, its panel is shown at the top of the views on the right, in a row of its own above the others (also from under the settings panel; on a phone, the views are shown); moved elsewhere, it stays there until another exercise is chosen. ⧉ (as in SigmaOmega) moves a panel, a section of the settings panel or the user manual (⧉ in its bar) into a new window of the browser, a panel as large as the window (a section leaves a note in the settings panel with buttons to show its window or bring it back), kept up to date with the settings, its plots zoomed as in the page; ↩ in the window, closing it, or hiding the panel brings it back. The windows close with the page; the places of those open then are kept in the browser, and View settings › Reopen the separate windows opens them again. Each panel has a smallest width of its own; a row that does not fit the window at those widths is shown one panel above the other. The first layout has the block diagram at the top, then one panel a row, with the phase plane and the eigenvalues side by side; at first only the block diagram, the time response and the state equation are shown. The panels shown are part of the settings (kept in files and links); the layout is kept in the browser.

Every plot can be zoomed by the wheel (Shift: horizontally, Alt: vertically; a plane keeps its scale), moved by a drag, and shown whole by a double-click; the range zoomed is kept until the whole plot is shown again. With the pointer on a plot, the buttons ＋, −, Fit (marked while the plot is zoomed) and PNG appear at its top right; near a point of a curve or a mark, a tooltip gives its values and the name of its curve.

As in SigmaOmega, the formulas of the panels (the matrices, the polynomials and the transfer functions) are typeset in TeX by MathJax, loaded from jsDelivr: each is shown at once as HTML, and replaced by the typeset formula when MathJax has loaded and the changes stop for a moment (a formula typeset before is put in place at once). Without the network they stay as HTML. The names of the screen, the menus, the plots, the texts the user writes and the exported files stay text.

### 2.4 Narrow screens and smartphones

On a narrow screen the panels stay at the right of the settings panel as long as they can: the settings panel narrows first (down to 220 px), so that the panels keep at least 300 px beside it (and the panels of a row go one above the other when their smallest widths do not fit). At most 640 px wide, a bar at the bottom (Settings, Views) shows either the settings panel or the panels; choosing a section of the settings shows the settings, choosing a panel shows the views. The handles of the layout are not shown there.

## 3. System settings

### 3.1 Plant

| Kind | Description |
| --- | --- |
| Example systems | DC motor (J, b, K, R, L), mass-spring-damper (m, c, k), cart inverted pendulum linearized about the upright position (M, m, l, g; with its equations of motion before linearization), four-tank system linearized about its operating point (two pumps, two levels measured). Each parameter has a unit and a check (positive where it must be); expressions are allowed. Under the choice of the model, a schematic sketch of the example (414-plant-sketch.ts: the circuit and the shaft of the DC motor, the mass with its spring and damper, the cart and the pendulum with the angle from the upright position, the four tanks and the two pumps with their shares γ₁, γ₂), with the symbols of the parameters, the inputs in red and the outputs in blue. Under the parameters, what each state is physically, with its unit |
| Matrices | A, B, C, D written as in MATLAB (`[0 1; -2 -3]`; rows by `;` or a new line, elements by spaces or commas), with expressions (`+ − * / ^`, `pi`, `sqrt`, `exp`, `log`, `sin`, `cos`, `tan`, `abs`); D may be left empty (zero). "Edit as matrices" copies the matrices of an example |
| Transfer function | N(s)/D(s) as coefficients in descending powers of s (deg N ≤ deg D), realized in the controllable or observable canonical form |
| Initial state | x(0) as a row or column of n numbers (empty: zero) |
| Plant simulated | A plant with parameters of its own (the design uses the model's) |

The sizes of the matrices are checked and the errors shown beside their inputs, in the language of the page.

### 3.2 Controller

| Kind | Description |
| --- | --- |
| None | The response of the plant |
| State feedback u = −Kx + v | K by pole placement (the poles as a list, `-2, -3, -1±2j`; the poles can be dragged on the eigenvalues), written, or by LQR (Q, R) |
| Servo: precompensation | u = −Kx + Nr, N the inverse of the DC gain of the closed loop (a matrix for several outputs followed) |
| Servo: integrator | u = −Kx − K_z z, ż = r − y, designed for the augmented system (pole placement, written or LQR with a weight on the integral) |
| Several inputs | Pole placement with the smallest gain found, or the inputs joined by weights g (as in the textbook) |
| Observer | Full order or reduced order (Gopinath); its poles (draggable), the initial estimate x̂(0); the control uses the estimate |
| Digital control | Sampling period T; the controller designed in continuous time and sampled, or for the discrete-time model (poles as z, deadbeat, discrete LQR, full-order observer); a delay of one sample; the resolution of the A/D conversion; the controller as a C or Python program |

### 3.3 Reference, disturbance, noise and saturation

The reference (input) is none (the zero-input response), a step, an impulse, a sine or a ramp, with its amplitude, angular frequency and the input it is applied to; the end time of the response is set too. The disturbance is a step or a sine on an input of the plant from a time t0. The measurement noise is normal with the standard deviation given, added to every measured output (a fixed seed). The actuator saturation limits each input to ±u_max in every simulation (no anti-windup).

### 3.4 Design specifications

Overshoot, rise time, settling time, error |r − y| at the end, largest |u| (on the response: the output followed by a servo, else the step response of the transfer function chosen), the smallest damping ratio ζ of the poles and their real parts ≤ −σ; blank: not checked.

## 4. Views and analysis

| Panel | Contents |
| --- | --- |
| Block diagram | The whole system with the parts the settings use (plant, controller, observer, reference, disturbance, noise, zero-order hold); a click on a part opens its settings |
| Time response | The states, outputs and inputs (each on or off), with the reference and disturbance, the estimates of an observer (dash-dot), the model before linearization (dotted), the samples and the continuous-time control of digital control, the limits of the specifications |
| Animation | The pendulum, the mass-spring-damper or the DC motor at a time of the response (slider, Play) |
| Phase plane | Two states chosen; for two states, the arrows of ẋ and the directions of the real eigenvectors |
| Poles and zeros | One complex plane: the eigenvalues of A (×), with the poles of the closed loop, of the observer and of the whole loop and the region allowed by the specifications, and the zeros (○) of the transfer function chosen in the panel Transfer function. Tables of the eigenvalues (with the stability) and of the zeros (real and imaginary parts), a note when a pole and a zero cancel; with several inputs and outputs and finite gains, the DC gains and the relative gain array |
| Modes | The free motion as a sum of modes c_i e^{λ_i t} v_i: eigenvalues, eigenvectors, coefficients c = V⁻¹x(0); the motion of a state or output in each mode with their sum; x(0) = v puts an eigenvector in x(0); a Jordan block is recognized |
| Frequency response | Gain and phase (log ω axis) of the plant, the closed loop, or the loop broken at the input; for the loop, the gain and phase margins with their crossover frequencies |
| Transfer function | Only the transfer function: from an input to an output, N(s)/D(s); with several inputs and outputs, also the transfer function matrix (its poles, zeros and gains are in the panel Poles and zeros) |
| Controllability and observability | The ranks of the two matrices, the PBH test of each eigenvalue, the controllable and observable canonical forms ("Use these matrices") |
| State feedback | K, det(sI − A + BK), the largest |u|, the measures of a servo, P and the least cost of LQR, the smallest return difference |
| Observer | L, its poles, the error of the estimate, the controller as a transfer function |
| Digital control | A_d, B_d, the z-plane with the unit circle, the pulse transfer function, the poles of the sampled loop, the controller as a program |
| Design specifications | Each limit, its value and ✓ or ✗; whether all are met |
| Pole locus | The poles as a parameter goes from 1/100 to 100 times its value (gain K × k, weight R × ρ of LQR, a parameter of the model); point to read, click to use |
| Dominant poles | ζ, ωn (or τ) of the dominant poles, the measures predicted beside those of the response, whether the approximation holds, the poles from ζ and ωn (or from the specifications) placed with one button |
| Parameter sweep | Up to 8 values of a parameter: the responses together and a table of poles, stability, overshoot, settling time, largest |u| and specifications; a row clicked puts its value in the settings |
| Change of coordinates x = Tz | T of the modal form (a complex pair as a block [σ ω; −ω σ]; none with a Jordan block), of the controllable or observable canonical form (one input and output), or written; T⁻¹AT, T⁻¹B, CT, D; the eigenvalues, the transfer function and the ranks of x and z side by side with ✓; the states z(t) = T⁻¹x(t) of the time response; Use these matrices |
| Lyapunov function V(x) = xᵀPx | For F of the free motion (A, or the closed loop as in Modes) and Q (empty: I), the solution P of FᵀP + PF = −Q, its eigenvalues and whether it is positive definite (asymptotically stable); V(x(t)) along the free motion from x(0); for two states the level curves V = c with the motion |
| Modes no gain moves | In the plot of Poles and zeros, an eigenvalue that is not controllable framed by a dashed square and one that is not observable by a dashed diamond; pole placement and the observer place the controllable (observable) part when these eigenvalues are among the poles written (Kalman's decomposition), and name them otherwise; such a pole cannot be dragged. The panel Observer draws the error of the estimate e = x − x̂ and checks that the poles of the whole loop are those of the control and of the observer |
| Calculation steps (by hand) | How a result of the other panels is found by hand, with the numbers of the system of the settings: the characteristic polynomial and eigenvalues (sI − A, det, roots, stability); the transfer function through the adjugate (common roots of numerator and denominator named); the controllability or observability matrix block by block, its rank and verdict; pole placement and the observer gain by Ackermann's formula (one input or output, poles written), with the check det(sI − A + BK) or det(sI − A + LC) = α(s). Each step a sentence and a formula in TeX |
| State equation | The A, B, C, D in use, with the names of the states, inputs and outputs |

## 5. Exercises

### 5.1 Design tasks

Four kinds: an integral servo of a DC motor, a state feedback with an observer, the cart inverted pendulum (also checked on the model before linearization) and digital control. Each number (1–9999) gives a plant and conditions of its own. Choosing a task sets its plant and conditions; its panel holds the number, Start the task and Reference design, the statement, the structure asked for, and the requirements and specifications graded ✓/✗ at every change.

### 5.2 Self-check exercises

Fifteen kinds, one or two for each chapter of the textbook but the first: linearization about an equilibrium, the matrix exponential and the zero-input response, eigenvalues and stability, the transfer function of a state equation, the specifications of a second-order system, controllability and observability, pole placement by state feedback, the gains of an integral servo system, the gain of an observer, the poles of the loop with an observer, the LQR of a first-order system, discretization with a zero-order hold, the stability of a discrete-time system, deadbeat control, the relative gain array. Each number gives the same problem every time (a seeded generator). Check marks each answer, Show the answer gives the values, the steps of the solution are shown one at a time with the numbers of the problem, and Try it in the simulator puts the system of the problem in the settings.

## 6. Files and links

### 6.1 Scenarios

A scenario is `{ format: 1, name, ...settings }` as JSON: every setting, the panels shown, and the name and task of the scenario (`scenario: { title, text }`, at most 200 and 4000 characters, shown in the banner). Reading one takes the fields it has and checks them; the others get their defaults. "Copy link" puts it in the address as base64url after `#lang=…&s=…`; the links of the textbook have the same form (with `panels: 'all'`). Save to file and Open file use a `.json` file; in the claude.ai viewer the file is saved through its capability `downloads` (the viewer asks first). A page of the textbook opens LambdaPhi in the tab named `lambdaphi` and, on the same site, finds an open one through the BroadcastChannel `lambdaphi`.

### 6.2 Export

| Item | File |
| --- | --- |
| Time response (CSV) | `lambdaphi_time_response.csv`: t and a column for each state, output and input (`x:…`, `y:…`, `u:…`), with r and d of a servo, x̂ of an observer and the outputs before linearization; UTF-8 with a BOM |
| Eigenvalues and poles (CSV) | `lambdaphi_poles.csv`: kind (in the language of the page), Re, Im, |λ|, ζ, ωn |
| Matrices | `lambdaphi_matrices.m` or `.py`: A, B, C, D, x0 and the K, Kz, Nm, L, Q, R, P and Ts, Ad, Bd, Kd, Ld used |
| A plot | The button PNG on the plot: `lambdaphi_<panel>.png`, on a white background |

## 7. Languages

Japanese, English, Chinese (Simplified), Korean, Thai, French, German, Spanish, Portuguese and Russian, the ten languages of SigmaOmega (`src/ts/015-languages.ts`; the dictionary `src/i18n.json` keyed by the English text). The language is chosen in the header, kept in the browser and given in links; the user manual is written in each of the ten languages (`docs/manual/manual.<lang>.md`). Chinese, Korean and Thai are set in their own Noto fonts. On a phone (480 px or less) the header keeps the name and the menu of the languages. Every text of the page has a translation (`tests/i18n.test.ts`). A language is added by `npm run language -- add` (an entry of `LANGUAGES`) and translated with `npm run language -- missing` / `fill`; until its manual is written it shows the English one.

## 8. User manual

`docs/manual/manual.ja.md` and `manual.en.md`, with screenshots taken by `npm run manual -- --shots`; built into the page and opened by Help. Its generated blocks (version, table of contents) are filled by `npm run manual`.

## 9. Computation methods

| Computation | Method |
| --- | --- |
| Linear equations | LU decomposition with partial pivoting |
| Matrix exponential | Scaling and squaring with the diagonal Padé approximant of degree 6 |
| Eigenvalues | Balancing, Hessenberg reduction, shifted QR (Francis double shift) |
| Eigenvectors | Inverse iteration; for the modes, complex inverse iteration and the null space of A − λI for a repeated eigenvalue |
| Ranks | Singular values by the one-sided Jacobi method, tolerance max(rows, cols)·10⁻¹⁰·σ_max |
| Time response | The input made by a generator joined to the plant; the joined system without input solved exactly at 501 times, z(t + h) = e^{Fh} z(t). Servo systems, disturbances, observers with noise (held over each step) the same way; digital control exactly between the samples |
| Model before linearization | Classical Runge–Kutta, 20 steps in each interval of the record |
| Transfer function | D(s) = det(sI − A), N(s) = det(sI − A + B_jC_i) − det(sI − A) (+ D_ij D(s)); zeros from the companion matrix |
| Step measures | The step response at 4000 points over 12 time constants of the slowest pole; rise time 10–90 %, overshoot and settling time (2 %) relative to the final value, each found between two points and then exactly from the response at any time (085-root.ts; version 1.36). Those of a servo system: on the points of the response shown, exactly when the loop is linear, starts at rest and follows a step |
| Pole placement | Ackermann's formula; several inputs by weights or the smallest gain (Sylvester equation); observers by the dual system |
| LQR | Riccati equation by the sign function of the Hamiltonian, refined by two steps of Kleinman's iteration; discrete LQR by the discrete Riccati equation |
| Zero-order hold | [A_d B_d; 0 I] = exp([A B; 0 0] T) |
| Frequency response | (jωI − A)X = B solved at 400 log-spaced ω, two decades around the eigenvalues; the crossings of the margins found between two points and then exactly from L(jω) (version 1.36) |
| Noise | A seeded pseudo-random generator (mulberry32) |

The numerical accuracy of these methods is in [ACCURACY.md](ACCURACY.md) (`npm run accuracy`; `tests/accuracy.test.ts` checks the bounds). The times measured in Chrome, at normal speed and with the processor slowed down 4 times, are in [PERFORMANCE.md](PERFORMANCE.md) (`npm run performance`; `tests/performance.test.ts`).

## 10. Non-functional requirements

| Item | Requirement |
| --- | --- |
| Distribution | One HTML file (about 600 KB, 170 KB with gzip) with the style sheet, script, dictionary, change log and user manual |
| External dependencies | The web fonts (Google Fonts) and MathJax 3.2.2 (jsDelivr); without them the page uses the fonts of the system and shows the formulas as HTML |
| Server | None for computing. All computation and storage happens in the browser, and nothing about the settings or results is sent anywhere. A link keeps the settings after `#`, which is not sent to the server |
| Environment | Current browsers (tested with Chromium); desktop, tablet and smartphone widths (2.4) |
| Responsiveness | A change is computed and drawn again at once (PERFORMANCE.md) |
| Storage | `lambdaphi-layout-v2` (layout), `lambdaphi-lang` (language) |
| Input checking | Texts of numbers, expressions, matrices and poles are checked, with the error shown beside the input; scenarios from files and links are checked field by field |
| Reproducibility | The same settings give the same results, noise and exercises included |
| Operability | Mouse, touch and keyboard (menus, ⠿ and edges with the arrow keys, Esc) |

## 11. Development and quality assurance

The source is TypeScript in `src/ts` (88 files, about 13,200 lines), bundled by esbuild into `index.html` (`npm run build`). The number of a file says its layer; a file imports only files with a lower number, and the files below 400 (the computing layers) do not touch the page; a file has at most 600 lines, a function at most 80, at most 14 imports and 16 exports, every export is used elsewhere, and only `110-settings-changes.ts` and `112-settings-actions.ts` change the settings (`tests/modules.test.ts`; `MODULES.md` from `npm run docs`). `npm run core` builds the computing layers as `LambdaPhiCore` for the textbook. The panels are made by the build from the table `PANELS` and the templates of their contents in `src/index.html` (`scripts/panels.ts`); every kind of model, panel, section, setting, signal, specification, exercise, design task, export and language is an entry of its table (README: Extending), and the type checker and the tests name what a new entry lacks (its scene, translations, its name in the manuals).

### 11.1 Source layout

| Files | Contents |
| --- | --- |
| `src/index.html`, `src/css/*.css`, `src/i18n.json` | Page template, style sheets, dictionary |
| `010`–`060` | Change log, languages, translation, matrices, parser, the format of numbers, example models, the table of the design specifications, polynomials and realizations, kinds of the exercises, the table of the panels (`PANELS`), signals, kinds of the settings, the settings `S` and the system |
| `070`–`099` | Response, scenarios, analysis, LQR, state feedback, servo systems, observers (their design; the loop that uses their estimate), digital control |
| `100`–`126` | The run of the settings and its results, controller code, design tasks and grading, specifications, the changes of the settings, dominant poles, pole locus, layout, modes, sweep, export, frequency response, self-check exercises, the calculation steps (`127`), changes of coordinates (`128`), Lyapunov's method (`129`) |
| `400`–`439` | Page basics, the hooks (`401-hooks.ts`: settingsChanged, viewsChanged, exerciseChosen), menus, plots, the table of the views of the panels (each panel in a file of its own registers its view with `addView` and draws from the settings it is given; `drawViews`, `initViews`), zoom, settings panel, the views of each panel |
| `440`–`492` | `update()`, dragging the poles, the scenario banner, saving and export, links and files, language, the textbook's channel, the manual, the handles, the phone bar, the layout and the menus of the panels |
| `990-init` | Start-up |

### 11.2 From build to release

1. Edit `src/` (never `index.html`, `MODULES.md` or `CITATION.cff` by hand).
2. `npm test`: build, type check and unit tests; `npm run test:ui` for the page.
3. Raise the version, write the change log (English and Japanese), and run `npm run docs` (MODULES.md, and CITATION.cff with the version and date of the newest entry). When the behaviour described here changes, update SPEC.md and SPEC.ja.md.
4. Push to GitHub, then publish `index.html` to the artifact (or, from another account, `npm run edits -- <live version>` and the replacements). Tags are made by the author by hand.

### 11.3 Tests

| Kind | Main checks |
| --- | --- |
| Unit tests (`tests/`, Node's test runner) | Matrices, parser, response, settings and scenarios, analysis, designs (feedback, servo, observer, LQR, digital), the run of the settings, tasks and exercises, specifications, dominant poles, pole locus, modes, sweep, export, frequency response, layout, accuracy against exact solutions, computing time, manual, dictionary, tables of kinds, layers, licenses, build |
| Browser tests (`ui/`, Playwright) | The page, menus, settings panel, layout and presets, the smartphone bar, each panel, zoom and tooltips, export, scenarios, exercises, manual |

Changes that should not alter the drawing are checked by comparing the canvases and HTML of the panels before and after, pixel by pixel.
