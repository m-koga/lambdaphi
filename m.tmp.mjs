import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
for (const lang of ['ja','en']) {
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
// a state with every panel used: servo with observer, digital, task
await p.goto(`file:///home/claude/lambdaphi/index.html#lang=${lang}`);
await p.waitForTimeout(600);
const r = await p.evaluate(async () => {
  const S = globalThis.S;
  S.control='servo'; S.observer='full'; S.sample.on=true; S.task={kind:'servo',n:1};
  S.panels=['taskPanel','timePanel','motionPanel','blockPanel','phasePanel','eigPanel','fbPanel','obsPanel','dtPanel','tfPanel','coPanel','sysPanel'];
  globalThis.update?.();
  await new Promise(r=>setTimeout(r,500));
  const out={};
  for (const s of document.querySelectorAll('.prow > section')) {
    s.style.flex='none'; s.style.width='min-content';
    out[s.id]=[Math.ceil(s.getBoundingClientRect().width), s.hidden||s.classList.contains('off')];
  }
  return out;
});
console.log(lang, JSON.stringify(r));
}
await b.close();
