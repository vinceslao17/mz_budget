import { useEffect, useRef, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Input } from '@actual-app/components/input';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import * as monthUtils from '@actual-app/core/shared/months';
import { useQuery } from '@tanstack/react-query';

import { CategoryAutocomplete } from '#components/autocomplete/CategoryAutocomplete';
import { useCategories } from '#hooks/useCategories';
import { useFormat } from '#hooks/useFormat';
import { useMetadataPref } from '#hooks/useMetadataPref';
import { useNavigate } from '#hooks/useNavigate';
import { findOrCreatePayee, moveToReview } from '#mz/pendingToReview';
import { listPending, loadDevice, removePending } from '#mz/push';
import type { PendingPayment, PushDevice } from '#mz/push';

/** Payments captured by the phone, waiting to be approved into a budget. */
export function MzPendingPage() {
  const device = loadDevice();
  const pending = useQuery({
    queryKey: ['mz-pending'],
    queryFn: () => (device ? listPending(device) : []),
    refetchInterval: 10_000,
  });

  // On phones, payments for the open budget go straight to the swipe cards.
  // Those for another budget or in another currency stay here.
  const navigate = useNavigate();
  const { isNarrowWidth } = useResponsive();
  const [openBudgetId] = useMetadataPref('id');
  const { currency } = useFormat();
  const isMoving = useRef(false);
  const [hasMoveFailed, setHasMoveFailed] = useState(false);

  useEffect(() => {
    if (!isNarrowWidth || !device || isMoving.current || hasMoveFailed) return;
    const ready = (pending.data ?? []).filter(
      item =>
        device[item.account]?.budgetId === openBudgetId &&
        (!currency.code || item.currency === currency.code),
    );
    if (ready.length === 0) return;
    isMoving.current = true;

    async function moveAll(paired: PushDevice) {
      try {
        for (const item of ready) {
          const target = paired[item.account];
          if (target) await moveToReview(item, paired, target);
        }
        void navigate('/review', {
          replace: true,
          state: { first: ready.map(item => item.id) },
        });
      } catch {
        setHasMoveFailed(true);
        isMoving.current = false;
      }
    }
    void moveAll(device);
  }, [
    pending.data,
    isNarrowWidth,
    device,
    openBudgetId,
    currency.code,
    hasMoveFailed,
    navigate,
  ]);

  return (
    <View
      style={{ ...styles.page, overflowY: 'auto', padding: 16 }}
      data-testid="mz-pending"
    >
      <View
        style={{ gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center' }}
      >
        <h1 style={{ fontSize: 22, margin: 0 }}>
          <Trans>Payments to approve</Trans>
        </h1>
        {!device && (
          <span>
            <Trans>
              Pair this phone first: Settings → Experimental → Payment
              notifications.
            </Trans>
          </span>
        )}
        {pending.isError && (
          <span style={{ color: theme.errorText }}>
            <Trans>Could not reach the server.</Trans>
          </span>
        )}
        {device && pending.data?.length === 0 && (
          <span style={{ color: theme.pageTextSubdued }}>
            <Trans>Nothing to approve.</Trans>
          </span>
        )}
        {device &&
          pending.data?.map(item => (
            <PendingCard
              key={item.id}
              item={item}
              device={device}
              onDone={() => void pending.refetch()}
            />
          ))}
      </View>
    </View>
  );
}

function PendingCard({
  item,
  device,
  onDone,
}: {
  item: PendingPayment;
  device: PushDevice;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const format = useFormat();
  const [openBudgetId] = useMetadataPref('id');
  const { data: { grouped } = { grouped: [] } } = useCategories();
  const [payee, setPayee] = useState(item.payee);
  const [amountText, setAmountText] = useState(
    format.forEdit(Math.abs(item.amount)),
  );
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const target = device[item.account];
  const amount = format.fromEdit(amountText, null);

  async function approve() {
    if (!target || amount == null) return;
    setIsSaving(true);
    try {
      const payeeId = await findOrCreatePayee(payee.trim());
      // The item's id makes a retry update the same transaction.
      await send('transactions-batch-update', {
        added: [
          {
            id: item.id,
            account: target.accountId,
            date: monthUtils.dayFromDate(new Date(item.created)),
            amount: item.amount > 0 ? Math.abs(amount) : -Math.abs(amount),
            payee: payeeId,
            imported_payee: item.payee || undefined,
            category: categoryId ?? undefined,
            cleared: false,
          },
        ],
      });
      await removePending(device, item.id);
      onDone();
    } catch {
      setHasFailed(true);
      setIsSaving(false);
    }
  }

  return (
    <View
      data-testid="mz-pending-item"
      style={{
        backgroundColor: theme.tableBackground,
        border: `1px solid ${theme.tableBorder}`,
        borderRadius: 12,
        padding: 14,
        gap: 8,
      }}
    >
      <span style={{ fontSize: 13, color: theme.pageTextSubdued }}>
        {new Date(item.created).toLocaleString()}
        {target ? ` · ${target.budgetName} · ${target.accountName}` : ''}
      </span>
      <Input
        aria-label={t('Payee')}
        placeholder={t('Payee')}
        defaultValue={payee}
        onChangeValue={setPayee}
      />
      <Input
        aria-label={t('Amount')}
        inputMode="decimal"
        defaultValue={amountText}
        onChangeValue={setAmountText}
        style={styles.tnum}
      />
      {item.currency !== format.currency.code && format.currency.code && (
        <span style={{ fontSize: 13, color: theme.warningText }}>
          {t('Paid in {{currency}}: check the amount.', {
            currency: item.currency,
          })}
        </span>
      )}
      {!target ? (
        <span>
          <Trans>Choose an account for these payments in Settings.</Trans>
        </span>
      ) : target.budgetId !== openBudgetId ? (
        <span style={{ fontWeight: 600 }}>
          {t('Open the budget "{{name}}" to approve.', {
            name: target.budgetName,
          })}
        </span>
      ) : (
        <CategoryAutocomplete
          categoryGroups={grouped}
          value={categoryId}
          onSelect={(id: string | undefined) => setCategoryId(id || null)}
          inputProps={{ placeholder: t('Choose a category') }}
          showHiddenCategories={false}
        />
      )}
      {hasFailed && (
        <span style={{ color: theme.errorText }}>
          <Trans>Something went wrong, try again.</Trans>
        </span>
      )}
      <View
        style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}
      >
        <Button
          variant="bare"
          onPress={() => void removePending(device, item.id).then(onDone)}
        >
          <Trans>Discard</Trans>
        </Button>
        <Button
          variant="primary"
          isDisabled={
            isSaving || amount == null || target?.budgetId !== openBudgetId
          }
          onPress={() => void approve()}
        >
          <Trans>Approve</Trans>
        </Button>
      </View>
    </View>
  );
}
