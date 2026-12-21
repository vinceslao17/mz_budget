import { useEffect, useState } from 'react';

import { send } from '@actual-app/core/platform/client/connection';
import * as monthUtils from '@actual-app/core/shared/months';

export type MonthValues = Map<string, number>;

/**
 * Envelope values (budget-<id>, sum-amount-<id>, leftover-<id>, …) of the
 * `count` months before `month`, most recent first, skipping months before
 * the budget starts. `version` refetches (e.g. after Auto-Assign).
 */
export function useMonthHistory(
  month: string,
  count: number,
  firstMonth: string,
  version = 0,
) {
  const [history, setHistory] = useState<MonthValues[]>([]);

  useEffect(() => {
    let isCancelled = false;
    const months: string[] = [];
    for (let i = 1; i <= count; i++) {
      const previous = monthUtils.subMonths(month, i);
      if (previous < firstMonth) break;
      months.push(previous);
    }
    void Promise.all(
      months.map(m => send('envelope-budget-month', { month: m })),
    ).then(results => {
      if (isCancelled) return;
      setHistory(
        results.map(values => {
          const map: MonthValues = new Map();
          for (const { name, value } of values) {
            const field = name.slice(name.indexOf('!') + 1);
            map.set(field, typeof value === 'number' ? value : 0);
          }
          return map;
        }),
      );
    });
    return () => {
      isCancelled = true;
    };
  }, [month, count, firstMonth, version]);

  return history;
}
