import { useTranslation } from 'react-i18next';

import * as monthUtils from '@actual-app/core/shared/months';

import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';
import type { MzTarget, TargetResult } from '#mz/targets';

/** Human text for a target and its state this month, YNAB-style. */
export function useTargetText() {
  const { t } = useTranslation();
  const format = useFormat();
  const locale = useLocale();

  function monthName(month: string) {
    return monthUtils.format(month, 'MMM yyyy', locale);
  }

  function summary(target: MzTarget): string {
    const amount = format(target.amount, 'financial');
    if (target.type === 'balance') {
      return target.byMonth
        ? t('Have a balance of {{amount}} by {{month}}', {
            amount,
            month: monthName(target.byMonth),
          })
        : t('Have a balance of {{amount}}', { amount });
    }
    const verb =
      target.behavior === 'refill'
        ? t('Refill up to {{amount}}', { amount })
        : t('Set aside {{amount}}', { amount });
    switch (target.cadence) {
      case 'weekly':
        return t('{{verb}} every {{day}}', {
          verb,
          day: new Date(2024, 0, 7 + (target.weekday ?? 1)).toLocaleDateString(
            locale?.code,
            { weekday: 'long' },
          ),
        });
      case 'yearly':
        return t('{{verb}} each year by {{month}}', {
          verb,
          month: monthName(target.dueMonth ?? ''),
        });
      case 'every-n-months':
        return t('{{verb}} every {{count}} months', {
          verb,
          count: target.everyMonths ?? 1,
        });
      default:
        return t('{{verb}} each month', { verb });
    }
  }

  function status(result: TargetResult, isSnoozed: boolean): string {
    if (isSnoozed) return t('Snoozed');
    if (result.needed > 0) {
      return result.dueMonth
        ? t('{{amount}} more needed by {{month}}', {
            amount: format(result.needed, 'financial'),
            month: monthName(result.dueMonth),
          })
        : t('{{amount}} more needed this month', {
            amount: format(result.needed, 'financial'),
          });
    }
    if (result.isOverfunded) {
      return t('Funded · {{amount}} over', {
        amount: format(result.overfundedBy, 'financial'),
      });
    }
    return t('Funded');
  }

  return { summary, status };
}
