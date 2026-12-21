import { send } from '@actual-app/core/platform/client/connection';
import type { SyncedPrefs } from '@actual-app/core/types/prefs';

import { isUpstreamCompat } from './compat';

/**
 * Italian defaults for every new MZ budget (spec: EUR, DD/MM/YYYY, decimal
 * comma, week starts Monday). The demo keeps Actual's US sample formats.
 */
export const MZ_BUDGET_DEFAULTS = {
  dateFormat: 'dd/MM/yyyy',
  numberFormat: 'dot-comma',
  firstDayOfWeekIdx: '1',
  'flags.currency': 'true',
  defaultCurrencyCode: 'EUR',
  currencySymbolPosition: 'after',
  currencySpaceBetweenAmountAndSymbol: 'true',
} satisfies SyncedPrefs;

export async function applyMzBudgetDefaults() {
  if (isUpstreamCompat) return;
  for (const [id, value] of Object.entries(MZ_BUDGET_DEFAULTS)) {
    await send('preferences/save', { id: id as keyof SyncedPrefs, value });
  }
}
