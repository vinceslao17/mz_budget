import { send } from '@actual-app/core/platform/client/connection';
import type { CustomReportEntity } from '@actual-app/core/types/models';

import { defaultReport } from '#components/reports/ReportOptions';

import { isUpstreamCompat } from './compat';

/**
 * Reflect preset (UX-SPEC §10): replaces a new budget's default dashboard
 * with YNAB's five reports built from Actual's: Spending Breakdown (donut),
 * Spending Trends (stacked bars by month), Net Worth, Income v. Expense
 * (cash flow) and Age of Money. Users can still add any Actual report.
 */
export async function applyMzReflectPreset() {
  if (isUpstreamCompat) return;
  const pages = await send('dashboard-get-pages');
  const page = pages[0];
  if (!page) return;

  const existing = await send('dashboard-get-widgets', { pageId: page.id });
  for (const widget of existing) {
    await send('dashboard-remove-widget', widget.id);
  }

  async function createReport(overrides: Partial<CustomReportEntity>) {
    const { id: _id, ...base } = defaultReport;
    return send('report/create', {
      ...base,
      ...overrides,
    } as CustomReportEntity);
  }

  const breakdownId = await createReport({
    name: 'Spending Breakdown',
    graphType: 'DonutGraph',
    mode: 'total',
    groupBy: 'Category',
    dateRange: 'This month',
  });
  const trendsId = await createReport({
    name: 'Spending Trends',
    graphType: 'StackedBarGraph',
    mode: 'time',
    groupBy: 'Group',
    dateRange: 'Last 6 months',
  });

  const widgets = [
    {
      type: 'custom-report',
      x: 0,
      y: 0,
      width: 6,
      height: 3,
      meta: { id: breakdownId },
    },
    {
      type: 'custom-report',
      x: 6,
      y: 0,
      width: 6,
      height: 3,
      meta: { id: trendsId },
    },
    {
      type: 'net-worth-card',
      x: 0,
      y: 3,
      width: 6,
      height: 2,
      meta: { name: 'Net Worth' },
    },
    {
      type: 'cash-flow-card',
      x: 6,
      y: 3,
      width: 6,
      height: 2,
      meta: { name: 'Income v. Expense' },
    },
    {
      type: 'age-of-money-card',
      x: 0,
      y: 5,
      width: 6,
      height: 2,
      meta: { name: 'Age of Money' },
    },
  ] as const;

  for (const widget of widgets) {
    await send('dashboard-add-widget', {
      ...widget,
      dashboard_page_id: page.id,
    } as Parameters<typeof send<'dashboard-add-widget'>>[1]);
  }
}
