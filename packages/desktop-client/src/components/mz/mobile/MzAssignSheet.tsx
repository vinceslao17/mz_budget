import { Trans, useTranslation } from 'react-i18next';

import { theme } from '@actual-app/components/theme';
import { send } from '@actual-app/core/platform/client/connection';

import type { AutoAssignChanges } from '#components/mz/plan/MzInspector';
import {
  AutoAssign,
  useAutoAssignInput,
} from '#components/mz/plan/MzInspector';
import { usePlanSnapshots } from '#mz/planStore';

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

  return (
    <MzSheet title={t('Assign money')} onClose={onClose}>
      <span style={{ color: theme.pageTextSubdued, fontSize: 13 }}>
        <Trans>
          Pick an automatic option, or close this and tap a category to assign
          an amount yourself.
        </Trans>
      </span>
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
