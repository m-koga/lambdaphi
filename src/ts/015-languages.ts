// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Languages: the languages of the page ================= */
/** The display languages, in the order of the language menu: the one list of the languages (the dictionary
 *  src/i18n.json has an entry for each language but English, and the tests take theirs from here).
 *   tag: lang attribute of the page; name: its name in the menu, in that language; font: font of the plots */
export const LANGUAGES = {
  ja: { tag: 'ja', name: '日本語', font: '"Noto Sans JP",sans-serif' },
  en: { tag: 'en', name: 'English', font: '"Noto Sans JP",sans-serif' },
} as const satisfies Record<string, { tag: string; name: string; font: string }>;
