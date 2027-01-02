# Modules of LambdaPhi

> Made by `npm run docs` (`scripts/modules.ts`) from the files of `src/ts`: do not edit it. The rules (a file
> imports only from files with lower numbers; the files below 400 do not touch the page; at most 14 files
> imported and 16 names exported by a file, but the shared toolkits; every export used outside its file; the
> page changes the settings only through `110-settings-changes.ts` and `112-settings-actions.ts`; an element of the page read or written by
> one file, or by the one that shows it and the one that handles it) are checked by `tests/modules.test.ts`.

## Layers

An arrow goes from a layer to a layer it imports from, with the number of imports.

```mermaid
flowchart TD
  basics["basics 010–049"]
  model["model 050–069"]
  computing["computing 070–399"]
  pagebasics["page basics 400–419"]
  page["page 420–989"]
  startup["start-up 990–999"]
  model -->|6| basics
  computing -->|46| basics
  computing -->|79| model
  pagebasics -->|21| basics
  pagebasics -->|11| model
  pagebasics -->|16| computing
  page -->|60| basics
  page -->|54| model
  page -->|76| computing
  page -->|96| pagebasics
  startup -->|1| model
  startup -->|1| pagebasics
  startup -->|11| page
```

## basics (010–049)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `010-changelog.ts` | Change log: one entry per version, the newest first |  | 1 | 118 482 |
| `015-languages.ts` | Languages: the languages of the page |  | 1 | 020 410 425 460 |
| `020-i18n.ts` | Internationalization: the dictionary and T() (the languages: 015) | 015 | 7 | 40 files |
| `030-matrix.ts` | Matrices: arithmetic, linear equations, the matrix exponential and eigenvalues |  | 20 | 45 files |
| `040-parser.ts` | Parser: numbers, expressions with parameters, and matrices | 030 | 7 | 22 files |
| `045-format.ts` | The format of numbers on the page and in the exported text |  | 3 | 22 files |
| `046-tex.ts` | The TeX and HTML of numbers, matrices and polynomials | 030 045 | 6 | 127 413 |

## model (050–069)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `050-models.ts` | The example systems: their parameters and state equations | 030 | 6 | 060 062 063 100 112 114 420 422 425 435 437 |
| `054-spec-kinds.ts` | The kinds of design specifications |  | 6 | 060 063 109 110 422 |
| `055-poly.ts` | Polynomials, and the realizations of a transfer function | 030 | 13 | 059 060 062 090 094 095 098 099 127 128 413 |
| `056-quiz-kinds.ts` | The kinds of self-check exercise and their names |  | 3 | 060 061 063 112 125 126 431 436 |
| `057-panels.ts` | The panels of the views: one table |  | 10 | 14 files |
| `058-signals.ts` | The signals of the input and of the disturbance: their names, values and generators |  | 11 | 060 063 070 097 098 099 107 125 |
| `059-kinds.ts` | The kinds of the settings and their names | 055 | 16 | 23 files |
| `060-state.ts` | The settings S | 030 040 050 054 055 056 057 058 059 | 9 | 71 files |
| `061-topics.ts` | The topics of the menu Exercises | 056 059 | 2 | 436 |
| `062-system-of.ts` | The system defined by the settings | 030 040 050 055 060 | 2 | 100 110 113 114 116 118 420 422 445 |
| `063-settings-read.ts` | The fields of the settings, and reading a scenario into them | 050 054 056 057 058 059 060 | 8 | 080 110 431 436 |

## computing (070–399)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `070-response.ts` | The time response of a linear system, and the eigenvalues of A | 030 058 060 | 16 | 16 files |
| `080-scenario.ts` | Scenarios: the settings as data, in a file or in a link | 060 063 | 6 | 450 |
| `085-root.ts` | A root of a function in an interval |  | 1 | 090 097 119 |
| `090-analysis.ts` | Analysis: transfer functions, step-response measures, controllability and observability | 030 055 060 070 085 | 9 | 091 094 095 096 098 100 109 127 128 |
| `091-kalman.ts` | The controllable part of a system (Kalman's decomposition) | 030 090 | 6 | 095 096 127 418 419 443 445 |
| `093-lqr.ts` | Optimal control (LQR) | 030 040 060 | 9 | 095 097 099 102 129 444 |
| `094-system-facts.ts` | The facts of a system that the panels show | 030 055 060 090 | 4 | 099 128 413 441 |
| `095-feedback.ts` | State feedback u = −K x + v and pole placement | 030 040 045 055 059 060 070 090 091 093 | 15 | 13 files |
| `096-observer.ts` | Observers: their design (Chapters 9 and 10) | 030 040 060 090 091 095 | 5 | 098 099 100 102 419 439 |
| `097-servo.ts` | Servo systems, disturbances and a plant that differs from the model (Chapter 8) | 030 040 058 059 060 070 085 093 095 | 16 | 13 files |
| `098-observer-loop.ts` | The control with an observer: its loop and response (Chapters 9 and 10) | 030 055 058 059 060 070 090 096 097 | 5 | 100 102 119 419 439 |
| `099-digital.ts` | Digital control: discretization and the controller at the sampling times | 030 040 055 058 059 060 070 093 094 095 096 097 | 11 | 100 101 102 109 110 113 433 |
| `100-run.ts` | The settings run: the system, its controller and its response | 030 040 050 059 060 062 070 090 095 096 097 098 099 | 2 | 102 103 108 117 411 415 423 428 429 440 448 452 |
| `101-controller-code.ts` | The digital controller as a program (Chapter 12) | 030 059 060 099 | 3 | 422 433 |
| `102-results.ts` | The results of a run: what the views show | 030 059 060 070 093 095 096 097 098 099 100 | 3 | 18 files |
| `103-task-base.ts` | Design tasks: what a task is, and the parts every kind of task uses | 059 060 070 097 100 | 13 | 104 105 106 107 108 436 |
| `104-task-motor.ts` | Design tasks on the DC motor: the integral servo, and its digital control | 060 103 | 2 | 107 |
| `105-task-observer.ts` | Design task on the mass-spring-damper: state feedback with an observer | 060 103 | 1 | 107 |
| `106-task-pendulum.ts` | Design task on the cart inverted pendulum: an integral servo | 060 103 | 1 | 107 |
| `107-task.ts` | Design tasks: the kinds, and a task made from its kind and number | 058 060 103 104 105 106 | 5 | 108 436 437 |
| `108-task-grade.ts` | Grading a design task | 060 100 103 107 | 2 | 437 |
| `109-specs.ts` | The design specifications: each limit checked, ✓ or ✗ | 030 054 060 090 097 099 102 | 4 | 117 418 428 429 430 |
| `110-settings-changes.ts` | The changes of the settings: the one way the page changes S | 040 054 059 060 062 063 095 097 099 | 12 | 112 422 423 424 428 445 |
| `112-settings-actions.ts` | The changes of a whole part of the settings: model, matrices, task, panels, reset | 030 040 050 056 057 059 060 110 | 10 | 114 117 420 421 422 427 431 436 446 450 492 |
| `113-dominant.ts` | Dominant poles: the second-order approximation | 030 059 060 062 097 099 | 7 | 428 |
| `114-locus.ts` | The locus of the poles as a parameter changes | 030 040 050 059 060 062 097 112 | 5 | 117 421 427 |
| `115-layout.ts` | The layout of the panels: rows of panels, their widths and heights, the width of the settings | 057 | 16 | 121 490 |
| `116-modes.ts` | The decomposition of the free motion into modes | 030 060 062 097 102 | 6 | 128 416 423 444 |
| `117-sweep.ts` | The sweep of a parameter: the settings run for several values | 030 060 070 100 102 109 112 114 | 5 | 421 |
| `118-export.ts` | The results as files: the time response, the poles, the matrices | 010 030 040 060 062 102 | 5 | 448 |
| `119-frequency.ts` | The frequency response: the Bode plot and the stability margins | 030 059 060 085 097 098 102 | 7 | 415 448 |
| `120-block-diagram.ts` | The block diagram of the whole system | 020 059 060 | 3 | 434 448 |
| `121-layout-under.ts` | Panels under the settings panel (as in SigmaOmega) | 057 115 | 3 | 490 |
| `124-quiz-formulas.ts` | Self-check exercises: the formulas of the hand solutions | 030 | 15 | 125 126 |
| `125-quiz.ts` | Self-check exercises: the problems, their answers, the checking and the system to try | 030 040 056 057 058 060 124 | 8 | 126 431 |
| `126-quiz-steps.ts` | Self-check exercises: the steps of the solution, with the numbers of the problem | 030 045 056 124 125 | 1 | 431 |
| `127-calc-steps.ts` | The steps of a calculation, with the numbers of the system of the settings | 030 045 046 055 060 090 091 095 | 5 | 442 |
| `128-coordinates.ts` | A change of coordinates x = T z: what changes and what does not | 030 040 055 060 090 094 116 | 7 | 443 |
| `129-lyapunov.ts` | Lyapunov's method: V(x) = xᵀPx from FᵀP + PF = −Q | 030 040 093 | 4 | 444 |

## page basics (400–419, the page)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `400-dom.ts` | The page: its elements, the translation of its texts, messages | 020 | 7 | 44 files |
| `401-hooks.ts` | Hooks: the named moments where a file adds what it does, without the file that runs them knowing it | 057 | 3 | 420 436 440 489 490 492 494 |
| `405-menu.ts` | A menu of the toolbar: a list opened under its button | 400 | 2 | 424 436 450 460 492 |
| `406-windows.ts` | The separate windows open now: which panel each holds |  | 4 | 480 490 494 |
| `407-tex.ts` | Formulas typeset in TeX (MathJax), as in SigmaOmega | 400 | 3 | 413 442 |
| `410-plot.ts` | Plots on a canvas: axes with round ticks, curves and marks; zoom and the point near | 015 020 | 10 | 16 files |
| `411-panel-views.ts` | The views of the panels: one table they register in | 057 060 100 102 | 6 | 25 files |
| `412-plot-zoom.ts` | The zoom of the plots and their tooltips | 020 045 400 410 | 2 | 448 |
| `413-view-html.ts` | What the views share: formulas and tables as HTML, the transfer function chosen | 020 030 040 045 046 055 060 094 400 407 | 11 | 14 files |
| `414-plant-sketch.ts` | The sketch of the plant in the card Plant | 020 | 1 | 420 |
| `415-bode-view.ts` | The panel of the frequency response: the Bode plot | 020 045 059 060 100 102 119 400 410 411 | 1 | 448 |
| `416-phase-view.ts` | The view of the phase plane | 020 030 060 070 116 400 410 411 413 | 0 |  |
| `417-system-view.ts` | The view of the state equation: the matrices of the system and its sizes | 020 060 400 411 413 | 0 |  |
| `418-poles-view.ts` | The view of the poles and zeros | 020 030 045 060 070 091 102 109 400 410 411 413 | 0 |  |
| `419-observer-error.ts` | The error of the estimate of an observer, and the separation of the poles | 020 030 060 070 091 096 098 400 410 413 | 2 | 439 |

## page (420–989, the page)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `420-settings.ts` | The settings panel: the rows each setting needs, and the errors of the texts | 020 050 059 060 062 112 400 401 414 | 8 | 422 440 |
| `421-sweep-view.ts` | The panel of the parameter sweep | 020 045 060 095 112 114 117 400 410 411 | 0 |  |
| `422-settings-input.ts` | The settings panel: its inputs, connected to the settings S | 020 050 054 060 062 101 110 112 400 420 | 5 | 431 433 436 441 443 450 460 990 |
| `423-mode-view.ts` | The panel of the modes: the free motion as a sum of modes | 020 030 040 045 060 095 100 102 110 116 400 410 411 | 0 |  |
| `424-settings-cards.ts` | The menu "System setup": the sections of the settings, one shown at a time | 059 060 110 400 405 | 3 | 426 429 434 446 452 490 494 |
| `425-motion.ts` | The motion of the example systems, drawn at one time of their response | 015 020 045 050 070 410 | 2 | 435 |
| `426-shown-panels.ts` | What the settings choose to show: the section of the settings and the panels | 057 060 400 424 | 1 | 440 |
| `427-locus-view.ts` | The panel of the pole locus: the poles as a parameter changes | 020 030 045 060 095 112 114 400 410 411 | 0 |  |
| `428-dominant-view.ts` | The panel of the dominant poles: the second-order approximation | 020 045 060 095 100 102 109 110 113 400 410 411 | 0 |  |
| `429-spec-view.ts` | The panel of the design specifications: each limit, the value, ✓ or ✗ | 020 045 060 100 102 109 400 411 424 | 0 |  |
| `430-time-view.ts` | The view of the time response | 020 060 070 109 400 410 411 413 | 0 |  |
| `431-quiz-view.ts` | The panel of a self-check exercise: the problem, the entries, the check, the steps | 020 030 045 056 060 063 112 125 126 400 411 413 422 | 0 |  |
| `432-control-views.ts` | The views of the control: state feedback and servo | 020 030 040 045 059 060 095 097 102 400 411 413 | 0 |  |
| `433-digital-view.ts` | The view of the digital control | 020 030 045 060 099 101 400 410 411 413 422 | 0 |  |
| `434-block-view.ts` | The panel of the block diagram | 020 060 120 400 411 424 | 0 |  |
| `435-animation.ts` | The motion panel: the scene of the example system, played along its response | 020 045 050 070 400 411 425 | 0 |  |
| `436-task-settings.ts` | The menu "Exercises" and the controls of the design task | 056 057 059 060 061 063 103 107 112 400 401 405 422 | 2 | 437 |
| `437-task-view.ts` | The panel of the design task | 020 045 050 060 107 108 400 411 436 | 0 |  |
| `438-tf-view.ts` | The view of the transfer function | 060 400 411 413 | 0 |  |
| `439-observer-view.ts` | The view of the observer | 020 030 040 045 060 096 097 098 400 411 413 419 | 0 |  |
| `440-update.ts` | update(): from the settings to the views | 060 100 102 401 411 420 426 | 2 | 450 452 460 990 |
| `441-co-view.ts` | The view of controllability and observability | 020 030 045 060 094 400 411 413 422 | 0 |  |
| `442-steps-view.ts` | The view of the calculation steps: how a result is found by hand, step by step | 020 040 060 102 127 400 407 411 413 | 0 |  |
| `443-coord-view.ts` | The view of a change of coordinates x = T z | 020 040 060 091 102 128 400 410 411 413 422 | 0 |  |
| `444-lyapunov-view.ts` | The view of Lyapunov's method | 020 040 045 060 093 102 116 129 400 410 411 413 | 0 |  |
| `445-pole-drag.ts` | Moving the poles of the closed loop by dragging them in the plot of the poles | 020 030 060 062 091 095 110 400 410 411 | 0 |  |
| `446-scenario-view.ts` | The name and task of a scenario: the section that writes them, the banner that shows them | 060 112 400 424 | 3 | 450 |
| `448-export.ts` | Saving files, and the export of the results | 020 057 060 100 102 118 119 120 400 410 412 415 | 3 | 450 |
| `450-files.ts` | Links and files: the settings in the address of the page or in a JSON file | 020 080 112 400 405 422 440 446 448 | 3 | 452 470 990 |
| `452-compare.ts` | The section Compare & reset (as in SigmaOmega) | 020 060 070 100 102 400 424 440 450 | 1 | 990 |
| `460-language.ts` | The language of the page | 015 020 400 405 422 440 | 3 | 470 990 |
| `470-link-tab.ts` | A running page opened by links (the textbook's “open in LambdaPhi”) | 020 450 460 | 1 | 990 |
| `480-manual.ts` | The user manual | 020 400 406 | 4 | 494 990 |
| `482-change-log.ts` | The change log | 010 020 400 | 1 | 990 |
| `488-panel-handles.ts` | The handles of the panels: dragged with the pointer, stepped with the arrow keys |  | 4 | 490 |
| `489-phone-bar.ts` | The bar at the bottom of a smartphone: the settings or the views | 400 401 | 3 | 490 492 |
| `490-panel-layout.ts` | Moving the panels and changing their sizes (the layout on the page) | 057 060 115 121 400 401 406 424 488 489 | 3 | 494 990 |
| `492-panel-menus.ts` | The menus of the panels: Plots to show, Analysis and design, View settings | 057 060 112 400 401 405 489 | 1 | 990 |
| `494-panel-windows.ts` | Panels and sections of the settings in separate windows (as in SigmaOmega) | 020 057 059 400 401 406 424 480 490 | 1 | 990 |

## start-up (990–999, the page)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `990-init.ts` | Start-up: builds the page and opens the settings of the address | 060 411 422 440 450 452 460 470 480 482 490 492 494 | 0 |  |

## Elements of the page shown by one file and handled by another

Each is shown by the first file and handled by the second; every other element with an id is read and written by one file only (the ids built in the script are not listed).

| Element | Files |
|---|---|
| `#eigPlot` | `418-poles-view.ts`, `445-pole-drag.ts` |
| `#toMatrices` | `420-settings.ts`, `422-settings-input.ts` |

## Hooks

A file tells the other files of a moment, without importing them, by running a hook of `401-hooks.ts` (`emit`); the files that act then add to it (`on`).

| Hook | Run by | Added to by |
|---|---|---|
| `settingsChanged` | `420-settings.ts` | `440-update.ts` |
| `viewsChanged` | `489-phone-bar.ts`, `490-panel-layout.ts`, `492-panel-menus.ts`, `494-panel-windows.ts` | `440-update.ts` |
| `exerciseChosen` | `436-task-settings.ts` | `490-panel-layout.ts` |
