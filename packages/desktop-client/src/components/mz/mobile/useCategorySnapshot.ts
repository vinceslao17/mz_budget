import { useEffect } from 'react';

import type { CategoryEntity } from '@actual-app/core/types/models';

import { useEnvelopeSheetValue } from '#components/budget/envelope/EnvelopeBudgetComponents';
import { categorySnapshot } from '#mz/plan';
import { usePlanStore } from '#mz/planStore';
import { computeTarget } from '#mz/targets';
import { useMzSnooze, useMzTarget } from '#mz/useMzTargets';
import { envelopeBudget } from '#spreadsheet/bindings';

/** A category's values and state this month, also published to the store. */
export function useCategorySnapshot(category: CategoryEntity, month: string) {
  const store = usePlanStore();
  const budgeted =
    useEnvelopeSheetValue(envelopeBudget.catBudgeted(category.id)) ?? 0;
  const activity =
    useEnvelopeSheetValue(envelopeBudget.catSumAmount(category.id)) ?? 0;
  const balance =
    useEnvelopeSheetValue(envelopeBudget.catBalance(category.id)) ?? 0;
  const goal = useEnvelopeSheetValue(envelopeBudget.catGoal(category.id));
  const longGoal = useEnvelopeSheetValue(
    envelopeBudget.catLongGoal(category.id),
  );
  const [target] = useMzTarget(category.id);
  const [isSnoozed] = useMzSnooze(category.id, month);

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

  useEffect(() => {
    store.set(category.id, snapshot);
  });
  useEffect(() => () => store.remove(category.id), [store, category.id]);

  return snapshot;
}
