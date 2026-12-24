// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// What the shared development scripts need to know of this app (the one file of them that is the app's own; see
// REUSE.md): its names, its sister app, and how its core is made. The scripts listed in SHARED (scripts/shared.ts)
// are the same file in LambdaPhi and SigmaOmega and take everything particular from here.
import { PAGE_LAYER, bundle, scriptFiles, version } from './build.ts';

export const APP = {
  /** the name of the app, as the page shows it */
  name: 'LambdaPhi',
  /** the title of the page */
  title: 'LambdaPhi — Modern Control Simulator',
  /** its repository on GitHub */
  repo: 'm-koga/lambdaphi',
  /** the folder of the sister app, cloned next to this one */
  sister: 'sigmaomega',
  /** the version of the app (the newest of the change log) */
  version,
  /** the core: the computing layers for other pages and programs (scripts/build-core.ts) */
  core: {
    /** the global the script of the core sets */
    global: 'LambdaPhiCore',
    /** the name of its files (.js, .mjs, .d.mts, .d.ts) */
    file: 'lambdaphi-core',
    /** the files of src/ts in it, in order: the computing layers (below the page) */
    files: () => scriptFiles({ withInit: false }).filter(f => Number(f.slice(0, 3)) < PAGE_LAYER),
    /** the files of global types its declarations need (none: every type is imported) */
    globalTypes: [] as string[],
    /** the bundle of an entry of those files: a script or an ES module, minified, without the dictionary */
    bundle: (entry: string, format: 'iife' | 'esm') => bundle(entry, { minify: true, dictionary: false, format }),
  },
};
