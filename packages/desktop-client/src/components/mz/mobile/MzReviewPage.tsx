import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import * as monthUtils from '@actual-app/core/shared/months';
import { q } from '@actual-app/core/shared/query';
import type { TransactionEntity } from '@actual-app/core/types/models';

import { MobilePageHeader, Page } from '#components/Page';
import { useAccounts } from '#hooks/useAccounts';
import { useCategories } from '#hooks/useCategories';
import { useDateFormat } from '#hooks/useDateFormat';
import { useFormat } from '#hooks/useFormat';
import { useNavigate } from '#hooks/useNavigate';
import { usePayees } from '#hooks/usePayees';
import { useQuery } from '#hooks/useQuery';
import { pushModal } from '#modals/modalsSlice';
import { reviewQueueQuery, swipeDirection } from '#mz/reviewQueue';
import { useDispatch } from '#redux';
import { undo } from '#undo';

type Step = { id: string; action: 'approve' | 'skip' };

/** Card mode: swipe right to approve, left to skip. */
export function MzReviewPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery<TransactionEntity>(reviewQueueQuery, []);
  const [steps, setSteps] = useState<Step[]>([]);

  const handled = new Set(steps.map(step => step.id));
  // A payment just opened from its notification is the first card.
  const first: string[] = useLocation().state?.first ?? [];
  const queue = (data ?? [])
    .filter(item => !handled.has(item.id))
    .sort(
      (a, b) => Number(first.includes(b.id)) - Number(first.includes(a.id)),
    );
  const approved = steps.filter(step => step.action === 'approve').length;
  const skipped = steps.length - approved;
  const current = queue[0];

  async function onApprove(
    transaction: TransactionEntity,
    category: string | null,
  ) {
    setSteps(prev => [...prev, { id: transaction.id, action: 'approve' }]);
    const updated: Array<Partial<TransactionEntity> & { id: string }> = [
      { id: transaction.id, category: category ?? undefined },
    ].map(row => ({ ...row, mz_unapproved: false }));
    if (transaction.parent_id) {
      updated.push({ id: transaction.parent_id, mz_unapproved: false });
    }
    if (transaction.transfer_id) {
      updated.push({ id: transaction.transfer_id, mz_unapproved: false });
    }
    await send('transactions-batch-update', { updated });
  }

  function onSkip(transaction: TransactionEntity) {
    setSteps(prev => [...prev, { id: transaction.id, action: 'skip' }]);
  }

  function onUndo() {
    if (steps.at(-1)?.action === 'approve') undo();
    setSteps(prev => prev.slice(0, -1));
  }

  return (
    <Page
      padding={0}
      header={
        <MobilePageHeader
          title={t('Review')}
          leftContent={
            <Button variant="bare" onPress={() => void navigate('/home')}>
              <Trans>Close</Trans>
            </Button>
          }
          rightContent={
            <Button variant="bare" onPress={() => void navigate('/spending')}>
              <Trans>List</Trans>
            </Button>
          }
        />
      }
    >
      <View
        style={{
          flex: 1,
          minHeight: '70dvh',
          padding: '12px 16px',
          gap: 14,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: theme.pageTextSubdued,
          }}
        >
          <span>{t('{{count}} left', { count: queue.length })}</span>
          <Button
            variant="bare"
            isDisabled={steps.length === 0}
            onPress={onUndo}
          >
            <Trans>Undo</Trans>
          </Button>
        </View>
        {current ? (
          <Card
            key={current.id}
            transaction={current}
            onApprove={category => void onApprove(current, category)}
            onSkip={() => onSkip(current)}
          />
        ) : isLoading ? null : (
          <View style={{ alignItems: 'center', gap: 12, paddingTop: 40 }}>
            <span style={{ fontSize: 22, fontWeight: 700 }}>
              <Trans>All caught up</Trans>
            </span>
            <span style={{ color: theme.pageTextSubdued }}>
              {t('{{count}} approved', { count: approved })}
            </span>
            {skipped > 0 && (
              <Button
                onPress={() =>
                  setSteps(prev => prev.filter(s => s.action !== 'skip'))
                }
              >
                {t('Review {{count}} skipped', { count: skipped })}
              </Button>
            )}
            <Button variant="primary" onPress={() => void navigate('/budget')}>
              <Trans>Check your Plan</Trans>
            </Button>
          </View>
        )}
      </View>
    </Page>
  );
}

function Card({
  transaction,
  onApprove,
  onSkip,
}: {
  transaction: TransactionEntity;
  onApprove: (category: string | null) => void;
  onSkip: () => void;
}) {
  const { t } = useTranslation();
  const format = useFormat();
  const dispatch = useDispatch();
  const dateFormat = useDateFormat() || 'dd/MM/yyyy';
  const { data: payees = [] } = usePayees();
  const { data: accounts = [] } = useAccounts();
  const { data: { list, grouped } = { list: [], grouped: [] } } =
    useCategories();
  const [offset, setOffset] = useState(0);
  const [category, setCategory] = useState<string | null>(
    transaction.category ?? null,
  );

  const payee = payees.find(item => item.id === transaction.payee);
  const account = accounts.find(item => item.id === transaction.account);
  const categoryName = list.find(item => item.id === category)?.name;
  const isTransfer = accounts.some(
    item => item.id === payee?.transfer_acct && !item.offbudget,
  );
  const needsCategory = !category && !isTransfer && !transaction.is_parent;

  // The categories this payee was last given, offered as one-tap choices.
  const { data: previous } = useQuery<{ category: string }>(
    () =>
      q('transactions')
        .filter({
          payee: transaction.payee ?? null,
          category: { $ne: null },
        })
        .orderBy({ date: 'desc' })
        .limit(20)
        .select('category'),
    [transaction.payee],
  );
  const history = transaction.payee ? (previous ?? []) : [];
  const suggestions = [...new Set(history.map(row => row.category))]
    .filter(id => id !== category)
    .slice(0, 3);

  function chooseCategory(thenApprove: boolean) {
    dispatch(
      pushModal({
        modal: {
          name: 'category-autocomplete',
          options: {
            categoryGroups: grouped,
            month: monthUtils.monthFromDate(transaction.date),
            onSelect: (id: string | null) => {
              if (!id) return;
              setCategory(id);
              if (thenApprove) onApprove(id);
            },
          },
        },
      }),
    );
  }

  // A card without a category asks for one before it is approved.
  function approve() {
    if (needsCategory) chooseCategory(true);
    else onApprove(category);
  }

  // Own pointer handling: a gesture library swallowed taps on the card's
  // buttons, so presses that start on a button never begin a swipe.
  const startX = useRef<number | null>(null);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as Element).closest('button')) return;
    startX.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (startX.current != null) setOffset(event.clientX - startX.current);
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (startX.current == null) return;
    const distance = event.clientX - startX.current;
    startX.current = null;
    setOffset(0);
    if (event.type === 'pointercancel') return;
    const direction = swipeDirection(distance);
    if (direction === 'approve') approve();
    if (direction === 'skip') onSkip();
  }

  const hint = swipeDirection(offset);

  return (
    <View style={{ gap: 16 }}>
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        data-testid="mz-review-card"
        style={{
          touchAction: 'pan-y',
          userSelect: 'none',
          transform: `translateX(${offset}px) rotate(${offset / 25}deg)`,
          transition: offset === 0 ? 'transform .2s' : undefined,
          minHeight: 300,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          padding: 20,
          borderRadius: 20,
          backgroundColor: theme.tableBackground,
          border: `3px solid ${
            hint === 'approve'
              ? theme.noticeBorder
              : hint === 'skip'
                ? theme.warningBorder
                : theme.tableBorder
          }`,
          ...styles.shadowLarge,
          textAlign: 'center',
        }}
      >
        <span style={{ color: theme.tableTextSubdued }}>
          {monthUtils.format(transaction.date, dateFormat)}
          {account ? ` · ${account.name}` : ''}
        </span>
        <span style={{ fontSize: 22, fontWeight: 700 }}>
          {payee?.name || transaction.imported_payee || t('No payee')}
        </span>
        <span
          style={{
            ...styles.tnum,
            fontSize: 34,
            fontWeight: 700,
            color:
              transaction.amount > 0 ? theme.noticeTextDark : theme.tableText,
          }}
        >
          {format(transaction.amount, 'financial')}
        </span>
        {transaction.notes && (
          <span style={{ color: theme.tableTextSubdued }}>
            {transaction.notes}
          </span>
        )}
        <Button
          onPress={() => chooseCategory(false)}
          style={{
            borderRadius: 20,
            padding: '8px 18px',
            ...(needsCategory && {
              backgroundColor: theme.warningBackground,
              color: theme.warningTextDark,
            }),
          }}
        >
          {categoryName ??
            (isTransfer ? t('Transfer') : t('Choose a category'))}
        </Button>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {suggestions.map(id => (
            <Button key={id} variant="bare" onPress={() => setCategory(id)}>
              {list.find(item => item.id === id)?.name}
            </Button>
          ))}
        </View>
      </div>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button onPress={onSkip} style={{ flex: 1, padding: 14 }}>
          <Trans>Skip for now</Trans>
        </Button>
        <Button
          variant="primary"
          onPress={approve}
          style={{ flex: 1, padding: 14 }}
        >
          <Trans>Approve</Trans>
        </Button>
      </View>
      <span
        style={{
          textAlign: 'center',
          fontSize: 12,
          color: theme.pageTextSubdued,
        }}
      >
        <Trans>Swipe right to approve, left to skip.</Trans>
      </span>
    </View>
  );
}
