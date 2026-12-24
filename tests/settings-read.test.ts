// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The one table of the settings (SETTING_FIELDS of 063-settings-read.ts): every setting is read by an entry of its own
// or is one of the few read by applySettings itself, every entry is a setting, and each default is a value its field
// takes; applySettings takes what its field takes and refuses the rest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings } from '../src/ts/060-state.ts';
import {
  applySettings,
  SETTING_FIELDS,
  SPECIAL_SETTINGS,
  takes,
  valueAt,
  type FieldKind,
} from '../src/ts/063-settings-read.ts';

// the paths of the values of the default settings ('tEnd', 'dist.amp'), the special ones left whole
function leaves(o: Record<string, unknown>, at = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    (SPECIAL_SETTINGS as readonly string[]).includes(at + k)
      ? []
      : v && typeof v === 'object' && !Array.isArray(v)
        ? leaves(v as Record<string, unknown>, `${at}${k}.`)
        : [at + k],
  );
}
const FIELDS = SETTING_FIELDS as Record<string, FieldKind>;

test('every setting has its entry in SETTING_FIELDS (or is read by applySettings itself), and every entry is a setting', () => {
  const d = defaultSettings() as unknown as Record<string, unknown>,
    paths = leaves(d);
  assert.deepEqual(
    paths.filter(p => !(p in FIELDS)),
    [],
    'a setting without its entry in SETTING_FIELDS: it would not be read from a file or a link',
  );
  assert.deepEqual(
    Object.keys(FIELDS).filter(p => !paths.includes(p)),
    [],
  );
  for (const k of SPECIAL_SETTINGS) assert.ok(k in d, k);
});

test('each default is a value its field takes', () => {
  const d = defaultSettings();
  for (const [p, f] of Object.entries(FIELDS))
    assert.ok(takes(f, valueAt(d, p)), `${p} = ${JSON.stringify(valueAt(d, p))}`);
});

test('applySettings takes a value of the right kind within its limits, and keeps the default for any other', () => {
  const st = defaultSettings();
  applySettings(
    { tEnd: 5, dist: { amp: -2, t0: -1 }, sample: { T: 0.05, design: 'nonsense' }, plot: { u: 'yes' }, track: -1 },
    st,
  );
  const d = defaultSettings();
  assert.equal(st.tEnd, 5);
  assert.equal(st.dist.amp, -2);
  assert.equal(st.dist.t0, d.dist.t0);
  assert.equal(st.sample.T, 0.05);
  assert.equal(st.sample.design, d.sample.design);
  assert.equal(st.plot.u, d.plot.u);
  assert.equal(st.track, -1);
  for (const bad of [Infinity, NaN, 1e7, 0]) {
    const s2 = defaultSettings();
    applySettings({ tEnd: bad }, s2);
    assert.equal(s2.tEnd, d.tEnd, String(bad));
  }
});
