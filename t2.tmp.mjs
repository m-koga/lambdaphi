import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1000, height: 1000 } });
await p.goto('file:///home/claude/lambdaphi/index.html#lang=ja');
await p.waitForTimeout(800);
async function drag(sel, tsel, fx, fy) {
  const g = await p.locator(sel).boundingBox(); const t = await p.locator(tsel).boundingBox();
  await p.mouse.move(g.x+g.width/2, g.y+g.height/2); await p.mouse.down();
  await p.mouse.move(t.x+t.width*fx, t.y+t.height*fy, {steps: 8}); await p.mouse.up();
  await p.waitForTimeout(300);
}
await drag('#sysPanel .grip', '#timePanel', 0.8, 0.5);
// heights: block and sys
const hb = await p.locator('#blockPanel .hgrip').boundingBox();
await p.mouse.move(hb.x+100, hb.y+5); await p.mouse.down(); await p.mouse.move(hb.x+100, hb.y+150, {steps:5}); await p.mouse.up();
await p.waitForTimeout(300);
await p.screenshot({ path: '/tmp/lp/h1.png' });
await p.setViewportSize({ width: 800, height: 1000 }); await p.waitForTimeout(400);
await p.screenshot({ path: '/tmp/lp/h2.png' });
console.log(await p.evaluate(()=>[...document.querySelectorAll('.prow.stack')].map(r=>r.textContent.slice(0,20))));
await b.close();
