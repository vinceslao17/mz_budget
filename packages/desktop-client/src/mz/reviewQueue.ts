import { q } from '@actual-app/core/shared/query';

/**
 * Transactions that still want a look: imported and not approved, or on
 * budget without a category (transfers between budget accounts need none).
 */
export function reviewQueueQuery() {
  return q('transactions')
    .filter({
      'account.offbudget': false,
      $or: [
        { mz_unapproved: true },
        { category: null, 'payee.transfer_acct': null },
        { category: null, 'payee.transfer_acct.offbudget': true },
      ],
    })
    .options({ splits: 'inline' })
    .orderBy({ date: 'desc' })
    .select('*');
}

export type SwipeDirection = 'approve' | 'skip' | null;

/** How far a card must travel, in pixels, before letting go acts on it. */
export const SWIPE_THRESHOLD = 100;

export function swipeDirection(offset: number): SwipeDirection {
  if (offset >= SWIPE_THRESHOLD) return 'approve';
  if (offset <= -SWIPE_THRESHOLD) return 'skip';
  return null;
}
