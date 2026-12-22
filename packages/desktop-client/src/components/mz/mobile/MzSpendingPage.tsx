import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { View } from '@actual-app/components/view';
import { q } from '@actual-app/core/shared/query';
import { isPreviewId } from '@actual-app/core/shared/transactions';
import type { TransactionEntity } from '@actual-app/core/types/models';

import { TransactionListWithBalances } from '#components/mobile/transactions/TransactionListWithBalances';
import { MobilePageHeader, Page } from '#components/Page';
import { SchedulesProvider } from '#hooks/useCachedSchedules';
import { useDateFormat } from '#hooks/useDateFormat';
import { useNavigate } from '#hooks/useNavigate';
import { useTransactions } from '#hooks/useTransactions';
import { useTransactionsSearch } from '#hooks/useTransactionsSearch';
import * as bindings from '#spreadsheet/bindings';

import { MzReviewBanner } from './MzReviewBanner';

function spendingQuery() {
  return q('transactions')
    .filter({ 'account.offbudget': false })
    .options({ splits: 'inline' })
    .select('*');
}

/** Every transaction of the budget accounts, newest first. */
export function MzSpendingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dateFormat = useDateFormat() || 'MM/dd/yyyy';
  const [query, setQuery] = useState(spendingQuery);
  const { transactions, isPending, isFetchingNextPage, fetchNextPage } =
    useTransactions({ query });
  const { search } = useTransactionsSearch({
    updateQuery: setQuery,
    resetQuery: () => setQuery(spendingQuery()),
    dateFormat,
  });

  const onOpenTransaction = useCallback(
    (transaction: TransactionEntity) => {
      if (!isPreviewId(transaction.id)) {
        void navigate(`/transactions/${transaction.id}`);
      }
    },
    [navigate],
  );

  return (
    <Page header={<MobilePageHeader title={t('Spending')} />} padding={0}>
      <View style={{ padding: '8px 10px 0' }}>
        <MzReviewBanner />
      </View>
      <SchedulesProvider>
        <TransactionListWithBalances
          isLoading={isPending}
          transactions={transactions}
          balance={bindings.onBudgetAccountBalance()}
          searchPlaceholder={t('Search transactions')}
          onSearch={search}
          isLoadingMore={isFetchingNextPage}
          onLoadMore={fetchNextPage}
          onOpenTransaction={onOpenTransaction}
        />
      </SchedulesProvider>
    </Page>
  );
}
