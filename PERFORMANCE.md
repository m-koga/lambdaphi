<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Time efficiency of LambdaPhi

English | [日本語](PERFORMANCE.ja.md)

LambdaPhi computes everything in your browser, again after every change. This document states how long that takes, how this was measured and where the limits lie, so that you know what to expect on your computer or phone. It describes version 1.36.0. Every table under [Results](#results) is printed by `npm run performance` (`scripts/performance.ts`), and `tests/performance.test.ts` checks on every change that the computations stay fast.

## Summary

| What you do | How long it takes (this computer / processor 4× slower) | Judged against the guidelines below |
| --- | --- | --- |
| Open the page | Drawn and usable after about 0.3 s / 1.4 s, plus the download (one file of 1.8 MB with the user manual and the dictionaries of ten languages, 516 KB compressed with gzip) | Fast on this computer; under 1.5 s on the slower processor. On a slow mobile connection the download takes about 3 s on the first visit |
| Change a setting (type a value, choose in a menu, drag a pole) | Everything computed and drawn again in 11 ms with the first panels, 37–91 ms with every panel shown / 42–350 ms | Immediate (under 0.1 s) with the panels of a first visit and with most settings; with every panel shown and the heaviest settings (an observer with noise, the model before linearization compared), noticeable on the slower processor |
| Use a parameter sweep of 8 values | 59 ms / 0.20 s per change | Immediate on this computer, "good" (about 0.2 s) on the slower processor |
| Change the language | 55 ms / 0.20 s | Immediate on this computer, good on the slower processor |

What takes the time is the drawing (the canvases of the plots and the layout of the page), not the computation: the computation alone takes 0.3–24 ms. What to keep in mind is in [Limits](#limits-and-what-to-keep-in-mind).

## What is computed and its upper limits

- **Nothing is sent to a server.** The page computes in the browser; after it has loaded, no network is needed (the web fonts are loaded if the network allows, else the page uses the fonts of the system).
- **After every change**, `update()` runs the settings once and draws the panels shown. Panels that are not shown are not drawn; the pole locus, the parameter sweep, the modes and the frequency response are computed only while their panels are shown.
- **Time response**: 501 recorded times. A linear system is solved exactly at those times with one matrix exponential (no time steps), so the cost hardly depends on the settings; the model before linearization is integrated by the Runge–Kutta method with 10 000 steps. Systems have at most 20 states.
- **Step-response measures**: one more response at 4000 points.
- **Pole locus**: the poles at 161 values of the parameter (only while shown).
- **Parameter sweep**: at most 8 values, each a full run of the settings (only while shown).
- **Frequency response**: 400 frequencies (only while shown).
- **Language**: changing it writes every text of the page again and draws the panels again; the dictionary is in the page, so nothing is loaded.

## How it was measured

| | |
| --- | --- |
| Computer | A cloud server: Intel Xeon at 2.1 GHz, 2 cores (about an ordinary laptop) |
| Browser | Chrome 158 (headless, through Playwright) |
| Slower processor | The same, with Chrome's CPU throttling at 4×: the setting Lighthouse uses to turn a fast desktop into a mid-range phone ([Lighthouse: throttling](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md)). Since this computer is not a fast desktop, this is a conservative stand-in for a phone |
| Network | Left out: the web fonts were not loaded. The download is estimated from the size of the file |
| Settings | The start-up settings (DC motor) with the first panels and with every panel; the cart inverted pendulum with state feedback, with an observer and noise, with digital control and with the model before linearization compared; the four-tank system; and a parameter sweep of 8 values of the gain |
| Panels | Every panel shown, unless the table says otherwise: the heaviest case |
| Times | The median of 7 runs, measured in the page with `performance.now()`: `update()` and the style and layout of the page brought up to date (the next frame is then painted). The computation alone (the settings run and their results, and the sweep) was timed in Node |

The guidelines used to judge the results are Google's [RAIL model](https://web.dev/articles/rail) and [Interaction to Next Paint (INP)](https://web.dev/articles/inp):

- A response within 100 ms feels immediate; for that, an input should be handled within 50 ms.
- An interaction that shows its result within 200 ms is "good"; more than 500 ms is "poor".

## Results

### Download size of the page (index.html, everything in one file)

| Form | Size |
| --- | --- |
| As it is | 1811 KB |
| gzip | 516 KB |
| Brotli | 371 KB |

### Start-up (without the network): to the first drawing

| This computer | Processor 4× slower |
| --- | --- |
| 322 ms | 1391 ms |

### Computing and drawing everything again after a change (update)

| Settings | Computation alone (Node) | update, this computer | update, processor 4× slower |
| --- | --- | --- | --- |
| Start-up settings (DC motor), the first panels | 0.6 ms | 11 ms | 42 ms |
| Start-up settings, every panel | 0.6 ms | 37 ms | 114 ms |
| Cart inverted pendulum, state feedback | 1.6 ms | 54 ms | 157 ms |
| Cart inverted pendulum, observer and noise | 11 ms | 77 ms | 237 ms |
| Cart inverted pendulum, digital control | 3.9 ms | 60 ms | 175 ms |
| Cart inverted pendulum, model before linearization compared | 17 ms | 91 ms | 349 ms |
| Four-tank system (4 states, 2 inputs, 2 outputs) | 0.3 ms | 51 ms | 159 ms |
| Cart inverted pendulum, sweep of 8 values | 24 ms | 59 ms | 201 ms |

### Changing the language (every panel shown)

| This computer | Processor 4× slower |
| --- | --- |
| 55 ms | 204 ms |

Measured on Intel(R) Xeon(R) Processor (2 cores), 158.0.8127.107.

## Limits and what to keep in mind

- **The drawing is the cost.** With every panel shown, a change redraws a dozen plots and many tables. Showing only the panels you use (Plots to show, Analysis and design, or × on a panel) makes a change several times faster: the first panels take 11 ms.
- **The heaviest settings** are an observer with noise and the model before linearization compared (each a second simulation), and on a slow phone with every panel shown a change then takes about 0.35 s.
- **The parameter sweep** runs the settings once for each value; with 8 values of a heavy setting (the model before linearization) it is the slowest panel.
- **Large systems.** The cost of the matrix computations grows as the cube of the number of states; the cases above have at most four states, and a system of 20 states takes noticeably longer.
- **Other computers.** The times scale roughly with the speed of the processor; a recent laptop is faster than this server, an older phone slower than the 4× column.

## Reproducing the measurements

```bash
npm run performance               # the tables of this document (English)
npm run performance -- --lang=ja  # the tables of PERFORMANCE.ja.md
node --test tests/performance.test.ts
```

The times vary from run to run by about 10–20 %.
