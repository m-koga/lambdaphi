// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The public API of LambdaPhi: the names other pages may rely on, kept from one version to the next. The core
// (lambdaphi-core.js / .mjs, scripts/build-core.ts) holds every exported name of the computing layers, but only these
// are promised; the textbook "Hands-On Modern Control" (m-koga/lambdaphi-textbook) uses them in its numbers
// (data/problems/, run on the page) and in its Web edition (tools/web/, with the core). tests/core-api.test.ts checks
// that each is there. To rename or remove one, change the textbook in the same step, and say so in the change log.

/** The names of the core (also globals of the page), by topic */
export const CORE_API = {
  about: ['version', 'LANGUAGES', 'MODELS', 'T'],
  settings: ['S', 'defaultSettings', 'applySettings', 'scenarioOf', 'systemOf', 'initialState', 'parsePoles'],
  run: ['runSettings', 'resultOf'],
  matrices: ['eig', 'eigenvalues', 'eigenvector', 'eye', 'inv', 'mul', 'sub', 'solve', 'radius'],
  polynomials: ['fromRoots', 'roots', 'polyEval', 'realize'],
  analysis: [
    'transferFunction',
    'stepMeasures',
    'ctrbMatrix',
    'obsvMatrix',
    'rank',
    'modes',
    'changeOf',
    'lyapunovOf',
    'simulate',
  ],
  design: [
    'placePoles',
    'feedbackOf',
    'simulateLoop',
    'loopMatrix',
    'maxInput',
    'servoOf',
    'servoMeasures',
    'simulateServo',
    'referenceDesign',
    'observerOf',
    'initialEstimate',
    'simulateObserver',
    'controllerSystem',
    'lqrCost',
    'returnDifference',
    'digitalOf',
    'digitalPoles',
    'simulateDigital',
  ],
  tasks: ['taskOf', 'gradeTask', 'quizProblem', 'quizAnswers', 'quizOk'],
  text: ['polesText', 'texNum', 'texMatrix'],
} as const;

/** The globals of the page only (the textbook's numbers and links): the results of the last update and the opening
 *  of a scenario from the address */
export const PAGE_API = ['lastResult', 'loadScenarioFromURL'] as const;

/** A computation by the core, and its value (the shared tests/core-api.test.ts runs it in the ES module in Node):
 *  the eigenvalues of the first example */
export const CORE_SAMPLE = {
  run: (C: any): unknown => C.polesText(C.eig(C.systemOf(C.defaultSettings()).sys.A), 3),
  value: '-2, -3',
};

/** Every name of the core's public API */
export const coreApiNames = (): string[] => Object.values(CORE_API).flat();
