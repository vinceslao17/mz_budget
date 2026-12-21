import { Budget } from '#components/budget';
import { useFeatureFlag } from '#hooks/useFeatureFlag';
import { useSyncedPref } from '#hooks/useSyncedPref';

import { MzPlan } from './MzPlan';

/**
 * Desktop budget route: the MZ Plan when `mzPlan` is on and the budget is an
 * envelope budget, otherwise Actual's own page.
 */
export function MzBudgetPage() {
  const isMzPlan = useFeatureFlag('mzPlan');
  const [budgetType = 'envelope'] = useSyncedPref('budgetType');
  return isMzPlan && budgetType === 'envelope' ? <MzPlan /> : <Budget />;
}
