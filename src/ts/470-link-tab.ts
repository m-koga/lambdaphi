// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= A running page opened by links (the textbook's “open in LambdaPhi”) =================
   The links of the textbook open LambdaPhi in the tab named 'lambdaphi'. When that tab is already open, the browser
   keeps the page and changes only the address after '#': the page then opens the new scenario ('hashchange'). A page
   of the textbook on the same site that does not know the tab asks on the BroadcastChannel 'lambdaphi' whether
   LambdaPhi is open ('ping'); every page answers ('pong', with the time it was last used), and the one chosen is sent
   the address ('open'). The same protocol as SigmaOmega (tools/web/so-open.js of the textbook). */
import { isLang, LANG } from './020-i18n.ts';
import { loadScenarioFromURL } from './450-files.ts';
import { setLang } from './460-language.ts';

/** The name of the tab and of the channel of the textbook's links */
export const LINK_TAB = 'lambdaphi';
const TAB_ID = Math.random().toString(36).slice(2);
let lastUsed = Date.now();

/** Opens the language and scenario of an address after '#' (#lang=ja&s=…) in this running page */
export function openLinkHash(hash: string) {
  const m = hash.match(/[#&]lang=([A-Za-z-]+)/),
    l = m && m[1].toLowerCase();
  if (isLang(l) && l !== LANG) setLang(l);
  loadScenarioFromURL(hash);
}
function onChannel(ch: BroadcastChannel, d: unknown) {
  if (!d || typeof d !== 'object') return;
  const msg = d as { type?: string; id?: string; tab?: string; hash?: unknown };
  if (msg.type === 'ping') ch.postMessage({ type: 'pong', id: msg.id, tab: TAB_ID, used: lastUsed });
  else if (msg.type === 'open' && msg.tab === TAB_ID && typeof msg.hash === 'string') {
    const hash = '#' + msg.hash.replace(/^#/, '');
    try {
      history.replaceState(null, '', hash);
    } catch (e) {}
    openLinkHash(hash);
    lastUsed = Date.now();
  }
}
/** Names the tab, follows changes of the address, and answers the textbook's pages (once, at start-up) */
export function listenForLinks() {
  try {
    if (!window.name) window.name = LINK_TAB;
  } catch (e) {}
  addEventListener('hashchange', () => openLinkHash(location.hash));
  addEventListener('focus', () => (lastUsed = Date.now()));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') lastUsed = Date.now();
  });
  if (typeof BroadcastChannel === 'undefined') return;
  const ch = new BroadcastChannel(LINK_TAB);
  ch.onmessage = e => onChannel(ch, e.data);
}
