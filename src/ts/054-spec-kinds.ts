// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The kinds of design specifications =================
   One table of the specifications, from which the settings (060-state.ts: the type, the defaults, the reading of a
   scenario), their numbers (110-settings-changes.ts), the inputs of the section Design specifications
   (422-settings-input.ts) and the checks (109-specs.ts: only the measure of each is written there) are made. */
/** The design specifications, each a limit on a measure: the group of its input, the label of its input and its
 *  name in the panel, the comparison (≤ or ≥), the largest value taken (none: any positive value), and the id of
 *  its input and the key of its setting (110-settings-changes.ts). A new specification is an entry here and its
 *  measure in 109-specs.ts: its type, default, reading from a scenario, setting and input follow from here. */
// T: the inputs and names of the specifications
export const SPEC_KINDS = {
  overshoot: {
    group: 'response',
    label: 'Overshoot ≤ (%)',
    name: 'Overshoot (%)',
    at: '≤',
    id: 'specOs',
    setting: 'overshoot',
  },
  rise: { group: 'response', label: 'Rise time ≤ (s)', name: 'Rise time (s)', at: '≤', id: 'specTr', setting: 'rise' },
  settling: {
    group: 'response',
    label: 'Settling time ≤ (s)',
    name: 'Settling time (s)',
    at: '≤',
    id: 'specTs',
    setting: 'settling',
  },
  error: {
    group: 'response',
    label: 'Error |r − y| at the end ≤',
    name: 'Error |r − y| at the end',
    at: '≤',
    id: 'specErr',
    setting: 'specError',
  },
  umax: { group: 'response', label: 'Largest |u| ≤', name: 'Largest |u|', at: '≤', id: 'specU', setting: 'umax' },
  zeta: {
    group: 'poles',
    label: 'Damping ratio ζ ≥',
    name: 'Damping ratio ζ of the poles',
    at: '≥',
    id: 'specZeta',
    setting: 'zeta',
    max: 1,
  },
  sigma: {
    group: 'poles',
    label: 'Real parts ≤ −σ, σ =',
    name: '−(largest real part of the poles)',
    at: '≥',
    id: 'specSigma',
    setting: 'sigma',
  },
} as const;
export type SpecKey = keyof typeof SPEC_KINDS;
/** The key of the setting of a specification */
export type SpecSetting = (typeof SPEC_KINDS)[SpecKey]['setting'];
export const SPEC_KEYS = Object.keys(SPEC_KINDS) as SpecKey[];
/** The largest value of a specification (Infinity: any positive value) */
export const specMax = (k: SpecKey): number => {
  const d: object = SPEC_KINDS[k];
  return 'max' in d ? (d.max as number) : Infinity;
};
// T: the groups of the inputs of the specifications
export const SPEC_GROUPS = { response: 'Response', poles: 'Poles' };
