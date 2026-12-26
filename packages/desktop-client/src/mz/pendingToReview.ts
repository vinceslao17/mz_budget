import { send } from '@actual-app/core/platform/client/connection';
import * as monthUtils from '@actual-app/core/shared/months';
import { q } from '@actual-app/core/shared/query';

import { removePending } from '#mz/push';
import type { PendingPayment, PushDevice, PushTarget } from '#mz/push';
import { aqlQuery } from '#queries/aqlQuery';

export async function findOrCreatePayee(name: string) {
  if (!name) return null;
  const payees = await send('payees-get');
  return (
    payees.find(p => p.name.toLowerCase() === name.toLowerCase())?.id ??
    (await send('payee-create', { name }))
  );
}

/**
 * Writes a captured payment into the budget as not yet approved, so it can be
 * reviewed with the swipe cards, and takes it off the server's inbox.
 */
export async function moveToReview(
  item: PendingPayment,
  device: PushDevice,
  target: PushTarget,
) {
  // The item's id is the transaction's. If an earlier try wrote it but could
  // not clear the inbox, leave what may have been edited since alone.
  const { data } = await aqlQuery(
    q('transactions').filter({ id: item.id }).select('id'),
  );
  if (data.length === 0) {
    await send('transactions-batch-update', {
      added: [
        {
          id: item.id,
          account: target.accountId,
          date: monthUtils.dayFromDate(new Date(item.created)),
          amount: item.amount,
          payee: await findOrCreatePayee(item.payee.trim()),
          imported_payee: item.payee || undefined,
          cleared: false,
          mz_unapproved: true,
        },
      ],
    });
  }
  await removePending(device, item.id);
}
