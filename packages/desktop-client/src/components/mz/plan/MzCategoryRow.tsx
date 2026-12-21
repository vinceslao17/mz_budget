import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgDotsHorizontalTriple } from '@actual-app/components/icons/v1';
import { Input } from '@actual-app/components/input';
import { Menu } from '@actual-app/components/menu';
import { Popover } from '@actual-app/components/popover';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type {
  CategoryEntity,
  CategoryGroupEntity,
} from '@actual-app/core/types/models';

import { useEnvelopeSheetValue } from '#components/budget/envelope/EnvelopeBudgetComponents';
import { useFormat } from '#hooks/useFormat';
import { useNavigate } from '#hooks/useNavigate';
import type { FocusedView } from '#mz/plan';
import {
  categorySnapshot,
  matchesFocusedView,
  resolveAssignedInput,
} from '#mz/plan';
import { usePlanStore } from '#mz/planStore';
import { computeTarget } from '#mz/targets';
import { useMzSnooze, useMzTarget } from '#mz/useMzTargets';
import { envelopeBudget } from '#spreadsheet/bindings';

import { MzAvailablePill } from './MzAvailablePill';
import type { MoneyMoveMode } from './MzMoneyMove';
import { MzMoneyMove } from './MzMoneyMove';
import { PLAN_COLUMNS } from './planLayout';
import { useTargetText } from './useTargetText';

export type EditDirection = 'down' | 'up' | null;

type MzCategoryRowProps = {
  category: CategoryEntity;
  group: CategoryGroupEntity;
  month: string;
  view: FocusedView;
  isCollapsed: boolean;
  isEditing: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onStartEdit: () => void;
  onEndEdit: (direction: EditDirection) => void;
  onBudgetAction: (type: string, args: Record<string, unknown>) => void;
  onSaveCategory: (category: CategoryEntity) => void;
  onDeleteCategory: (id: CategoryEntity['id']) => void;
};

/**
 * One category of the MZ Plan grid (UX-SPEC §6). It stays mounted when
 * filtered out or collapsed, so page totals and view counts stay right.
 */
export function MzCategoryRow({
  category,
  group,
  month,
  view,
  isCollapsed,
  isEditing,
  isSelected,
  onSelect,
  onStartEdit,
  onEndEdit,
  onBudgetAction,
  onSaveCategory,
  onDeleteCategory,
}: MzCategoryRowProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const navigate = useNavigate();
  const store = usePlanStore();

  const budgeted =
    useEnvelopeSheetValue(envelopeBudget.catBudgeted(category.id)) ?? 0;
  const activity =
    useEnvelopeSheetValue(envelopeBudget.catSumAmount(category.id)) ?? 0;
  const balance =
    useEnvelopeSheetValue(envelopeBudget.catBalance(category.id)) ?? 0;
  const goal = useEnvelopeSheetValue(envelopeBudget.catGoal(category.id));
  const longGoal = useEnvelopeSheetValue(
    envelopeBudget.catLongGoal(category.id),
  );

  const [target] = useMzTarget(category.id);
  const [isSnoozed] = useMzSnooze(category.id, month);
  const targetResult = target
    ? computeTarget(target, month, { balance, budgeted, activity })
    : null;
  const targetText = useTargetText();

  const snapshot = categorySnapshot({
    balance,
    budgeted,
    activity,
    target: targetResult,
    goal,
    isLongGoal: longGoal === 1,
    isSnoozed,
  });

  useEffect(() => {
    store.set(category.id, snapshot);
  });
  useEffect(() => () => store.remove(category.id), [store, category.id]);

  const [isRenaming, setIsRenaming] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [moneyMove, setMoneyMove] = useState<MoneyMoveMode | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  // Set once Enter, Tab or Esc has handled the edit, so the blur that can
  // follow (the input unmounts) neither saves twice nor saves a cancel.
  const isEditHandledRef = useRef(false);

  if (isCollapsed || !matchesFocusedView(snapshot, view)) {
    return null;
  }

  const isHidden = !!category.hidden || !!group.hidden;

  function commitAssigned(text: string, direction: EditDirection) {
    if (isEditHandledRef.current) return;
    isEditHandledRef.current = true;
    const expression = resolveAssignedInput(text, format.forEdit(budgeted));
    const amount = format.fromEdit(expression, budgeted);
    if (amount != null && amount !== budgeted) {
      onBudgetAction('budget-amount', { category: category.id, amount });
    }
    onEndEdit(direction);
  }

  function showActivity() {
    void navigate('/accounts', {
      state: {
        goBack: true,
        categoryId: category.id,
        filterConditions: [
          { field: 'category', op: 'is', value: category.id, type: 'id' },
          {
            field: 'date',
            op: 'is',
            value: month,
            options: { month: true },
            type: 'date',
          },
        ],
      },
    });
  }

  return (
    <View
      role="row"
      data-testid="mz-category-row"
      className="mz-plan-row"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 44,
        flexShrink: 0,
        borderTop: `1px solid ${theme.tableBorder}`,
        opacity: isHidden ? 0.45 : 1,
        backgroundColor: isSelected
          ? theme.tableRowBackgroundHighlight
          : undefined,
      }}
      aria-selected={isSelected}
    >
      <View
        role="rowheader"
        onClick={onSelect}
        style={{
          ...PLAN_COLUMNS.category,
          paddingLeft: 28,
          gap: 4,
          cursor: 'pointer',
          alignSelf: 'stretch',
          justifyContent: 'center',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {isRenaming ? (
            <Input
              autoFocus
              defaultValue={category.name}
              aria-label={t('Category name')}
              onEnter={value => {
                if (value.trim()) {
                  onSaveCategory({ ...category, name: value.trim() });
                }
                setIsRenaming(false);
              }}
              onEscape={() => setIsRenaming(false)}
              onBlur={() => setIsRenaming(false)}
              style={{ flex: 1 }}
            />
          ) : (
            <span
              data-testid="category-name"
              onDoubleClick={() => setIsRenaming(true)}
              style={{
                flex: 1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: theme.tableText,
              }}
            >
              {category.name}
            </span>
          )}
          <Button
            ref={menuTriggerRef}
            variant="bare"
            className="mz-plan-row-action"
            aria-label={t('Category menu for {{name}}', {
              name: category.name,
            })}
            onPress={() => setIsMenuOpen(true)}
          >
            <SvgDotsHorizontalTriple width={12} height={12} />
          </Button>
          <Popover
            triggerRef={menuTriggerRef}
            isOpen={isMenuOpen}
            onOpenChange={() => setIsMenuOpen(false)}
            placement="bottom start"
          >
            <Menu
              items={[
                { name: 'rename', text: t('Rename') },
                ...(group.hidden
                  ? []
                  : [
                      {
                        name: 'toggle-visibility',
                        text: category.hidden ? t('Show') : t('Hide'),
                      },
                    ]),
                { name: 'delete', text: t('Delete') },
              ]}
              onMenuSelect={name => {
                setIsMenuOpen(false);
                if (name === 'rename') setIsRenaming(true);
                if (name === 'toggle-visibility') {
                  onSaveCategory({ ...category, hidden: !category.hidden });
                }
                if (name === 'delete') onDeleteCategory(category.id);
              }}
            />
          </Popover>
        </View>
        {targetResult && isSnoozed ? (
          <span style={{ fontSize: 11, color: theme.tableTextSubdued }}>
            {targetText.status(targetResult, true)}
          </span>
        ) : (
          snapshot.progress != null && (
            <TargetProgress
              progress={snapshot.progress}
              state={snapshot.state}
              label={
                targetResult
                  ? targetText.status(targetResult, false)
                  : undefined
              }
              needed={snapshot.needed}
            />
          )
        )}
      </View>

      <View style={PLAN_COLUMNS.amount}>
        {isEditing ? (
          <Input
            autoFocus
            aria-label={t('Assigned for {{name}}', { name: category.name })}
            defaultValue={format.forEdit(budgeted)}
            onFocus={event => {
              isEditHandledRef.current = false;
              event.target.select();
            }}
            onEnter={value => commitAssigned(value, 'down')}
            onEscape={() => {
              isEditHandledRef.current = true;
              onEndEdit(null);
            }}
            onKeyDown={event => {
              if (event.key === 'Tab') {
                event.preventDefault();
                commitAssigned(
                  event.currentTarget.value,
                  event.shiftKey ? 'up' : 'down',
                );
              }
            }}
            onBlur={event => commitAssigned(event.target.value, null)}
            style={{ ...styles.tnum, textAlign: 'right', width: '100%' }}
          />
        ) : (
          <Button
            variant="bare"
            aria-label={t('Assigned for {{name}}: {{amount}}', {
              name: category.name,
              amount: format(budgeted, 'financial'),
            })}
            onPress={onStartEdit}
            style={{
              ...styles.tnum,
              justifyContent: 'flex-end',
              width: '100%',
              color: budgeted === 0 ? theme.tableTextSubdued : theme.tableText,
            }}
          >
            {format(budgeted, 'financial')}
          </Button>
        )}
      </View>

      <View style={PLAN_COLUMNS.amount}>
        <Button
          variant="bare"
          aria-label={t('Activity for {{name}}: {{amount}}', {
            name: category.name,
            amount: format(activity, 'financial'),
          })}
          onPress={showActivity}
          style={{
            ...styles.tnum,
            justifyContent: 'flex-end',
            width: '100%',
            color: activity === 0 ? theme.tableTextSubdued : theme.tableText,
          }}
        >
          {format(activity, 'financial')}
        </Button>
      </View>

      <View
        style={{
          ...PLAN_COLUMNS.amount,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 4,
        }}
      >
        {isSnoozed && targetResult && (
          <span
            title={t('Target snoozed this month')}
            aria-label={t('Target snoozed this month')}
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: theme.tableTextSubdued,
            }}
          >
            Zz
          </span>
        )}
        <MzAvailablePill
          ref={pillRef}
          state={snapshot.state}
          amount={balance}
          onPress={() => setMoneyMove(balance < 0 ? 'cover' : 'move')}
        />
        <Popover
          triggerRef={pillRef}
          isOpen={moneyMove != null}
          onOpenChange={() => setMoneyMove(null)}
          placement="bottom end"
        >
          {moneyMove && (
            <MzMoneyMove
              mode={moneyMove}
              categoryId={category.id}
              initialAmount={balance}
              onClose={() => setMoneyMove(null)}
              onSubmit={(amount, otherId) => {
                if (moneyMove === 'cover') {
                  onBudgetAction('cover-overspending', {
                    to: category.id,
                    from: otherId,
                    amount,
                    currencyCode: format.currency.code,
                  });
                } else {
                  // otherId may be 'to-budget' (Ready to Assign).
                  onBudgetAction('transfer-category', {
                    from: category.id,
                    to: otherId,
                    amount,
                    currencyCode: format.currency.code,
                  });
                }
              }}
            />
          )}
        </Popover>
      </View>
    </View>
  );
}

type TargetProgressProps = {
  progress: number;
  needed: number;
  state: ReturnType<typeof categorySnapshot>['state'];
  label?: string;
};

function TargetProgress({
  progress,
  needed,
  state,
  label,
}: TargetProgressProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const fill =
    state === 'overspent'
      ? theme.budgetNumberNegative
      : state === 'underfunded'
        ? theme.templateNumberUnderFunded
        : theme.templateNumberFunded;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t('Target progress')}
        style={{
          flex: 1,
          maxWidth: 160,
          height: 4,
          borderRadius: 2,
          backgroundColor: theme.tableBorder,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${progress}%`,
            height: '100%',
            backgroundColor: fill,
          }}
        />
      </View>
      <span
        style={{ fontSize: 11, color: theme.tableTextSubdued, ...styles.tnum }}
      >
        {label ??
          (needed > 0
            ? t('{{amount}} more needed', {
                amount: format(needed, 'financial'),
              })
            : t('Funded'))}
      </span>
    </View>
  );
}
