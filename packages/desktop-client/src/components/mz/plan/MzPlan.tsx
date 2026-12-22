import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Input } from '@actual-app/components/input';
import { styles } from '@actual-app/components/styles';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import * as monthUtils from '@actual-app/core/shared/months';
import { css } from '@emotion/css';
import { useQuery } from '@tanstack/react-query';
import { useLocalStorage } from 'usehooks-ts';

import {
  budgetBoundsQueries,
  useBudgetActions,
  useDeleteCategoryGroupMutation,
  useDeleteCategoryMutation,
  useSaveCategoryGroupMutation,
  useSaveCategoryMutation,
} from '#budget';
import { clampMonth } from '#components/budget/MonthsContext';
import { prewarmMonth } from '#components/budget/util';
import { useCategories } from '#hooks/useCategories';
import { useLocalPref } from '#hooks/useLocalPref';
import { useMetadataPref } from '#hooks/useMetadataPref';
import { SheetNameProvider } from '#hooks/useSheetName';
import { useSpreadsheet } from '#hooks/useSpreadsheet';
import type { FocusedView } from '#mz/plan';
import { createPlanStore, PlanStoreContext } from '#mz/planStore';

import { MzFocusedViews } from './MzFocusedViews';
import type { AutoAssignChanges } from './MzInspector';
import { MzInspector } from './MzInspector';
import { MzPlanGrid } from './MzPlanGrid';
import { MzPlanHeader } from './MzPlanHeader';

/**
 * The YNAB-style Plan screen (UX-SPEC §5–§8), behind the `mzPlan` flag.
 * One month at a time, envelope budgets only; it reuses Actual's
 * spreadsheet values and budget actions, so no budget math changes.
 */
export function MzPlan() {
  const { t } = useTranslation();
  const spreadsheet = useSpreadsheet();
  const [budgetId] = useMetadataPref('id');
  const [startMonthPref, setStartMonthPref] = useLocalPref('budget.startMonth');
  const { data: bounds } = useQuery(budgetBoundsQueries.bounds());
  const { data: { grouped } = { grouped: [] } } = useCategories();
  const [view, setView] = useLocalStorage<FocusedView>(
    `${budgetId}-mz.plan.focusedView`,
    'all',
  );
  const [store] = useState(createPlanStore);
  const [warmedMonth, setWarmedMonth] = useState<string | null>(null);
  const [isAddingGroup, setIsAddingGroup] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const requested = startMonthPref || monthUtils.currentMonth();
  const month = bounds ? clampMonth(requested, bounds) : requested;

  useEffect(() => {
    let isCancelled = false;
    void prewarmMonth('envelope', spreadsheet, month).finally(() => {
      if (!isCancelled) setWarmedMonth(month);
    });
    return () => {
      isCancelled = true;
    };
  }, [spreadsheet, month]);

  const budgetActions = useBudgetActions();
  const saveCategory = useSaveCategoryMutation();
  const deleteCategory = useDeleteCategoryMutation();
  const saveGroup = useSaveCategoryGroupMutation();
  const deleteGroup = useDeleteCategoryGroupMutation();

  function onBudgetAction(type: string, args: Record<string, unknown>) {
    // Same entry point as Actual's budget page (useBudgetActions).
    budgetActions.mutate({ month, type, args } as Parameters<
      typeof budgetActions.mutate
    >[0]);
  }

  async function applyAutoAssign(changes: AutoAssignChanges) {
    if (changes.length === 0) return;
    await send('budget/mz-set-budgets', { month, amounts: changes });
  }

  const selected =
    grouped
      .flatMap(group => group.categories ?? [])
      .find(category => category.id === selectedId) ?? null;

  if (!bounds || warmedMonth == null) {
    return null;
  }

  return (
    <PlanStoreContext value={store}>
      <SheetNameProvider name={monthUtils.sheetForMonth(month)}>
        <View
          data-testid="budget-table-scroll-container"
          style={{
            ...styles.page,
            overflowY: 'auto',
            padding: '0 24px 40px',
          }}
        >
          <View
            className={layoutClass}
            onKeyDown={event => {
              if (event.key === 'Escape' && selectedId) setSelectedId(null);
            }}
          >
            <View style={{ flex: 1, minWidth: 0, flexShrink: 0 }}>
              <MzPlanHeader
                month={month}
                bounds={bounds}
                onMonthChange={setStartMonthPref}
                onBudgetAction={onBudgetAction}
                view={view}
                onAutoAssign={changes => void applyAutoAssign(changes)}
              />
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <MzFocusedViews view={view} onChange={setView} />
                {isAddingGroup ? (
                  <Input
                    autoFocus
                    placeholder={t('New category group name')}
                    aria-label={t('New category group name')}
                    onEnter={value => {
                      if (value.trim()) {
                        saveGroup.mutate({
                          group: {
                            id: 'new',
                            name: value.trim(),
                            categories: [],
                          },
                        });
                      }
                      setIsAddingGroup(false);
                    }}
                    onEscape={() => setIsAddingGroup(false)}
                    onBlur={() => setIsAddingGroup(false)}
                    style={{ width: 240 }}
                  />
                ) : (
                  <Button variant="bare" onPress={() => setIsAddingGroup(true)}>
                    {t('+ Category Group')}
                  </Button>
                )}
              </View>
              <MzPlanGrid
                groups={grouped}
                month={month}
                view={view}
                onBudgetAction={onBudgetAction}
                onSaveCategory={category => saveCategory.mutate({ category })}
                onDeleteCategory={id => deleteCategory.mutate({ id })}
                onSaveGroup={group => saveGroup.mutate({ group })}
                onDeleteGroup={id => deleteGroup.mutate({ id })}
                selectedId={selectedId}
                onSelect={id => setSelectedId(id === selectedId ? null : id)}
              />
            </View>
            <View className={inspectorClass}>
              <MzInspector
                month={month}
                firstMonth={bounds.start}
                selected={selected}
                onClearSelection={() => setSelectedId(null)}
                onApply={changes => void applyAutoAssign(changes)}
              />
            </View>
          </View>
        </View>
      </SheetNameProvider>
    </PlanStoreContext>
  );
}

// Grid and Inspector side by side on wide screens, stacked below 1100 px.
const layoutClass = css({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'flex-start',
  gap: 20,
  width: '100%',
  maxWidth: 1400,
  alignSelf: 'center',
  flexShrink: 0,
  '@media (max-width: 1100px)': {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
});

const inspectorClass = css({
  width: 330,
  flexShrink: 0,
  paddingTop: 16,
  alignSelf: 'stretch',
  '@media (max-width: 1100px)': { width: '100%', paddingTop: 0 },
});
