import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import type { FocusedView } from '#mz/plan';
import { usePlanCounts } from '#mz/planStore';

type MzFocusedViewsProps = {
  view: FocusedView;
  onChange: (view: FocusedView) => void;
};

/** Focused View chips (UX-SPEC §6); Snoozed/Overspent only when used. */
export function MzFocusedViews({ view, onChange }: MzFocusedViewsProps) {
  const { t } = useTranslation();
  const counts = usePlanCounts();

  const chips: Array<{ id: FocusedView; label: string; isAlert?: boolean }> = [
    { id: 'all', label: t('All') },
    { id: 'underfunded', label: t('Underfunded') },
    { id: 'overfunded', label: t('Overfunded') },
    { id: 'available', label: t('Money Available') },
  ];
  if (counts.snoozed > 0 || view === 'snoozed') {
    chips.push({ id: 'snoozed', label: t('Snoozed') });
  }
  if (counts.overspent > 0 || view === 'overspent') {
    chips.push({ id: 'overspent', label: t('Overspent'), isAlert: true });
  }

  return (
    <View
      role="group"
      aria-label={t('Focused view')}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        paddingBottom: 12,
      }}
    >
      {chips.map(chip => {
        const isSelected = chip.id === view;
        const count = chip.id === 'all' ? null : counts[chip.id];
        return (
          <Button
            key={chip.id}
            aria-pressed={isSelected}
            variant="bare"
            onPress={() => onChange(chip.id)}
            style={{
              borderRadius: 999,
              padding: '4px 12px',
              border: `1px solid ${
                isSelected ? theme.pillBorderSelected : theme.pillBorder
              }`,
              backgroundColor: isSelected
                ? theme.pillBackgroundSelected
                : chip.isAlert
                  ? theme.errorBackground
                  : theme.pillBackground,
              color: isSelected
                ? theme.pillTextSelected
                : chip.isAlert
                  ? theme.errorTextDark
                  : theme.pillText,
              fontWeight: isSelected ? 600 : 400,
              gap: 6,
            }}
          >
            {chip.label}
            {count != null && count > 0 && <span>{count}</span>}
          </Button>
        );
      })}
    </View>
  );
}
