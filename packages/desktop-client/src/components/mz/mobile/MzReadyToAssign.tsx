import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { useEnvelopeSheetValue } from '#components/budget/envelope/EnvelopeBudgetComponents';
import { useFormat } from '#hooks/useFormat';
import { envelopeBudget } from '#spreadsheet/bindings';

export function MzReadyToAssign({ onAssign }: { onAssign: () => void }) {
  const { t } = useTranslation();
  const format = useFormat();
  const toBudget = useEnvelopeSheetValue(envelopeBudget.toBudget) ?? 0;

  const tone =
    toBudget > 0
      ? { backgroundColor: theme.noticeBackground, color: theme.noticeTextDark }
      : toBudget < 0
        ? { backgroundColor: theme.errorBackground, color: theme.errorTextDark }
        : { backgroundColor: theme.tableBackground, color: theme.pageText };

  return (
    <View
      data-testid="mz-ready-to-assign"
      style={{
        ...tone,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '12px 14px',
        borderRadius: 14,
        flexShrink: 0,
      }}
    >
      <View>
        <span style={{ ...styles.tnum, fontSize: 24, fontWeight: 700 }}>
          {format(toBudget, 'financial')}
        </span>
        <span style={{ fontSize: 13, fontWeight: 600 }}>
          {toBudget < 0
            ? t('You assigned more than you have')
            : toBudget === 0
              ? t('All Money Assigned')
              : t('Ready to Assign')}
        </span>
      </View>
      <Button
        variant="primary"
        onPress={onAssign}
        style={{ padding: '10px 22px', borderRadius: 20, fontWeight: 700 }}
      >
        <Trans>Assign</Trans>
      </Button>
    </View>
  );
}
