/**
 * MZ Budget targets (UX-SPEC §7), modelled on YNAB's: "Needed for spending"
 * (weekly / monthly / yearly / every N months; set aside another or refill
 * up to) and "Have a balance of" (optionally by a date).
 *
 * Targets only tell you what to assign; they never move money themselves.
 * They are stored per category as the synced pref `mz.target.<categoryId>`
 * (JSON), so they sync and undo like other budget settings. Amounts are
 * integer cents.
 */
import * as monthUtils from '@actual-app/core/shared/months';

export type MzTarget =
  | {
      type: 'need';
      amount: number;
      cadence: 'monthly' | 'weekly' | 'yearly' | 'every-n-months';
      behavior: 'set-aside' | 'refill';
      /** Weekly: 0 = Sunday … 6 = Saturday. */
      weekday?: number;
      /** Yearly / every N months: a month the amount is due (YYYY-MM). */
      dueMonth?: string;
      /** Every N months: the period. */
      everyMonths?: number;
    }
  | {
      type: 'balance';
      amount: number;
      /** Optional month the balance should be reached by (YYYY-MM). */
      byMonth?: string | null;
    };

export type TargetMonthValues = {
  budgeted: number;
  activity: number;
  balance: number;
};

export type TargetResult = {
  /** Still to assign this month to stay on track (0 when on track). */
  needed: number;
  /** 0–100 progress for the bar. */
  progress: number;
  isOverfunded: boolean;
  overfundedBy: number;
  /** The month the current cycle is due, when the target has one. */
  dueMonth: string | null;
};

export function computeTarget(
  target: MzTarget,
  month: string,
  { budgeted, activity, balance }: TargetMonthValues,
): TargetResult {
  const carryIn = balance - budgeted - activity;

  let funded: number;
  let required: number;
  let dueMonth: string | null = null;

  if (target.type === 'balance') {
    if (target.byMonth) {
      dueMonth = target.byMonth;
      const monthsLeft = Math.max(1, monthsBetween(month, target.byMonth) + 1);
      required = Math.ceil(Math.max(0, target.amount - carryIn) / monthsLeft);
      funded = budgeted;
    } else {
      required = target.amount;
      funded = carryIn + budgeted;
    }
  } else if (
    target.cadence === 'yearly' ||
    target.cadence === 'every-n-months'
  ) {
    const period =
      target.cadence === 'yearly' ? 12 : Math.max(1, target.everyMonths ?? 1);
    dueMonth = nextDueMonth(target.dueMonth ?? month, period, month);
    const monthsLeft = monthsBetween(month, dueMonth) + 1;
    const base = target.behavior === 'refill' ? carryIn : 0;
    required = Math.ceil(Math.max(0, target.amount - base) / monthsLeft);
    funded = budgeted;
  } else {
    const monthlyAmount =
      target.cadence === 'weekly'
        ? target.amount * countWeekdays(month, target.weekday ?? 1)
        : target.amount;
    if (target.behavior === 'refill') {
      required = monthlyAmount;
      funded = carryIn + budgeted;
    } else {
      required = monthlyAmount;
      funded = budgeted;
    }
  }

  const needed = Math.max(0, required - funded);
  const progress =
    required <= 0 || needed === 0
      ? 100
      : Math.max(0, Math.min(99, Math.floor((funded / required) * 100)));
  const overfundedBy = required > 0 ? Math.max(0, funded - required) : 0;

  return {
    needed,
    progress,
    isOverfunded: overfundedBy > 0,
    overfundedBy,
    dueMonth,
  };
}

function monthsBetween(from: string, to: string) {
  return monthUtils.differenceInCalendarMonths(to, from);
}

function nextDueMonth(anchor: string, period: number, month: string) {
  let due = anchor;
  while (due < month) {
    due = monthUtils.addMonths(due, period);
  }
  return due;
}

function countWeekdays(month: string, weekday: number) {
  const [year, monthNumber] = month.split('-').map(Number);
  const days = new Date(year, monthNumber, 0).getDate();
  const firstWeekday = new Date(year, monthNumber - 1, 1).getDay();
  let count = 0;
  for (let day = 0; day < days; day++) {
    if ((firstWeekday + day) % 7 === weekday) count++;
  }
  return count;
}

const CADENCES = ['monthly', 'weekly', 'yearly', 'every-n-months'];
const MONTH = /^\d{4}-\d{2}$/;

export function parseTarget(raw: string | undefined | null): MzTarget | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const t = value as Record<string, unknown>;
  if (typeof t.amount !== 'number' || !Number.isFinite(t.amount)) return null;
  if (t.type === 'balance') {
    if (
      t.byMonth != null &&
      !(typeof t.byMonth === 'string' && MONTH.test(t.byMonth))
    ) {
      return null;
    }
    return value as MzTarget;
  }
  if (t.type === 'need') {
    if (!CADENCES.includes(t.cadence as string)) return null;
    if (t.behavior !== 'set-aside' && t.behavior !== 'refill') return null;
    return value as MzTarget;
  }
  return null;
}

export function serializeTarget(target: MzTarget): string {
  return JSON.stringify(target);
}
