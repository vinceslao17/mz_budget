import type { CSSProperties } from 'react';

import { theme } from '@actual-app/components/theme';
import type { CategoryEntity } from '@actual-app/core/types/models';

import {
  useEnvelopeSheetName,
  useEnvelopeSheetValue,
} from '#components/budget/envelope/EnvelopeBudgetComponents';
import { useFeatureFlag } from '#hooks/useFeatureFlag';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { envelopeBudget } from '#spreadsheet/bindings';

import type { AvailableState } from './plan';
import { categorySnapshot } from './plan';
import { computeTarget } from './targets';
import { useMzSnooze, useMzTarget } from './useMzTargets';

export const MZ_PILL_COLORS: Record<AvailableState, CSSProperties> = {
  funded: {
    backgroundColor: theme.noticeBackground,
    color: theme.noticeTextDark,
  },
  underfunded: {
    backgroundColor: theme.warningBackground,
    color: theme.warningTextDark,
  },
  overspent: {
    backgroundColor: theme.errorBackground,
    color: theme.errorTextDark,
  },
  zero: { backgroundColor: 'transparent', color: theme.tableTextSubdued },
};

/**
 * The MZ Available pill colours for a category in the current month sheet,
 * or null when the MZ Plan is off or the budget is not an envelope budget.
 * Used by the mobile Plan (UX-SPEC §11).
 */
export function useMzAvailableStyle(
  category: CategoryEntity,
): CSSProperties | null {
  const isMzPlan = useFeatureFlag('mzPlan');
  const [budgetType = 'envelope'] = useSyncedPref('budgetType');
  const { sheetName } = useEnvelopeSheetName(
    envelopeBudget.catBalance(category.id),
  );
  const month = `${sheetName.slice(6, 10)}-${sheetName.slice(10, 12)}`;

  const balance =
    useEnvelopeSheetValue(envelopeBudget.catBalance(category.id)) ?? 0;
  const budgeted =
    useEnvelopeSheetValue(envelopeBudget.catBudgeted(category.id)) ?? 0;
  const activity =
    useEnvelopeSheetValue(envelopeBudget.catSumAmount(category.id)) ?? 0;
  const goal = useEnvelopeSheetValue(envelopeBudget.catGoal(category.id));
  const longGoal = useEnvelopeSheetValue(
    envelopeBudget.catLongGoal(category.id),
  );
  const [target] = useMzTarget(category.id);
  const [isSnoozed] = useMzSnooze(category.id, month);

  if (!isMzPlan || budgetType !== 'envelope' || category.is_income) return null;

  const snapshot = categorySnapshot({
    balance,
    budgeted,
    activity,
    target: target
      ? computeTarget(target, month, { balance, budgeted, activity })
      : null,
    goal,
    isLongGoal: longGoal === 1,
    isSnoozed,
  });
  return MZ_PILL_COLORS[snapshot.state];
}
