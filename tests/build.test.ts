// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The page and the core: the version, the dictionary, and the computing layers as LambdaPhiCore
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { build } from '../scripts/build.ts';
import { buildCore } from '../scripts/build-core.ts';
import { CHANGELOG } from '../src/ts/010-changelog.ts';

test('the page has the version of the change log and the dictionary', () => {
  const { html, version } = build();
  assert.equal(version, CHANGELOG[0].v);
  assert.match(html, new RegExp(`<meta name="version" content="${version.replace(/\./g, '\\.')}">`));
  assert.doesNotMatch(html, /@@\w+@@/);
});
test('the change log: versions in decreasing order, the same number of items in each language', () => {
  const num = (v: string) => v.split('.').reduce((s, x) => s * 1000 + Number(x), 0);
  CHANGELOG.forEach((e, i) => {
    assert.equal(e.en.length, e.ja.length, e.v);
    if (i) assert.ok(num(CHANGELOG[i - 1].v) > num(e.v));
  });
});
test('the core computes as the page does', () => {
  const { js, version } = buildCore({ types: false }),
    ctx: Record<string, unknown> = { TextEncoder, TextDecoder, btoa, atob };
  vm.runInNewContext(js, ctx);
  const core = ctx.LambdaPhiCore as Record<string, any>;
  assert.equal(core.version, version);
  const { sys } = core.systemOf();
  // (arrays of another realm: compared as JSON)
  assert.equal(JSON.stringify(core.eig(sys.A).map((e: { re: number }) => Math.round(e.re * 1e9) / 1e9)), '[-2,-3]');
  assert.equal(core.T('Time response'), 'Time response');
});
