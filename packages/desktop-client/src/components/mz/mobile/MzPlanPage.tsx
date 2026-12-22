import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { Button } from '@actual-app/components/button';
import {
  SvgCheveronDown,
  SvgCheveronLeft,
  SvgCheveronRight,
} from '@actual-app/components/icons/v1';
import { Input } from '@actual-app/components/input';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';
import type {
  CategoryEntity,
  CategoryGroupEntity,
} from '@actual-app/core/types/models';

import { useSaveCategoryMutation } from '#budget';
import { BudgetPage } from '#components/mobile/budget/BudgetPage';
import { MobilePageHeader, Page } from '#components/Page';
import { useCategories } from '#hooks/useCategories';
import { useFeatureFlag } from '#hooks/useFeatureFlag';
import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { useMzAvailableStyle } from '#mz/useMzAvailableStyle';

import { MzAssignSheet } from './MzAssignSheet';
import { MzCategorySheet } from './MzCategorySheet';
import { MzMonthScope } from './MzMonthScope';
import type { MzMonth } from './MzMonthScope';
import { MzReadyToAssign } from './MzReadyToAssign';
import { useCategorySnapshot } from './useCategorySnapshot';

/** Phone budget route: the MZ Plan, or Actual's page when it is off. */
export function MzMobileBudgetPage() {
  const isMzMobile = useFeatureFlag('mzMobile');
  const [budgetType = 'envelope'] = useSyncedPref('budgetType');
  if (!isMzMobile || budgetType !== 'envelope') {
    return <BudgetPage />;
  }
  return <MzMonthScope>{scope => <MzPlanPage {...scope} />}</MzMonthScope>;
}

function MzPlanPage({ month, bounds, setMonth }: MzMonth) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: { grouped } = { grouped: [] } } = useCategories();
  const [selected, setSelected] = useState<CategoryEntity | null>(null);
  const previous = monthUtils.prevMonth(month);
  const next = monthUtils.nextMonth(month);
  const isAssigning = searchParams.has('assign');
  const current = grouped
    .flatMap(group => group.categories ?? [])
    .find(category => category.id === selected?.id);

  return (
    <Page
      padding={0}
      header={
        <MobilePageHeader
          title={monthUtils.format(month, 'MMMM yyyy', locale)}
          leftContent={
            <Button
              variant="bare"
              aria-label={t('Previous month')}
              isDisabled={previous < bounds.start}
              onPress={() => setMonth(previous)}
            >
              <SvgCheveronLeft width={18} height={18} />
            </Button>
          }
          rightContent={
            <Button
              variant="bare"
              aria-label={t('Next month')}
              isDisabled={next > bounds.end}
              onPress={() => setMonth(next)}
            >
              <SvgCheveronRight width={18} height={18} />
            </Button>
          }
        />
      }
    >
      <View
        data-testid="mz-mobile-plan"
        style={{ padding: '10px 10px 170px', gap: 10, overflowY: 'auto' }}
      >
        <MzReadyToAssign onAssign={() => setSearchParams({ assign: '1' })} />
        {grouped
          .filter(group => !group.is_income && !group.hidden)
          .map(group => (
            <Group
              key={group.id}
              group={group}
              month={month}
              onSelect={setSelected}
            />
          ))}
      </View>
      {current && (
        <MzCategorySheet
          key={current.id}
          category={current}
          month={month}
          onClose={() => setSelected(null)}
        />
      )}
      {isAssigning && (
        <MzAssignSheet
          month={month}
          firstMonth={bounds.start}
          onClose={() => setSearchParams({}, { replace: true })}
        />
      )}
    </Page>
  );
}

function Group({
  group,
  month,
  onSelect,
}: {
  group: CategoryGroupEntity;
  month: string;
  onSelect: (category: CategoryEntity) => void;
}) {
  const { t } = useTranslation();
  const saveCategory = useSaveCategoryMutation();
  const [isCollapsed, setCollapsed] = useState(false);
  const [isAdding, setAdding] = useState(false);

  return (
    <View style={{ flexShrink: 0 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '4px 4px',
        }}
      >
        <Button
          variant="bare"
          onPress={() => setCollapsed(!isCollapsed)}
          style={{ gap: 6, fontWeight: 700, color: theme.pageTextDark }}
        >
          <SvgCheveronDown
            width={14}
            height={14}
            style={{ transform: isCollapsed ? 'rotate(-90deg)' : undefined }}
          />
          {group.name}
        </Button>
        <Button
          variant="bare"
          aria-label={t('Add category to {{name}}', { name: group.name })}
          onPress={() => setAdding(true)}
          style={{ fontSize: 20 }}
        >
          +
        </Button>
      </View>
      {isAdding && (
        <Input
          autoFocus
          placeholder={t('New category name')}
          aria-label={t('New category name')}
          onEnter={value => {
            if (value.trim()) {
              saveCategory.mutate({
                category: {
                  id: 'new',
                  name: value.trim(),
                  group: group.id,
                  is_income: false,
                  hidden: false,
                },
              });
            }
            setAdding(false);
          }}
          onBlur={() => setAdding(false)}
        />
      )}
      <View
        style={{
          backgroundColor: theme.tableBackground,
          borderRadius: 12,
          overflow: 'hidden',
        }}
      >
        {/* Rows stay mounted when collapsed so totals stay right. */}
        {(group.categories ?? [])
          .filter(category => !category.hidden)
          .map(category => (
            <Row
              key={category.id}
              category={category}
              month={month}
              isHidden={isCollapsed}
              onPress={() => onSelect(category)}
            />
          ))}
      </View>
    </View>
  );
}

function Row({
  category,
  month,
  isHidden,
  onPress,
}: {
  category: CategoryEntity;
  month: string;
  isHidden: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const format = useFormat();
  const snapshot = useCategorySnapshot(category, month);
  const pillStyle = useMzAvailableStyle(category);

  if (isHidden) return null;

  const status =
    snapshot.state === 'overspent'
      ? t('Overspent')
      : snapshot.needed > 0
        ? t('{{amount}} more needed', {
            amount: format(snapshot.needed, 'financial'),
          })
        : snapshot.progress === 100
          ? t('Funded')
          : t('{{amount}} assigned', {
              amount: format(snapshot.budgeted, 'financial'),
            });

  return (
    <Button
      variant="bare"
      data-testid="mz-mobile-category"
      onPress={onPress}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 6,
        padding: '11px 12px',
        borderRadius: 0,
        borderBottom: `1px solid ${theme.tableBorder}`,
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
            fontSize: 15,
            color: theme.tableText,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {category.name}
        </span>
        <span
          style={{
            ...styles.tnum,
            ...pillStyle,
            fontWeight: 700,
            borderRadius: 14,
            padding: '3px 10px',
            flexShrink: 0,
          }}
        >
          {format(snapshot.balance, 'financial')}
        </span>
      </View>
      {snapshot.progress != null && (
        <View
          style={{
            height: 4,
            borderRadius: 2,
            backgroundColor: theme.tableBorder,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              height: '100%',
              width: `${snapshot.progress}%`,
              backgroundColor:
                snapshot.needed > 0
                  ? theme.templateNumberUnderFunded
                  : theme.templateNumberFunded,
            }}
          />
        </View>
      )}
      <span
        style={{
          fontSize: 12,
          textAlign: 'left',
          color: theme.tableTextSubdued,
        }}
      >
        {status}
      </span>
    </Button>
  );
}
