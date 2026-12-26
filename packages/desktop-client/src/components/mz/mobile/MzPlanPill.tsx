import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { useBudgetActions } from '#budget';
import { useEnvelopeSheetValue } from '#components/budget/envelope/EnvelopeBudgetComponents';
import { MzMoneyMove } from '#components/mz/plan/MzMoneyMove';
import { Breakdown } from '#components/mz/plan/MzPlanHeader';
import { useFormat } from '#hooks/useFormat';
import { rem } from '#mz/mobileType';
import { envelopeBudget } from '#spreadsheet/bindings';

import { MzSheet } from './MzSheet';

/** Ready to Assign pill and the card under it. */
export function MzPlanPill({
  month,
  onStartAssigning,
}: {
  month: string;
  onStartAssigning: () => void;
}) {
  const { t } = useTranslation();
  const format = useFormat();
  const budgetActions = useBudgetActions();
  const toBudget = useEnvelopeSheetValue(envelopeBudget.toBudget) ?? 0;
  const [sheet, setSheet] = useState<'breakdown' | 'fix' | null>(null);

  const tone =
    toBudget > 0
      ? { backgroundColor: theme.noticeBackground, color: theme.noticeTextDark }
      : toBudget < 0
        ? { backgroundColor: theme.errorBackground, color: theme.errorTextDark }
        : { backgroundColor: theme.pillBackground, color: theme.pageText };

  return (
    <View style={{ gap: 7, padding: '0 7px 4px', flexShrink: 0 }}>
      <Button
        variant="bare"
        data-testid="mz-ready-to-assign"
        onPress={() => setSheet('breakdown')}
        style={{
          ...tone,
          justifyContent: 'space-between',
          gap: 12,
          minHeight: 50,
          padding: '6px 15px',
          borderRadius: 999,
        }}
      >
        <span
          style={{
            ...styles.tnum,
            fontSize: rem(24),
            fontWeight: 700,
            whiteSpace: 'nowrap',
          }}
        >
          {format(toBudget, 'financial')}
        </span>
        <span style={{ fontSize: rem(15), textAlign: 'right' }}>
          {toBudget < 0
            ? t('Assigned more than you have')
            : toBudget === 0
              ? t('All Money Assigned')
              : t('Ready to Assign')}
        </span>
      </Button>

      {toBudget !== 0 && (
        <View
          data-testid="mz-assign-card"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '2px 8px 2px 15px',
            minHeight: 50,
            borderRadius: 25,
            backgroundColor: theme.tableBackground,
          }}
        >
          <span style={{ fontSize: rem(15), color: theme.tableText }}>
            {toBudget > 0 ? (
              <Trans>What&apos;s your money for?</Trans>
            ) : (
              <Trans>Take money back</Trans>
            )}
          </span>
          <Button
            onPress={toBudget > 0 ? onStartAssigning : () => setSheet('fix')}
            style={cardButtonStyle}
          >
            {toBudget > 0 ? t('Start Assigning') : t('Fix This')}
          </Button>
        </View>
      )}

      {sheet === 'breakdown' && (
        <MzSheet title={t('Ready to Assign')} onClose={() => setSheet(null)}>
          <Breakdown month={month} />
        </MzSheet>
      )}
      {sheet === 'fix' && (
        <MzSheet title={t('Fix This')} onClose={() => setSheet(null)}>
          <MzMoneyMove
            isInSheet
            mode="fix"
            initialAmount={toBudget}
            onClose={() => setSheet(null)}
            onSubmit={(amount, category) =>
              budgetActions.mutate({
                month,
                type: 'cover-overbudgeted',
                args: {
                  category,
                  amount,
                  currencyCode: format.currency.code,
                },
              })
            }
          />
        </MzSheet>
      )}
    </View>
  );
}

const cardButtonStyle: CSSProperties = {
  minHeight: 44,
  padding: '6px 16px',
  borderRadius: 999,
  border: 'none',
  fontSize: rem(15),
  fontWeight: 600,
  flexShrink: 0,
  backgroundColor: theme.pillBackgroundSelected,
  color: theme.pillTextSelected,
};
