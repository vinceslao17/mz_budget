/**
 * Pure logic behind the MZ Plan screen (UX-SPEC §6). No React, no I/O, so it
 * is unit-tested on its own. Amounts are integer minor units (cents).
 */

export type AvailableState = 'funded' | 'underfunded' | 'overspent' | 'zero';

export type FocusedView =
  | 'all'
  | 'underfunded'
  | 'overfunded'
  | 'available'
  | 'snoozed'
  | 'overspent';

export type CategoryValues = {
  balance: number;
  budgeted: number;
  activity?: number;
  /** An MZ target's result for this month; takes precedence over `goal`. */
  target?: { needed: number; progress: number; overfundedBy: number } | null;
  /** This month's target amount, or null/undefined without a target. */
  goal?: number | null;
  /** Long-term goals count the balance towards the target. */
  isLongGoal?: boolean;
  isSnoozed?: boolean;
};

export type CategorySnapshot = {
  state: AvailableState;
  balance: number;
  budgeted: number;
  activity: number;
  overfundedBy: number;
  hasTarget: boolean;
  isSnoozed: boolean;
  isOverfunded: boolean;
  /** Amount still needed to meet the target this month (0 when met). */
  needed: number;
  /** Target progress 0–100, or null without an active target. */
  progress: number | null;
};

export function categorySnapshot({
  balance,
  budgeted,
  activity = 0,
  target: mzTarget,
  goal,
  isLongGoal = false,
  isSnoozed = false,
}: CategoryValues): CategorySnapshot {
  if (mzTarget) {
    const isActive = !isSnoozed;
    const needed = isActive ? mzTarget.needed : 0;
    let state: AvailableState;
    if (balance < 0) state = 'overspent';
    else if (needed > 0) state = 'underfunded';
    else if (balance > 0 || isActive) state = 'funded';
    else state = 'zero';
    return {
      state,
      balance,
      budgeted,
      activity,
      overfundedBy: isActive ? mzTarget.overfundedBy : 0,
      hasTarget: true,
      isSnoozed,
      isOverfunded: isActive && mzTarget.overfundedBy > 0,
      needed,
      progress: isActive ? mzTarget.progress : null,
    };
  }

  const hasTarget = goal != null;
  const isTargetActive = hasTarget && !isSnoozed;
  const have = isLongGoal ? balance : budgeted;
  const target = goal ?? 0;
  const needed = isTargetActive ? Math.max(0, target - have) : 0;

  let state: AvailableState;
  if (balance < 0) {
    state = 'overspent';
  } else if (isTargetActive && needed > 0) {
    state = 'underfunded';
  } else if (balance > 0 || (isTargetActive && target > 0)) {
    state = 'funded';
  } else {
    state = 'zero';
  }

  let progress: number | null = null;
  if (isTargetActive) {
    progress =
      target <= 0 || have >= target
        ? 100
        : Math.max(0, Math.min(99, Math.floor((have / target) * 100)));
  }

  return {
    state,
    balance,
    budgeted,
    activity,
    overfundedBy: isTargetActive && target > 0 ? Math.max(0, have - target) : 0,
    hasTarget,
    isSnoozed,
    isOverfunded: isTargetActive && target > 0 && have > target,
    needed,
    progress,
  };
}

export function matchesFocusedView(
  snapshot: CategorySnapshot,
  view: FocusedView,
): boolean {
  switch (view) {
    case 'all':
      return true;
    case 'underfunded':
      return snapshot.state === 'underfunded' || snapshot.state === 'overspent';
    case 'overfunded':
      return snapshot.isOverfunded;
    case 'available':
      return snapshot.balance > 0;
    case 'snoozed':
      return snapshot.isSnoozed;
    case 'overspent':
      return snapshot.state === 'overspent';
    default:
      return true;
  }
}

const LEADING_OPERATOR = /^\s*[+\-*/]/;

/**
 * YNAB-style math in the Assigned field: a leading operator works on the
 * current value ("+25" adds 25); anything else replaces it. Returns the
 * expression to hand to the locale-aware parser.
 */
export function resolveAssignedInput(input: string, current: string): string {
  if (!LEADING_OPERATOR.test(input)) {
    return input;
  }
  return `${current.trim() || '0'}${input.trim()}`;
}
