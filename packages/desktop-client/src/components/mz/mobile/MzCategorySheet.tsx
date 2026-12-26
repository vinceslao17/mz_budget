import { useState } from 'react';
import { Form } from 'react-aria-components';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Input } from '@actual-app/components/input';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { CategoryEntity } from '@actual-app/core/types/models';

import { useBudgetActions, useSaveCategoryMutation } from '#budget';
import { CategoryDetails } from '#components/mz/plan/MzInspector';
import { MzMoneyMove } from '#components/mz/plan/MzMoneyMove';
import type { MoneyMoveMode } from '#components/mz/plan/MzMoneyMove';
import { useFormat } from '#hooks/useFormat';
import { useNavigate } from '#hooks/useNavigate';
import { resolveAssignedInput } from '#mz/plan';
import { usePlanSnapshots } from '#mz/planStore';

import { setAssigned } from './MzAssignSheet';
import { MzSheet } from './MzSheet';

/** Assign, move money, target and details of one category. */
export function MzCategorySheet({
  category,
  month,
  onClose,
}: {
  category: CategoryEntity;
  month: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const format = useFormat();
  const navigate = useNavigate();
  const snapshot = usePlanSnapshots().get(category.id);
  const budgetActions = useBudgetActions();
  const saveCategory = useSaveCategoryMutation();
  const budgeted = snapshot?.budgeted ?? 0;
  const balance = snapshot?.balance ?? 0;
  const [text, setText] = useState<string | null>(null);
  const [moneyMove, setMoneyMove] = useState<MoneyMoveMode | null>(null);
  const [name, setName] = useState<string | null>(null);

  function assign() {
    if (text != null) {
      const expression = resolveAssignedInput(text, format.forEdit(budgeted));
      const amount = format.fromEdit(expression, budgeted);
      if (amount != null && amount !== budgeted) {
        setAssigned(month, [{ category: category.id, amount }]);
      }
    }
    onClose();
  }

  function onMove(amount: number, otherId: string) {
    const args =
      moneyMove === 'cover'
        ? {
            type: 'cover-overspending',
            args: {
              to: category.id,
              from: otherId,
              amount,
              currencyCode: format.currency.code,
            },
          }
        : {
            type: 'transfer-category',
            args: {
              from: category.id,
              to: otherId,
              amount,
              currencyCode: format.currency.code,
            },
          };
    budgetActions.mutate({ month, ...args } as Parameters<
      typeof budgetActions.mutate
    >[0]);
  }

  return (
    <MzSheet title={category.name} onClose={onClose}>
      <Form
        onSubmit={event => {
          event.preventDefault();
          assign();
        }}
      >
        <View style={{ gap: 8 }}>
          <label
            htmlFor="mz-assigned"
            style={{ color: theme.pageTextSubdued, fontWeight: 600 }}
          >
            <Trans>Assigned</Trans>
          </label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Input
              id="mz-assigned"
              inputMode="decimal"
              value={text ?? format.forEdit(budgeted)}
              onChangeValue={setText}
              onFocus={event => event.target.select()}
              style={{
                ...styles.tnum,
                flex: 1,
                width: 0,
                minWidth: 0,
                fontSize: 22,
                height: 44,
              }}
            />
            {/* Phone keypads have no operators. */}
            {['+', '-'].map(operator => (
              <Button
                key={operator}
                aria-label={
                  operator === '+' ? t('Add to assigned') : t('Subtract')
                }
                onPress={() => {
                  setText(operator);
                  document.getElementById('mz-assigned')?.focus();
                }}
                style={{ width: 44, fontSize: 20 }}
              >
                {operator}
              </Button>
            ))}
            <Button type="submit" variant="primary">
              <Trans>Done</Trans>
            </Button>
          </View>
        </View>
      </Form>

      {balance !== 0 && !moneyMove && (
        <Button
          onPress={() => setMoneyMove(balance < 0 ? 'cover' : 'move')}
          style={{ padding: 10 }}
        >
          {balance < 0 ? t('Cover overspending') : t('Move money')}
        </Button>
      )}
      {moneyMove && (
        <MzMoneyMove
          isInSheet
          mode={moneyMove}
          categoryId={category.id}
          initialAmount={balance}
          onClose={() => setMoneyMove(null)}
          onSubmit={onMove}
        />
      )}

      <CategoryDetails
        category={category}
        month={month}
        onClose={onClose}
        autoAssign={null}
        isInSheet
      />

      <Button
        variant="bare"
        onPress={() =>
          void navigate(`/categories/${category.id}?month=${month}`)
        }
      >
        <Trans>See transactions</Trans>
      </Button>
      {name == null ? (
        <View
          style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}
        >
          <Button variant="bare" onPress={() => setName(category.name)}>
            <Trans>Rename</Trans>
          </Button>
          <Button
            variant="bare"
            onPress={() => {
              saveCategory.mutate({
                category: { ...category, hidden: !category.hidden },
              });
              onClose();
            }}
          >
            {category.hidden ? t('Show') : t('Hide')}
          </Button>
        </View>
      ) : (
        <Input
          autoFocus
          aria-label={t('Category name')}
          value={name}
          onChangeValue={setName}
          onEnter={value => {
            if (value.trim()) {
              saveCategory.mutate({
                category: { ...category, name: value.trim() },
              });
            }
            onClose();
          }}
        />
      )}
    </MzSheet>
  );
}
