// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The panels of the page, made by the build from the table PANELS (src/ts/057-panels.ts), as scripts/panels.ts of
// SigmaOmega: src/index.html gives the contents of each panel in <template data-panel="ID">, optionally starting with
// <!--head-->…<!--/head--> (controls beside its heading); the build puts at <!--@@PANELS@@--> each panel in the order of
// the table: <section class="card" id="ID">, its heading (its name, translated; or the empty heading titleId that a
// script writes), the head, then the contents. A panel of an exercise starts hidden. A panel of the table without a
// template, or a template without a panel, stops the build.
import { def, PANEL_IDS } from '../src/ts/057-panels.ts';

export const PANELS_MARK = '<!--@@PANELS@@-->';
const TEMPLATE = /\n?[ \t]*<template data-panel="(\w+)">\n([\s\S]*?)\n[ \t]*<\/template>/g;

/** The page with its panels made from their templates (the templates taken out) */
export function expandPanels(html: string): string {
  const parts = new Map<string, string>();
  for (const m of html.matchAll(TEMPLATE)) {
    if (parts.has(m[1])) throw new Error(`src/index.html: two templates of the panel ${m[1]}`);
    parts.set(m[1], m[2]);
  }
  const missing = PANEL_IDS.filter(id => !parts.has(id)),
    extra = [...parts.keys()].filter(id => !(PANEL_IDS as readonly string[]).includes(id));
  if (missing.length || extra.length)
    throw new Error(
      `src/index.html: ${missing.length ? `no <template data-panel> for ${missing.join(', ')}` : ''}` +
        `${extra.length ? ` templates of no panel of PANELS: ${extra.join(', ')}` : ''}`,
    );
  if (!html.includes(PANELS_MARK)) throw new Error(`src/index.html: no ${PANELS_MARK}`);
  const sections = PANEL_IDS.map(id => {
    const d = def(id),
      body = parts.get(id)!,
      m = /^\s*<!--head-->([\s\S]*?)<!--\/head-->\n?/.exec(body),
      h2 = d.titleId ? `<h2 id="${d.titleId}"></h2>` : `<h2 data-i18n>${d.name}</h2>`,
      heading = m ? `      <div class="h2row">${h2}${m[1]}</div>` : `      ${h2}`;
    return `<section class="card" id="${id}"${d.exercise ? ' hidden' : ''}>\n${heading}\n${m ? body.slice(m[0].length) : body}\n    </section>`;
  });
  return html
    .replace(TEMPLATE, '')
    .replace(/\n[ \t]*<!-- The contents of the panels:[^\n]*-->/, '')
    .replace(PANELS_MARK, () => sections.join('\n    '));
}
