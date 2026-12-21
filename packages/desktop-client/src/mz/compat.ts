import * as Platform from '@actual-app/core/shared/platform';

/** localStorage key an MZ e2e test sets to run with MZ features on. */
export const MZ_E2E_STORAGE_KEY = 'mz-e2e';

function hasMzE2eOptIn() {
  try {
    return globalThis.localStorage?.getItem(MZ_E2E_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Upstream-compatible mode: under Playwright, unless a test opts in, MZ
 * customisations (brand text, terminology, MZ theme, MZ Plan) are off so
 * Actual's own e2e suite keeps guarding upstream behaviour. MZ features have
 * their own e2e tests (e2e/mz-*.test.ts) that opt in. Never true for users.
 */
// `navigator.webdriver` also catches e2e tests that set a real browser user
// agent (e.g. multitab.test.ts); it is only true under browser automation.
const isAutomated =
  Platform.isPlaywright ||
  (typeof navigator !== 'undefined' && navigator.webdriver === true);

export const isUpstreamCompat = isAutomated && !hasMzE2eOptIn();
