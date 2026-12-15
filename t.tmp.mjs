import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1400, height: 1100 } });
await p.goto('file:///home/claude/lambdaphi/index.html#lang=ja');
await p.waitForTimeout(800);
const rows = () => p.evaluate(() => [...document.querySelector('main > .views').children].map(r => [...r.children].filter(c=>c.tagName==='SECTION').map(c => c.id).join(' ')).join(' | '));
console.log(await rows());
async function drag(sel, tsel, fx, fy) {
  const g = await p.locator(sel).boundingBox(); const t = await p.locator(tsel).boundingBox();
  await p.mouse.move(g.x+g.width/2, g.y+g.height/2); await p.mouse.down();
  await p.mouse.move(t.x+t.width*fx, t.y+t.height*fy, {steps: 8}); await p.mouse.up();
  await p.waitForTimeout(300);
  console.log(sel, '->', tsel, await rows());
}
await drag('#sysPanel .grip', '#timePanel', 0.8, 0.5);
await drag('#blockPanel .grip', '#sysPanel', 0.8, 0.5);
await drag('#motionPanel .grip', '#blockPanel', 0.8, 0.5);
await p.setViewportSize({ width: 1000, height: 600 });
await p.evaluate(() => scrollTo(0, 0));
await drag('#coPanel .grip', '#timePanel', 0.5, 0.5);
await b.close();
