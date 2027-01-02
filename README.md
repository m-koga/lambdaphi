<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
<img src="src/icon.svg" width="96" alt="LambdaPhi icon">

# LambdaPhi — Modern Control Simulator

English | [日本語](README.ja.md)

LambdaPhi is a simulator of state equations that runs in the browser, for a course of modern (state-space) control
and its textbook *Hands-On Modern Control*. Its name comes from the eigenvalues λ and the transition matrix Φ. It
is the sister app of [SigmaOmega](https://github.com/m-koga/sigmaomega) (classical control), made the same way and
with the same screen. The published page is a single file, `index.html` (MathJax is loaded from a CDN to typeset the
formulas); it is built from the sources in `src/`.

## Features

### System setup

- **Plant**: an example system with its physical parameters and a schematic sketch (DC motor, mass-spring-damper, cart inverted pendulum
  linearized about the upright position, four-tank system with two pumps linearized about its operating point), or
  the matrices A, B, C, D written as `[0 1; -2 -3]` (with expressions and `pi`); "Edit as matrices" copies the
  matrices of an example to edit them. A system can also be entered as a transfer function N(s)/D(s), realized in a
  canonical form.
- **Controller**: none, state feedback u = −Kx + v, or a servo system (precompensation or an integrator), with K by
  pole placement, written, or by LQR; an observer and digital control can be added (see [Design](#design)).
- **Reference (input)**: no input, a step, an impulse or a sine applied to one input, from an initial state x(0);
  a step, ramp or sine reference for a servo system.
- **Disturbance, measurement noise and actuator saturation**: a step or sine disturbance on the input of the plant;
  measurement noise on the outputs; each input the controller computes limited to ±u_max in every simulation (no
  anti-windup).
- **System setup menu**: as in SigmaOmega, one section of the settings at a time (plant, controller, reference
  (input), disturbance, measurement noise, actuator saturation, design specifications).
- **Block diagram**: the whole system (plant, controller with state feedback and observer, reference, disturbance,
  noise, zero-order hold), drawn with the parts the settings use; a click on a part shows its settings.

### Time response and motion

- **Time response** of the states, outputs and inputs. The solution at the sample times is exact (the matrix
  exponential of the system joined with the generator of the input).
- **Before linearization**: the response of the cart inverted pendulum's own equations of motion (Runge–Kutta),
  dotted beside that of the linearized model (also with the control).
- **Animation**: the pendulum, the mass-spring-damper and the DC motor drawn at a time of the response (slider,
  Play).
- **Phase plane**: the trajectory of two states; for two states, the arrows of dx/dt and the eigenvector
  directions.
- **Compare & reset** (as in SigmaOmega): hold up to four time responses with labels, drawn in grey under the
  current one.

### Analysis

- **Poles and zeros**: in one complex plane, the eigenvalues of A (×) and the zeros (○) of the transfer function
  chosen; a table of the eigenvalues with the stability they mean, and one of the zeros. An eigenvalue that is not
  controllable is framed by a dashed square, one that is not observable by a dashed diamond (Kalman's
  decomposition).
- **Transfer function**: the transfer function from an input to an output, and the transfer function matrix of
  several inputs and outputs.
- **Controllability and observability**: the ranks of the two matrices, the test of each eigenvalue, and the
  controllable and observable canonical forms ("Use these matrices").
- **Modes (eigenmodes)**: the free motion from x(0) (of A, of A − BK, or of the loop with the integrator) as a sum of
  modes cᵢ e^{λᵢt} vᵢ: a table of the eigenvalues, eigenvectors and coefficients c = V⁻¹ x(0), the motion of a state
  or an output in each mode drawn with their sum, a button that puts an eigenvector in x(0); a Jordan block is
  recognized.
- **Frequency response (Bode plot)**: the gain and phase of the plant, the closed loop or the loop broken at the
  input (state feedback, integral servo, observer), with the gain and phase margins of the loop.
- **Calculation steps (by hand)**: how a result of the other panels is found by hand, step by step, with the numbers
  of the system of the settings: the characteristic polynomial and eigenvalues, the transfer function
  C(sI − A)⁻¹B + D through the adjugate (roots that cancel named), the controllability and observability matrices
  block by block with their ranks, and the gains of pole placement and of a full-order observer by Ackermann's
  formula with the check of the closed-loop polynomial. For checking a calculation done by hand.
- **Change of coordinates x = Tz**: the modal form, the controllable or observable canonical form or a T written;
  the matrices in z, the eigenvalues, transfer function and ranks that do not change, and the states
  z(t) = T⁻¹x(t) of the response.
- **Lyapunov function V(x) = xᵀPx**: P from FᵀP + PF = −Q for A or the closed loop, its eigenvalues and the verdict,
  V along the free motion and, for two states, its level curves.
- **Formulas** of the panels (matrices, polynomials, transfer functions) typeset in TeX by MathJax, as in SigmaOmega
  (shown as HTML without the network).

### Design

- **State feedback** u = −Kx + v: K placed from the poles of the closed loop (Ackermann's formula, one input) or
  entered; the closed loop in every view (also with the model before linearization), the poles draggable in the plot,
  and K, det(sI − A + BK) and the largest |u| in a panel. Pole placement and the observer keep the eigenvalues no gain
  moves when they are written among the poles and place the rest; such a pole cannot be dragged.
- **Servo systems**: precompensation u = −Kx + Nr, or an integrator u = −Kx + kI∫(r − y)dt designed for the augmented
  system; a **plant** whose parameters differ from the model.
- **Optimal control (LQR)**: K from the weights Q and R (the rows of their diagonals or matrices; several inputs too),
  with the solution P of the Riccati equation, the least cost x(0)ᵀP x(0) and, for one input, the smallest return
  difference |1 + K(jωI − A)⁻¹B|; also for the integrator, with a weight on the integral of the error.
- **Observers** of full and reduced order (the estimate drawn with the state, the poles draggable), control with the
  estimate (the poles of the whole loop, the controller as a transfer function), the error of the estimate
  e = x − x̂ against time and the separation of the poles of the whole loop.
- **Several inputs and outputs**: the transfer function matrix with its DC gains G(0) and relative gain array; pole
  placement for several inputs (the smallest gain found, or the inputs joined by weights g as in the textbook); servo
  systems following several outputs (precompensation by the inverse of the DC gains, or an integrator for each
  output), designed by pole placement, a gain written or LQR.
- **Digital control**: the plant sampled with a zero-order hold (A_d, B_d, the eigenvalues e^{λT} in the z-plane with
  the unit circle, the pulse transfer function); the controller at the sampling times, designed in continuous time
  and sampled, or for the discrete-time model (poles as z, deadbeat, discrete LQR, a full-order observer); a delay of
  one sample and the resolution of the A/D conversion; the poles of the sampled loop; the response of the
  continuous-time control beside it; the update equations of the controller as a C or Python program.
- **Design specifications**: the overshoot, rise time, settling time, error at the end, largest |u|, the damping
  ratio ζ of the poles and their real parts (≤ −σ), checked ✓ or ✗ in the panel Design specifications; the region of
  the poles allowed is drawn on the eigenvalues, the limits of the overshoot and the settling time on the time
  response of a servo.
- **Dominant poles (second-order approximation)**: the overshoot, peak time, settling time and rise time that the
  formulas of the second-order system predict from the ζ and ωn of the dominant poles of the closed loop, beside those
  of the response; whether the approximation holds (how far the other poles are); the approximation drawn with the
  response. The poles to place from ζ and ωn (or from the design specifications), placed by state feedback with one
  button.
- **Pole locus as a parameter changes**: the poles of the closed loop as one parameter goes from 1/100 to 100 times
  its value (the counterpart of SigmaOmega's parameter root locus): the gain K × k with the design kept, the weight
  R × ρ of LQR designed again for each ρ, or a parameter of the example model with the controller kept (robustness).
  Point at the locus to read the value and its poles; click to put it in the settings.
- **Parameter sweep**: up to 8 values of one parameter (the gain K × k, the weight R × ρ of LQR, or a parameter of the
  example model), the settings run for each: the responses drawn together and a table of the poles, stability,
  overshoot, settling time, largest |u| and design specifications; a row clicked puts its value in the settings.

### Exercises

The menu **Exercises** lists every kind of exercise by topic, in the order of the course; choosing one shows its panel
at the top of the views. Every exercise is made from an exercise number (the same number gives the same problem).

- **Self-check exercises** (15 kinds): linearization about an equilibrium, the matrix exponential and the zero-input
  response, eigenvalues and stability, the transfer function of a state equation, the specifications of a
  second-order system, controllability and observability, pole placement by state feedback, the gains of an integral
  servo system, the gain of an observer, the poles of the loop with an observer, the LQR of a first-order system,
  discretization with a zero-order hold, the stability of a discrete-time system, deadbeat control, the relative gain
  array. Each number gives a problem to solve by hand; the answers are checked, the steps of the solution shown one
  at a time with its numbers, and "Try it in the simulator" puts the system of the problem in the settings.
- **Design tasks** with grading: an integral servo of a DC motor, a state feedback with an observer, the cart inverted
  pendulum (also checked on the model before linearization) and digital control. Each number gives a plant and
  conditions of its own; the panel of the task grades the requirements and specifications (✓/✗) at every change, and
  "Reference design" puts a design that meets the task.

### Files and export

- **Links and files** (menu File, as in SigmaOmega): "Copy link" puts the settings in the address (`#lang=…&s=…`);
  "Save to file" and "Open file" use a JSON file; "Reset to defaults". A link opened again changes the running page.
- **Name and task of a scenario**: a name and a problem written with the settings, kept in files and links, and shown
  in a banner at the top of the page when the scenario is opened.
- **Export of the results** (menu File): the time response, the eigenvalues and poles and the frequency response as
  CSV, the matrices of the settings and of the design as a script of MATLAB/Octave or Python (NumPy), the block
  diagram as PNG or SVG, and any plot as a PNG image (a button on the plot under the pointer).

### Screen and layout

- **Menu bar**: in the order of SigmaOmega (File, Plots to show, System setup, Analysis and design, Exercises, View
  settings), with the icons of the menus whenever they all fit on one line, and short names on a narrow screen.
- **Panels**: "Plots to show" chooses the panels shown (at first the time response, the block diagram and the state
  equation; kept in links and files); the panels of the analysis and the design are chosen in **Analysis and
  design**; a × on each panel closes it.
- **Layout**: as in SigmaOmega, the panels are moved by ⠿ (up to four side by side in a row), the bottom edge of a
  panel sets the height of its drawing, the border between two panels their widths, and the right edge of the
  settings their width; ≪ folds the settings into a narrow button, and ⇔ widens them to half the window; ⇤ (or a drag
  onto the settings) places a panel under the settings, and ⇥ returns it; ⧉ opens a panel, a section of the settings
  or the user manual in a separate window of the browser, kept up to date (↩ brings it back); the presets 1 column,
  2 columns and Side by side; the layout is kept in the browser, and "Reset the layout" in **View settings** brings
  back the first one. The panels stay at the right of the settings as long as the window allows (the settings narrow
  first).
- **Zoom and tooltips of the plots**: the wheel zooms (Shift: horizontally, Alt: vertically), a drag moves, a
  double-click shows the whole plot, buttons ＋ − Fit PNG on the plot under the pointer, and the values and the name of
  the curve near the pointer in a tooltip.
- **Smartphones**: a bar at the bottom shows the settings or the views.
- **Icon**: Λ and Φ on deep teal (`src/icon.svg`), in the header, as the favicon and as the home-screen icon.

### Help and languages

- **User manual** in the app ("Help" at the right end of the menu bar) and as Markdown in
  [docs/manual](docs/manual/): a quick start, the screen, setting up the system, reading the panels, designing
  control, the design tasks and self-check exercises, saving and sharing, and the textbook, with screenshots of the
  page in each language: [manual.en.md](docs/manual/manual.en.md), [manual.ja.md](docs/manual/manual.ja.md),
  [manual.fr.md](docs/manual/manual.fr.md), [manual.de.md](docs/manual/manual.de.md),
  [manual.es.md](docs/manual/manual.es.md), [manual.pt.md](docs/manual/manual.pt.md),
  [manual.ru.md](docs/manual/manual.ru.md), [manual.zh.md](docs/manual/manual.zh.md),
  [manual.ko.md](docs/manual/manual.ko.md), [manual.th.md](docs/manual/manual.th.md).
- **Multilingual**: Japanese, English, Chinese (Simplified), Korean, Thai, French, German, Spanish, Portuguese and
  Russian, the ten languages of SigmaOmega (switched at the top right; follows the browser language on first visit,
  English if not supported; the choice is saved in the browser).
- **The textbook**: the links of the textbook *Hands-On Modern Control* (`m-koga/lambdaphi-textbook`) open the page
  with the state of an example or a problem, and its Web edition computes with the computing layers of LambdaPhi
  (`lambdaphi-core.js`).

## Usage

There are three ways to use LambdaPhi:

- **Online**: <https://m-koga.github.io/lambdaphi/> (GitHub Pages; updated with each release). On a phone or a
  computer the page can be installed as an app (Add to Home Screen, or Install in the browser's menu).
- **Download**: each [release](https://github.com/m-koga/lambdaphi/releases) has `index.html`, the whole simulator in
  one file: save it and open it in a browser. `lambdaphi-site-vX.Y.Z.zip` holds the web site (page, manifest and
  icons) for your own server, and `lambdaphi-core.js` / `.mjs` (with their types `.d.ts` / `.d.mts`) the computing
  layers for other pages and programs ([REUSE.md](REUSE.md)).
- **From the source**: `npm ci && npm run build`, then open `index.html`.

The page loads its fonts and the formula renderer (MathJax) from the internet; without a connection it still works,
with the fonts of the system and the formulas shown as HTML.

### Comparison with other tools

LambdaPhi is a simulator for learning modern control: it runs in the browser without installation, links every panel
to the settings, shows the steps of a calculation by hand with the numbers of the system, and grades its exercises.
It is meant for the small systems of a course (up to about eight states). For large systems, identification from
data, nonlinear design, Kalman filters, H∞ or model predictive control, or code generation for hardware, use general
tools such as MATLAB (Control System Toolbox), GNU Octave (control package), Python (python-control), Julia
(ControlSystems.jl) or Scilab. The matrices of the settings and of the design can be exported as a MATLAB/Octave or
Python script, and the update equations of a digital controller as a C or Python program.

### Citing LambdaPhi

[CITATION.cff](CITATION.cff) gives the reference (GitHub shows it as *Cite this repository*). It is generated with the
version and date of each release.

The full specification (screen, settings, views, exercises, files, computation methods, non-functional requirements,
development and tests) is in [SPEC.md](SPEC.md) ([日本語](SPEC.ja.md)). Update it, in both languages, whenever a
change alters the behavior it describes.

The numerical accuracy (the methods, how they were evaluated against exact solutions and independent references, and
the results) is in [ACCURACY.md](ACCURACY.md) ([日本語](ACCURACY.ja.md)).

The time efficiency (how long the page takes to open and to respond to a change, measured in Chrome at normal speed
and with the processor slowed down 4 times) is in [PERFORMANCE.md](PERFORMANCE.md) ([日本語](PERFORMANCE.ja.md)).

### References

The methods of the simulator follow the standard literature of modern control and numerical linear algebra (the
methods of each computation are listed in [SPEC.md, section 9](SPEC.md#9-computation-methods)). The main sources,
which the textbook *Hands-On Modern Control* also cites:

- Textbooks: K. J. Åström and R. M. Murray, *Feedback Systems: An Introduction for Scientists and Engineers*, 2nd
  ed., Princeton University Press, 2021; K. Ogata, *Modern Control Engineering*, 5th ed., Prentice Hall, 2010;
  G. F. Franklin, J. D. Powell and A. Emami-Naeini, *Feedback Control of Dynamic Systems*, 8th ed., Pearson, 2019;
  B. D. O. Anderson and J. B. Moore, *Optimal Control: Linear Quadratic Methods*, Prentice Hall, 1990.
- State space, controllability and observability: R. E. Kalman, "On the general theory of control systems," *IFAC
  Proceedings Volumes*, vol. 1, no. 1, pp. 491–502, 1960.
- Pole placement and observers: J. Ackermann, "Der Entwurf linearer Regelungssysteme im Zustandsraum,"
  *Regelungstechnik*, vol. 20, no. 7, pp. 297–300, 1972 (Ackermann's formula); W. M. Wonham, "On pole assignment in
  multi-input controllable linear systems," *IEEE Transactions on Automatic Control*, vol. 12, no. 6, pp. 660–665,
  1967; D. G. Luenberger, "Observing the state of a linear system," *IEEE Transactions on Military Electronics*,
  vol. 8, no. 2, pp. 74–80, 1964.
- Optimal control: R. E. Kalman, "Contributions to the theory of optimal control," *Boletín de la Sociedad Matemática
  Mexicana*, vol. 5, pp. 102–119, 1960; R. E. Kalman, "When is a linear control system optimal?," *Journal of Basic
  Engineering*, vol. 86, no. 1, pp. 51–60, 1964 (return difference); J. C. Doyle, "Guaranteed margins for LQG
  regulators," *IEEE Transactions on Automatic Control*, vol. 23, no. 4, pp. 756–757, 1978.
- Several inputs and outputs: K. H. Johansson, "The quadruple-tank process: a multivariable laboratory process with
  an adjustable zero," *IEEE Transactions on Control Systems Technology*, vol. 8, no. 3, pp. 456–465, 2000 (the
  four-tank system); E. H. Bristol, "On a new measure of interaction for multivariable process control," *IEEE
  Transactions on Automatic Control*, vol. 11, no. 1, pp. 133–134, 1966 (relative gain array).
- Computation: C. Moler and C. Van Loan, "Nineteen dubious ways to compute the exponential of a matrix, twenty-five
  years later," *SIAM Review*, vol. 45, no. 1, pp. 3–49, 2003; N. J. Higham, "The scaling and squaring method for the
  matrix exponential revisited," *SIAM Journal on Matrix Analysis and Applications*, vol. 26, no. 4, pp. 1179–1193,
  2005.

## Automated tests

Requires Node.js 22.18 or later. Run `npm ci` once (it installs TypeScript for the type check, esbuild for the build,
and Playwright for the browser tests).

```
npm test          # build index.html, type-check src/ts, the scripts and the tests, then run all the unit tests
npm run test:ui   # the browser tests
npm run test:all  # both
```

The unit tests import the files of the computing layers of `src/ts` (below 400) directly, so they need no build and no
browser; the settings they run share their preparation in `tests/helpers.ts` (`settingsWith`, `runWith`,
`SECOND_ORDER`). Useful ways to run them:

```
node --test tests/observer.test.ts               # one file
node --test --test-name-pattern="Riccati"        # tests whose name matches
```

They check the following (`tests/` folder).

| File | What it checks |
|---|---|
| `matrix.test.ts` | Matrices: solve, the matrix exponential and the eigenvalues against known results |
| `parser.test.ts` | The parser of expressions and matrices |
| `response.test.ts` | The time response against the analytic solutions, and the stability of the eigenvalues |
| `analysis.test.ts` | Polynomials, realizations, transfer functions, step measures, ranks, controllability and observability, against known results |
| `state.test.ts` | The settings, the example models, the system of the settings, scenarios and links |
| `settings.test.ts` | The changes of the settings (`110-settings-changes.ts`): each kind of setting read and written through its table, the values refused, and what a change fills in (poles, gains, weights, the poles moved between s and z) |
| `system-facts.test.ts` | The facts the panels show, computed below the page: the transfer function matrix with its common factors cancelled, its DC gains and relative gains; the ranks, modes and canonical forms of controllability and observability; the unobservable eigenvalues; the loop polynomial; the eigenvalues and ranks kept by a change of coordinates; the eigen directions of the phase plane; Lyapunov's equation with Q = I by default |
| `core-api.test.ts` | The core (shared with SigmaOmega): every name of the public API is in the script and the ES module, the page has its globals, the module runs in Node and computes as the page does, and its types check a program and a page script |
| `shared.test.ts` | The scripts shared with SigmaOmega: each is here and names no single app; the description of the app (`scripts/app.ts`) |
| `settings-read.test.ts` | The one table of the settings (`SETTING_FIELDS`): every setting has its entry (or is read by `applySettings` itself), every entry is a setting, each default is a value its field takes, and a value outside its limits is refused |
| `run.test.ts` | The run of the settings (what the page draws): the path chosen for each kind of controller, an impulse on the reference through every path, the comparison with the model before linearization, and the errors of the texts |
| `feedback.test.ts` | State feedback and pole placement: the poles as text, Ackermann's formula against hand results, the closed loop and its response, and the errors |
| `servo.test.ts` | Servo systems: the precompensation N against the hand result, the integrator against a constant disturbance and a wrong model, the augmented system, the joined simulation against the plain one, and the measures |
| `observer.test.ts` | Observers: the gain L against hand results, the estimate against the exact error e^{(A−LC)t} e0, the reduced order, several outputs, the separation theorem, the controller as a transfer function, noise and the errors |
| `lqr.test.ts` | Optimal control (LQR): the Riccati equation against hand results (scalar and second-order systems), its residual for the examples, the cost against the integral of the response, the return difference and the errors |
| `digital.test.ts` | Digital control: the zero-order-hold discretization against hand results, the response at the samples, deadbeat control, the poles of the sampled loop (design, separation, delay), the integrator, the settings, and the update equations written as Python and C programs run against the simulation |
| `fourtank.test.ts` | The four-tank system: its operating point, the linearized model against the Jacobian of the equations before linearization, the transfer function matrix and its relative gain γ1γ2 / (γ1 + γ2 − 1), and its integral servo following both levels |
| `saturation.test.ts` | The saturation of the input (each \|u_i\| at most u_max): against an analytical solution, the same as no saturation with a limit never reached, and within the limits in every path (state feedback, servo, observer, digital control) |
| `frequency.test.ts` | The frequency response: the frequencies around the eigenvalues, the Bode plot of 1/(s + 1) (−3 dB and −45° at ω = 1), the margins of K/(s(s+1)(s+2)), the loops of a state feedback, an integral servo and an observer (1 + L(s) has the poles of the closed loop), an LQR loop with a phase margin of at least 60° |
| `modes.test.ts` | Modes: distinct real eigenvalues (eigenvectors, coefficients, the sum of the motions), a complex pair as one real mode, a starting state on an eigenvector, a repeated eigenvalue and a Jordan block, the matrix of the free motion with A, A − BK or the integrator |
| `dominant.test.ts` | Dominant poles: the pair or the real pole nearest the axis and how far the next one is, the formulas against the exact step response of the second-order system, ζ and ωn from the specifications, the poles to place |
| `locus.test.ts` | Pole locus: the parameters offered, the gain K × k, the weight R × ρ of LQR, a parameter of the model with the controller kept |
| `sweep.test.ts` | Parameter sweep: the values written, a parameter of the model in each run with the settings unchanged, the gain as eig(A − k BK), the specifications for each value |
| `specs.test.ts` | Design specifications: the step response and the poles of a second-order system against the formulas, a servo system, digital control (the poles mapped back to s), the limits, every entry of the table complete |
| `coordinates.test.ts` | A change of coordinates (`128-coordinates.ts`): the forms it makes, and what it keeps (the eigenvalues, the transfer function, the ranks, the output) |
| `lyapunov.test.ts` | Lyapunov's method (`129-lyapunov.ts`): P solves FᵀP + PF = −Q, is positive definite exactly for a stable F, and V = xᵀPx decreases along the free motion at the rate −xᵀQx; the level curves are ellipses V = c |
| `calc-steps.test.ts` | The calculation steps (`127-calc-steps.ts`): which calculations the settings allow, and that the numbers of the steps are those the other panels show (the transfer function, the ranks, the gains of pole placement and of the observer) |
| `quiz.test.ts` | Self-check exercises: every kind with a name, a question, answers and steps, the same for the same number; the answers against the computing layers of the simulator, and the system to try giving the same answer; the check of an entry (any order, tolerance, empty or not a number) |
| `task.test.ts` | Design tasks: the same number gives the same task, every task is met by its reference design, and the grading finds what is missing |
| `block.test.ts` | The block diagram of the whole system (`120-block-diagram.ts`): the parts the settings use, each drawn only when used, the digital controller around the controller, and the inputs of the settings each part goes to |
| `held.test.ts` | The responses held to compare (Compare & reset): at most four, labelled, drawn for the kinds of series shown |
| `export.test.ts` | Export: the time response as CSV (with a servo, an observer and the model before linearization), the poles with ζ and ωn, the matrices for MATLAB and Python, the frequency response |
| `scenario-name.test.ts` | The name and task of a scenario: kept in a file and a link, and read as strings cut to their longest |
| `tex.test.ts` | The TeX of the formulas of the panels: numbers as the page writes them, matrices, polynomials and fractions |
| `layout.test.ts` | The layout of the panels (`115-layout.ts`): the first layout, a saved layout read back, moving a panel (to a row, to a new row, one step with the arrow keys), the widths in a row, the heights, the width of the settings and its folding, the panels under the settings panel (`121-layout-under.ts`) |
| `saved-formats.test.ts` | What LambdaPhi saved goes on reading as it did: scenarios of files and links (also the textbook's) and the layout kept by the browser, recorded in `saved-formats.json` with what they meant |
| `kinds.test.ts` | The tables to extend (a new kind is a new entry): every entry of each table is complete and used — the signals (their value and their generator agree), the choices of the settings (a scenario keeps each of them and nothing else), the kinds of design task and the languages of the program of the controller |
| `i18n.test.ts` | The dictionary: every text of the page has its translation in every language, and no entry is left unused |
| `language.test.ts` | Adding a language (`scripts/language.ts`): its entry written into `LANGUAGES`, the texts it lacks listed |
| `manual.test.ts` | The user manual: its generated blocks are up to date, every screenshot it shows exists, its links to sections reach a heading, and the page has its HTML in each language |
| `leftovers.test.ts` | Leftovers of removed features: style rules and stored layout items that nothing uses any more |
| `modules.test.ts` | The layers of the script: each file imports only files with a lower number, and the computing layers (below 400) never touch the page; each file holds one topic, said in its title, and is not too long; no function is too long; at most 14 imports and 16 exports a file; the settings changed only through `110` and `112`; the page imports no value from `030-matrix`, `055-poly` or `090-analysis`; no two files export the same name, types included; the hooks; `MODULES.md` up to date; `$(id)` is given only the ids of the HTML, typed by `src/ts/element-ids.d.ts`, which is up to date |
| `accuracy.test.ts` | Numerical accuracy (ACCURACY.md): the results stay within the bounds stated there, against exact solutions or independent references |
| `reference.test.ts` | The computing layer against python-control and slycot on seven systems (`tests/reference/`, `npm run reference`): eigenvalues, e^A, G(jω), LQR, zero-order hold, Ackermann's gain, step-response measures and margins |
| `performance.test.ts` | Time efficiency (PERFORMANCE.md): the computation of every case stays far below the time of a frame of the slowest devices measured there |
| `build.test.ts` | The page and the core: the version, the dictionary, and the computing layers as `LambdaPhiCore` |
| `pages.test.ts` | The GitHub Pages files (`scripts/pages.ts`): the page differs from `index.html` only by the manifest link and the theme colour, the manifest names the app and icons that exist with the right sizes; the release notes from the change log |
| `publish-edits.test.ts` | Publishing a new version as text replacements (`scripts/publish-edits.ts`) |
| `citation.test.ts` | `CITATION.cff` is up to date: the version and date of the newest entry of the change log |
| `license-headers.test.ts` | Every source file starts with its license and copyright |

### Browser tests

The page itself is tested in a browser with [Playwright](https://playwright.dev/) (`ui/` folder). This needs a
one-time installation:

```
npm ci
npx playwright install chromium    # can be skipped if Chrome is installed (/usr/bin/google-chrome)
npm run test:ui
```

`index.html` is built from `src/` before the tests start, and the tests load nothing from the network (the formulas
stay as HTML, or a stand-in of MathJax typesets them). The tests run in parallel; a test fails on any error of the page
(`ui/fixtures.ts`). Useful ways to run them:

```
npx playwright test ui/observer.spec.ts          # one file
npx playwright test -g "smartphone"              # tests whose name matches
npx playwright test --headed                     # watch the browser
```

| File | What it checks |
|---|---|
| `page.spec.ts` | The page: models, matrices and their errors, the input, the language, links and the textbook's channel |
| `toolbar.spec.ts` | The menu File (its items, in order), the link copied (or put in the address bar), the settings saved to a file and opened again, a file or a link that cannot be opened, and the reset; the address followed while the page runs; the language of a browser the page has no translation for |
| `cards.spec.ts` | The menu System setup: the plant shown at first, one section at a time, the keys of the menu, the section kept in a link, a part of the block diagram opening its section, and the saturation of the input |
| `settings.spec.ts` | The settings panel: the poles, weights and gains filled in when a control is chosen (also as z), what a wrong text leaves alone, the rows of several inputs and outputs, the realization, the numbers of the input and of the digital control, the program copied, and the poles dragged in the plot of the eigenvalues |
| `block.spec.ts` | The block diagram: drawn again from the parts the settings use, in the language of the page, and a part going to the input of its settings (a click, or Enter) |
| `feedback.spec.ts` | State feedback: placing the poles, writing K, the errors, dragging a pole, and the feedback in a link |
| `servo.spec.ts` | Servo systems: precompensation, the integrator, a step disturbance, a plant that differs from the model, the specifications checked, and the poles fitted when the control changes |
| `observer.spec.ts` | Observers: the full and reduced orders, the estimate, the poles of the whole loop, dragging a pole of the observer, measurement noise and the errors |
| `fixed-modes.spec.ts` | An eigenvalue no K moves (framed, kept by pole placement, not draggable); the error of the estimate and the separation of the poles |
| `lqr.spec.ts` | Optimal control: the weights filled in, the panel (P, the least cost, the return difference), the errors of the weights, the integrator with a weight of n + 1 rows, and the weights in a link |
| `digital.spec.ts` | Digital control: sampling turned on (the panel, the z-plane, the update equations), the poles moved between s and z with the way of the design, deadbeat control, and the errors |
| `mimo.spec.ts` | Several inputs and outputs: the four-tank system (its end time, the transfer function matrix), pole placement with two inputs (the smallest gain or by weights), and a servo following both levels |
| `bode.spec.ts` | The Bode plot: the plant, the closed loop and the loop with its margins; the tooltip in rad/s |
| `modes.spec.ts` | Modes: a row for each mode, x(0) put on an eigenvector, a Jordan block refused |
| `dominant.spec.ts` | Dominant poles: the formulas beside the response, and the poles placed from ζ and ωn or the specifications |
| `locus.spec.ts` | Pole locus: the parameters of the settings, the value pointed at, and a click that puts it in |
| `sweep.spec.ts` | Parameter sweep: a row and a curve for each value, the values written, a row clicked put in the settings |
| `specs.spec.ts` | Design specifications: set in their section, each ✓ or ✗ in their panel, the region drawn on the poles |
| `steps.spec.ts` | Calculation steps: chosen in the panel, pole placement offered once its poles are written, and its K |
| `coord-lyap.spec.ts` | Change of coordinates (the modal form, a T written, what does not change, Use these matrices) and the Lyapunov function (P, the verdict, V along the motion, the level curves; an unstable system) |
| `quiz.spec.ts` | Self-check exercises: chosen in the menu, checked, the answer and steps shown, Try it in the simulator, every kind answered right with its true values, the menu Exercises inside a small window, the panel of an exercise at the top of the views |
| `task.spec.ts` | Design tasks: starting a task sets the plant and the conditions, the panel grades every change, the reference design meets the task, a changed plant is found, and the task is kept in a link |
| `scenario.spec.ts` | The name and task of a scenario: written from the menu File, shown in the banner, hidden by ×, kept in a link |
| `export.spec.ts` | The results exported from the menu File (the time response, the poles, the matrices, the frequency response, a plot as PNG, the block diagram as PNG and SVG), the menus, Compare & reset |
| `zoom.spec.ts` | A plot zoomed by the wheel and the buttons, moved by a drag, shown whole by a double-click; the tooltip; a drag on the pole locus putting nothing in the settings |
| `tex.spec.ts` | The formulas of the panels: shown as HTML without MathJax, each with its TeX; typeset in place of the HTML when MathJax is there |
| `layout.spec.ts` | The layout of the panels: a panel dragged by ⠿ beside another or into a row of its own, moved with the arrow keys; the height of a drawing, the widths of panels side by side and the width of the settings changed (drag, keys, double-click back), Esc stopping a drag; the layout kept after a reload and reset |
| `screen.spec.ts` | A panel closed by its × and shown again, the presets of View settings, the menu bar (icons, short names), a smartphone (the bar at the bottom), the icon, a narrow window, the header and the change log |
| `windows.spec.ts` | Panels in separate windows: ⧉ opens a panel in a new window, kept up to date and zoomed as in the page; ↩ or closing the window brings it back; the windows open when the page is left are opened again from View settings |
| `manual.spec.ts` | The user manual: the button opens it in the language of the page, its links move inside it without changing the address (which holds the settings), and it closes |

### Coverage

```
npm run coverage            # unit tests and browser tests
npm run coverage -- --unit  # unit tests only (no browser needed)
```

This runs the tests while recording which parts of `src/ts/*.ts` are executed, and prints a table per file with the
share of code lines run by the unit tests, the browser tests and both together, and the functions run
(`scripts/coverage.ts`). The functions that never ran are listed in `coverage/uncovered.txt`, the lines that never ran
in `coverage/uncovered-lines.txt`. At version 1.35.1 the tests together run 99.6 % of the code lines (the unit tests
63.5 %, the browser tests 95.9 %) and 1933 of 1953 functions. (The coverage of a page is written before each reload or
navigation of a test, `ui/fixtures.ts`: it would be lost otherwise.)

### Pixel comparison

```
cp index.html /tmp/index.before.html          # before the change
npm run build && npm run pixcmp -- /tmp/index.before.html
```

renders the old and the new build with the same settings in 26 cases (every example model, the controls, observers,
servo systems, digital control, design tasks and exercises; `CASES` of `scripts/pixcmp.ts`) and compares every canvas
and the HTML of every panel exactly (`identical`, or each difference). A change that should alter nothing shown (a
refactoring, a change of the tests) is checked with it.

After adding or changing features, run `npm test` (and `npm run test:ui` for changes to the page) and make sure all
tests pass before publishing. On every push to GitHub, GitHub Actions (`.github/workflows/test.yml`) runs the same
tests (a pushed version tag also starts the release, `.github/workflows/release.yml`; see
[Versions and change log](#versions-and-change-log)); see the "Actions" tab of the repository for results.

## Development (source files and build)

To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md) for the setup and the rules for changes.

The page is edited in `src/` and built into the single file `index.html`, which is what is published and distributed.
Do not edit `index.html` directly.

| Path | What it is |
|---|---|
| `src/index.html` | The page template, with placeholders for the version, the copyright, the icons, the style sheet and the script, and the contents of the panels as `<template data-panel>` (the build makes their frames and headings, `scripts/panels.ts`) |
| `src/css/NNN-*.css` | The style sheet, one file for each part of the page (page layout, menus, panels, settings, handles, views, the band of the settings panel, the sizes of the panels, analysis and design, exercises, the manual, and last the `@media` rules for screen widths), joined by the build in the order of their numbers; at most 200 lines each |
| `src/i18n.json` | The dictionary (keys are the English strings) |
| `src/ts/010–399` | The computing layers (no page): change log, languages, translation, matrices (solve, `expm`, `eig`), parser, the format of numbers, models, polynomials and realizations, the signals of the input and disturbance, the kinds of the settings and their names, settings, response, scenarios, analysis (transfer functions, step measures, ranks, controllability and observability), state feedback, servo systems, observers, LQR, digital control, the run of the settings and its results, design tasks and their grading, specifications, dominant poles, frequency response, export, sweep, modes, pole locus, the block diagram, self-check exercises and their steps, the calculation steps (`127-calc-steps.ts`), changes of coordinates, Lyapunov's method, and every change of the settings (the page changes them only through `110-settings-changes.ts` and `112-settings-actions.ts`) |
| `src/ts/400–990` | The page: elements, hooks, menus, plots, the views of the panels, zoom, the settings panel, motion scenes, `update()`, dragging the poles, saving and export, links and files, language, the textbook's channel, the manual, the handles, the phone bar, the layout, separate windows, start-up |
| `src/icon.svg` | The icon (Λ and Φ on deep teal); the build puts it into the header and uses it as the favicon |
| `src/icon-180.png` | The home-screen icon (apple-touch-icon, 180×180, without rounded corners), made from `src/icon.svg` by `npm run icon` (`scripts/icon-png.ts`) |
| `src/icon-192.png`, `src/icon-512.png`, `src/icon-maskable-512.png` | Icons of the web app manifest (with rounded corners; the maskable one full-bleed with the drawing at 80 % for Android), also made by `npm run icon` |
| `src/manifest.webmanifest`, `scripts/pages.ts` | The web app manifest of the GitHub Pages site, and the site written by `npm run pages` to `site/` (the page with a link to the manifest, the manifest and its icons) |
| `docs/manual/` | The user manual (`manual.<lang>.md`, one per language) and its screenshots `img/` |
| `scripts/build.ts`, `scripts/panels.ts` | Builds `index.html` (`npm run build`), with the manual as HTML and the panels made from `PANELS` and their templates |
| `scripts/manual*.ts` | Fills the generated blocks of the manual (version, table of contents) and takes its screenshots (`npm run manual`, `-- --shots`), and turns it into HTML |
| `scripts/language.ts`, `scripts/ui-texts.ts` | The languages: what each lacks, adding one and its translations (`npm run language`) |
| `scripts/build-core.ts`, `scripts/core-api.ts` | Builds the core, the computing layers for other pages and programs (`npm run core`; not committed, attached to every release): `core/lambdaphi-core.js` (sets `LambdaPhiCore`), `.mjs` (an ES module, also for Node), and their types `.d.mts` / `.d.ts`. `scripts/core-api.ts` lists its public API, the names kept from one version to the next. The textbook *Hands-On Modern Control* uses it for its numbers and its Web edition ([REUSE.md](REUSE.md)) |
| `scripts/app.ts`, `scripts/shared.ts`, `REUSE.md` | The scripts shared with SigmaOmega (`SHARED`, the same file in both apps) take what is particular to LambdaPhi from `scripts/app.ts`; `node scripts/shared.ts` lists those that differ from `../sigmaomega`, `--copy` copies them there |
| `MODULES.md`, `scripts/modules.ts` | The layers of `src/ts` and each file: what it holds, imports and exports, and who uses it (`npm run docs`; do not edit) |
| `CITATION.cff`, `scripts/gen-docs.ts` | How to cite LambdaPhi, written by `npm run docs` from the change log; `node scripts/gen-docs.ts --notes` writes the notes of a release |
| `scripts/coverage.ts` | Test coverage of `src/ts` by the unit and browser tests (`npm run coverage`, `-- --unit`; written to `coverage/`) |
| `scripts/publish-edits.ts` | The edits that turn the published page into the new one, for publishing from an account that may edit the artifact but does not own it (`npm run edits -- <live version>`) |
| `scripts/pixcmp.ts` | Renders an old and a new build in the same cases and compares every canvas and panel exactly (`npm run pixcmp -- <old index.html>`) |
| `src/ts/element-ids.d.ts`, `scripts/gen-element-ids.ts` | The type of the element of every id of the HTML, for `$(id)`: written by the build (do not edit) |
| `scripts/browser.ts` | The browser of the development scripts (screenshots, icons, timing): `CHROME_PATH`, or `/usr/bin/google-chrome` when it exists, or Playwright's own Chromium; pages worked on several at a time (`JOBS`) |
| `SPEC.md`, `SPEC.ja.md` | The specification: screen, settings, views, exercises, files, computation methods, non-functional requirements, development |
| `ACCURACY.md`, `ACCURACY.ja.md`, `scripts/accuracy*.ts` | The numerical accuracy against exact solutions (`npm run accuracy` prints the tables) |
| `PERFORMANCE.md`, `PERFORMANCE.ja.md`, `scripts/performance.ts` | The time efficiency measured in Chrome, at normal speed and 4× slower (`npm run performance`) |
| `PLAN.md` | The plan of the app (in Japanese): functions by chapter, numerical methods, the order of the versions and the progress |
| `CLAUDE.md`, `.claude/` | For the maintainer only: the procedure for the AI coding assistant he works with (Claude Code; the skill is in Japanese). Not needed to use or contribute |
| `tests/`, `ui/` | Unit tests and browser tests (see [Automated tests](#automated-tests)) |
| `CONTRIBUTING.md`, `CONTRIBUTING.ja.md` | How to set up, build, test and contribute, and the rules for changes |
| `.github/` | GitHub Actions (`workflows/test.yml` on every push, `workflows/release.yml` for a version tag) and Dependabot (`dependabot.yml`) |
| `LICENSE`, `NOTICE` | The Apache License 2.0, and the copyright and attribution notice to be passed on with copies |

```
npm run build       # build index.html from src/
npm run check       # check that index.html is up to date
npm run typecheck   # type-check src/ts, the scripts and the tests with TypeScript
npm run format      # format the TypeScript files with Prettier (npm run format:check only checks)
npm test            # build, type-check, then run the unit tests
npm run docs        # MODULES.md and CITATION.cff
npm run core        # core/lambdaphi-core.{js,mjs,d.mts,d.ts}, the computing layers for other pages and programs
npm run accuracy    # compare the results with exact solutions and print the tables of ACCURACY.md
npm run performance # measure the times in Chrome and print the tables of PERFORMANCE.md (about 3 minutes)
npm run edits -- 1.34.0   # text replacements from the published version 1.34.0 to index.html
npm run icon        # make the PNG icons from src/icon.svg again (then npm run build)
npm run pages       # write the GitHub Pages site to site/
npm run manual      # fill the generated blocks of docs/manual/manual.<lang>.md (-- --shots: screenshots first)
npm run language    # what each language still lacks (-- add <code> <tag> <name>: add a language)
```

The build (`scripts/build.ts`) bundles the modules of `src/ts` with [esbuild](https://esbuild.github.io/) into one
script of the page, in the order of their file names: the types are removed and the code stays readable (not
minified). GitHub Actions checks that the committed `index.html` matches the build of `src/` and that the type check
passes.

### Structure of the script

```
user input ──▶ 110/112 (change S) ──▶ hook settingsChanged ──▶ update() (440)
                                                              │  run the settings (100): response, analysis, design
                                                              ▼
                                                  drawViews(r, run, S) (411) ──▶ each panel shown: draw(r, run, st)
layout (115, 490: rows, widths, heights, folding) ──▶ hook viewsChanged ──▶ drawViews
```

The files are in layers, each using only the ones below it (`tests/modules.test.ts` checks this; [MODULES.md](MODULES.md)
shows the imports between the layers as a graph and what each file holds):

| Files | Layer | What it holds |
| --- | --- | --- |
| 010–049 | Basics | change log, languages, translation (`T()`), matrices (`solve`, `expm`, `eig`), parser, the format of numbers |
| 050–069 | Model | the example models (`MODELS`), the tables of the design specifications, the exercises and the panels (`PANELS`), signals, the kinds of the settings and their names, the settings `S` and the system of the settings |
| 070–399 | Computing | response, scenarios, analysis, LQR, state feedback, servo systems, observers, digital control, the run of the settings and its results, controller code, design tasks and grading, specifications, the changes of the settings (`110`, `112`), dominant poles, pole locus, layout, modes, sweep, export, frequency response, the block diagram, self-check exercises, the calculation steps, changes of coordinates, Lyapunov's method. No access to the page |
| 400–419 | Page basics | elements and translation of the page, hooks (`401-hooks.ts`), menus, plots, the table of the views of the panels (`411-panel-views.ts`), zoom and tooltips |
| 420–989 | Page | the settings panel, the views of each panel (one panel a file, registered with `addView`), `update()`, dragging the poles, the scenario banner, saving and export, links and files, language, the textbook's channel, the manual, the handles, the phone bar, the layout and the menus of the panels, separate windows |
| 990 | Start-up | builds the page |

- **One way to change the settings.** The settings `S` (`060-state.ts`) are changed only by the functions of
  `110-settings-changes.ts` (one value, through the tables `CHOICE_SETTINGS`, `NUMBER_SETTINGS`, `FLAG_SETTINGS`,
  `INDEX_SETTINGS`, `setText`; what a change fills in, such as poles, gains and weights, is done there) and
  `112-settings-actions.ts` (several values together: a model, matrices, a task, an exercise, the panels, a reset).
  The files of the page assign no setting.
- **The computing layers do not touch the page.** They take the settings and return results, so the unit tests and
  the textbook (`LambdaPhiCore`) use them directly. `update()` (`440-update.ts`) runs the settings once and draws the
  panels shown with the results.
- **A panel shows; the computing layer computes.** What a panel shows is worked out below 400 (the facts of a system
  in `094-system-facts.ts`, of a design in its own file: `095`, `098`, `099`, `116`, `128`, `129`), and the page imports
  no value from the matrices, polynomials or analysis (`030`, `055`, `090`; types are fine; `tests/modules.test.ts`).
  A new number on a panel is a function of the computing layer with a unit test, called by the view.
- **A panel is a file.** Each panel registers its view with `addView(panel, { draw(r, run, st), init(ctx) })`
  (`411-panel-views.ts`); it gets the results, the run and the settings as arguments rather than importing `S`, and
  sets up its controls in `init`, whose context gives the settings, `change` and `apply`. `drawViews` and
  `initViews` draw and set up every panel without knowing their names.
- **Hooks instead of calls upwards.** A file that knows a moment emits a hook of `401-hooks.ts` (`settingsChanged`,
  `viewsChanged`, `exerciseChosen`), and the files that act on it add to it with `on`. A file never sets a function of
  another file.
- **Limits of a file.** At most 600 lines a file (the change log excepted) and 80 a function, at most 14 files
  imported and 16 names exported (the shared toolkit `030` excepted), every export used outside its file, an element
  of the page used by one file or by the one that shows it and the one that handles it (`tests/modules.test.ts`).

### Extending

Most of LambdaPhi is made from tables: a new kind of thing is one entry of its table, and the rest of the page (menus,
settings, saved scenarios, checks) follows. After any of these: add the translations of its names (`src/i18n.json`;
`npm run language` lists what is missing), describe it in every manual (`docs/manual/manual.<lang>.md`), update
`SPEC.md` / `SPEC.ja.md`, and run `npm test` and `npm run test:ui`. The type checker and the tests name what is
missing: the entries of the other tables (type errors), a translation (`tests/i18n.test.ts`), its name in a manual
(`tests/manual.test.ts`), an incomplete definition (`tests/kinds.test.ts`, `tests/state.test.ts`).

- **Example system (model)**: an entry of `MODELS` (`src/ts/050-models.ts`): its name, parameters (symbol, name,
  unit, default, whether positive), the symbols of its states, inputs and outputs, what each state is with its unit
  (`stateInfo`), its matrices from the parameters, and optionally its equations before linearization (`nonlinear`,
  drawn dotted beside the linear response), end time and operating point. Then its scene in `SCENES`
  (`425-motion.ts`, the panel Animation; the type checker asks for it).
- **Panel**: an entry of `PANELS` (`057-panels.ts`): its heading, the name of its item when it differs (`item`), its
  menu (`analysis: true` for Analysis and design, else Plots to show; `exercise: true` for none), its place in the
  menu Plots to show (`plot`), its smallest width, whether it is shown at first (`first`) and beside which panel it
  starts (`beside`). Its contents go in `src/index.html` as `<template data-panel="ID">…</template>` (optionally
  starting with `<!--head-->…<!--/head-->` for controls beside the heading); the build makes the panel, its heading
  and its place (`scripts/panels.ts`). Register how it is drawn with `addView('ID', { draw: (r, run, st) => … })` in
  a file of its own (shared HTML helpers in `413-view-html.ts`). Its item in the menu, ×, ⇤, ⧉ and its place in the
  layout follow.
- **A moment another file acts at**: a hook in `Hooks` (`401-hooks.ts`), run with `emit` by the file that knows the
  moment and added to with `on` by the files that act (`tests/modules.test.ts` checks both; `MODULES.md` lists
  them).
- **Section of the settings**: an entry of `CARD_NAMES` (`059-kinds.ts`) and its markup
  `<div class="scard" data-card="KEY" hidden>` in `src/index.html`; it is listed in the menu System setup
  (`424-settings-cards.ts`; a section opened from the menu File, as `scenario` and `compare`, is left out there).
- **Setting**: its field in `Settings` and its default in `defaultSettings` (`060-state.ts`), and its entry in
  `SETTING_FIELDS` (`063-settings-read.ts`): its path (`'tEnd'`, `'dist.amp'`) and its kind with the values it takes
  (`text`, `number(ok)`, `whole(ok)`, `flag`, or `choice(names)`). Reading it from a file or a link
  (`applySettings`) follows; `tests/settings-read.test.ts` checks that every setting has its entry and that its
  default is a value it takes. If the page changes it from an input, an entry `number('path')`, `choice('path')` or
  `flag('path')` in `110-settings-changes.ts` takes its limits or names from there (with a function of its own when
  the change fills in something else, as the control its poles). The keys of the saved scenarios are recorded in
  `tests/saved-formats.json`: a new key is added there; a key changed or removed needs a step that reads the old data
  as it was meant (never change the saved entries).
- **Kind of controller, gain, observer or digital design**: an entry of `CONTROL_NAMES`, `GAIN_BY_NAMES`,
  `PLACE_BY_NAMES`, `OBSERVER_NAMES`, `DESIGN_NAMES` or `REALIZATION_NAMES` (`059-kinds.ts`), and the change of the
  setting in `CHOICE_SETTINGS` (`110`). A kind of control is described by what it does (`traitsOf`: feedback, servo,
  precompensation, integrator), so a new kind with the traits of an existing one needs nothing else.
- **Kind of input or disturbance**: an entry of `INPUT_NAMES` or `DIST_NAMES` and its signal in `SIGNALS`
  (`058-signals.ts`): its value and its generator (`tests/kinds.test.ts` checks that they agree).
- **Design specification**: an entry of `SPEC_KINDS` (`054-spec-kinds.ts`: its group, label, name, ≤ or ≥, id and
  setting) and its measure in `109-specs.ts`; its setting, input, check and saved scenarios follow.
- **Self-check exercise**: an entry of `QUIZ_NAMES` (`056-quiz-kinds.ts`; `QUIZ_KINDS` follows) and of `QUIZZES` (`125-quiz.ts`: its seed,
  the maker of its problem `make`, its question `ask`, its answers, how the simulator shows it `use` and the panel
  that shows the answer `panel`), its steps in `quizSteps` (`126-quiz-steps.ts`) and its place under a topic in
  `EXER_TOPICS` (`061-topics.ts`, the menu Exercises; `tests/kinds.test.ts` checks every kind is there once). Hand
  formulas that check it go in `124-quiz-formulas.ts`.
- **Design task**: a file with its `TaskKindDef` (as `104-task-motor.ts`: its name, goal, seed, specifications and
  the maker of a task), an entry of `TASK_KINDS` (`059-kinds.ts`) and of `TASKS` (`107-task.ts`), and its place in
  `EXER_TOPICS`; its grading uses `108-task-grade.ts`.
- **Export**: an entry of `EXPORTS` (`448-export.ts`): its label in File › Export results and the file it makes
  (name, text or image, type); a text made from the results goes in `118-export.ts` (tested without the page).
- **Language of the controller program**: an entry of `CODE_LANGS` (`101-controller-code.ts`).
- **Language**: `npm run language -- add <code> <tag> <name> [font]` adds it to `LANGUAGES` (`015-languages.ts`);
  `npm run language -- missing <code> lacks.json` writes the texts to translate, and
  `npm run language -- fill <code> lacks.json` puts the translations into the dictionary. `npm run language` shows
  what each language lacks; a language without its manual shows the English one. The textbook takes its languages
  from `LANGUAGES` too (its screenshots and links in the app's language).

### Code style

- The TypeScript files are formatted with [Prettier](https://prettier.io/) (`.prettierrc.json`: 120 columns, single
  quotes; the Babel parser `babel-ts`). Run `npm run format` before committing; GitHub Actions checks it with
  `npm run format:check`.
- Every source file starts with `SPDX-License-Identifier: Apache-2.0` and `Copyright 2026 Masanobu Koga`, and a file
  of `src/ts` then with its title (`/* ===== title ===== */`). One topic a file.
- Long tasks are split into named parts, each with a comment saying what it does. A wrong input is an `InputError`
  made by `asError` (`040`), shown beside the field it comes from.
- UI strings are written in English with `T('…')` (`data-i18n` in the HTML); a string kept in a table to be
  translated later has the comment `// T: …` on the line before the table (`tests/i18n.test.ts` collects it there).

### TypeScript

- The script is TypeScript, type-checked with `npm run typecheck` (also part of `npm test`), with every strict check
  on (`"strict": true`, `noUnusedLocals`, `noUnusedParameters`).
- Only TypeScript that can simply be erased is allowed (`erasableSyntaxOnly`): types, interfaces, `as`, optional
  parameters; no `enum`, `namespace` or parameter properties.
- Each file is an ES module that imports what it uses from files with lower numbers (`import { … } from
  './NNN-name.ts'`, `import type` for types only), so the dependencies of a file can be read at its top and there
  are no cycles.
- The build scripts, the unit tests and the browser tests are TypeScript too, run directly by Node.js (its type
  stripping) and Playwright, and checked with `tsconfig.node.json`.

## Translation

- UI strings are written in English and translated into Japanese, Chinese, Korean, Thai, French, German, Spanish,
  Portuguese and Russian through the dictionary in `src/i18n.json` (keys are the English strings).
- On first visit the display language follows the browser language (English if it is not supported). The selected
  language is saved in the browser.
- When you add or change a string, add its translations to the dictionary under the same English key
  (`npm run language` lists what each language lacks; `npm test` reports a missing translation).
- The user manual is written in each language (`docs/manual/manual.<lang>.md`), with the names of the screen of that
  language and screenshots of the page in it.

## Versions and change log

- The version number is the first entry of the `CHANGELOG` array in `src/ts/010-changelog.ts` and is shown at the top
  right of the page, which opens the change log (`npm run build` also writes it into `<meta name="version">`).
- Add a new version at the top of the `CHANGELOG` array, with English items in `en` and Japanese items in `ja` (the
  same number of items, in the same order).
- `npm run docs` writes [CITATION.cff](CITATION.cff) (version and date of the newest entry) and `MODULES.md`. Do not
  edit them directly.
- The README exists in English (this file) and Japanese ([README.ja.md](README.ja.md)). Update both when the content
  changes.
- **Releases.** The maintainer makes a release by hand by pushing a tag of the newest version:
  `git tag v1.34.0 && git push origin v1.34.0`. The workflow `.github/workflows/release.yml` then checks that the tag
  is the newest version of the change log, runs the unit tests, and publishes a GitHub release with `index.html`,
  the core `lambdaphi-core.js`, `.mjs`, `.d.mts` and `.d.ts` (`npm run core`) and the site as a zip file, its notes taken from the change log in English and
  Japanese (`node scripts/gen-docs.ts --notes`). When GitHub Pages is set to deploy from GitHub Actions (Settings ›
  Pages › Source: GitHub Actions), it then starts itself again on `main` for that tag and deploys the site of the tag
  (`npm run pages`) to <https://m-koga.github.io/lambdaphi/> (the `github-pages` environment lets only `main` deploy,
  not tags). Running the workflow by hand (Actions › Release › Run workflow) deploys the current `main`, or the
  version tag given as *tag*, to Pages without a release.
- **DOI.** Linking the repository to [Zenodo](https://zenodo.org/) (sign in with GitHub, then switch the repository
  on) gives each release a DOI; Zenodo reads `CITATION.cff`.

## Third-party software

`index.html` contains no code written by others. When the page is opened, the browser loads the following from the
internet. As with any web page, these services (and the server of the page) learn the visitor's IP address and
browser; the simulator itself sends no settings or results anywhere, and a link made with *Copy link* keeps the
settings after `#`, which browsers do not send to the server.

| Software | License | How it is used |
| --- | --- | --- |
| [MathJax](https://www.mathjax.org/) 3 | Apache-2.0 | Typesets the formulas; loaded from the jsDelivr CDN |
| [Noto Sans JP, SC, KR and Thai](https://fonts.google.com/noto) | SIL Open Font License 1.1 | Fonts of the interface; loaded from Google Fonts |
| [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | SIL Open Font License 1.1 | Font of the numbers; loaded from Google Fonts |

Used only for development (not part of the page):

| Software | License | Used for |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) 22.18 or later | MIT | Build and unit tests (its built-in type stripping runs the scripts and tests) |
| [TypeScript](https://www.typescriptlang.org/) | Apache-2.0 | Type checking |
| [esbuild](https://esbuild.github.io/) | MIT | Bundles the modules of `src/ts` into the script of the page |
| [Playwright](https://playwright.dev/) | Apache-2.0 | Browser tests, screenshots of the manual, PNG icons, time measurements |
| [Prettier](https://prettier.io/) | MIT | Formatting |
| [@types/node](https://www.npmjs.com/package/@types/node) | MIT | Types of Node.js |
| [Pillow](https://python-pillow.org/) (Python) | MIT-CMU | Shrinks the PNG icons |

The versions are those in `package.json` / `package-lock.json`.

## Author and copyright

Masanobu Koga (Kyushu Institute of Technology)

Copyright © 2026 Masanobu Koga. The notice is made by the build from `author` in `package.json` and the years of the
change log, and is shown at the top of the page source.

## License

Licensed under the [Apache License, Version 2.0](LICENSE) (`Apache-2.0`); see also [NOTICE](NOTICE). Every source file starts with the lines
`SPDX-License-Identifier: Apache-2.0` and `Copyright 2026 Masanobu Koga` (in the comment syntax of the file); a new
file needs them too (`tests/license-headers.test.ts` checks it). You may use, copy, modify and distribute the
software, also in modified form, if you keep the copyright notice and the license, state the changes you made, and pass on the NOTICE file. The
software is provided "as is", without warranties of any kind: check results that matter against other means.

## Developed with AI assistance

LambdaPhi was developed with the assistance of [Claude](https://www.anthropic.com/claude), an AI model by Anthropic.
The author decided the features, the control-engineering content and the design, and reviewed the results; most of
the code, tests and documentation were written by Claude under his direction (the commits are marked
`Co-Authored-By: Claude`). The computations are checked by automated tests against analytical solutions and hand
results, and the numerical accuracy against exact solutions and independent references (ACCURACY.md).
