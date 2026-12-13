// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Where the user manual is, and its languages (shared by scripts/manual.ts and scripts/manual-shots.ts)
import path from 'node:path';

export const ROOT = path.join(import.meta.dirname, '..');
export const MANUAL_DIR = path.join(ROOT, 'docs', 'manual');
export const MANUAL_LANGS = ['ja', 'en'] as const;
export type MLang = (typeof MANUAL_LANGS)[number];
export const manualPath = (l: MLang) => path.join(MANUAL_DIR, `manual.${l}.md`);
