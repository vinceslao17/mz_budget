import { send } from '@actual-app/core/platform/client/connection';
import { q } from '@actual-app/core/shared/query';
import type { TransactionEntity } from '@actual-app/core/types/models';

import { aqlQuery } from '#queries/aqlQuery';

/**
 * Approve imported transactions. The other side of a transfer and the lines
 * of a split are approved together with them (UX-SPEC §9).
 */
export async function approveTransactions(ids: TransactionEntity['id'][]) {
  const { data } = await aqlQuery(
    q('transactions')
      .filter({
        $or: [
          { id: { $oneof: ids } },
          { transfer_id: { $oneof: ids } },
          { parent_id: { $oneof: ids } },
        ],
        mz_unapproved: true,
      })
      .options({ splits: 'all' })
      .select('id'),
  );
  const updated = (data as Array<Pick<TransactionEntity, 'id'>>).map(
    ({ id }) => ({ id, mz_unapproved: false }),
  );
  if (updated.length > 0) {
    await send('transactions-batch-update', { updated });
  }
}
