import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import {
  SvgCheveronLeft,
  SvgCheveronRight,
} from '@actual-app/components/icons/v1';
import { Popover } from '@actual-app/components/popover';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';

import { useEnvelopeSheetValue } from '#components/budget/envelope/EnvelopeBudgetComponents';
import { NotesButton } from '#components/NotesButton';
import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';
import { useNotes } from '#hooks/useNotes';
import { envelopeBudget } from '#spreadsheet/bindings';

import type { MoneyMoveMode } from './MzMoneyMove';
import { MzMoneyMove } from './MzMoneyMove';

type MzPlanHeaderProps = {
  month: string;
  bounds: { start: string; end: string };
  onMonthChange: (month: string) => void;
  onBudgetAction: (type: string, args: Record<string, unknown>) => void;
};

/** Month navigator, month note and the Ready to Assign pill (UX-SPEC §5). */
export function MzPlanHeader({
  month,
  bounds,
  onMonthChange,
  onBudgetAction,
}: MzPlanHeaderProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const currentMonth = monthUtils.currentMonth();
  const note = useNotes(`budget-${month}`);

  const previous = monthUtils.prevMonth(month);
  const next = monthUtils.nextMonth(month);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16,
        padding: '16px 0',
      }}
    >
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Button
            variant="bare"
            aria-label={t('Previous month')}
            isDisabled={previous < bounds.start}
            onPress={() => onMonthChange(previous)}
          >
            <SvgCheveronLeft width={14} height={14} />
          </Button>
          <h1
            data-testid="selected-budget-month"
            style={{
              margin: 0,
              minWidth: 170,
              textAlign: 'center',
              fontSize: 22,
              fontWeight: 700,
              color: theme.pageTextDark,
            }}
          >
            {monthUtils.format(month, 'MMMM yyyy', locale)}
          </h1>
          <Button
            variant="bare"
            aria-label={t('Next month')}
            isDisabled={next > bounds.end}
            onPress={() => onMonthChange(next)}
          >
            <SvgCheveronRight width={14} height={14} />
          </Button>
          {month !== currentMonth && (
            <Button
              variant="bare"
              onPress={() => onMonthChange(currentMonth)}
              style={{ marginLeft: 4, color: theme.pageTextLink }}
            >
              <Trans>Today</Trans>
            </Button>
          )}
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingLeft: 34,
            color: theme.pageTextSubdued,
            fontSize: 13,
          }}
        >
          <NotesButton
            id={`budget-${month}`}
            width={13}
            height={13}
            defaultColor={theme.pageTextSubdued}
            tooltipPosition="bottom start"
          />
          <span
            style={{
              maxWidth: 360,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {note || t('Enter a note…')}
          </span>
        </View>
      </View>
      <ReadyToAssign month={month} onBudgetAction={onBudgetAction} />
    </View>
  );
}

type ReadyToAssignProps = {
  month: string;
  onBudgetAction: MzPlanHeaderProps['onBudgetAction'];
};

function ReadyToAssign({ month, onBudgetAction }: ReadyToAssignProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const toBudget = useEnvelopeSheetValue(envelopeBudget.toBudget) ?? 0;
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  const [moneyMove, setMoneyMove] = useState<MoneyMoveMode | null>(null);
  const amountRef = useRef<HTMLButtonElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);

  const tone =
    toBudget > 0
      ? { backgroundColor: theme.noticeBackground, color: theme.noticeTextDark }
      : toBudget < 0
        ? { backgroundColor: theme.errorBackground, color: theme.errorTextDark }
        : {
            backgroundColor: theme.tableBackground,
            color: theme.pageTextSubdued,
          };

  return (
    <View
      data-testid="budget-summary"
      data-month={month}
      style={{
        ...tone,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        padding: '10px 12px 10px 20px',
        borderRadius: 12,
        border: `1px solid ${theme.tableBorder}`,
        minWidth: 300,
      }}
    >
      <Button
        ref={amountRef}
        variant="bare"
        aria-label={t('Show the Ready to Assign breakdown')}
        onPress={() => setIsBreakdownOpen(true)}
        style={{
          color: 'inherit',
          flexDirection: 'column',
          alignItems: 'flex-start',
          padding: 0,
        }}
      >
        {toBudget === 0 ? (
          <span style={{ fontSize: 17, fontWeight: 700 }}>
            <Trans>All Money Assigned</Trans>
          </span>
        ) : (
          <>
            <span style={{ ...styles.tnum, fontSize: 24, fontWeight: 700 }}>
              {format(toBudget, 'financial')}
            </span>
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              {toBudget > 0
                ? t('Ready to Assign')
                : t('You assigned more than you have')}
            </span>
          </>
        )}
      </Button>
      {toBudget !== 0 && (
        <Button
          ref={actionRef}
          variant={toBudget > 0 ? 'primary' : 'normal'}
          onPress={() => setMoneyMove(toBudget > 0 ? 'assign' : 'fix')}
          style={{ marginLeft: 'auto' }}
        >
          {toBudget > 0 ? t('Assign') : t('Fix This')}
        </Button>
      )}

      <Popover
        triggerRef={amountRef}
        isOpen={isBreakdownOpen}
        onOpenChange={() => setIsBreakdownOpen(false)}
        placement="bottom"
      >
        <Breakdown month={month} />
      </Popover>
      <Popover
        triggerRef={actionRef}
        isOpen={moneyMove != null}
        onOpenChange={() => setMoneyMove(null)}
        placement="bottom end"
      >
        {moneyMove && (
          <MzMoneyMove
            mode={moneyMove}
            initialAmount={toBudget}
            onClose={() => setMoneyMove(null)}
            onSubmit={(amount, categoryId) => {
              if (moneyMove === 'assign') {
                onBudgetAction('transfer-available', {
                  amount,
                  category: categoryId,
                });
              } else {
                onBudgetAction('cover-overbudgeted', {
                  category: categoryId,
                  amount,
                  currencyCode: format.currency.code,
                });
              }
            }}
          />
        )}
      </Popover>
    </View>
  );
}

function Breakdown({ month }: { month: string }) {
  const { t } = useTranslation();
  const format = useFormat();
  const locale = useLocale();
  const previousName = monthUtils.format(
    monthUtils.prevMonth(month),
    'MMMM',
    locale,
  );
  const monthName = monthUtils.format(month, 'MMMM', locale);

  const fromLastMonth =
    useEnvelopeSheetValue(envelopeBudget.fromLastMonth) ?? 0;
  const income = useEnvelopeSheetValue(envelopeBudget.totalIncome) ?? 0;
  const overspent =
    useEnvelopeSheetValue(envelopeBudget.lastMonthOverspent) ?? 0;
  const assigned = useEnvelopeSheetValue(envelopeBudget.totalBudgeted) ?? 0;
  const held = useEnvelopeSheetValue(envelopeBudget.forNextMonth) ?? 0;

  // Signs follow Actual's TotalsList: overspent and assigned are stored
  // negative, money held for next month positive.
  const lines: Array<[ReactNode, number]> = [
    [t('Left over from {{month}}', { month: previousName }), fromLastMonth],
    [t('Inflow: Ready to Assign in {{month}}', { month: monthName }), income],
    [t('Overspent in {{month}}', { month: previousName }), overspent],
    [t('Assigned in {{month}}', { month: monthName }), assigned],
    [t('Assigned in future months'), -held],
  ];
  const visible = lines.filter(([, value]) => value !== 0);

  return (
    <View style={{ padding: 14, gap: 6, minWidth: 300 }}>
      {visible.length === 0 && (
        <span style={{ color: theme.menuItemTextHeader }}>
          <Trans>Nothing to show for this month yet.</Trans>
        </span>
      )}
      {visible.map(([label, value], index) => (
        <View
          key={index}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 16,
            color: theme.menuItemText,
          }}
        >
          <span>{label}</span>
          <span style={{ ...styles.tnum, fontWeight: 600 }}>
            {format(value, 'financial-with-sign')}
          </span>
        </View>
      ))}
    </View>
  );
}
