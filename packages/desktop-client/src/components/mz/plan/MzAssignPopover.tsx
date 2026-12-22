import { useState } from 'react';
import { Trans } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import type { FocusedView } from '#mz/plan';
import { matchesFocusedView } from '#mz/plan';
import { usePlanSnapshots } from '#mz/planStore';

import type { AutoAssignChanges } from './MzInspector';
import { AutoAssign, useAutoAssignInput } from './MzInspector';
import { MzMoneyMove } from './MzMoneyMove';

type MzAssignPopoverProps = {
  month: string;
  firstMonth: string;
  /** Auto-Assign only touches the categories of the focused view. */
  view: FocusedView;
  toBudget: number;
  onAutoAssign: (changes: AutoAssignChanges) => void;
  onAssign: (amount: number, categoryId: string) => void;
  onClose: () => void;
};

/** Opened by the Assign button: Auto-Assign or a manual amount (UX-SPEC §5). */
export function MzAssignPopover({
  month,
  firstMonth,
  view,
  toBudget,
  onAutoAssign,
  onAssign,
  onClose,
}: MzAssignPopoverProps) {
  const [tab, setTab] = useState<'auto' | 'manual'>('auto');
  const snapshots = usePlanSnapshots();
  const autoAssignInput = useAutoAssignInput(month, firstMonth);

  return (
    <View style={{ width: 290 }}>
      <View
        style={{
          flexDirection: 'row',
          gap: 4,
          padding: 8,
          borderBottom: `1px solid ${theme.tableBorder}`,
        }}
      >
        {(['auto', 'manual'] as const).map(id => (
          <Button
            key={id}
            aria-pressed={tab === id}
            variant={tab === id ? 'primary' : 'bare'}
            onPress={() => setTab(id)}
            style={{ flex: 1 }}
          >
            {id === 'auto' ? <Trans>Auto</Trans> : <Trans>Manually</Trans>}
          </Button>
        ))}
      </View>
      {tab === 'auto' ? (
        <View style={{ padding: 8, gap: 4 }}>
          <AutoAssign
            categories={autoAssignInput(
              [...snapshots.entries()]
                .filter(([, snapshot]) => matchesFocusedView(snapshot, view))
                .map(([id]) => id),
            )}
            onApply={changes => {
              onAutoAssign(changes);
              onClose();
            }}
            isBare
          />
        </View>
      ) : (
        <View style={{ alignItems: 'center' }}>
          <MzMoneyMove
            mode="assign"
            initialAmount={Math.max(toBudget, 0)}
            onClose={onClose}
            onSubmit={onAssign}
          />
        </View>
      )}
    </View>
  );
}
