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
  model -->|4| basics
  computing -->|32| basics
  computing -->|51| model
  pagebasics -->|5| basics
  pagebasics -->|2| model
  pagebasics -->|5| computing
  page -->|33| basics
  page -->|42| model
  page -->|74| computing
  page -->|49| pagebasics
  startup -->|1| basics
  startup -->|2| pagebasics
  startup -->|11| page
```

## basics (010–049)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `010-changelog.ts` | Change log: one entry per version, the newest first |  | 1 | 118 990 |
| `015-languages.ts` | Languages: the languages of the page |  | 1 | 020 410 425 460 |
| `020-i18n.ts` | Internationalization: the dictionary and T() (the languages: 015) | 015 | 7 | 26 files |
| `030-matrix.ts` | Matrices: arithmetic, linear equations, the matrix exponential and eigenvalues |  | 19 | 31 files |
| `040-parser.ts` | Parser: numbers, expressions with parameters, and matrices | 030 | 5 | 14 files |

## model (050–069)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `050-models.ts` | The example systems: their parameters and state equations | 030 | 6 | 060 100 112 114 420 422 425 435 437 |
| `055-poly.ts` | Polynomials, and the realizations of a transfer function | 030 | 12 | 059 060 090 095 430 432 433 438 |
| `056-quiz-kinds.ts` | The kinds of self-check exercise and their names |  | 3 | 060 112 125 126 431 436 |
| `057-panels.ts` | The panels of the views: one table |  | 8 | 060 112 115 125 411 426 439 448 490 492 |
| `058-signals.ts` | The signals of the input and of the disturbance: their names, values and generators |  | 11 | 060 070 097 098 099 110 125 |
| `059-kinds.ts` | The kinds of the settings and their names | 055 | 15 | 060 097 099 103 110 112 120 424 436 |
| `060-state.ts` | The settings S, and the system they define | 030 040 050 055 056 057 058 059 | 13 | 53 files |

## computing (070–399)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `070-response.ts` | The time response of a linear system, and the eigenvalues of A | 030 058 060 | 8 | 13 files |
| `080-scenario.ts` | Scenarios: the settings as data, in a file or in a link | 060 | 9 | 18 files |
| `090-analysis.ts` | Analysis: transfer functions, step-response measures, controllability and observability | 030 055 060 070 | 8 | 095 098 109 432 433 438 |
| `093-lqr.ts` | Optimal control (LQR) | 030 040 060 | 9 | 095 097 099 102 |
| `095-feedback.ts` | State feedback u = −K x + v and pole placement | 030 040 055 060 070 080 090 093 | 12 | 097 098 099 100 102 110 421 423 427 428 445 |
| `097-servo.ts` | Servo systems, disturbances and a plant that differs from the model (Chapter 8) | 030 040 058 059 060 070 093 095 | 14 | 098 099 100 102 103 109 110 113 114 116 119 432 |
| `098-observer.ts` | Observers and the control that uses their estimate (Chapters 9 and 10) | 030 040 058 060 070 090 095 097 | 9 | 099 100 102 119 432 |
| `099-digital.ts` | Digital control: discretization and the controller at the sampling times | 030 040 058 059 060 070 093 095 097 098 | 9 | 100 101 102 109 110 113 433 |
| `100-run.ts` | The settings run: the system, its controller and its response | 040 050 060 070 095 097 098 099 | 2 | 102 103 108 117 439 440 448 |
| `101-controller-code.ts` | The digital controller as a program (Chapter 12) | 030 060 099 | 3 | 422 433 |
| `102-results.ts` | The results of a run: what the views show | 030 060 070 093 095 097 098 099 100 | 3 | 14 files |
| `103-task-base.ts` | Design tasks: what a task is, and the parts every kind of task uses | 059 060 070 097 100 | 14 | 104 105 106 107 108 436 |
| `104-task-motor.ts` | Design tasks on the DC motor: the integral servo, and its digital control | 060 103 | 2 | 107 |
| `105-task-observer.ts` | Design task on the mass-spring-damper: state feedback with an observer | 060 103 | 1 | 107 |
| `106-task-pendulum.ts` | Design task on the cart inverted pendulum: an integral servo | 060 103 | 1 | 107 |
| `107-task.ts` | Design tasks: the kinds, and a task made from its kind and number | 060 103 104 105 106 | 5 | 108 436 437 |
| `108-task-grade.ts` | Grading a design task | 060 100 103 107 | 2 | 437 |
| `109-specs.ts` | The design specifications: each limit checked, ✓ or ✗ | 030 060 090 097 099 102 | 4 | 117 428 429 439 |
| `110-settings-changes.ts` | The changes of the settings: the one way the page changes S | 040 058 059 060 095 097 099 | 12 | 112 421 422 423 424 427 428 445 |
| `112-settings-actions.ts` | The changes of a whole part of the settings: model, matrices, task, panels, reset | 030 040 050 056 057 059 060 110 | 8 | 420 421 422 427 431 436 446 450 492 |
| `113-dominant.ts` | Dominant poles: the second-order approximation | 030 060 097 099 | 7 | 428 |
| `114-locus.ts` | The locus of the poles as a parameter changes | 030 040 050 060 097 | 5 | 117 421 427 |
| `115-layout.ts` | The layout of the panels: rows of panels, their widths and heights, the width of the settings | 057 | 16 | 490 |
| `116-modes.ts` | The decomposition of the free motion into modes | 030 060 097 102 | 5 | 423 |
| `117-sweep.ts` | The sweep of a parameter: the settings run for several values | 030 060 070 100 102 109 114 | 5 | 421 |
| `118-export.ts` | The results as files: the time response, the poles, the matrices | 010 030 040 060 102 | 4 | 448 |
| `119-frequency.ts` | The frequency response: the Bode plot and the stability margins | 030 060 097 098 102 | 7 | 415 |
| `120-block-diagram.ts` | The block diagram of the whole system | 020 059 060 | 3 | 434 |
| `125-quiz.ts` | Self-check exercises: the problems, their answers, the checking and the system to try | 030 040 056 057 058 060 | 15 | 126 431 |
| `126-quiz-steps.ts` | Self-check exercises: the steps of the solution, with the numbers of the problem | 030 056 080 125 | 1 | 431 |

## page basics (400–419, the page)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `400-dom.ts` | The page: its elements, the translation of its texts, messages | 020 | 3 | 32 files |
| `405-menu.ts` | A menu of the toolbar: a list opened under its button | 400 | 1 | 424 436 450 492 |
| `410-plot.ts` | Plots on a canvas: axes with round ticks, curves and marks; zoom and the point near | 015 020 | 9 | 412 415 421 423 425 427 428 430 433 438 445 448 |
| `411-panel-views.ts` | The views of the panels of analysis and design: one table they register in | 057 102 | 5 | 415 421 423 427 428 429 439 990 |
| `412-plot-zoom.ts` | The zoom of the plots and their tooltips | 020 080 400 410 | 2 | 448 |
| `415-bode-view.ts` | The panel of the frequency response: the Bode plot | 020 060 080 102 119 400 410 411 | 0 |  |

## page (420–989, the page)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `420-settings.ts` | The settings panel: the rows each setting needs, and the errors of the texts | 020 050 060 112 400 | 9 | 422 440 |
| `421-sweep-view.ts` | The panel of the parameter sweep | 020 060 080 095 110 112 114 117 400 410 411 | 0 |  |
| `422-settings-input.ts` | The settings panel: its inputs, connected to the settings S | 020 050 060 101 110 112 400 420 | 5 | 431 433 436 438 450 460 990 |
| `423-mode-view.ts` | The panel of the modes: the free motion as a sum of modes | 020 030 040 060 080 095 102 110 116 400 410 411 | 0 |  |
| `424-settings-cards.ts` | The menu "System setup": the sections of the settings, one shown at a time | 059 060 110 400 405 | 3 | 426 429 434 446 490 |
| `425-motion.ts` | The motion of the example systems, drawn at one time of their response | 015 020 050 070 080 410 | 2 | 435 |
| `426-shown-panels.ts` | What the settings choose to show: the section of the settings and the panels | 057 060 400 424 | 1 | 440 |
| `427-locus-view.ts` | The panel of the pole locus: the poles as a parameter changes | 020 030 060 080 095 110 112 114 400 410 411 | 0 |  |
| `428-dominant-view.ts` | The panel of the dominant poles: the second-order approximation | 020 060 080 095 102 109 110 113 400 410 411 | 0 |  |
| `429-spec-view.ts` | The panel of the design specifications: each limit, the value, ✓ or ✗ | 020 060 080 102 109 400 411 424 | 0 |  |
| `430-views.ts` | The views: the time response, the eigenvalues and the state equation | 020 030 055 060 070 080 400 410 | 11 | 431 432 433 438 439 |
| `431-quiz-view.ts` | The panel of a self-check exercise: the problem, the entries, the check, the steps | 020 030 056 060 080 112 125 126 400 422 430 | 2 | 436 439 |
| `432-control-views.ts` | The views of the control: state feedback, servo and observer | 020 030 040 055 060 070 080 090 097 098 102 400 430 | 4 | 439 |
| `433-digital-view.ts` | The view of the digital control | 020 030 055 060 080 090 099 101 400 410 422 430 | 1 | 439 |
| `434-block-view.ts` | The panel of the block diagram | 020 060 120 400 424 | 1 | 440 |
| `435-animation.ts` | The motion panel: the scene of the example system, played along its response | 020 050 070 080 400 425 | 2 | 439 990 |
| `436-task-settings.ts` | The menu "Exercises" and the controls of the design task | 056 059 060 103 107 112 400 405 422 431 | 2 | 437 990 |
| `437-task-view.ts` | The panel of the design task | 020 050 060 080 107 108 400 436 | 1 | 439 |
| `438-analysis-views.ts` | The views of the analysis: the transfer functions, controllability and observability | 020 030 055 060 080 090 400 410 422 430 | 2 | 439 |
| `439-panel-drawings.ts` | The drawing of each panel from the run of the settings and its results | 057 060 100 102 109 400 411 430 431 432 433 435 437 438 | 1 | 440 |
| `440-update.ts` | update(): from the settings to the views | 060 100 102 420 426 434 439 | 2 | 445 450 460 990 |
| `445-pole-drag.ts` | Moving the poles of the closed loop by dragging them in the plot of the poles | 030 060 095 110 400 410 440 | 1 | 990 |
| `446-scenario-view.ts` | The name and task of a scenario: the section that writes them, the banner that shows them | 060 112 400 424 | 3 | 450 |
| `448-export.ts` | Saving files, and the export of the results | 020 057 060 100 102 118 400 410 412 | 3 | 450 |
| `450-files.ts` | Links and files: the settings in the address of the page or in a JSON file | 020 080 112 400 405 422 440 446 448 | 2 | 470 990 |
| `460-language.ts` | The language of the page | 015 020 400 422 440 | 3 | 470 990 |
| `470-link-tab.ts` | A running page opened by links (the textbook's “open in LambdaPhi”) | 020 450 460 | 1 | 990 |
| `480-manual.ts` | The user manual | 020 400 | 3 | 990 |
| `488-panel-handles.ts` | The handles of the panels: dragged with the pointer, stepped with the arrow keys |  | 4 | 490 |
| `489-phone-bar.ts` | The bar at the bottom of a smartphone: the settings or the views | 400 | 3 | 490 492 |
| `490-panel-layout.ts` | Moving the panels and changing their sizes (the layout on the page) | 057 060 115 400 424 488 489 | 1 | 990 |
| `492-panel-menus.ts` | The menus of the panels: Plots to show, Analysis and design, View settings | 057 060 112 400 405 489 | 1 | 990 |

## start-up (990–999, the page)

| File | What it holds | Imports from | Exports | Used by |
|---|---|---|---|---|
| `990-init.ts` | Start-up: builds the page and opens the settings of the address | 010 400 411 422 435 436 440 445 450 460 470 480 490 492 | 0 |  |

## Elements of the page shown by one file and handled by another

Each is shown by the first file and handled by the second; every other element with an id is read and written by one file only (the ids built in the script are not listed).

| Element | Files |
|---|---|
| `#eigPlot` | `430-views.ts`, `445-pole-drag.ts` |
| `#toMatrices` | `420-settings.ts`, `422-settings-input.ts` |
