import { useState } from 'react';
import type { ComponentType, CSSProperties } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import {
  SvgCheveronDown,
  SvgDotsHorizontalTriple,
  SvgFilter,
  SvgPencilWrite,
} from '@actual-app/components/icons/v1';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import * as monthUtils from '@actual-app/core/shared/months';

import { useBudgetActions } from '#budget';
import { MonthPicker } from '#components/budget/MonthPicker';
import { MzFocusedViews } from '#components/mz/plan/MzFocusedViews';
import { useLocale } from '#hooks/useLocale';
import { pushModal } from '#modals/modalsSlice';
import { rem } from '#mz/mobileType';
import type { FocusedView } from '#mz/plan';
import { useDispatch } from '#redux';

import type { MzMonth } from './MzMonthScope';
import { MzSheet } from './MzSheet';

export const topBarStyle: CSSProperties = {
  flexDirection: 'row',
  alignItems: 'center',
  flexShrink: 0,
  height: 'calc(56px + env(safe-area-inset-top))',
  padding: 'env(safe-area-inset-top) 4px 0 15px',
  backgroundColor: theme.mobilePageBackground,
  color: theme.pageTextDark,
};

/** Month and month picker on the left; filter, edit and menu on the right. */
export function MzPlanTopBar({
  month,
  bounds,
  setMonth,
  view,
  onViewChange,
  onEdit,
}: MzMonth & {
  view: FocusedView;
  onViewChange: (view: FocusedView) => void;
  onEdit: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const dispatch = useDispatch();
  const budgetActions = useBudgetActions();
  const [sheet, setSheet] = useState<'month' | 'filter' | null>(null);

  function openMonthMenu() {
    dispatch(
      pushModal({
        modal: {
          name: 'envelope-budget-month-menu',
          options: {
            month,
            onBudgetAction: (actionMonth, type) =>
              budgetActions.mutate({
                month: actionMonth,
                type,
                args: {},
              } as Parameters<typeof budgetActions.mutate>[0]),
            onEditNotes: () =>
              dispatch(
                pushModal({
                  modal: {
                    name: 'notes',
                    options: {
                      id: `budget-${month}`,
                      name: monthUtils.format(month, 'MMMM yyyy', locale),
                      onSave: async (id, note) => {
                        await send('notes-save', { id, note });
                      },
                    },
                  },
                }),
              ),
          },
        },
      }),
    );
  }

  function selectMonth(selected: string) {
    if (selected >= bounds.start && selected <= bounds.end) {
      setMonth(selected);
      setSheet(null);
    }
  }

  return (
    <View style={topBarStyle}>
      <h1
        data-testid="mz-month"
        style={{ margin: 0, fontSize: rem(24), fontWeight: 500 }}
      >
        {monthUtils.format(month, 'MMM yyyy', locale)}
      </h1>
      <Button
        variant="bare"
        aria-label={t('Choose month')}
        onPress={() => setSheet('month')}
        style={iconButtonStyle}
      >
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: theme.buttonPrimaryBackground,
            color: theme.buttonPrimaryText,
          }}
        >
          <SvgCheveronDown width={12} height={12} />
        </span>
      </Button>
      <View style={{ flex: 1 }} />
      <IconButton
        label={t('Focused views')}
        Icon={SvgFilter}
        isActive={view !== 'all'}
        onPress={() => setSheet('filter')}
      />
      <IconButton
        label={t('Edit plan')}
        Icon={SvgPencilWrite}
        onPress={onEdit}
      />
      <IconButton
        label={t('More actions')}
        Icon={SvgDotsHorizontalTriple}
        onPress={openMonthMenu}
      />

      {sheet === 'month' && (
        <MzSheet title={t('Choose month')} onClose={() => setSheet(null)}>
          <MonthPicker
            isTouch
            startMonth={month}
            numDisplayed={1}
            monthBounds={bounds}
            style={{ flexShrink: 0 }}
            onSelect={selectMonth}
          />
          <Button
            onPress={() => selectMonth(monthUtils.currentMonth())}
            style={{ minHeight: 44, fontSize: rem(16) }}
          >
            <Trans>Today</Trans>
          </Button>
        </MzSheet>
      )}
      {sheet === 'filter' && (
        <MzSheet title={t('Focused views')} onClose={() => setSheet(null)}>
          <MzFocusedViews
            isTouch
            view={view}
            onChange={selected => {
              onViewChange(selected);
              setSheet(null);
            }}
          />
        </MzSheet>
      )}
    </View>
  );
}

const iconButtonStyle: CSSProperties = {
  width: 44,
  height: 44,
  padding: 0,
  justifyContent: 'center',
  color: theme.pageTextDark,
};

function IconButton({
  label,
  Icon,
  isActive,
  onPress,
}: {
  label: string;
  Icon: ComponentType<{ width: number; height: number }>;
  isActive?: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      variant="bare"
      aria-label={label}
      onPress={onPress}
      style={{
        ...iconButtonStyle,
        ...(isActive && { color: theme.pageTextPositive }),
      }}
    >
      <Icon width={20} height={20} />
    </Button>
  );
}
