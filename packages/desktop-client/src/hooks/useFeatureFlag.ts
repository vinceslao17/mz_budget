import type { FeatureFlag } from '@actual-app/core/types/prefs';

import { isUpstreamCompat } from '#mz/compat';

import { useSyncedPref } from './useSyncedPref';

const DEFAULT_FEATURE_FLAG_STATE: Record<FeatureFlag, boolean> = {
  // MZ Budget: Actual's redesigned sidebar is the MZ sidebar (UX-SPEC §4)
  newSidebarUI: !isUpstreamCompat,
  goalTemplatesEnabled: false,
  goalTemplatesUIEnabled: false,
  actionTemplating: false,
  formulaMode: false,
  currency: false,
  balanceForecastReport: false,
  customThemes: false,
  budgetAnalysisReport: false,
  sankeyReport: false,
  mobileCalculator: false,
  monteCarloReport: false,
  // MZ Budget features default on (UX-SPEC §12), off in upstream e2e runs
  mzTerminology: !isUpstreamCompat,
  mzPlan: !isUpstreamCompat,
  mzRegister: !isUpstreamCompat,
  mzMobile: !isUpstreamCompat,
};

export function useFeatureFlag(name: FeatureFlag): boolean {
  const [value] = useSyncedPref(`flags.${name}`);

  return value === undefined
    ? DEFAULT_FEATURE_FLAG_STATE[name] || false
    : String(value) === 'true';
}
