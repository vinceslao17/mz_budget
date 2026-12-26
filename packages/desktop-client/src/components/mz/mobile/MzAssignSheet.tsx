import { Trans, useTranslation } from 'react-i18next';

import { theme } from '@actual-app/components/theme';
import { send } from '@actual-app/core/platform/client/connection';

import { useBudgetActions } from '#budget';
import { useEnvelopeSheetValue } from '#components/budget/envelope/EnvelopeBudgetComponents';
import type { AutoAssignChanges } from '#components/mz/plan/MzInspector';
import {
  AutoAssign,
  useAutoAssignInput,
} from '#components/mz/plan/MzInspector';
import { MzMoneyMove } from '#components/mz/plan/MzMoneyMove';
import { usePlanSnapshots } from '#mz/planStore';
import { envelopeBudget } from '#spreadsheet/bindings';

import { MzSheet } from './MzSheet';

export function setAssigned(month: string, amounts: AutoAssignChanges) {
  if (amounts.length === 0) return;
  void send('budget/mz-set-budgets', { month, amounts });
}

/** Opened by the Assign button: Auto-Assign for the whole month. */
export function MzAssignSheet({
  month,
  firstMonth,
  onClose,
}: {
  month: string;
  firstMonth: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const snapshots = usePlanSnapshots();
  const autoAssignInput = useAutoAssignInput(month, firstMonth);
  const budgetActions = useBudgetActions();
  const toBudget = useEnvelopeSheetValue(envelopeBudget.toBudget) ?? 0;

  return (
    <MzSheet title={t('Assign money')} onClose={onClose}>
      <span style={{ color: theme.pageTextSubdued, fontSize: 13 }}>
        <Trans>
          Assign an amount to a category, or pick an automatic option.
        </Trans>
      </span>
      <MzMoneyMove
        isInSheet
        mode="assign"
        initialAmount={Math.max(0, toBudget)}
        onClose={onClose}
        onSubmit={(amount, category) =>
          budgetActions.mutate({
            month,
            type: 'transfer-available',
            args: { amount, category },
          })
        }
      />
      <AutoAssign
        categories={autoAssignInput([...snapshots.keys()])}
        onApply={changes => {
          setAssigned(month, changes);
          onClose();
        }}
      />
    </MzSheet>
  );
}
