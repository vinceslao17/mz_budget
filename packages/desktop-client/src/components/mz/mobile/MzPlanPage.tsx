import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { Button } from '@actual-app/components/button';
import { SvgCheveronDown } from '@actual-app/components/icons/v1';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type {
  CategoryEntity,
  CategoryGroupEntity,
} from '@actual-app/core/types/models';
import { useLocalStorage } from 'usehooks-ts';

import { BudgetPage } from '#components/mobile/budget/BudgetPage';
import { Page } from '#components/Page';
import { useCategories } from '#hooks/useCategories';
import { useFeatureFlag } from '#hooks/useFeatureFlag';
import { useMetadataPref } from '#hooks/useMetadataPref';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { rem } from '#mz/mobileType';
import { matchesFocusedView } from '#mz/plan';
import type { FocusedView } from '#mz/plan';
import { usePlanSnapshots } from '#mz/planStore';

import { MzAssignSheet } from './MzAssignSheet';
import { MzCategorySheet } from './MzCategorySheet';
import { MzEditPlan } from './MzEditPlan';
import { MzMonthScope } from './MzMonthScope';
import type { MzMonth } from './MzMonthScope';
import { MzPlanPill } from './MzPlanPill';
import { MzPlanRow } from './MzPlanRow';
import { MzPlanTopBar, topBarStyle } from './MzPlanTopBar';

/** Phone budget route: the MZ Plan, or Actual's page when it is off. */
export function MzMobileBudgetPage() {
  const isMzMobile = useFeatureFlag('mzMobile');
  const isMzPlan = useFeatureFlag('mzPlan');
  const [budgetType = 'envelope'] = useSyncedPref('budgetType');
  if (!isMzMobile || !isMzPlan || budgetType !== 'envelope') {
    return <BudgetPage />;
  }
  return <MzMonthScope>{scope => <MzPlanPage {...scope} />}</MzMonthScope>;
}

function MzPlanPage(scope: MzMonth) {
  const { month, bounds } = scope;
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: { grouped } = { grouped: [] } } = useCategories();
  const [budgetId] = useMetadataPref('id');
  // Same stored view as the desktop Plan.
  const [view, setView] = useLocalStorage<FocusedView>(
    `${budgetId}-mz.plan.focusedView`,
    'all',
  );
  const [selected, setSelected] = useState<CategoryEntity | null>(null);
  const [isEditing, setEditing] = useState(false);
  const isAssigning = searchParams.has('assign');
  const current = grouped
    .flatMap(group => group.categories ?? [])
    .find(category => category.id === selected?.id);

  return (
    <Page
      padding={0}
      style={{ backgroundColor: theme.mobilePageBackground }}
      header={
        isEditing ? (
          <View style={{ ...topBarStyle, justifyContent: 'space-between' }}>
            <h1 style={{ margin: 0, fontSize: rem(24), fontWeight: 500 }}>
              <Trans>Edit plan</Trans>
            </h1>
            <Button
              variant="bare"
              onPress={() => setEditing(false)}
              style={{
                minHeight: 44,
                minWidth: 64,
                fontSize: rem(18),
                fontWeight: 700,
                color: theme.pageTextPositive,
              }}
            >
              <Trans>Done</Trans>
            </Button>
          </View>
        ) : (
          <MzPlanTopBar
            {...scope}
            view={view}
            onViewChange={setView}
            onEdit={() => setEditing(true)}
          />
        )
      }
    >
      {isEditing ? (
        <MzEditPlan groups={grouped} />
      ) : (
        <View
          data-testid="mz-mobile-plan"
          style={{ paddingBottom: 170, overflowY: 'auto', flex: 1 }}
        >
          <MzPlanPill
            month={month}
            onStartAssigning={() => setSearchParams({ assign: '1' })}
          />
          {view !== 'all' && (
            <Button
              variant="bare"
              onPress={() => setView('all')}
              style={{
                flexShrink: 0,
                minHeight: 44,
                fontSize: rem(15),
                color: theme.pageTextPositive,
              }}
            >
              {t('Filtered view · Show all')}
            </Button>
          )}
          {grouped
            .filter(group => !group.is_income && !group.hidden)
            .map(group => (
              <Group
                key={group.id}
                group={group}
                month={month}
                view={view}
                onSelect={setSelected}
              />
            ))}
        </View>
      )}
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
  view,
  onSelect,
}: {
  group: CategoryGroupEntity;
  month: string;
  view: FocusedView;
  onSelect: (category: CategoryEntity) => void;
}) {
  const { t } = useTranslation();
  const snapshots = usePlanSnapshots();
  const [isCollapsed, setCollapsed] = useState(false);
  const categories = (group.categories ?? []).filter(c => !c.hidden);
  const isEmptyInView =
    view !== 'all' &&
    !categories.some(category => {
      const snapshot = snapshots.get(category.id);
      return snapshot && matchesFocusedView(snapshot, view);
    });

  return (
    <View style={{ flexShrink: 0 }}>
      {!isEmptyInView && (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            minHeight: 46,
            padding: '2px 14px 2px 10px',
            borderBottom: `1px solid ${theme.tableBorder}`,
          }}
        >
          <Button
            variant="bare"
            aria-expanded={!isCollapsed}
            onPress={() => setCollapsed(!isCollapsed)}
            style={{
              flex: 1,
              gap: 14,
              minHeight: 44,
              minWidth: 0,
              justifyContent: 'flex-start',
              textAlign: 'left',
              fontSize: rem(20),
              fontWeight: 700,
              color: theme.pageTextDark,
            }}
          >
            <SvgCheveronDown
              width={14}
              height={14}
              style={{
                flexShrink: 0,
                transform: isCollapsed ? 'rotate(-90deg)' : undefined,
              }}
            />
            <span style={{ lineHeight: 1.2 }}>{group.name}</span>
          </Button>
          <span
            style={{
              width: rem(96),
              flexShrink: 0,
              textAlign: 'right',
              fontSize: rem(15),
              lineHeight: 1.15,
              color: theme.pageTextSubdued,
            }}
          >
            {t('Available to Spend')}
          </span>
        </View>
      )}
      {/* Rows stay mounted when collapsed so totals stay right. */}
      {categories.map(category => (
        <MzPlanRow
          key={category.id}
          category={category}
          month={month}
          view={view}
          isCollapsed={isCollapsed}
          onPress={() => onSelect(category)}
        />
      ))}
    </View>
  );
}
