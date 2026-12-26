import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';
import type { CategoryEntity } from '@actual-app/core/types/models';

import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';
import { rem } from '#mz/mobileType';
import { matchesFocusedView } from '#mz/plan';
import type { FocusedView } from '#mz/plan';
import { lastDayOfMonth, ordinal } from '#mz/planRow';
import { computeTarget } from '#mz/targets';
import { useMzAvailableStyle } from '#mz/useMzAvailableStyle';
import { useMzTarget } from '#mz/useMzTargets';

import { useCategorySnapshot } from './useCategorySnapshot';

/**
 * One category of the phone Plan. It stays mounted when collapsed or filtered
 * out, so totals and view counts stay right.
 */
export function MzPlanRow({
  category,
  month,
  view,
  isCollapsed,
  onPress,
}: {
  category: CategoryEntity;
  month: string;
  view: FocusedView;
  isCollapsed: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const format = useFormat();
  const locale = useLocale();
  const snapshot = useCategorySnapshot(category, month);
  const [target] = useMzTarget(category.id);
  const pillStyle = useMzAvailableStyle(category);

  if (isCollapsed || !matchesFocusedView(snapshot, view)) return null;

  const dueMonth = target
    ? computeTarget(target, month, snapshot).dueMonth
    : null;
  const isMonthly = target?.type === 'need' && target.cadence === 'monthly';

  function neededText() {
    const amount = format(snapshot.needed, 'financial');
    if (dueMonth && dueMonth !== month) {
      return t('{{amount}} more needed by {{month}}', {
        amount,
        month: monthUtils.format(dueMonth, 'MMM yyyy', locale),
      });
    }
    if (dueMonth || isMonthly) {
      return t('{{amount}} more needed by the {{day}}', {
        amount,
        day: ordinal(lastDayOfMonth(month)),
      });
    }
    return t('{{amount}} more needed this month', { amount });
  }

  // Categories without a target have neither bar nor text.
  const status = !snapshot.hasTarget
    ? null
    : snapshot.state === 'overspent'
      ? t('Overspent')
      : snapshot.isSnoozed
        ? t('Snoozed')
        : snapshot.needed > 0
          ? neededText()
          : t('Funded');

  const barColor =
    snapshot.state === 'overspent'
      ? theme.errorText
      : snapshot.needed > 0
        ? theme.templateNumberUnderFunded
        : theme.templateNumberFunded;

  return (
    <Button
      variant="bare"
      data-testid="mz-mobile-category"
      onPress={onPress}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'center',
        flexShrink: 0,
        gap: 8,
        minHeight: 56,
        padding: '10px 7px 12px 14px',
        borderRadius: 0,
        borderBottom: `1px solid ${theme.tableBorder}`,
        backgroundColor: theme.tableBackground,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span
          style={{
            fontSize: rem(19),
            textAlign: 'left',
            color: theme.tableText,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {category.name}
        </span>
        <span
          data-testid="mz-available"
          style={{
            ...styles.tnum,
            ...pillStyle,
            ...(snapshot.state === 'zero' && {
              backgroundColor: theme.pillBackground,
              color: theme.tableTextSubdued,
            }),
            fontSize: rem(18),
            fontWeight: 700,
            lineHeight: 1.3,
            borderRadius: 999,
            padding: '1px 10px',
            flexShrink: 0,
            whiteSpace: 'nowrap',
          }}
        >
          {format(snapshot.balance, 'financial')}
        </span>
      </View>
      {snapshot.hasTarget && (
        <>
          <View
            data-testid="mz-progress"
            style={{
              height: 5,
              marginRight: 7,
              borderRadius: 3,
              backgroundColor: theme.pillBorder,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                height: '100%',
                width: `${snapshot.progress ?? 0}%`,
                backgroundColor: barColor,
              }}
            />
          </View>
          <span
            style={{
              fontSize: rem(16),
              textAlign: 'left',
              color: theme.tableTextSubdued,
            }}
          >
            {status}
          </span>
        </>
      )}
    </Button>
  );
}
