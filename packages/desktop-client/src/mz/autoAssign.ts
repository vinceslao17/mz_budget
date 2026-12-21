/**
 * YNAB-style Auto-Assign (UX-SPEC §7): pure planning of new Assigned
 * amounts. The Plan applies the result with `budget/mz-set-budgets` (one
 * undo step). Amounts are integer cents.
 */

export type AutoAssignOption =
  | 'underfunded'
  | 'assigned-last-month'
  | 'spent-last-month'
  | 'average-assigned'
  | 'average-spent'
  | 'reduce-overfunding'
  | 'reset-available'
  | 'reset-assigned';

export const AUTO_ASSIGN_OPTIONS: AutoAssignOption[] = [
  'underfunded',
  'assigned-last-month',
  'spent-last-month',
  'average-assigned',
  'average-spent',
  'reduce-overfunding',
  'reset-available',
  'reset-assigned',
];

/** How many past months the averages use (YNAB: the last 12). */
export const AVERAGE_MONTHS = 12;

export type AutoAssignCategory = {
  id: string;
  budgeted: number;
  activity: number;
  balance: number;
  needed: number;
  overfundedBy: number;
  lastMonthBudgeted: number;
  lastMonthActivity: number;
  /** Past months, most recent first (up to AVERAGE_MONTHS). */
  history: Array<{ budgeted: number; activity: number }>;
};

export type AutoAssignPlan = {
  changes: Array<{ category: string; amount: number }>;
  /** Change in total assigned (positive = takes from Ready to Assign). */
  total: number;
};

function average(values: number[]) {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

function targetAmount(option: AutoAssignOption, c: AutoAssignCategory): number {
  switch (option) {
    case 'underfunded':
      return c.budgeted + c.needed;
    case 'assigned-last-month':
      return c.lastMonthBudgeted;
    case 'spent-last-month':
      return Math.max(0, -c.lastMonthActivity);
    case 'average-assigned':
      return average(c.history.map(h => h.budgeted));
    case 'average-spent':
      return Math.max(0, average(c.history.map(h => -h.activity)));
    case 'reduce-overfunding':
      return Math.max(0, c.budgeted - c.overfundedBy);
    case 'reset-available':
      return c.budgeted - c.balance;
    case 'reset-assigned':
      return 0;
    default:
      return c.budgeted;
  }
}

export function planAutoAssign(
  option: AutoAssignOption,
  categories: AutoAssignCategory[],
): AutoAssignPlan {
  const changes: AutoAssignPlan['changes'] = [];
  let total = 0;
  for (const c of categories) {
    const amount = targetAmount(option, c);
    if (amount !== c.budgeted) {
      changes.push({ category: c.id, amount });
      total += amount - c.budgeted;
    }
  }
  return { changes, total };
}
