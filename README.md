<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# LambdaPhi — State-Space Control Simulator

[日本語](README.ja.md)

LambdaPhi (λΦ: the eigenvalues λ and the transition matrix Φ) is a simulator of state equations that runs in the
browser, for a course of modern control and its textbook "Hands-On Modern Control". It is the sister app of
[SigmaOmega](https://github.com/m-koga/sigmaomega) (classical control).

## What it does (version 0.2)

- **System**: an example system with its physical parameters (DC motor, mass-spring-damper, cart inverted pendulum
  linearized about the upright position), or the matrices A, B, C, D written as `[0 1; -2 -3]` (with expressions
  and `pi`). "Edit as matrices" copies the matrices of an example to edit them.
- **Time response** of the states, outputs and inputs, from an initial state x(0), to no input, a step, an impulse or
  a sine applied to one input. The solution at the sample times is exact (the matrix exponential of the system joined
  with the generator of the input).
- **Before linearization**: the response of the cart inverted pendulum's own equations of motion (Runge–Kutta),
  dotted beside that of the linearized model.
- **Motion**: the pendulum, the mass-spring-damper and the DC motor drawn at a time of the response (slider, Play).
- **Phase plane**: the trajectory of two states; for two states, the arrows of dx/dt and the eigenvector directions.
- **Eigenvalues of A** in the complex plane and in a table, with the stability they mean.
- **Links and files**: "Copy link" puts the settings in the address (`#lang=…&s=…`); "Save" and "Open" use a JSON
  file. Japanese and English.

## Files

| Path | What it is |
|---|---|
| `src/index.html`, `src/css/`, `src/i18n.json` | The page template, its style sheet and the Japanese texts |
| `src/ts/010–080` | The computing layers (no page): change log, languages, translation, matrices (solve, `expm`, `eig`), parser, models, settings, response, scenarios |
| `src/ts/400–990` | The page: elements, plots, settings panel, motion scenes, views, animation, `update()`, links and files, language, the textbook's channel, start-up |
| `scripts/build.ts` | Builds `index.html` (`npm run build`) |
| `scripts/build-core.ts` | Builds `core/lambdaphi-core.js`, the computing layers for the textbook (`npm run core`) |
| `tests/` | Unit tests (`node --test`): matrices, parser, response, settings and scenarios, dictionary, layers, licenses, build |
| `ui/` | Browser tests (Playwright) |

## Development

Node.js 22.18 or later. `npm ci`, then `npm test` (build, type check, unit tests) and `npm run test:ui` (browser
tests; Chrome or `npx playwright install chromium`).

## License

Apache License 2.0 (`LICENSE`). Copyright 2026 Masanobu Koga.
