<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# LambdaPhi User Manual

Modern Control Simulator

<!-- BEGIN:version -->
**Version 1.34.1** (2026-12-24)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | English | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | [Français](manual.fr.md) | [Deutsch](manual.de.md) | [Español](manual.es.md) | [Português](manual.pt.md) | [Русский](manual.ru.md)
<!-- END:langs -->

> This manual is the one the button **Help** of the simulator opens. The names of the screen are those of the English page. The screenshots are only in the version shown on GitHub.

## Contents

<!-- BEGIN:toc -->
- [1. Introduction](#1-introduction)
  - [1.1 What LambdaPhi is](#11-what-lambdaphi-is)
  - [1.2 What it runs on](#12-what-it-runs-on)
  - [1.3 How names are written](#13-how-names-are-written)
- [2. Quick start](#2-quick-start)
- [3. The screen](#3-the-screen)
  - [3.1 The header and the toolbar](#31-the-header-and-the-toolbar)
  - [3.2 The settings](#32-the-settings)
  - [3.3 The panels](#33-the-panels)
  - [3.4 Moving the panels and changing their sizes](#34-moving-the-panels-and-changing-their-sizes)
- [4. Setting up the system](#4-setting-up-the-system)
  - [4.1 The example systems](#41-the-example-systems)
  - [4.2 Writing matrices](#42-writing-matrices)
  - [4.3 Entering a transfer function](#43-entering-a-transfer-function)
  - [4.4 Initial state, reference (input) and end time](#44-initial-state-reference-input-and-end-time)
- [5. Reading the panels](#5-reading-the-panels)
  - [5.1 Time response and motion](#51-time-response-and-motion)
  - [5.2 Phase plane](#52-phase-plane)
  - [5.3 Eigenvalues and stability](#53-eigenvalues-and-stability)
  - [5.4 Transfer function](#54-transfer-function)
  - [5.5 Controllability and observability](#55-controllability-and-observability)
  - [5.6 Modes](#56-modes)
  - [5.7 Frequency response (Bode plot)](#57-frequency-response-bode-plot)
  - [5.8 Calculation steps (by hand)](#58-calculation-steps-by-hand)
  - [5.9 Change of coordinates x = Tz](#59-change-of-coordinates-x--tz)
  - [5.10 Lyapunov function V(x) = xᵀPx](#510-lyapunov-function-vx--xᵀpx)
- [6. Designing control](#6-designing-control)
  - [6.1 State feedback and pole placement](#61-state-feedback-and-pole-placement)
  - [6.2 Optimal control (LQR)](#62-optimal-control-lqr)
  - [6.3 Servo systems](#63-servo-systems)
  - [6.4 Disturbances and model errors](#64-disturbances-and-model-errors)
  - [6.5 Observers](#65-observers)
  - [6.6 Digital control](#66-digital-control)
  - [6.7 Several inputs and outputs](#67-several-inputs-and-outputs)
  - [6.8 Design specifications](#68-design-specifications)
  - [6.9 Dominant poles (second-order approximation)](#69-dominant-poles-second-order-approximation)
  - [6.10 Pole locus as a parameter changes](#610-pole-locus-as-a-parameter-changes)
  - [6.11 Parameter sweep](#611-parameter-sweep)
- [7. Writing the inputs: a summary](#7-writing-the-inputs-a-summary)
- [8. Design tasks and self-check exercises](#8-design-tasks-and-self-check-exercises)
  - [8.1 The kinds of task](#81-the-kinds-of-task)
  - [8.2 Working on a task](#82-working-on-a-task)
  - [8.3 The reference design](#83-the-reference-design)
  - [8.4 In a class](#84-in-a-class)
  - [8.5 Self-check exercises](#85-self-check-exercises)
- [9. Saving and sharing](#9-saving-and-sharing)
- [10. The textbook](#10-the-textbook)
<!-- END:toc -->

## 1. Introduction

### 1.1 What LambdaPhi is

LambdaPhi (λΦ: the eigenvalues λ and the transition matrix Φ) is a simulator of state equations that runs in the browser. You pick a system

dx/dt = A x + B u,   y = C x + D u

from the examples (a DC motor, a mass-spring-damper, a cart inverted pendulum, a four-tank system) or write its matrices A, B, C, D, and see its response, its eigenvalues, its transfer function, its controllability and observability. You can design a state feedback (pole placement and LQR), a servo system, an observer, digital control and the control of systems with several inputs and outputs, and see the response at once. The design tasks give a different task for each number and grade whether a design meets its specifications.

It was made for a course of modern control and the textbook *Hands-On Modern Control*. It is the sister app of SigmaOmega, the simulator of classical control.

### 1.2 What it runs on

It is one HTML file and runs in a recent Chrome, Edge, Firefox or Safari, with nothing to install. Everything is computed in the browser; the settings are sent nowhere. A link of the Web edition of the textbook opens it with the settings of its example or problem. The formulas of the panels (matrices, transfer functions, …) are typeset by MathJax when the network can be reached, and shown as text when it cannot.

### 1.3 How names are written

The names shown on the screen are written in **bold**. An item of the settings is written “subheading › item” (for example **Control › Kind**), or “group › item” in a group with no subheadings (for example **Disturbance › Kind**).

## 2. Quick start

1. Choose **Cart inverted pendulum** in **Kind › Model** and write `[0; 0.1; 0; 0]` in **Initial state › x(0)**. With **System setup**, show **Reference (input)** and choose **None (zero-input response)** in **Kind**: the pendulum starts tilted by 0.1 rad.
2. Look at **Time response** and **Animation**: the upright position is unstable and the pendulum falls. **Poles and zeros** shows an eigenvalue of A with a positive real part.
3. With **System setup**, show **Controller**; choose **State feedback u = −Kx + v** in **Control › Kind** and write `-2, -3, -2±1j` in **Poles**. The gain K that puts the poles of the closed loop there is found, and the pendulum comes back upright.
4. Back in **Plant** (**System setup**), tick **Kind › Compare with the model before linearization** to draw the response of the equations of motion themselves, dotted. Tilt the pendulum more to see them part from the linearized model.
5. **File › Copy link** gives a link that opens these settings.

<!-- shot: overview -->
![The zero-input response of the inverted pendulum](img/overview.en.png)

## 3. The screen

### 3.1 The header and the toolbar

The header has the name, the choice of the language (the ten languages of SigmaOmega: 日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский; this manual is written in each of them) and the version (on a phone, the name and the language only). The buttons of the toolbar:

| Button | What it does |
|---|---|
| **File** | a menu: **Open file** (opens the settings of a saved file), **Save to file** (saves the settings in a JSON file), **Copy link** (copies a link holding the settings in its address), **Name and task of the scenario** (chapter 9), **Compare & reset** (holds responses to compare; chapter 9), **Reset to defaults** (puts every setting back to its first value), **Export results** (the time response, eigenvalues and poles, frequency response, block diagram and matrices in files; chapter 9) |
| **Plots to show** | chooses the other panels shown: **Block diagram**, **State equation**, **Transfer function**, **Time response**, **Frequency response (Bode plot)**, **Phase plane**, **Animation**, **Pole locus as a parameter changes** (the list stays open while several are chosen). At first only **Time response**, **Block diagram** and **State equation** are shown. A panel the settings do not use appears only when they use it. The panels chosen are kept in links and files, and **Reset to defaults** brings back the first ones. The panels of the exercises are not in this menu: an exercise chosen in **Exercises** shows its panel |
| **System setup** | chooses the section shown in the settings (plant, controller, reference (input), disturbance, measurement noise, actuator saturation, design specifications) (3.2) |
| **Analysis and design** | chooses the panels of analysis and design: **Poles and zeros**, **Modes (eigenmodes)**, **Controllability and observability**, **State feedback**, **Observer**, **Digital control**, **Design specifications**, **Dominant poles (second-order approximation)**, **Parameter sweep**, **Change of coordinates x = Tz**, **Lyapunov function V(x) = xᵀPx**, **Calculation steps (by hand)** (the list stays open while several are chosen). A panel the settings do not use appears only when they use it |
| **Exercises** | a menu: the self-check exercises (fifteen) and the design tasks (four), under topics numbered in the order of the chapters of the textbook (**1. Models and their solutions** to **9. Design tasks**); choose one, or **None (no exercise)**. In a small window it has fewer columns, and the rest scrolls; a design task sets its plant and conditions (the control is removed) and shows the panel **Design task**; a self-check exercise shows the panel **Self-check exercise** (Chapter 8) |
| **View settings** | a menu: the arrangements **1 column**, **2 columns** and **Side by side**, and **Reset the layout** (puts the arrangement and the sizes of the panels and the width of the settings back as they were at first) (3.4) |
| **Help** | opens this manual |

### 3.2 The settings

As in SigmaOmega, **≪** in the bar above the settings folds them into a narrow button **≫ Settings** (the panels get wider), and that button shows them again; **⇔** widens them to half the window, and pressed again brings back the first width. With the settings folded, a section chosen in **System setup** or a click on a part of the block diagram shows them. The settings on the left show one of the sections of the parts of a control system. As in SigmaOmega, **System setup** in the toolbar chooses it: **Plant** (with the subheadings **System**, **Initial state** and **Plant simulated**), **Controller** (**Control**, **Observer**, **Digital control**), **Reference (input)**, **Disturbance**, **Measurement noise** and **Actuator saturation**. **Plant** is shown at first. The section shown is kept in links and files too, and a click on a part of the block diagram shows the section of its settings. How long the response is computed (the end time) is set in the panel **Time response**. Everything is computed again at each change. When an expression or a matrix cannot be read, the reason is shown under it in red.

### 3.3 The panels

The panels on the right; some appear with the features that use them.

| Panel | What it shows |
|---|---|
| **Design task n: …** | the number of a design task, the buttons **Start the task** and **Reference design**, its statement, its requirements and specifications, graded (Chapter 8) |
| **Self-check exercise n: …** | the number of a self-check exercise, its problem, the entries of the answers, Check, the steps, Try it in the simulator (8.5) |
| **Design specifications** | each design specification with its value and ✓ or ✗, and whether all are met (6.8) |
| **Pole locus** | the poles as a parameter goes from 1/100 to 100 times its value, the value pointed at, a click puts it in the settings (6.10) |
| **Parameter sweep** | the responses for each value of one parameter drawn together, a table of the poles, stability, overshoot, settling time, largest \|u\| and specifications; a row clicked puts its value in the settings (6.11) |
| **Dominant poles (second-order approximation)** | the dominant poles, the measures of the formulas and of the response, whether the approximation holds, the poles from ζ and ωn (6.9) |
| **Time response** | the states, outputs and inputs against time; the boxes above choose which are drawn |
| **Animation** | a picture of the example system moving; **Play** and the slider move the time |
| **Block diagram** | the block diagram of the whole system: the plant (A, B, C, D), the controller (state feedback, observer), the reference, the disturbance, the noise and the zero-order hold. Only the parts the settings use are drawn; with digital control the controller is in a dashed box. A click on a part shows its settings |
| **Phase plane** | the trajectory of two states (chosen in **Horizontal** and **Vertical**) |
| **Poles and zeros** | in one complex plane, the eigenvalues of A (with a control, the poles of the closed loop) and the zeros of the transfer function chosen; tables of the eigenvalues, with the stability, and of the zeros |
| **Frequency response (Bode plot)** | the gain and phase of the plant, the closed loop or the loop, and the gain and phase margins of the loop (5.7) |
| **Modes** | the eigenvalues, eigenvectors and coefficients in a table, the motion in each mode and their sum, x(0) put on an eigenvector (5.6) |
| **State feedback** | the gain K, the characteristic polynomial of the closed loop, the largest \|u\|, the measures of a servo system, P and the cost of LQR |
| **Observer** | the gain L of the observer, its poles, the error of the estimate |
| **Digital control** | A_d, B_d, the z-plane, the pulse transfer function, the controller as a program |
| **Transfer function** | only the transfer function from an input to an output; with several inputs and outputs, the transfer function matrix too |
| **Controllability and observability** | the ranks of the controllability and observability matrices, the test of each eigenvalue, the canonical forms |
| **State equation** | the A, B, C, D in use |

Every plot can be handled in the same way:

- **Zoom**: turn the wheel on the plot (about the pointer; <kbd>Shift</kbd>: horizontally only, <kbd>Alt</kbd>: vertically only; the complex plane and the phase plane keep the same scale on both axes).
- **Move**: drag the plot (on the eigenvalues, a pole taken is moved instead).
- **The whole plot**: double-click the plot. The range zoomed is kept, even when the settings change, until the whole plot is shown again.
- **Buttons**: with the pointer on a plot, **＋**, **−**, **Fit** and **PNG** (save as an image; chapter 9) appear at its top right; **Fit** stands out while the plot is zoomed.
- **Tooltip**: with the pointer near a point of a curve or a pole ×, its values (the horizontal and vertical axes; the real and imaginary parts in the complex plane) and the name of its curve are shown.

### 3.4 Moving the panels and changing their sizes

As in SigmaOmega, the panels can be moved and their sizes changed. They are in rows, of up to four panels side by side. In the first layout the block diagram is at the top.

- **Closing**: the **×** at the top right of a panel closes it (choose it in **Plots to show** or **Analysis and design** to show it again).
- **Presets**: **1 column** (one panel shown a row), **2 columns** (two a row) and **Side by side** (up to four a row) in **View settings**. The block diagram, when shown, is in the top row, and the panels not shown come after. The widths are made equal; the heights are kept.
- **Moving**: drag the ⠿ at the top left of a panel. Dropped beside another panel, it joins that row; dropped between two rows (near the top or bottom edge of a panel), it gets a row of its own. A blue line shows where it goes. With ⠿ chosen, the arrow keys move it too (← → within its row, ↑ ↓ to the row above or below).
- **Narrow screens**: as the window narrows, the panels stay at the right of the settings panel as long as they can (the settings panel narrows first, down to 220 px). At most 640 px wide, the bar at the bottom switches between the settings and the views.
- **Under the settings panel**: as in SigmaOmega, the **⇤** at the right of the title of a panel places it under the settings panel, at its width; dragging its ⠿ onto the settings panel does the same, between the panels already there. There, **⇥** returns it to its place in the views, as does dragging it into the views (↑↓ change its order under the settings panel). The views always keep one panel (the **⇤** of the last one is disabled). Folding the settings panel hides the panels under it. The panel of an exercise chosen in the menu **Exercises** (a design task or a self-check exercise) is shown by itself at the top of the views on the right; moved elsewhere, it stays there until another exercise is chosen.
- **In a separate window**: as in SigmaOmega, the **⧉** at the right of the title of a panel moves it into a new window of the browser. The sections of the settings panel (Plant, Controller, Reference, …) move the same way by the **⧉** at their top right, and this manual by the **⧉** in its bar (**↩** brings it back); each leaves a note in the settings panel, seen when the section is chosen in System setup, with buttons to show its window or bring it back. There it fills the window (its width and its height), is drawn again as the settings change, and its plots zoom, move and show tooltips as in the page. **↩** in the window, or closing the window, returns it to its place (so does hiding it, or the settings no longer using it). The views always keep one panel. The windows close with the page; those open then are opened again at their places by **View settings › Reopen the separate windows** (a browser may open only one window per click: choose it again for the rest). A message says so when the browser blocks pop-up windows.
- **Height**: drag the bottom edge of a panel to change its height: the height of its drawing (the block diagram too), or of the body of a panel of text and tables, which scrolls within it when shorter than its content.
- **Width**: drag the border between two panels side by side to share their width; each panel has a smallest width of its own (its drawing or table still readable, or its content's width if wider), below which it does not go. When the window is too narrow for the panels of a row at their smallest widths, that row alone puts them one above the other. While a panel is moved, the page scrolls near the top or bottom of the window. The right edge of the settings, or **⇔** above them, sets their width.

The edges and borders move with the arrow keys too, and a double-click puts them back to their first size. Esc during a drag puts everything back. The layout is kept in the browser for the next visit; **View settings › Reset the layout** brings back the first one. On a narrow screen the panels are in one column.

**Menu bar**: the menus are in the order of SigmaOmega. Each menu shows its icon whenever all the menus fit on one line with them; when they do not, the icons go, and when the names still do not fit, the menus have short names (**System**, **Analysis**, **Plots**, **View**). In the narrowest windows **Help** is a ? icon alone.

**Smartphone** (at most 640 px wide): a bar at the bottom with **Settings** and **Views** shows either the settings panel or the panels. Choosing a section in **System setup** shows the settings, choosing a panel in **Plots to show** or **Analysis and design** shows the views. The ⠿ and the edges are not shown.

## 4. Setting up the system

### 4.1 The example systems

Choose one in **Kind › Model**. The parameters start at the values of the table and can be changed below it; under them, **States** says what each state x₁, x₂, … is physically, with its unit.

| Model | States | Inputs | Outputs | Parameters |
|---|---|---|---|---|
| DC motor | ω, i | v | ω | J, b, K, R, L |
| Mass-spring-damper | x, v | f | x | m, c, k |
| Cart inverted pendulum | x, θ, ẋ, θ̇ | f | x, θ | M, m, l, g |
| Four-tank system | h1 … h4 | v1, v2 | h1, h2 | S, a, k, γ1, γ2, v0, g |

The cart inverted pendulum is linearized about the upright position, the four-tank system about its operating point. For these two, **Compare with the model before linearization** draws the response of the equations of motion before linearization (Runge–Kutta), dotted. With a state feedback or a servo system, the same controller acts on that model too. The states and outputs of the four-tank system are the deviations from the operating point, and its **End time** starts at 300 s.

**Edit as matrices** switches to the system **Matrices (enter A, B, C, D)** with the matrices of the example copied, to be edited.

### 4.2 Writing matrices

With **Matrices (enter A, B, C, D)** you write A, B, C, D:

- spaces or commas between the elements of a row, semicolons between rows: `[0 1; -2 -3]` (the outer `[ ]` may be left out);
- elements may be expressions (`2*pi`, `sqrt(2)`, `1e-3`), but not the symbols of parameters;
- an empty D is a zero matrix. Up to 20 states.

### 4.3 Entering a transfer function

With **Transfer function N(s)/D(s)** you write the coefficients of the numerator and the denominator in descending powers of s, as `[1 3 2]`. **Realization** chooses **Controllable canonical form** or **Observable canonical form** for A, B, C, D.

### 4.4 Initial state, reference (input) and end time

- **Initial state › x(0)**: as `[1; 0]` (a row or a column). Empty: zero.
- **Reference (input) › Kind**: **None (zero-input response)**, **Step**, **Impulse**, **Sine**, **Ramp**. With several inputs, **Applied to** chooses one. In a servo system the input is the reference r.
- **End time (s)** in the panel **Time response**: how long the response is computed.

The response at the sampling times is exact: it is computed with the matrix exponential of the system joined with the system that makes the input.

## 5. Reading the panels

### 5.1 Time response and motion

**Time response** draws the quantities chosen (**States**, **Outputs**, **Inputs**) against time. The response of the model before linearization and the estimate of an observer are drawn over them; the legend gives the kind of each line. **Animation** draws the example system in the state at the time of the slider.

### 5.2 Phase plane

The trajectory with two states as axes. For a system of two states, arrows show the direction of dx/dt and lines the directions of the eigenvectors: starting on the eigenvector of a real eigenvalue, the state moves towards the origin (or away from it) along that direction.

### 5.3 Eigenvalues and stability

**Poles and zeros** draws the eigenvalues as × in the complex plane and gives their real and imaginary parts in a table. The system is asymptotically stable when every real part is negative. With a control, the poles of the closed loop are the red ×, and the eigenvalues of A are kept in another colour. With an observer its poles are the blue ×, and the table gives the poles of the whole loop. In the same plane the zeros of the transfer function chosen in the panel **Transfer function** are drawn as ○, and a second table gives their real and imaginary parts.

### 5.4 Transfer function

**Transfer function** gives only the transfer function from the input to the output chosen (with several inputs and outputs, the transfer function matrix too). Its zeros (○) are drawn with the eigenvalues in the panel **Poles and zeros** and listed there. When a pole and a zero are at the same place that panel says that a part of the system is not moved by this input or not seen in this output (Chapter 6 of the textbook). The measures of the step response are in the panels **Design specifications** and **Dominant poles (second-order approximation)**.

### 5.5 Controllability and observability

The controllability and observability matrices, their ranks and the conclusions, and the test of each eigenvalue (the PBH test). For one input and one output it also gives the controllable and observable canonical forms; **Use these matrices** switches to that form.

An eigenvalue that is not controllable stays where it is whatever K is, and one that is not observable whatever the observer gain L is. The plot of **Poles and zeros** frames the first with a dashed square and the second with a dashed diamond. Pole placement (and the observer) keeps them: write them among the poles, and the poles of the controllable (observable) part are placed with the others. Without them the text of the poles names them. A framed pole cannot be dragged; pressed, it says why.

### 5.6 Modes

The panel **Analysis and design › Modes (eigenmodes)** writes the free motion ẋ = F x from x(0) (F = A without control, A − BK with a state feedback, the loop with the integrator and z(0) = 0 for a servo system with an integrator; the reference zero) as a sum of modes, x(t) = Σ cᵢ e^{λᵢt} vᵢ. Its table gives for each mode the eigenvalue λᵢ (with the time constant τ of a real one, ζ and ωn of a complex pair), the eigenvector vᵢ (of unit length, its largest element real and positive) and the coefficient c = V⁻¹ x(0) (V: the eigenvectors side by side). A complex pair is one mode 2 Re(c e^{λt} v), which oscillates.

The plot draws, for the state or output chosen in **Show**, the motion in each mode (dashed) and their sum (solid, e^{Ft} x(0)). **x(0) = v** in a row puts that eigenvector (the real part, for a pair) in x(0), so that the free motion is that mode alone (not offered with an integrator). When a repeated eigenvalue has fewer independent eigenvectors than its multiplicity (a Jordan block, as two equal poles placed for a system of one input), the motion has terms t e^{λt} and is not a sum of modes: only the eigenvalues are given. With an observer the panel shows the modes of the state feedback (the error x − x̂ has the modes of A − LC); with digital control, those of the continuous-time design.

### 5.7 Frequency response (Bode plot)

The panel **Plots to show › Frequency response (Bode plot)** draws the gain (dB) and the phase (°) of G(jω) = C(jωI − A)⁻¹B + D in two plots, one above the other, against the angular frequency ω on a log axis, from two decades below the eigenvalues to two above. **Of** chooses:

- **Plant P(s)**: from the input to the output chosen in **From input** and **To output** (the same choice as the panel Transfer function).
- **Closed loop** (with control): from the input v of a state feedback, or from the reference r of a servo system, to the output. A servo system has 0 dB at low frequencies (no steady-state error).
- **Loop L(s) (broken at the input)** (a plant of one input with control): the loop broken at the input of the plant, L(s) = K(sI − A)⁻¹B; with the integrator, the [K Kz] of the augmented system; with an observer, −C(s)P(s) with the controller C(s) from the outputs to the input. The zeros of 1 + L(s) are the poles of the closed loop. The **Gain margin** (−|L| in dB where the phase is −180°) and the **Phase margin** (180° + ∠L where |L| = 0 dB) are given with their ω, and 0 dB, −180° and the crossovers are dashed on the plots; ∞ when there is no crossing (the loop of an LQR has a phase margin of at least 60° and an infinite gain margin).

With digital control only the plant is drawn. The tooltip of the plots gives ω in rad/s.

### 5.8 Calculation steps (by hand)

The panel **Analysis and design › Calculation steps (by hand)** shows how a result of the other panels is found by hand, step by step, with the numbers of the system of the settings (with a model error, of the design model). Choose the calculation in **Calculation**:

- **Characteristic polynomial and eigenvalues**: the matrix sI − A, its determinant det(sI − A) (for two states through tr A and det A), its roots and what they say about stability.
- **Transfer function C(sI − A)⁻¹B + D**: the denominator det(sI − A), the adjugate adj(sI − A) (a matrix of polynomials), the numerator C adj(sI − A) B, and G(s) with D added; with several inputs or outputs, from the input to the output chosen in the panel Transfer function. Roots shared by the numerator and the denominator are named: they cancel, and those eigenvalues are not controllable from that input or not observable at that output.
- **Controllability matrix and its rank**, **Observability matrix and its rank**: each block (AB, A²B, …; CA, CA², …) as a product, the matrix put together, its determinant when it is square, its rank and the verdict.
- **Pole placement (Ackermann’s formula)** (a state feedback, or a servo system with precompensation, of one input whose K is given by its poles): α(s) from the poles, U<sub>c</sub> and its inverse, α(A), K = [0 ⋯ 0 1] U<sub>c</sub><sup>−1</sup> α(A), and the check det(sI − A + BK) = α(s).
- **Observer gain (Ackermann’s formula)** (a full-order observer of one output): the same with U<sub>o</sub>, L = α(A) U<sub>o</sub><sup>−1</sup> [0 ⋯ 0 1]<sup>T</sup> and det(sI − A + LC).

The numbers are those the other panels show, so the steps can be used to check a calculation done by hand. Wide formulas scroll sideways.

### 5.9 Change of coordinates x = Tz

The panel **Analysis and design › Change of coordinates x = Tz** writes the system in new states z, with x = Tz: ż = T⁻¹AT z + T⁻¹B u, y = CT z + Du. Choose T in **Coordinates**:

- **Modal form (eigenvectors)**: the eigenvectors as the columns of T, so that T⁻¹AT is diagonal; a complex pair σ ± jω gives its real and imaginary parts and a block [σ ω; −ω σ]. A repeated eigenvalue without enough eigenvectors has no modal form.
- **Controllable canonical form**, **Observable canonical form** (one input and one output, controllable or observable): the T that makes that form.
- **A matrix T written**: any invertible n × n matrix, written in **T =**.

The panel gives T and the matrices in z, and puts side by side what does not change: the eigenvalues, the transfer function (the one chosen in the panel Transfer function) and the ranks of the controllability and observability matrices, each marked ✓. The plot shows the states z(t) = T⁻¹x(t) of the time response: they differ from x(t), while the output y(t) is the same. **Use these matrices** switches the system to the matrices in z.

### 5.10 Lyapunov function V(x) = xᵀPx

The panel **Analysis and design › Lyapunov function V(x) = xᵀPx** solves the Lyapunov equation FᵀP + PF = −Q for the matrix F of the free motion (A without control; the closed loop with a state feedback or a servo system, the F of the panel Modes) and a positive definite Q written in **Q =** (empty: the identity; the row of its diagonal is enough). It gives P, its eigenvalues and the verdict: P is positive definite exactly when the system is asymptotically stable, and then V(x) = xᵀPx decreases along every motion (dV/dt = −xᵀQx). V(x(t)) is drawn along the free motion from x(0); with two states, the level curves V = c are drawn dashed with the motion, which crosses them inwards.

## 6. Designing control

### 6.1 State feedback and pole placement

Choose **State feedback u = −Kx + v** in **Control › Kind**. **Gain K** is found in one of three ways:

- **Pole placement**: write the poles of the closed loop in **Poles** as `-2, -3, -1±2j` (± gives a conjugate pair). For one input K is found by Ackermann's formula. The poles can also be dragged: the red × in the plot of the eigenvalues.
- **Enter K**: write K as a matrix.
- **LQR (weights Q, R)**: section 6.2.

The input set in **Reference (input)** becomes v, added to −Kx. The panel **State feedback** gives K, the characteristic polynomial det(sI − A + BK) of the closed loop and the largest \|u\|.

With several inputs, **Several inputs** chooses **The smallest gain found** (of the gains found by several methods, the one of the smallest Frobenius norm) or **Join the inputs by weights g** (u = g w joins the inputs into one, and K = g k: the method of the textbook).

<!-- shot: feedback -->
![A state feedback of the inverted pendulum](img/feedback.en.png)

### 6.2 Optimal control (LQR)

Choose **LQR (weights Q, R)** in **Gain K** and write the weights of the cost J = ∫(xᵀQx + uᵀRu)dt: Q of the states and R of the inputs, as matrices or as the rows of their diagonals (`[1 10 1 1]`). The panel gives the solution P of the Riccati equation, the least cost J = x(0)ᵀP x(0) from x(0) and, for one input, the smallest return difference |1 + K(jωI − A)⁻¹B| (at least 1: the circle condition). In a servo system with an integrator Q has n + 1 rows, the last for the integral of the error.

### 6.3 Servo systems

Choose **Servo: precompensation** or **Servo: integrator** in **Control › Kind**. The input set in **Reference (input)** becomes the reference r, followed by the output chosen in **Output followed**.

- Precompensation: u = −Kx + N r, with N for a DC gain of 1. An error of the model or a disturbance leaves a steady-state error.
- Integrator: u = −Kx + kI∫(r − y)dt, with K and kI from the n + 1 poles of the augmented system (or from LQR). A step disturbance or an error of the model leaves no steady-state error.

The panel gives the final value, the error at the end, the overshoot (relative to the final value), the rise time, the settling time and the largest \|u\|, measured before a disturbance starts. Limits written in **System setup › Design specifications** are marked ✓ when met and ✗ when not (6.8).

With several outputs, **All outputs** in **Output followed** makes each output follow a reference of its own (precompensation by the inverse of the DC gain, or an integrator for each output).

### 6.4 Disturbances and model errors

- **Disturbance**: d is added to the input of the plant (the plant receives u + d): its **Kind** (step, sine), **Amplitude**, start time (**From the time**) and, for a sine, **Angular frequency**.
- **Plant simulated › The plant differs from the model used in the design**: the plant simulated gets parameters of its own, while the design keeps the model, to test how robust a design is.
- **Actuator saturation**: with **Limit each input to |u| ≤ u_max**, the input the controller computes is limited to ±**Largest input u_max** on every input before it enters the plant; the observer and the response use the limited input. There is no anti-windup: an integrator goes on integrating while the input is limited (the windup of an integrator can be seen).

### 6.5 Observers

Choose **Full-order observer** (n poles) or **Reduced-order observer** (n − p poles, p the number of outputs) in **Observer › Kind** and write its **Poles**. The observer estimates the state from the outputs y and the input u; with a control, the controller uses the estimate x̂ in place of x. **x̂(0)** is the initial estimate (empty: zero). **Measurement noise › Standard deviation of the measurement noise** adds normal noise to the measured outputs (the same settings give the same noise).

The time response draws the estimate too. The table of the poles gives those of the whole loop: the poles of the control and of the observer together (the separation theorem). The panel **Observer** gives the gain L, the poles, the error of the estimate at the end and the transfer function of the controller with the estimate. The poles of the observer can be dragged: the blue ×.

Under it, the panel draws the error of the estimate e = x − x̂ of each state against time. For a full-order observer it follows ė = (A − LC)e: it goes to zero with the poles of the observer, whatever the control and the input are (with noise or a model error it does not go to zero). With a control, the row **Separation** checks that the poles of the whole loop are the poles of the control and the poles of the observer, so that the two are designed apart.

<!-- shot: observer -->
![The estimate of an observer](img/observer.en.png)

### 6.6 Digital control

Tick **Digital control › Sample with a zero-order hold**: the controller measures at the sampling times t = kT, computes the input and holds it until the next sample, while the plant moves in continuous time.

- **Sampling period T**.
- **Design**: **In continuous time, then sampled** (the poles or K of the continuous-time design as they are) or **For the discrete-time model (poles as z)** (the poles written as z, 0 for deadbeat control; LQR with the cost Σ(xᵀQx + uᵀRu); a full-order prediction observer). Changing the design rewrites the poles between s and z by z = e^{sT}.
- **Delay of one sample**: the input computed is applied at the next sample.
- **Resolution of the A/D conversion**: the measured outputs are rounded to its steps.

The panel **Digital control** gives A_d, B_d, the z-plane with the unit circle (the eigenvalues of A_d and the poles of the sampled loop) and the pulse transfer function; the loop is stable when every pole is inside the unit circle. With the continuous-time design the time response also draws the response of the continuous-time control. **Update equations of the controller** writes the controller as a program in C or Python (**Copy**).

<!-- shot: digital -->
![The panel of digital control](img/digital.en.png)

### 6.7 Several inputs and outputs

For a system with several inputs or outputs (the four-tank system, or matrices), the panel **Transfer function** gives the transfer function matrix G(s), and the panel **Poles and zeros** its DC gain G(0) and the relative gain array Λ: a diagonal close to 1 means little interaction, elements off the diagonal far from 0 and 1 mean strong interaction. Pole placement is as in section 6.1, servo systems as in section 6.3.

<!-- shot: mimo -->
![The transfer function matrix of the four-tank system](img/mimo.en.png)

### 6.8 Design specifications

Write the specifications in **System setup › Design specifications** and see them checked in the panel **Analysis and design › Design specifications** (a specification left blank is not checked).

| Specification | What is measured |
| --- | --- |
| Overshoot ≤ (%), rise time ≤ (s), settling time ≤ (s) | in a servo system, the response of the output followed (before a disturbance starts); otherwise the step response from the input to the output chosen in the panel **Transfer function** (of the closed loop when there is a control) |
| Error \|r − y\| at the end ≤ | the error of a servo system at the end time |
| Largest \|u\| ≤ | every input in the response shown |
| Damping ratio ζ ≥ | the smallest damping ratio of the poles of the closed loop (with an observer, of the whole loop; with digital control, mapped back to s = ln z / T) |
| Real parts ≤ −σ | the largest real part of the same poles |

The panel gives each value with ✓ or ✗, and whether all are met. The plot of the eigenvalues in **Poles and zeros** draws the edges of the region ζ and σ allow (two rays from the origin and a vertical line) in green dashes; the time response of a servo system, when it draws the outputs, draws the level of the largest overshoot allowed and the settling time in dashes too.

### 6.9 Dominant poles (second-order approximation)

The panel **Analysis and design › Dominant poles (second-order approximation)** shows the poles of the closed loop (without control, the eigenvalues of A) nearest the imaginary axis as the dominant poles (a complex pair with its ζ and ωn, or a real pole with its time constant τ), and puts the overshoot, peak time, settling time (2 %) and rise time (10–90 %) that the formulas of the second-order system ωn²/(s² + 2ζωn s + ωn²) (or of a first-order one) predict beside those of the response (the one the design specifications are measured on, 6.8). It says that the approximation holds when the other poles are at least 5 times as far as the real part of the dominant ones, is rough from 2 to 5 times, and does not hold nearer. The zeros are not taken into account. The plot draws the response and the approximation, both with the final value 1.

Below, **Poles from ζ and ωn** gives the dominant pair −ζωn ± jωn√(1 − ζ²) and the other poles the control needs (real, at −5σ, −6σ, …). **From the design specifications** finds ζ from the overshoot and ωn from the settling time written there. **Place these poles** writes them as the poles of the state feedback (with state feedback when there is no control yet, as z = e^{sT} for a design of the discrete-time model).

### 6.10 Pole locus as a parameter changes

The panel **Plots to show › Pole locus as a parameter changes** draws as dots the poles of the closed loop (without control, the eigenvalues of A) as one parameter goes from 1/100 to 100 times its present value (the counterpart of SigmaOmega's parameter root locus). The dots are pale for small values and dark for large ones; the present poles are red ×. **Parameter** offers three kinds:

- **Gain K × k**: the designed K (and the integrator's gain of a servo system with an integrator) times k, the design kept
- **Weight R × ρ (LQR)**: the R of LQR times ρ, designed again for each ρ (a smaller R spends input more freely and moves the poles left)
- a parameter of the example model: the controller kept and the plant's parameter changed (how robust the design is)

Point at the locus to read the value (the factor) and its poles below the plot; click to put the value in the settings (K × k as K with **Enter K**, R × ρ as R, a parameter of the model as its value). With digital control, the poles in the s-plane of the continuous-time design are drawn.

### 6.11 Parameter sweep

The panel **Analysis and design › Parameter sweep** gives one parameter up to 8 values and runs the settings for each to compare them (the counterpart of SigmaOmega's parameter sweep). **Parameter** offers those of the pole locus (6.10): write in **Values**, separated by commas, the factors of **Gain K × k** and **Weight R × ρ (LQR)** (of the values now), or the values of a parameter of the example model (at first 0.5, 1, 2 and 4 times the value now).

The plot draws the time response of the output or input chosen in **Show** for every value in its colour; the table gives for each value the poles, the stability, the overshoot and settling time (of the response the design specifications are measured on, 6.8), the largest |u| and whether all the specifications are met (✓/✗; — when none is set). The row of the value now is marked (now). Click a row to put its value in the settings (as a click on the pole locus). The parameter and the values belong to the panel: they are not saved in the settings or links.

## 7. Writing the inputs: a summary

| Field | How | Example |
|---|---|---|
| Matrices A, B, C, D, K | spaces or commas in a row, semicolons between rows | `[0 1; -2 -3]` |
| Vectors x(0), x̂(0) | a row or a column | `[1; 0]`, `[1 0]` |
| Poles | separated by commas; ± for a conjugate pair; z with the discrete-time design | `-2, -3, -1±2j`, `0.5, 0` |
| Weights Q, R | a matrix, or the row of its diagonal | `[1 10 1 1]`, `[0.1]` |
| Weights g | one element for each input | `[1 2]` |
| Numbers | expressions too | `2*pi`, `sqrt(2)`, `1e-3` |

## 8. Design tasks and self-check exercises

### 8.1 The kinds of task

Choose a kind of **Design task** in **Exercises** in the toolbar: the plant and the conditions of the task are set at once, and the panel **Design task** appears. Its **Number** changes the number, and a new number sets the task of that number. Each number draws the parameters of the plant and the conditions (reference, disturbance, initial state, noise, sampling period) at random, and the same number always gives the same task: with a number for each student, each gets a task of their own.

| Task | Goal | Requirements | Textbook |
|---|---|---|---|
| Integral servo of a DC motor | the angular velocity follows a step reference; a step disturbance is rejected | an integral servo system | Chapter 8 |
| State feedback with an observer | a mass-spring-damper, only its position measured with noise, brought back to 0 | a state feedback and an observer | Chapters 9, 10 |
| Cart inverted pendulum (integral servo) | the cart moved to a position, the pendulum kept upright; the specifications also met by the model before linearization | an integral servo system following x | Chapters 8, 11 |
| Digital control of a DC motor | the first task by a digital controller with a delay of one sample | an integral servo system, digital control | Chapter 13 |

### 8.2 Working on a task

1. Choose the task in **Exercises**, and change the **Number** in the panel **Design task** if need be: the plant and the conditions are set, and the control is removed.
2. The panel **Design task n: …** gives the statement, the parameters of the plant, and the table of the requirements and specifications.
3. Design the controller in the settings with the features of Chapter 6. Each change is graded again: ✓ for what is met, ✗ for what is not. When everything is met the panel says “All the requirements and specifications are met.”

Every specification is an upper limit:

| Specification | How it is measured |
|---|---|
| Overshoot (%) | the overshoot of the output followed, relative to its final value (before the disturbance starts) |
| Settling time (2 %) (s) | the time after which it stays within ±2 % of the final value (before the disturbance starts) |
| Largest \|u\| | the largest absolute value of the input over the whole response |
| Error \|r − y\| at the end | the difference of the reference and the output at the end time |
| Largest \|θ\| (rad) | the largest absolute value of the angle of the pendulum |
| Time until \|x\| stays within 5 % of x(0) (s) | the time after which \|x\| ≤ 0.05 \|x(0)\| holds |

If the parameters of the plant or the conditions of the task (input, disturbance, initial state, noise, end time, sampling) are changed, the panel says so and the task is not met; **Start the task** sets them again (and removes the control). To leave the task, choose **None (no exercise)** in **Exercises**.

### 8.3 The reference design

**Reference design** in the panel **Design task** replaces your design by one that meets the task (pole placement or LQR, with an observer or sampling when the task needs one). The specifications are the performance of this reference design with some slack, so every task can be met. It is only one answer: change the poles or the weights to find designs that meet the specifications with more margin, or with a smaller \|u\|.

<!-- shot: task -->
![The panel of a design task](img/task.en.png)

### 8.4 In a class

- Give the kind and the number of a task. Students hand in their design by **Copy link** or **Save to file** of the menu **File**: the link or the file holds the task (kind and number) and the whole design, and opening it shows the same grading.
- The grading is done in the browser; no marks are recorded or sent anywhere.

### 8.5 Self-check exercises

Choose a kind under **Self-check exercise** in **Exercises**: the panel **Self-check exercise** appears. Unlike a design task, the settings do not change (an exercise and a design task are not chosen together: choosing one puts the other away).

| Kind | Problem | Answers |
| --- | --- | --- |
| Linearization about an equilibrium | ẍ + cẋ + a sin x = bu and an equilibrium (x = 0 or π) | a₂₁, a₂₂ of A and b₂ of B of the linearized system |
| The matrix exponential and the zero-input response | a 2 × 2 A, x(0), a time t | x₁(t), x₂(t) of x(t) = e^(At)x(0) |
| Eigenvalues and stability | a 2 × 2 A | the eigenvalues (separated by commas, in any order), asymptotically stable or not (1/0) |
| Transfer function of a state equation | A, B, C | b₁, b₀, a₁, a₀ of G(s) = (b₁s + b₀)/(s² + a₁s + a₀) |
| Specifications of a second-order system | ζ, ωₙ | the overshoot M_p (%), the peak time t_p, the settling time t_s ≈ 4/(ζωₙ) |
| Controllability and observability | A, B, C | the ranks of [B AB] and [C; CA] |
| Pole placement by state feedback | A, B = (0 1)ᵀ, the poles wanted | K = (k₁ k₂) |
| Gains of an integral servo system | ẋ = ax + bu, y = x, the poles wanted | k, k_I of u = −kx + k_I z |
| Gain of an observer | A, C = (1 0), the poles wanted | L = (l₁, l₂)ᵀ |
| Poles of the loop with an observer | A, B, C, K, L | the poles of the whole loop (four) |
| LQR of a first-order system | ẋ = ax + bu, q, r | the solution P of the Riccati equation, the gain K, the pole of the closed loop |
| Discretization with a zero-order hold | ẋ = ax + bu, T | a_d, b_d |
| Stability of a discrete-time system | a 2 × 2 A, T | the eigenvalues of A_d = e^(AT), asymptotically stable or not (1/0) |
| Deadbeat control | ẋ₁ = x₂, ẋ₂ = bu, T | K = (k₁ k₂) that puts both poles at 0 |
| Relative gain array | a DC gain matrix G(0) | λ₁₁, λ₁₂, the pairing with less interaction (1/2) |

1. The number gives the problem, the same number always the same one (small whole numbers, to solve by hand). Change it in **Number**, or press **New problem** for a number at random.
2. Enter the answers and press **Check**: each answer gets ✓ or ✗, and the number right is shown (an answer with decimals is right within 1 %).
3. **Show the steps** shows the solution one step at a time with the numbers of the problem (**Next step**); **Show the answer** shows the true values.
4. **Try it in the simulator** puts the system of the problem (with its poles, weights or sampling period) in the settings and shows the panel with the answer (the eigenvalues, the transfer function, controllability and observability, state feedback, the observer, digital control): compare the answers found by hand with the simulator's.

## 9. Saving and sharing

- **File › Copy link**: a link with the settings in its address, as `#lang=…&s=…`; opening it starts with the same settings. The links of the Web edition of the textbook have the same form.
- **File › Save to file**, **File › Open file**: the settings in a JSON file.
- **File › Compare & reset**: opens this section in the settings panel, as in SigmaOmega. **Hold current response** keeps the time response of the moment with the label written above it (empty: **Held 1**, **Held 2**, …); up to four are held, the oldest dropped. The time response draws each held response in its own grey under the current one (the states solid, the outputs and inputs dashed, for the kinds of series shown) with an entry in the legend, so that a change of a gain or a parameter can be compared with what it was. The label of a held response can be changed in its field, **Clear held** forgets them, and **Reset to defaults** puts every setting back to its first value. The held responses are not kept in files or links.
- **File › Name and task of the scenario**: opens this section in the settings panel to write the **Name** and the **Task** of the scenario (blank lines separate paragraphs). When one is not empty, they are shown in a banner at the top of the page, above the settings panel and the panels. They are kept with the settings in files and links, so a scenario with its problem can be given to students as a file or a link. **Edit** in the banner opens the section, **×** hides the banner (it comes back when the name or the task changes), and **Clear the name and task** clears them.
- **File › Reset to defaults**: every setting back to its first value (the name and task are cleared too).
- **File › Export results**: the results of the settings now in a file.
  - **Time response (CSV)**: the time t and a column for each state x, output y and input u (marked as `x:symbol`); with a servo the reference r and the disturbance d, with an observer the estimates x̂, with a nonlinear model the outputs before linearization. Spreadsheets open it as it is (UTF-8 with a BOM).
  - **Eigenvalues and poles (CSV)**: the eigenvalues of A, the poles of the closed loop, of the observer, of the whole loop and the poles in z of digital control, with the real and imaginary parts, |λ|, ζ and ωn.
  - **Frequency response (CSV)**: the angular frequency ω (rad/s), the gain (dB) and the phase (°) of what the panel **Frequency response (Bode plot)** shows (the plant, the closed loop or the loop), one line for each frequency of its plot.
  - **Block diagram (PNG)**, **Block diagram (SVG)**: the block diagram of the settings as an image (PNG at twice its size on a white background, or SVG to enlarge without loss), whether its panel is shown or not.
  - **Matrices (MATLAB/Octave)**, **Matrices (Python/NumPy)**: A, B, C, D, x(0) and the K, Kz, Nm, L, Q, R, P of the design and the Ts, Ad, Bd, Kd, Ld of digital control (those used) as a script.
- **A plot as PNG**: with the pointer on a plot, a button **PNG** appears at its top right (3.3); it saves the plot as a PNG image on a white background.
- In the artifact, the viewer asks before a file is saved.
- The language is chosen in the header; the settings stay as they are.

## 10. The textbook

Each chapter of *Hands-On Modern Control* has boxes “Try it in LambdaPhi”; in the Web edition they have links that open LambdaPhi with their settings.

| Textbook | Features of LambdaPhi |
|---|---|
| Chapters 1–3 | example systems, matrices, time response, phase plane, eigenvalues |
| Chapter 4 | transfer functions, realizations in canonical forms |
| Chapters 5, 6 | controllability and observability, canonical forms |
| Chapter 7 | state feedback, pole placement |
| Chapter 8 | servo systems, disturbances, model errors, design tasks |
| Chapters 9, 10 | observers, the joined system, measurement noise |
| Chapter 11 | LQR |
| Chapters 12, 13 | sampling, digital control |
| Chapter 14 | several inputs and outputs |
