import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

import * as monthUtils from '@actual-app/core/shared/months';
import { useQuery } from '@tanstack/react-query';

import { budgetBoundsQueries } from '#budget';
import { clampMonth } from '#components/budget/MonthsContext';
import { prewarmMonth } from '#components/budget/util';
import { useLocalPref } from '#hooks/useLocalPref';
import { SheetNameProvider } from '#hooks/useSheetName';
import { useSpreadsheet } from '#hooks/useSpreadsheet';
import { createPlanStore, PlanStoreContext } from '#mz/planStore';

export type MzMonth = {
  month: string;
  bounds: { start: string; end: string };
  setMonth: (month: string) => void;
};

/** Loads one envelope month and provides its sheet and snapshot store. */
export function MzMonthScope({
  isCurrentMonthOnly,
  children,
}: {
  isCurrentMonthOnly?: boolean;
  children: (scope: MzMonth) => ReactNode;
}) {
  const spreadsheet = useSpreadsheet();
  const [startMonth, setMonth] = useLocalPref('budget.startMonth');
  const { data: bounds } = useQuery(budgetBoundsQueries.bounds());
  const [store] = useState(createPlanStore);
  const [warmedMonth, setWarmedMonth] = useState<string | null>(null);

  const requested = isCurrentMonthOnly
    ? monthUtils.currentMonth()
    : startMonth || monthUtils.currentMonth();
  const month = bounds ? clampMonth(requested, bounds) : requested;

  useEffect(() => {
    let isCancelled = false;
    void prewarmMonth('envelope', spreadsheet, month).finally(() => {
      if (!isCancelled) setWarmedMonth(month);
    });
    return () => {
      isCancelled = true;
    };
  }, [spreadsheet, month]);

  if (!bounds || warmedMonth == null) {
    return null;
  }

  return (
    <PlanStoreContext value={store}>
      <SheetNameProvider name={monthUtils.sheetForMonth(month)}>
        {children({ month, bounds, setMonth })}
      </SheetNameProvider>
    </PlanStoreContext>
  );
}
