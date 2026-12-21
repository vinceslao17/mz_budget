import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Input } from '@actual-app/components/input';
import { Select } from '@actual-app/components/select';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';

import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';
import type { MzTarget } from '#mz/targets';

type Kind = 'weekly' | 'monthly' | 'yearly' | 'custom' | 'balance';

type MzTargetEditorProps = {
  month: string;
  target: MzTarget | null;
  onSave: (target: MzTarget) => void;
  onDelete: () => void;
  onCancel: () => void;
};

function kindOf(target: MzTarget | null): Kind {
  if (!target) return 'monthly';
  if (target.type === 'balance') return 'balance';
  if (target.cadence === 'every-n-months') return 'custom';
  return target.cadence;
}

/** YNAB-style target editor (UX-SPEC §7). */
export function MzTargetEditor({
  month,
  target,
  onSave,
  onDelete,
  onCancel,
}: MzTargetEditorProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const locale = useLocale();

  const [kind, setKind] = useState<Kind>(kindOf(target));
  const [amountText, setAmountText] = useState(
    target ? format.forEdit(target.amount) : '',
  );
  const [weekday, setWeekday] = useState(
    target?.type === 'need' ? (target.weekday ?? 1) : 1,
  );
  const [dueMonth, setDueMonth] = useState(
    (target?.type === 'need' && target.dueMonth) ||
      (target?.type === 'balance' && target.byMonth) ||
      monthUtils.addMonths(month, 11),
  );
  const [hasDate, setHasDate] = useState(
    target?.type === 'balance' ? !!target.byMonth : false,
  );
  const [everyMonths, setEveryMonths] = useState(
    String(target?.type === 'need' ? (target.everyMonths ?? 3) : 3),
  );
  const [behavior, setBehavior] = useState<'set-aside' | 'refill'>(
    target?.type === 'need' ? target.behavior : 'set-aside',
  );

  const amount = format.fromEdit(amountText, null);
  const isValid = amount != null && amount > 0;

  const monthOptions: Array<[string, string]> = Array.from(
    { length: 37 },
    (_, i) => {
      const m = monthUtils.addMonths(month, i);
      return [m, monthUtils.format(m, 'MMMM yyyy', locale)];
    },
  );
  if (!monthOptions.some(([m]) => m === dueMonth)) {
    monthOptions.unshift([
      dueMonth,
      monthUtils.format(dueMonth, 'MMMM yyyy', locale),
    ]);
  }

  const weekdays: Array<[string, string]> = [1, 2, 3, 4, 5, 6, 0].map(d => [
    String(d),
    new Date(2024, 0, 7 + d).toLocaleDateString(locale?.code, {
      weekday: 'long',
    }),
  ]);

  function save() {
    if (!isValid || amount == null) return;
    if (kind === 'balance') {
      onSave({ type: 'balance', amount, byMonth: hasDate ? dueMonth : null });
      return;
    }
    const cadence = kind === 'custom' ? 'every-n-months' : kind;
    onSave({
      type: 'need',
      amount,
      cadence,
      behavior,
      ...(kind === 'weekly' ? { weekday } : {}),
      ...(kind === 'yearly' || kind === 'custom' ? { dueMonth } : {}),
      ...(kind === 'custom'
        ? { everyMonths: Math.max(1, Number(everyMonths) || 1) }
        : {}),
    });
  }

  const kinds: Array<[Kind, string]> = [
    ['weekly', t('Weekly')],
    ['monthly', t('Monthly')],
    ['yearly', t('Yearly')],
    ['custom', t('Custom')],
    ['balance', t('Balance')],
  ];

  const labelStyle = {
    fontSize: 12,
    fontWeight: 600,
    color: theme.pageTextSubdued,
  } as const;

  return (
    <View style={{ gap: 10 }} data-testid="mz-target-editor">
      <View
        role="group"
        aria-label={t('Target type')}
        style={{
          flexDirection: 'row',
          borderRadius: 8,
          border: `1px solid ${theme.tableBorder}`,
          overflow: 'hidden',
        }}
      >
        {kinds.map(([id, label]) => (
          <Button
            key={id}
            variant="bare"
            aria-pressed={kind === id}
            onPress={() => setKind(id)}
            style={{
              flex: 1,
              borderRadius: 0,
              padding: '6px 2px',
              fontSize: 12,
              backgroundColor:
                kind === id ? theme.pillBackgroundSelected : 'transparent',
              color: kind === id ? theme.pillTextSelected : theme.pageText,
              fontWeight: kind === id ? 600 : 400,
            }}
          >
            {label}
          </Button>
        ))}
      </View>

      <label style={labelStyle} htmlFor="mz-target-amount">
        {kind === 'balance' ? t('I want a balance of') : t('I need')}
      </label>
      <Input
        id="mz-target-amount"
        value={amountText}
        onChangeValue={setAmountText}
        placeholder={format.forEdit(0)}
        style={styles.tnum}
      />

      {kind === 'weekly' && (
        <>
          <label style={labelStyle} htmlFor="mz-target-weekday">
            <Trans>Every</Trans>
          </label>
          <Select
            id="mz-target-weekday"
            options={weekdays}
            value={String(weekday)}
            onChange={value => setWeekday(Number(value))}
          />
        </>
      )}

      {kind === 'custom' && (
        <>
          <label style={labelStyle} htmlFor="mz-target-every">
            <Trans>Every how many months</Trans>
          </label>
          <Input
            id="mz-target-every"
            inputMode="numeric"
            value={everyMonths}
            onChangeValue={setEveryMonths}
          />
        </>
      )}

      {kind === 'balance' && (
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
          }}
        >
          <input
            type="checkbox"
            checked={hasDate}
            onChange={event => setHasDate(event.target.checked)}
          />
          <Trans>By a date</Trans>
        </label>
      )}

      {(kind === 'yearly' ||
        kind === 'custom' ||
        (kind === 'balance' && hasDate)) && (
        <>
          <label style={labelStyle} htmlFor="mz-target-month">
            {kind === 'balance' ? t('By') : t('Due in')}
          </label>
          <Select
            id="mz-target-month"
            options={monthOptions}
            value={dueMonth}
            onChange={setDueMonth}
          />
        </>
      )}

      {kind !== 'balance' && (
        <>
          <label style={labelStyle} htmlFor="mz-target-behavior">
            <Trans>Next month I want to</Trans>
          </label>
          <Select
            id="mz-target-behavior"
            options={[
              [
                'set-aside',
                t('Set aside another {{amount}}', {
                  amount: isValid ? format(amount, 'financial') : '…',
                }),
              ],
              [
                'refill',
                t('Refill up to {{amount}}', {
                  amount: isValid ? format(amount, 'financial') : '…',
                }),
              ],
            ]}
            value={behavior}
            onChange={value => setBehavior(value as 'set-aside' | 'refill')}
          />
        </>
      )}

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: 4,
        }}
      >
        {target ? (
          <Button
            variant="bare"
            onPress={onDelete}
            style={{ color: theme.errorText }}
          >
            <Trans>Delete</Trans>
          </Button>
        ) : (
          <span />
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button variant="bare" onPress={onCancel}>
            <Trans>Cancel</Trans>
          </Button>
          <Button variant="primary" isDisabled={!isValid} onPress={save}>
            <Trans>Save Target</Trans>
          </Button>
        </View>
      </View>
    </View>
  );
}
