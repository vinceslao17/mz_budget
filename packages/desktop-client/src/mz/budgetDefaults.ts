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
  currencySymbolPosition: 'before',
  currencySpaceBetweenAmountAndSymbol: 'false',
} satisfies SyncedPrefs;

export async function applyMzBudgetDefaults() {
  if (isUpstreamCompat) return;
  for (const [id, value] of Object.entries(MZ_BUDGET_DEFAULTS)) {
    await send('preferences/save', { id: id as keyof SyncedPrefs, value });
  }
}

/** Set once a budget has the "€1.234,56" format, so later choices stick. */
const FORMAT_MARKER = 'mz.formats';
const FORMAT_PREFS = [
  'numberFormat',
  'flags.currency',
  'defaultCurrencyCode',
  'currencySymbolPosition',
  'currencySpaceBetweenAmountAndSymbol',
] as const;

/**
 * Gives an existing budget the euro formats, once. Budgets set to another
 * currency and the sample budgets are left alone.
 */
export async function upgradeMzFormats(budgetId: string) {
  if (isUpstreamCompat || ['_demo-budget', '_test-budget'].includes(budgetId)) {
    return;
  }
  const prefs = await send('preferences/get');
  if (prefs[FORMAT_MARKER]) return;
  const currency = prefs.defaultCurrencyCode;
  if (!currency || currency === 'EUR') {
    for (const id of FORMAT_PREFS) {
      await send('preferences/save', { id, value: MZ_BUDGET_DEFAULTS[id] });
    }
  }
  await send('preferences/save', { id: FORMAT_MARKER, value: '1' });
}
