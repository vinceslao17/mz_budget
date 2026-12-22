import { Trans } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { q } from '@actual-app/core/shared/query';
import type { AccountEntity } from '@actual-app/core/types/models';

import { useFeatureFlag } from '#hooks/useFeatureFlag';
import { useQuery } from '#hooks/useQuery';
import { approveTransactions } from '#mz/approve';

/** "N transactions to approve", above the register. */
export function MzApproveBanner({
  accountId,
  onApproved,
}: {
  accountId?: AccountEntity['id'];
  onApproved: () => void;
}) {
  const isMzRegister = useFeatureFlag('mzRegister');
  const { data } = useQuery<{ id: string }>(
    () =>
      q('transactions')
        .filter({
          mz_unapproved: true,
          ...(accountId ? { account: accountId } : {}),
        })
        .select('id'),
    [accountId],
  );
  const count = data?.length ?? 0;

  if (!isMzRegister || count === 0) {
    return null;
  }

  async function onApproveAll() {
    await approveTransactions((data ?? []).map(row => row.id));
    onApproved();
  }

  return (
    <View
      role="status"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: '8px 12px',
        marginBottom: 5,
        borderRadius: 4,
        backgroundColor: theme.noticeBackgroundLight,
        color: theme.noticeTextDark,
      }}
    >
      <Trans count={count}>{{ count }} transactions to approve</Trans>
      <Button variant="primary" onPress={() => void onApproveAll()}>
        <Trans>Approve all</Trans>
      </Button>
    </View>
  );
}
