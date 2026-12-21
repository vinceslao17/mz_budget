/**
 * MZ Budget: bulk budget actions for the Plan's Auto-Assign (UX-SPEC §7).
 * No budget math of its own: it applies Actual's `setBudget` to several
 * categories inside one batch, so the change syncs and undoes as one step.
 */
import { batchMessages } from '#server/sync';
import type { CategoryEntity } from '#types/models';

import { setBudget } from './actions';

export async function setBudgets({
  month,
  amounts,
}: {
  month: string;
  amounts: Array<{ category: CategoryEntity['id']; amount: number }>;
}): Promise<void> {
  if (amounts.length === 0) return;
  await batchMessages(async () => {
    for (const { category, amount } of amounts) {
      await setBudget({ category, month, amount });
    }
  });
}
