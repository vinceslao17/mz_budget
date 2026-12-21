import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type {
  CategoryEntity,
  CategoryGroupEntity,
} from '@actual-app/core/types/models';
import { css } from '@emotion/css';

import { useLocalPref } from '#hooks/useLocalPref';
import type { FocusedView } from '#mz/plan';
import { matchesFocusedView } from '#mz/plan';
import { usePlanSnapshots } from '#mz/planStore';

import type { EditDirection } from './MzCategoryRow';
import { MzCategoryRow } from './MzCategoryRow';
import { MzGroupRow } from './MzGroupRow';
import { PLAN_COLUMNS } from './planLayout';

type MzPlanGridProps = {
  groups: CategoryGroupEntity[];
  month: string;
  view: FocusedView;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBudgetAction: (type: string, args: Record<string, unknown>) => void;
  onSaveCategory: (category: CategoryEntity) => void;
  onDeleteCategory: (id: CategoryEntity['id']) => void;
  onSaveGroup: (group: CategoryGroupEntity) => void;
  onDeleteGroup: (id: CategoryGroupEntity['id']) => void;
};

const gridClass = css({
  '& .mz-plan-row-action': { opacity: 0 },
  '& .mz-plan-row:hover .mz-plan-row-action, & .mz-plan-row-action:focus-visible, & .mz-plan-row-action[aria-expanded="true"]':
    { opacity: 1 },
  '@media (hover: none)': { '& .mz-plan-row-action': { opacity: 1 } },
});

/** Category · Assigned · Activity · Available (UX-SPEC §6). */
export function MzPlanGrid({
  groups,
  month,
  view,
  selectedId,
  onSelect,
  onBudgetAction,
  onSaveCategory,
  onDeleteCategory,
  onSaveGroup,
  onDeleteGroup,
}: MzPlanGridProps) {
  const { t } = useTranslation();
  const snapshots = usePlanSnapshots();
  const [collapsedPref, setCollapsedPref] = useLocalPref('budget.collapsed');
  const collapsed = collapsedPref ?? [];
  const [showHiddenPref, setShowHiddenPref] = useLocalPref(
    'budget.showHiddenCategories',
  );
  const showHidden = !!showHiddenPref;
  const [editingId, setEditingId] = useState<string | null>(null);

  const visibleGroups = groups
    .filter(group => !group.is_income && (showHidden || !group.hidden))
    .map(group => ({
      group,
      categories: (group.categories ?? []).filter(
        category => showHidden || !category.hidden,
      ),
    }));

  function isShown(category: CategoryEntity) {
    const snapshot = snapshots.get(category.id);
    return !snapshot || matchesFocusedView(snapshot, view);
  }

  // Order used by Enter/Tab to move to the next Assigned field.
  const editableIds = visibleGroups.flatMap(({ group, categories }) =>
    collapsed.includes(group.id)
      ? []
      : categories.filter(isShown).map(category => category.id),
  );

  function endEdit(fromId: string, direction: EditDirection) {
    if (direction == null) {
      setEditingId(null);
      return;
    }
    const index = editableIds.indexOf(fromId);
    const nextIndex = direction === 'down' ? index + 1 : index - 1;
    setEditingId(editableIds[nextIndex] ?? null);
  }

  function toggleCollapse(groupId: string) {
    setCollapsedPref(
      collapsed.includes(groupId)
        ? collapsed.filter(id => id !== groupId)
        : [...collapsed, groupId],
    );
  }

  const hasHidden = groups.some(
    group =>
      !group.is_income &&
      (group.hidden || (group.categories ?? []).some(c => c.hidden)),
  );

  return (
    <View
      role="treegrid"
      data-testid="budget-table"
      aria-label={t('Plan')}
      className={gridClass}
      onKeyDown={event => {
        if (!(event.ctrlKey || event.metaKey)) return;
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setCollapsedPref(visibleGroups.map(({ group }) => group.id));
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          setCollapsedPref([]);
        }
      }}
      style={{
        backgroundColor: theme.tableBackground,
        border: `1px solid ${theme.tableBorder}`,
        borderRadius: 12,
        padding: '4px 12px 12px',
        flexShrink: 0,
      }}
    >
      <View
        role="row"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 36,
          color: theme.tableHeaderText,
          fontSize: 12,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: 0.4,
          position: 'sticky',
          top: 0,
          zIndex: 1,
          backgroundColor: theme.tableBackground,
        }}
      >
        <span
          role="columnheader"
          style={{ ...PLAN_COLUMNS.category, paddingLeft: 28 }}
        >
          <Trans>Category</Trans>
        </span>
        {[t('Assigned'), t('Activity'), t('Available')].map((label, index) => (
          <span
            key={label}
            role="columnheader"
            style={{
              ...PLAN_COLUMNS.amount,
              textAlign: 'right',
              paddingRight: index === 2 ? 22 : PLAN_COLUMNS.amount.paddingRight,
            }}
          >
            {label}
          </span>
        ))}
      </View>

      {visibleGroups.map(({ group, categories }) => {
        const isCollapsed = collapsed.includes(group.id);
        const hasShownCategory = view === 'all' || categories.some(isShown);
        return (
          <View key={group.id} role="rowgroup">
            {hasShownCategory && (
              <MzGroupRow
                group={group}
                isCollapsed={isCollapsed}
                onToggleCollapse={() => toggleCollapse(group.id)}
                onAddCategory={name =>
                  onSaveCategory({
                    id: 'new',
                    name,
                    group: group.id,
                    is_income: false,
                    hidden: false,
                  })
                }
                onSaveGroup={onSaveGroup}
                onDeleteGroup={onDeleteGroup}
              />
            )}
            {categories.map(category => (
              <MzCategoryRow
                key={category.id}
                category={category}
                group={group}
                month={month}
                view={view}
                isCollapsed={isCollapsed}
                isEditing={editingId === category.id}
                isSelected={selectedId === category.id}
                onSelect={() => onSelect(category.id)}
                onStartEdit={() => setEditingId(category.id)}
                onEndEdit={direction => endEdit(category.id, direction)}
                onBudgetAction={onBudgetAction}
                onSaveCategory={onSaveCategory}
                onDeleteCategory={onDeleteCategory}
              />
            ))}
          </View>
        );
      })}

      {editableIds.length === 0 && view !== 'all' && (
        <View
          style={{
            padding: 24,
            alignItems: 'center',
            color: theme.tableTextSubdued,
          }}
        >
          <Trans>No categories in this view.</Trans>
        </View>
      )}

      {hasHidden && (
        <Button
          variant="bare"
          onPress={() => setShowHiddenPref(!showHidden)}
          style={{
            alignSelf: 'flex-start',
            marginTop: 12,
            color: theme.pageTextLink,
          }}
        >
          {showHidden
            ? t('Hide hidden categories')
            : t('Show hidden categories')}
        </Button>
      )}
    </View>
  );
}
