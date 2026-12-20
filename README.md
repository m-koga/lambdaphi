<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# LambdaPhi — Modern Control Simulator

[日本語](README.ja.md)

LambdaPhi (λΦ: the eigenvalues λ and the transition matrix Φ) is a simulator of state equations that runs in the
browser, for a course of modern control and its textbook "Hands-On Modern Control". It is the sister app of
[SigmaOmega](https://github.com/m-koga/sigmaomega) (classical control).

## What it does

- **System**: an example system with its physical parameters (DC motor, mass-spring-damper, cart inverted pendulum
  linearized about the upright position, four-tank system with two pumps linearized about its operating point), or the matrices A, B, C, D written as `[0 1; -2 -3]` (with expressions
  and `pi`). "Edit as matrices" copies the matrices of an example to edit them.
- **Formulas** of the panels (matrices, polynomials, transfer functions) typeset in TeX by MathJax, as in SigmaOmega
  (shown as HTML without the network).
- **Time response** of the states, outputs and inputs, from an initial state x(0), to no input, a step, an impulse or
  a sine applied to one input. The solution at the sample times is exact (the matrix exponential of the system joined
  with the generator of the input).
- **Before linearization**: the response of the cart inverted pendulum's own equations of motion (Runge–Kutta),
  dotted beside that of the linearized model.
- **Animation**: the pendulum, the mass-spring-damper and the DC motor drawn at a time of the response (slider, Play).
- **Phase plane**: the trajectory of two states; for two states, the arrows of dx/dt and the eigenvector directions.
- **Transfer function**: only the transfer function from an input to an output (and the transfer function matrix of
  several inputs and outputs). A system can also be
  entered as a transfer function N(s)/D(s), realized in a canonical form.
- **Controllability and observability**: the ranks of the two matrices, the test of each eigenvalue, and the
  controllable and observable canonical forms ("Use these matrices").
- **Poles and zeros**: in one complex plane, the eigenvalues of A (×) and the zeros (○) of the transfer function
  chosen; a table of the eigenvalues with the stability they mean, and one of the zeros.
- **State feedback** u = −Kx + v: K placed from the poles of the closed loop (Ackermann's formula, one input) or
  entered; the closed loop in every view (also with the model before linearization), the poles draggable in the
  plot, and K, det(sI − A + BK) and the largest |u| in a panel.
- **Servo systems**: precompensation u = −Kx + Nr, or an integrator u = −Kx + kI∫(r − y)dt designed for the
  augmented system; a step, ramp or sine reference; a step or sine **disturbance** on the input of the plant; a
  **plant** whose parameters differ from the model; specifications (overshoot, settling time, largest |u|) checked.
- **Optimal control (LQR)**: K from the weights Q and R (the rows of their diagonals or matrices; several inputs
  too), with the solution P of the Riccati equation, the least cost x(0)ᵀP x(0) and, for one input, the smallest
  return difference |1 + K(jωI − A)⁻¹B|; also for the integrator, with a weight on the integral of the error.
- **Several inputs and outputs**: the transfer function matrix with its DC gains G(0) and relative gain array;
  pole placement for several inputs (the smallest gain found, or the inputs joined by weights g as in the
  textbook); servo systems following several outputs (precompensation by the inverse of the DC gains, or an
  integrator for each output), designed by pole placement, a gain written or LQR.
- **Digital control**: the plant sampled with a zero-order hold (A_d, B_d, the eigenvalues e^{λT} in the z-plane
  with the unit circle, the pulse transfer function); the controller at the sampling times, designed in continuous
  time and sampled, or for the discrete-time model (poles as z, deadbeat, discrete LQR, a full-order observer);
  a delay of one sample and the resolution of the A/D conversion; the poles of the sampled loop; the response of the
  continuous-time control beside it; the update equations of the controller as a C or Python program.
- **Observers** of full and reduced order (the estimate drawn with the state, the poles draggable), control with
  the estimate (the poles of the whole loop, the controller as a transfer function), and measurement noise.
- **Design tasks** with grading: an integral servo of a DC motor, a state feedback with an observer, the cart
  inverted pendulum (also checked on the model before linearization) and digital control. Each number gives a plant
  and conditions of its own; the panel of the task grades the requirements and specifications (✓/✗) at every
  change, and "Reference design" puts a design that meets the task. The task is chosen in the menu **Exercises**,
  which sets its plant and conditions; its panel holds the number and the buttons.
- **Self-check exercises** (menu Exercises): linearization about an equilibrium, the matrix exponential and the zero-input response, eigenvalues and stability, the transfer function of a state equation, the specifications of a second-order system, controllability and observability, pole placement by state feedback, the gains of an integral servo system, the gain of an observer, the poles of the loop with an observer, the LQR of a first-order system, discretization with a zero-order hold, the stability of a discrete-time system, deadbeat control, the relative gain array. Each number gives a problem to solve by hand; the answers are checked, the steps of the solution shown one at a time with its numbers, and "Try it in the simulator" puts the system of the problem in the settings.
- **Design specifications**: the overshoot, rise time, settling time, error at the end, largest |u|, the damping ratio ζ of the poles and their real parts (≤ −σ), written in the section Design specifications of System setup and checked ✓ or ✗ in the panel Design specifications (Analysis and design); the region of the poles allowed is drawn on the eigenvalues, the limits of the overshoot and the settling time on the time response of a servo.
- **Modes (eigenmodes)**: the free motion from x(0) (of A, of A − BK, or of the loop with the integrator) as a sum of modes cᵢ e^{λᵢt} vᵢ: a table of the eigenvalues, eigenvectors and coefficients c = V⁻¹ x(0), the motion of a state or an output in each mode drawn with their sum, a button that puts an eigenvector in x(0); a Jordan block is recognized.
- **Pole locus as a parameter changes**: the poles of the closed loop as one parameter goes from 1/100 to 100 times its value (the counterpart of SigmaOmega's parameter root locus): the gain K × k with the design kept, the weight R × ρ of LQR designed again for each ρ, or a parameter of the example model with the controller kept (robustness). Point at the locus to read the value and its poles; click to put it in the settings.
- **Screen**: the icon (Λ and Φ on deep teal, `src/icon.svg`; `npm run icon` makes the PNG icons); the panels at the right of the settings as long as the window allows (the settings narrow first); a × on each panel closes it; the presets 1 column, 2 columns and Side by side (View settings); a bar at the bottom of a smartphone to show the settings or the views; icons on the menu bar, with short names on a narrow screen.
- **Frequency response (Bode plot)**: the gain and phase of the plant, the closed loop or the loop broken at the input (state feedback, integral servo, observer), with the gain and phase margins of the loop.
- **Name and task of a scenario** (menu File): a name and a problem written with the settings, kept in files and links, and shown in a banner at the top of the page when the scenario is opened.
- **Zoom and tooltips of the plots**: the wheel zooms (Shift: horizontally, Alt: vertically), a drag moves, a double-click shows the whole plot, buttons ＋ − Fit PNG on the plot under the pointer, and the values and the name of the curve near the pointer in a tooltip.
- **Export of the results** (menu File): the time response and the eigenvalues and poles as CSV, the matrices of the settings and of the design as a script of MATLAB/Octave or Python (NumPy), and any plot as a PNG image (a button on the plot under the pointer).
- **Parameter sweep**: up to 8 values of one parameter (the gain K × k, the weight R × ρ of LQR, or a parameter of the example model), the settings run for each: the responses drawn together and a table of the poles, stability, overshoot, settling time, largest |u| and design specifications; a row clicked puts its value in the settings.
- **Change of coordinates x = Tz** (menu Analysis and design): the modal form, the controllable or observable canonical form or a T written; the matrices in z, the eigenvalues, transfer function and ranks that do not change, and the states z(t) = T⁻¹x(t) of the response (`128-coordinates.ts`).
- **Lyapunov function V(x) = xᵀPx** (menu Analysis and design): P from FᵀP + PF = −Q for A or the closed loop, its eigenvalues and the verdict, V along the free motion and, for two states, its level curves (`129-lyapunov.ts`).
- **Modes no gain moves**: the plot of Poles and zeros frames an eigenvalue that is not controllable (dashed square) or not observable (dashed diamond); pole placement and the observer keep them when they are written among the poles and place the rest (Kalman's decomposition, `091-kalman.ts`), and such a pole cannot be dragged. The panel Observer draws the error of the estimate e = x − x̂ against time and checks the separation of the poles of the whole loop.
- **Calculation steps (by hand)** (menu Analysis and design): how a result of the other panels is found by hand, step by step, with the numbers of the system of the settings: the characteristic polynomial and eigenvalues, the transfer function C(sI − A)⁻¹B + D through the adjugate (roots that cancel named), the controllability and observability matrices block by block with their ranks, and the gains of pole placement and of a full-order observer by Ackermann's formula with the check of the closed-loop polynomial. For checking a calculation done by hand.
- **Dominant poles (second-order approximation)**: the overshoot, peak time, settling time and rise time that the formulas of the second-order system predict from the ζ and ωn of the dominant poles of the closed loop, beside those of the response; whether the approximation holds (how far the other poles are); the approximation drawn with the response. The poles to place from ζ and ωn (or from the design specifications), placed by state feedback with one button.
- **User manual** in all ten languages ([docs/manual](docs/manual/manual.en.md)), also opened by "Help" in the
  page.
- **System setup**: a menu as in SigmaOmega shows one section of the settings at a time (plant, controller, reference (input), disturbance, measurement noise, actuator saturation).
- **Actuator saturation**: each input the controller computes is limited to ±u_max, in every simulation (no anti-windup).
- **Block diagram**: the whole system (plant, controller with state feedback and observer, reference, disturbance, noise, zero-order hold), drawn with the parts the settings use; a click on a part shows its settings.
- **Plots to show**: a menu as in SigmaOmega chooses the panels shown (at first the time response, the block diagram and the state equation; kept in links and files). The panels of stability (the poles), controllability and observability, state feedback, the observer and digital control are chosen in the menu **Analysis and design**.
- **Compare & reset** (as in SigmaOmega): hold up to four time responses with labels, drawn in grey under the
  current one.
- **Export**: the time response, the poles and the frequency response as CSV, the block diagram as PNG or SVG, the
  matrices for MATLAB/Octave or Python.
- **Menu bar**: in the order of SigmaOmega, with the icons of the menus whenever they all fit on one line.
- **Layout**: as in SigmaOmega, the panels are moved by ⠿ (up to four side by side in a row), the bottom edge of a panel sets the height of its drawing, the border between two panels their widths, and the right edge of the settings their width (the block diagram at the top of the first layout; each panel has a smallest width of its own, and every panel a height set by its bottom edge); ≪ above the settings folds them into a narrow button, and ⇔ widens them to half the window; ⇤ in the title of a panel (or a drag onto the settings) places it under the settings, at their width, and ⇥ returns it; the panel of an exercise chosen is shown at the top of the views; ⧉ opens a panel, a section of the settings or the user manual in a separate window of the browser, kept up to date (↩ brings it back); the layout is kept in the browser, and "Reset the layout" in the menu **View settings** brings back the first one.
- **Links and files**: in the menu File (as in SigmaOmega), "Copy link" puts the settings in the address
  (`#lang=…&s=…`); "Save to file" and "Open file" use a JSON file; "Reset to defaults".
- **Languages**: Japanese, English, Chinese (Simplified), Korean, Thai, French, German, Spanish, Portuguese and Russian, the ten languages of SigmaOmega (the user manual in each of them).

## Files

| Path | What it is |
|---|---|
| `src/index.html`, `src/css/`, `src/i18n.json` | The page template, its style sheet and the Japanese texts |
| `src/ts/010–110` | The computing layers (no page): change log, languages, translation, matrices (solve, `expm`, `eig`), parser, the format of numbers, models, polynomials and realizations, the signals of the input and disturbance, the kinds of the settings and their names, settings, response, scenarios, analysis (transfer functions, step measures, ranks, controllability and observability), state feedback (poles as text, pole placement, the closed loop), servo systems (precompensation, the augmented system, disturbances, the joined simulation, measures), observers (full and reduced order, placement for several outputs, the loop with the estimate, noise), LQR, digital control, the run of the settings and its results, design tasks and their grading, the calculation steps shown by hand (`127-calc-steps.ts`), and every change of the settings (the page changes them only through `110-settings-changes.ts` and `112-settings-actions.ts`) |
| `src/ts/400–990` | The page: elements, plots, settings panel (its lists built from the tables of choices), motion scenes, views (of the control, of the digital control, of the analysis), animation, `update()`, dragging the poles, links and files, language, the textbook's channel, start-up |
| `scripts/build.ts`, `scripts/panels.ts` | Builds `index.html` (`npm run build`), with the manual as HTML and the panels made from `PANELS` and their templates |
| `scripts/language.ts`, `scripts/ui-texts.ts` | The languages: what each lacks, adding one and its translations (`npm run language`) |
| `docs/manual/` | The user manual (`manual.<lang>.md`, one per language) and its screenshots `img/` |
| `scripts/manual*.ts` | Fills the generated blocks of the manual (version, table of contents) and takes its screenshots (`npm run manual`, `-- --shots`), and turns it into HTML |
| `MODULES.md`, `scripts/modules.ts` | The layers of `src/ts` and each file: what it holds, imports and exports, and who uses it (`npm run docs`; the rules are checked by `tests/modules.test.ts`) |
| `scripts/build-core.ts` | Builds `core/lambdaphi-core.js`, the computing layers for the textbook (`npm run core`) |
| `scripts/coverage.ts` | Test coverage of `src/ts` by the unit and browser tests, by file, with the lines and functions never run (`npm run coverage`, `-- --unit`; written to `coverage/`) |
| `scripts/publish-edits.ts` | The edits that turn the published page into the new one, for publishing from an account that may edit the artifact but does not own it (`npm run edits -- <live version>`) |
| `SPEC.md`, `SPEC.ja.md` | The specification: screen, settings, views, exercises, files, computation methods, non-functional requirements, development |
| `ACCURACY.md`, `ACCURACY.ja.md`, `scripts/accuracy*.ts` | The numerical accuracy against exact solutions (`npm run accuracy` prints the tables; `tests/accuracy.test.ts` checks the bounds) |
| `PERFORMANCE.md`, `PERFORMANCE.ja.md`, `scripts/performance.ts` | The time efficiency measured in Chrome, at normal speed and 4× slower (`npm run performance`; `tests/performance.test.ts`) |
| `CITATION.cff`, `scripts/gen-docs.ts` | How to cite LambdaPhi, written by `npm run docs` from the change log (`tests/citation.test.ts`); `node scripts/gen-docs.ts --notes` writes the notes of a release |
| `scripts/pages.ts`, `src/manifest.webmanifest` | The GitHub Pages site (`npm run pages` writes `site/`): the page with a link to the web app manifest, the manifest and its icons (`src/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, made by `npm run icon`; `tests/pages.test.ts`) |
| `PLAN.md` | The plan of the app (in Japanese): functions by chapter, numerical methods, the order of the versions and the progress |
| `tests/` | Unit tests (`node --test`; what they share in `tests/helpers.ts`): matrices, parser, response, settings and scenarios, analysis, state feedback, servo systems, observers, LQR, digital control, the run of the settings, four-tank system, design tasks, calculation steps, manual, dictionary, tables of kinds, layers (and the length of files and functions, the parts of the style sheet with its `@media` rules last, the development scripts and their browser `scripts/browser.ts`), saved formats (files, links and the stored layout of earlier versions read as they were meant: `tests/saved-formats.json`), leftovers (style rules and layout items nothing uses), held responses, licenses, build, publishing edits |
| `ui/` | Browser tests (Playwright): the page, toolbar, settings panel, the layout of the panels, state feedback, servo systems, observers, LQR, digital control, several inputs and outputs, design tasks, manual |

## Extending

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
  menu (`analysis: true` for Analysis and design, else Plots to show; `exercise: true` for none), its place in the menu Plots to show (`plot`), its smallest width,
  whether it is shown at first (`first`) and beside which panel it starts (`beside`). Its contents go in
  `src/index.html` as `<template data-panel="ID">…</template>` (optionally starting with `<!--head-->…<!--/head-->`
  for controls beside the heading); the build makes the panel, its heading and its place (`scripts/panels.ts`).
  Register how it is drawn with `addView('ID', { draw: (r, run, st) => … })` in a file of its own (one panel a file;
  `411-panel-views.ts`; shared HTML helpers in `413-view-html.ts`): it is drawn when shown, with the results, the run
  and the settings, which it takes as arguments rather than reading `S`; its controls are set up by `init`, whose
  context gives the settings, `change` and `apply`. Its item in the menu, ×, ⇤, ⧉ and its place in the
  layout follow.
- **A moment another file acts at**: a hook in `Hooks` (`401-hooks.ts`), run with `emit` by the file that knows
  the moment and added to with `on` by the files that act (`tests/modules.test.ts` checks both; `MODULES.md` lists
  them). A file never sets a function of another file.
- **Section of the settings**: an entry of `CARD_NAMES` (`059-kinds.ts`) and its markup
  `<div class="scard" data-card="KEY" hidden>` in `src/index.html`; it is listed in the menu System setup
  (`424-settings-cards.ts`; a section opened from the menu File, as `scenario` and `compare`, is left out there).
- **Setting**: its field in `Settings`, its default in `defaultSettings` and its reading from a scenario in
  `applySettings` (`060-state.ts`, `063-settings-read.ts`), and how the page changes it in `110-settings-changes.ts` (`NUMBER_SETTINGS`,
  `CHOICE_SETTINGS`, `FLAG_SETTINGS`, or `setText`). The keys of the saved scenarios are recorded in
  `tests/saved-formats.json`: a new key is added there; a key changed or removed needs a step that reads the old data
  as it was meant (never change the saved entries).
- **Kind of input or disturbance**: an entry of `INPUT_NAMES` or `DIST_NAMES` and its signal in `SIGNALS`
  (`058-signals.ts`): its value and its generator (`tests/kinds.test.ts` checks that they agree).
- **Design specification**: an entry of `SPEC_KINDS` (`054-spec-kinds.ts`: its group, label, name, ≤ or ≥, id and
  setting) and its measure in `109-specs.ts`; its setting, input, check and saved scenarios follow.
- **Self-check exercise**: an entry of `QUIZ_NAMES` (`056-quiz-kinds.ts`) and of `QUIZZES` (`125-quiz.ts`: its seed,
  the maker of its problem `make`, its question `ask`, its answers, how the simulator shows it `use` and the panel
  that shows the answer `panel`), its steps in `quizSteps` (`126-quiz-steps.ts`) and its place under a topic in
  `EXER_TOPICS` (`061-topics.ts`, the menu Exercises; `tests/kinds.test.ts` checks every kind is there once). Hand
  formulas that check it go in `124-quiz-formulas.ts`.
- **Design task**: a file with its `TaskKindDef` (as `104-task-motor.ts`: its name, goal, seed, specifications and
  the maker of a task), an entry of `TASK_KINDS` (`059-kinds.ts`) and of `TASKS` (`107-task.ts`), and its place in
  `EXER_TOPICS`; its grading uses `108-task-grade.ts`.
- **Export**: an entry of `EXPORTS` (`448-export.ts`): its label in File › Export results and the file it makes
  (name, text or image, type); a text made from the results goes in `118-export.ts` (tested without the page).
- **Language**: `npm run language -- add <code> <tag> <name> [font]` adds it to `LANGUAGES` (`015-languages.ts`);
  `npm run language -- missing <code> lacks.json` writes the texts to translate, and
  `npm run language -- fill <code> lacks.json` puts the translations into the dictionary. `npm run language` shows
  what each language lacks; a language without its manual shows the English one. The textbook takes its languages
  from `LANGUAGES` too (its screenshots and links in the app's language).

## Development

Node.js 22.18 or later. `npm ci`, then `npm test` (build, type check, unit tests) and `npm run test:ui` (browser
tests; Chrome or `npx playwright install chromium`). `npm run coverage` measures how much of `src/ts` the tests run.

On every push GitHub Actions runs the same tests (`.github/workflows/test.yml`). A version tag pushed by the developer
(`git tag vX.Y.Z && git push origin vX.Y.Z`, the newest version of the change log) starts the release
(`.github/workflows/release.yml`, as SigmaOmega): a GitHub release with `index.html` (the whole simulator in one file),
`lambdaphi-core.js` (the computing layers for other pages) and `lambdaphi-site-vX.Y.Z.zip` (the site for your own
server), with the notes from the change log, and, when Settings › Pages › Source is "GitHub Actions", the site on
GitHub Pages (<https://m-koga.github.io/lambdaphi/>; the page can be installed as an app there).

## License

Apache License 2.0 (`LICENSE`). Copyright 2026 Masanobu Koga.
