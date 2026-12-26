import { useMemo, useState } from 'react';
import { Form } from 'react-aria-components';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Input } from '@actual-app/components/input';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { IntegerAmount } from '@actual-app/core/shared/util';
import type { CategoryEntity } from '@actual-app/core/types/models';

import { CategoryAutocomplete } from '#components/autocomplete/CategoryAutocomplete';
import {
  addToBeBudgetedGroup,
  removeCategoriesFromGroups,
} from '#components/budget/util';
import { useCategories } from '#hooks/useCategories';
import { useFormat } from '#hooks/useFormat';

export type MoneyMoveMode = 'move' | 'cover' | 'assign' | 'fix';

type MzMoneyMoveProps = {
  mode: MoneyMoveMode;
  /** The category the popover belongs to (excluded from the list). */
  categoryId?: CategoryEntity['id'];
  initialAmount: IntegerAmount;
  onSubmit: (amount: IntegerAmount, otherCategoryId: string) => void;
  onClose: () => void;
  /** Phone sheets: full width, and the list opens only when tapped. */
  isInSheet?: boolean;
};

/**
 * One popover for every YNAB money move (UX-SPEC §5, §8):
 * move = Available → another category or Ready to Assign;
 * cover = another category or Ready to Assign → this overspent category;
 * assign = Ready to Assign → a category; fix = a category → Ready to Assign.
 */
export function MzMoneyMove({
  mode,
  categoryId,
  initialAmount,
  onSubmit,
  onClose,
  isInSheet,
}: MzMoneyMoveProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const { data: { grouped } = { grouped: [] } } = useCategories();
  const [otherId, setOtherId] = useState<string | null>(null);
  const [amountText, setAmountText] = useState(
    format.forEdit(Math.abs(initialAmount)),
  );

  const groups = useMemo(() => {
    const expense = grouped.filter(group => !group.is_income);
    const withReadyToAssign =
      mode === 'move' || mode === 'cover'
        ? addToBeBudgetedGroup(expense)
        : expense;
    return categoryId
      ? removeCategoriesFromGroups(withReadyToAssign, categoryId)
      : withReadyToAssign;
  }, [grouped, mode, categoryId]);

  const labels = {
    move: { amount: t('Move'), other: t('To') },
    cover: { amount: t('Cover overspending'), other: t('From') },
    assign: { amount: t('Assign'), other: t('To') },
    fix: { amount: t('Take back'), other: t('From') },
  }[mode];

  function submit() {
    const amount = format.fromEdit(amountText, null);
    if (amount != null && amount > 0 && otherId) {
      onSubmit(amount, otherId);
    }
    onClose();
  }

  return (
    <Form
      onSubmit={event => {
        event.preventDefault();
        submit();
      }}
    >
      <View style={{ padding: 12, gap: 8, width: isInSheet ? '100%' : 260 }}>
        <label
          htmlFor="mz-money-move-amount"
          style={{ color: theme.menuItemTextHeader, fontWeight: 600 }}
        >
          {labels.amount}
        </label>
        <Input
          id="mz-money-move-amount"
          defaultValue={amountText}
          onChangeValue={setAmountText}
          onUpdate={setAmountText}
          style={styles.tnum}
        />
        <span style={{ color: theme.menuItemTextHeader, fontWeight: 600 }}>
          {labels.other}
        </span>
        <CategoryAutocomplete
          categoryGroups={groups}
          value={null}
          focused={!isInSheet}
          openOnFocus
          onSelect={(id: string | undefined) => setOtherId(id || null)}
          inputProps={{ placeholder: t('Choose a category') }}
          showHiddenCategories={false}
        />
        <View
          style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}
        >
          <Button variant="bare" onPress={onClose}>
            <Trans>Cancel</Trans>
          </Button>
          <Button type="submit" variant="primary" isDisabled={!otherId}>
            <Trans>OK</Trans>
          </Button>
        </View>
      </View>
    </Form>
  );
}
