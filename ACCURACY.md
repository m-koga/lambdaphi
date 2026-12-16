<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Numerical accuracy of LambdaPhi

English | [日本語](ACCURACY.ja.md)

LambdaPhi computes its results numerically, in double-precision floating point (about 16 significant digits), so they carry small errors. This document states how large those errors are, how this was found and where the limits lie, so that you can judge how far to trust a number on the screen. It describes version 1.12.2. Every table in [Results](#results) is printed by `npm run accuracy` (`scripts/accuracy.ts`, from the cases of `scripts/accuracy-cases.ts`), and `tests/accuracy.test.ts` checks the bounds below on every change.

## Summary

Compared with exact solutions (closed forms, known spectra, analytic responses), the results stay within these bounds:

| Result | Accuracy |
| --- | --- |
| Time response of a linear system (any input of the settings, servo systems, observers, digital control between the samples) | The rounding of the arithmetic only (10⁻¹⁴ relative): the response is the exact solution at the sample times, also for lightly damped and stiff systems |
| Matrix exponential e^{At} | 10⁻¹⁵–10⁻¹³ relative, also for stiff matrices and Jordan blocks |
| Eigenvalues | 10⁻¹⁵–10⁻¹³ when distinct; an eigenvalue repeated k times in a Jordan block only to about 10⁻¹⁶ᐟᵏ (10⁻⁹ for a double one, 10⁻⁶ for a triple one; a limit of the problem itself) |
| Transfer function (coefficients, zeros, gain at s = 0) | 10⁻¹⁴ relative |
| Pole placement (state feedback, observer, one or several inputs) | The poles of the closed loop within 10⁻¹³ of those asked for |
| LQR (Riccati equation) | 10⁻¹⁵ relative (residual of the equation; closed forms) |
| Zero-order hold (A_d, B_d) | 10⁻¹⁶ relative |
| Overshoot | Within 0.001 percentage point |
| Peak time, rise time, settling time | Within 0.2 % (the response is read at 4000 points) |
| Bode plot | The rounding of the arithmetic (10⁻¹³ dB and degrees) |
| Gain margin, phase margin | Within 0.005 dB and 0.001° (read from the 400 points of the plot) |
| Modes (the free motion as a sum of modes) | 10⁻¹⁴ relative to e^{At} x(0) |
| Model before linearization (Runge–Kutta) | 10⁻¹⁴ relative for the cart inverted pendulum (against 16 times as many steps) |

What to keep in mind is in [Limits](#limits-and-what-to-keep-in-mind).

## How the results are computed

All the computations run in JavaScript in the browser, in double precision. The formal description is in section 9 of the specification ([SPEC.md](SPEC.md)).

### The time response

A linear system is not integrated step by step with an approximate method. The input is made by a small linear system of its own (a generator: a constant for a step, two states for a sine or a ramp), joined to the plant; the joined system dz/dt = F z has no input, so its solution at the sample times is exact:

z(t + h) = e<sup>Fh</sup> z(t),

with the matrix exponential e<sup>Fh</sup> computed once. The response is recorded at 501 equally spaced times. An impulse moves the initial state by the column of B. Therefore **the only errors are those of e<sup>Fh</sup> and of the rounding**, whatever the damping or the stiffness of the system and whatever the length of the step. The same holds for:

- servo systems (precompensation or an integrator), disturbances and a plant that differs from the model: the plant, the integrator and the generators of the reference and the disturbance make one linear system with no input;
- observers: the plant and the observer make one linear system, with the noise held constant over each step (a seeded pseudo-random normal sequence, so that the same settings give the same response);
- digital control: between the samples the plant is solved exactly, and at the samples the controller acts; the discrete-time model is the exact zero-order hold [A<sub>d</sub> B<sub>d</sub>; 0 I] = exp([A B; 0 0] T).

The model before linearization (the cart inverted pendulum) is integrated by the classical fourth-order Runge–Kutta method with 20 steps in each interval of the record (10 000 steps over the response).

### Matrices

- Linear equations: LU decomposition with partial pivoting.
- Matrix exponential: scaling and squaring with the diagonal Padé approximant of degree 6 (the matrix is divided by a power of 2 until its 1-norm is at most 1/2).
- Eigenvalues: balancing, reduction to Hessenberg form and the shifted QR algorithm (Francis double shift).
- Eigenvectors: inverse iteration with a small shift; for the modes, a complex inverse iteration, and for a repeated eigenvalue the null space of A − λI found by row reduction (a Jordan block is recognized when it has fewer vectors than the multiplicity).
- Ranks (controllability, observability): singular values by the one-sided Jacobi method, with the tolerance max(rows, cols) · 10⁻¹⁰ · σ<sub>max</sub>.

### Analysis and design

- Transfer function from input j to output i: D(s) = det(sI − A) and, since B<sub>j</sub>C<sub>i</sub> has rank 1, N(s) = det(sI − A + B<sub>j</sub>C<sub>i</sub>) − det(sI − A) (+ D<sub>ij</sub> D(s)); the poles are the eigenvalues of A, the zeros the roots of N (eigenvalues of its companion matrix).
- Step-response measures: the exact step response at 4000 points over 12 time constants of the slowest pole; the rise time by linear interpolation between the points, the peak and the settling time at the points.
- Pole placement: Ackermann's formula for one input; with several inputs, the inputs joined by weights or the smallest gain from a Sylvester equation. The observer by the dual system.
- LQR: the Riccati equation solved by the sign function of the Hamiltonian matrix, then refined by two steps of Kleinman's iteration (each a Lyapunov equation).
- Frequency response: G(jω) = C(jωI − A)⁻¹B + D by solving a linear system at each of 400 log-spaced ω; the margins by linear interpolation between those points (in log ω).
- Parameter sweep and pole locus: the same computations repeated for each value.

## How the accuracy was evaluated

Each computation is compared with a result known exactly:

- the matrix exponential with closed forms (a system with distinct eigenvalues, a rotation, a Jordan block, a stiff matrix);
- the time response with the analytic responses of first- and second-order systems (also ζ = 0.05), a sine, a ramp, an impulse and an initial state;
- the eigenvalues with matrices of known spectrum (T D T⁻¹ with a random T; companion matrices; Jordan blocks);
- the transfer function with one written in a random state basis;
- the step-response measures with the closed forms of ωn²/(s² + 2ζωn s + ωn²) (the overshoot and the peak time) and with the rise and settling times found from the analytic response by bisection;
- the designs by checking the eigenvalues of A − BK and A − LC, the LQR with closed forms and with the residual of the Riccati equation;
- the frequency response with the closed form of a second-order system, the margins with those of L(s) = 2/(s(s + 1)(s + 2)) (GM = 20 log₁₀ 3 at ω = √2; the phase margin at the root of |L(jω)| = 1 found by bisection);
- the modes with e<sup>At</sup> x(0), and the model before linearization with the same computation at 16 times as many steps.

## Results

The errors are relative (to the size of the result) unless the column says otherwise.

### Matrix exponential e^{At}

| Case | Relative error |
| --- | --- |
| A = [0 1; −2 −3], t = 1 | 9.2×10<sup>-16</sup> |
| rotation ω = 50, t = 1 | 8.2×10<sup>-15</sup> |
| Jordan block λ = −2, t = 3 | 4.0×10<sup>-15</sup> |
| stiff: eigenvalues −1 and −1000, t = 0.5 | 1.9×10<sup>-13</sup> |

### Time response (against the analytic solution)

| Case | Largest error / largest \|y\| |
| --- | --- |
| 1/(s + 1), step | 5.5×10<sup>-15</sup> |
| 1/(s + 1), impulse | 2.1×10<sup>-15</sup> |
| 1/(s + 1), sine ω = 3 | 1.1×10<sup>-14</sup> |
| second order ζ = 0.5, ωn = 2, step | 5.0×10<sup>-15</sup> |
| second order ζ = 0.05, ωn = 2, step | 2.9×10<sup>-15</sup> |
| double integrator, ramp | 1.0×10<sup>-15</sup> |
| oscillator ω = 2 from x(0) = [1; 0] | 2.8×10<sup>-14</sup> |

### Eigenvalues (against the known spectrum)

| Case | Largest error / max(1, \|λ\|) |
| --- | --- |
| similar to diag: −0.1, −1, −2 ± 3j, −5 | 6.3×10<sup>-16</sup> |
| companion matrix of the roots −1, …, −6 | 1.6×10<sup>-13</sup> |
| random 8 × 8 of known spectrum | 9.9×10<sup>-16</sup> |
| double eigenvalue −2 (Jordan block) | 2.4×10<sup>-9</sup> |
| triple eigenvalue −1 (Jordan block) | 4.2×10<sup>-6</sup> |

### Transfer function of (s + 3)/((s + 1)(s + 2)(s + 4)) in a random state basis

| Quantity | Relative error |
| --- | --- |
| Coefficients of N(s), D(s) | 2.0×10<sup>-14</sup> |
| Zero | 6.7×10<sup>-14</sup> |
| Gain at s = 0 | 5.6×10<sup>-15</sup> |

### Measures of the step response of ωn²/(s² + 2ζωn s + ωn²)

| Case | Overshoot (percentage points) | Peak time | Rise time | Settling time |
| --- | --- | --- | --- | --- |
| ζ = 0.2, ωn = 1 | 3.5×10<sup>-4</sup> | 1.1×10<sup>-3</sup> | 6.9×10<sup>-6</sup> | 1.6×10<sup>-4</sup> |
| ζ = 0.5, ωn = 1 | 4.7×10<sup>-5</sup> | 6.6×10<sup>-4</sup> | 5.4×10<sup>-6</sup> | 7.0×10<sup>-4</sup> |
| ζ = 0.7, ωn = 1 | 8.9×10<sup>-6</sup> | 4.5×10<sup>-4</sup> | 1.2×10<sup>-6</sup> | 6.8×10<sup>-4</sup> |
| ζ = 0.9, ωn = 1 | 3.1×10<sup>-8</sup> | 8.9×10<sup>-5</sup> | 7.3×10<sup>-7</sup> | 8.6×10<sup>-5</sup> |

### Pole placement (the eigenvalues of A − BK against the poles asked for)

| Case | Largest error / \|pole\| |
| --- | --- |
| double integrator → −1 ± j | 0 |
| DC motor → −5, −6 | 0 |
| cart inverted pendulum → −2, −3, −4, −5 | 5.9×10<sup>-14</sup> |
| cart inverted pendulum → −1 ± j, −2 ± 2j | 2.0×10<sup>-15</sup> |
| four-tank system (2 inputs) → −0.05, −0.06, −0.07, −0.08 | 1.8×10<sup>-14</sup> |
| observer of the cart inverted pendulum → −6, −7, −8, −9 | 4.4×10<sup>-15</sup> |

### Optimal control (LQR)

| Case | Relative error |
| --- | --- |
| scalar a = b = q = r = 1: P = 1 + √2 | 1.8×10<sup>-16</sup> |
| double integrator, Q = I, R = 1: P = [√3 1; 1 √3], K = [1 √3] | 0 |
| cart inverted pendulum, Q = I, R = 1: residual of the Riccati equation / max \|P\| | 1.1×10<sup>-15</sup> |

### Discretization, frequency response and margins

| Quantity | Error |
| --- | --- |
| Zero-order hold A_d, B_d (double integrator, 1/(s + 2), T = 0.1), relative | 4.6×10<sup>-16</sup> |
| Bode plot of ζ = 0.1, ωn = 2: gain (dB) | 2.8×10<sup>-14</sup> |
| Bode plot of ζ = 0.1, ωn = 2: phase (°) | 5.7×10<sup>-14</sup> |
| L = 2/(s(s + 1)(s + 2)): gain margin (dB) | 1.2×10<sup>-3</sup> |
| … its phase crossover ω, relative | 2.5×10<sup>-8</sup> |
| … phase margin (°) | 4.0×10<sup>-5</sup> |
| … its gain crossover ω, relative | 3.8×10<sup>-5</sup> |

### Modes, eigenvectors and the model before linearization

| Case | Relative error |
| --- | --- |
| sum of the modes against e^{At} x(0) (7 × 7, real and complex modes) | 7.3×10<sup>-15</sup> |
| eigenvector of −1 of [0 1; −2 −3] | 1.1×10<sup>-16</sup> |
| cart inverted pendulum before linearization against 16 times the steps | 1.7×10<sup>-14</sup> |


## Limits and what to keep in mind

- **Repeated eigenvalues.** An eigenvalue repeated k times in a Jordan block (for example two equal poles placed for a system of one input) is computed only to about 10⁻¹⁶ᐟᵏ: the two poles −2, −2 may be shown as −2 ± 10⁻⁸ j. This is a property of the problem: a perturbation ε of the matrix moves such eigenvalues by about ε<sup>1/k</sup>. The modes panel recognizes such a block and gives no decomposition.
- **Step-response measures.** The response is read at 4000 points, so the peak and settling times are correct to the spacing of the points (0.3 ‰ of the time shown) and the overshoot to 0.001 point. A very slow pole next to fast ones makes the time shown long and the spacing coarse.
- **Margins.** They are read from the 400 points of the Bode plot with interpolation, so a margin is correct to about 0.005 dB and 0.001°; the crossover frequencies to 10⁻⁴ relative. A loop with a crossing outside the range of the plot (two decades beyond the eigenvalues) shows ∞.
- **The model before linearization** is integrated with a fixed step; a much faster motion than that of the example models would need more steps.
- **Large or ill-conditioned systems.** The numbers above are for systems of up to eight states with well-separated eigenvalues. The error of the eigenvalues and of pole placement grows with the condition number of the eigenvectors and of the controllability matrix; placing poles far from the eigenvalues of a large system (Ackermann's formula) loses digits.
- **What is shown.** Numbers are shown with four significant digits, much coarser than the errors above.

## Reproducing the evaluation

```bash
npm run accuracy              # the tables of this document (English)
npm run accuracy -- --lang=ja # the tables of ACCURACY.ja.md
node --test tests/accuracy.test.ts
```
