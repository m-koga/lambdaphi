// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The motion panel: the scene of the example system, played along its response =================
   The slider chooses the time; "Play" moves it at the speed of real time, to the end of the response. A new response
   keeps the time of the slider where it can. The panel is shown for the example systems that have a scene. */
import { T } from './020-i18n.ts';
import type { ModelKey } from './050-models.ts';
import type { Response } from './070-response.ts';
import { fmt } from './080-scenario.ts';
import { S } from './060-state.ts';
import { $ } from './400-dom.ts';
import { addView } from './411-panel-views.ts';
import { drawScene, SCENES } from './425-motion.ts';

let shown: { model: ModelKey; p: Record<string, number>; r: Response; ghost?: Response } | null = null,
  playing = false,
  start = 0,
  t0 = 0;
const slider = () => $<HTMLInputElement>('tSlider');

// the sample of the slider, drawn
function frame() {
  if (!shown) return;
  const k = Number(slider().value);
  drawScene($<HTMLCanvasElement>('motion'), shown.model, shown.p, shown.r, k, shown.ghost);
  $('tNow').textContent = `t = ${fmt(shown.r.t[Math.min(k, shown.r.t.length - 1)], 3)} s`;
}
function setPlaying(on: boolean) {
  playing = on;
  $('play').textContent = on ? T('Pause') : T('Play');
  if (on) {
    const r = shown!.r,
      k = Number(slider().value);
    // from the start again when at the end
    t0 = k >= r.t.length - 1 ? 0 : r.t[k];
    start = performance.now();
    requestAnimationFrame(tick);
  }
}
function tick(now: number) {
  if (!playing || !shown) return;
  const r = shown.r,
    t = t0 + (now - start) / 1000,
    end = r.t[r.t.length - 1],
    k = Math.min(r.t.length - 1, Math.round((t / end) * (r.t.length - 1)));
  slider().value = String(k);
  frame();
  if (t >= end) setPlaying(false);
  else requestAnimationFrame(tick);
}

/** Shows the motion of a response of an example system (or hides the panel) */
function setMotion(model: ModelKey, p: Record<string, number>, r: Response | null, ghost?: Response) {
  const has = !!(r && SCENES[model]);
  $('motionPanel').hidden = !has;
  if (!has) {
    shown = null;
    playing = false;
    return;
  }
  shown = { model, p, r: r!, ghost };
  slider().max = String(r!.t.length - 1);
  if (!playing) $('play').textContent = T('Play');
  frame();
}
/** The controls of the motion panel (once, at start-up) */
function initMotion() {
  $('play').addEventListener('click', () => shown && setPlaying(!playing));
  slider().addEventListener('input', () => {
    if (playing) setPlaying(false);
    frame();
  });
}

// the scene of the example model at the times of the response (empty when the settings have an error)
addView('motionPanel', {
  draw: r =>
    r
      ? setMotion(S.model, S.params[S.model] ?? {}, r.response, r.nonlinear ?? undefined)
      : setMotion(S.model, {}, null),
  init: () => initMotion(),
});
