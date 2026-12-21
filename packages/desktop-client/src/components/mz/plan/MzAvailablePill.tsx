import type { CSSProperties, Ref } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';

import { useFormat } from '#hooks/useFormat';
import type { AvailableState } from '#mz/plan';

type MzAvailablePillProps = {
  state: AvailableState;
  amount: number;
  ref?: Ref<HTMLButtonElement>;
  onPress?: () => void;
};

const PILL_COLORS: Record<AvailableState, CSSProperties> = {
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

/** The coloured Available amount of a Plan row (UX-SPEC §6). */
export function MzAvailablePill({
  state,
  amount,
  ref,
  onPress,
}: MzAvailablePillProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const label = {
    funded: t('Funded'),
    underfunded: t('Underfunded'),
    overspent: t('Overspent'),
    zero: t('Nothing available'),
  }[state];

  return (
    <Button
      ref={ref}
      variant="bare"
      aria-label={`${format(amount, 'financial')}, ${label}`}
      onPress={onPress}
      style={{
        ...styles.tnum,
        ...PILL_COLORS[state],
        borderRadius: 999,
        padding: '2px 10px',
        minWidth: 72,
        justifyContent: 'flex-end',
        fontWeight: 600,
      }}
    >
      {format(amount, 'financial')}
    </Button>
  );
}
