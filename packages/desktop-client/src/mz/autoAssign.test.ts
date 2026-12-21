import { describe, expect, it } from 'vitest';

import { planAutoAssign } from './autoAssign';
import type { AutoAssignCategory } from './autoAssign';

function cat(
  over: Partial<AutoAssignCategory> & { id: string },
): AutoAssignCategory {
  return {
    budgeted: 0,
    activity: 0,
    balance: 0,
    needed: 0,
    overfundedBy: 0,
    lastMonthBudgeted: 0,
    lastMonthActivity: 0,
    history: [],
    ...over,
  };
}

describe('planAutoAssign', () => {
  it('underfunded adds what each target still needs', () => {
    const plan = planAutoAssign('underfunded', [
      cat({ id: 'a', budgeted: 1000, needed: 500 }),
      cat({ id: 'b', budgeted: 0, needed: 0 }),
    ]);
    expect(plan.changes).toEqual([{ category: 'a', amount: 1500 }]);
    expect(plan.total).toBe(500);
  });

  it('assigned last month copies last month', () => {
    const plan = planAutoAssign('assigned-last-month', [
      cat({ id: 'a', budgeted: 100, lastMonthBudgeted: 300 }),
      cat({ id: 'b', budgeted: 300, lastMonthBudgeted: 300 }),
    ]);
    expect(plan.changes).toEqual([{ category: 'a', amount: 300 }]);
    expect(plan.total).toBe(200);
  });

  it('spent last month assigns last month spending (never negative)', () => {
    const plan = planAutoAssign('spent-last-month', [
      cat({ id: 'a', lastMonthActivity: -4200 }),
      cat({ id: 'b', lastMonthActivity: 900 }),
    ]);
    expect(plan.changes).toEqual([{ category: 'a', amount: 4200 }]);
  });

  it('averages use the months given, rounded to the cent', () => {
    const plan = planAutoAssign('average-assigned', [
      cat({
        id: 'a',
        history: [
          { budgeted: 100, activity: 0 },
          { budgeted: 200, activity: 0 },
          { budgeted: 200, activity: 0 },
        ],
      }),
    ]);
    expect(plan.changes).toEqual([{ category: 'a', amount: 167 }]);

    const spent = planAutoAssign('average-spent', [
      cat({
        id: 'a',
        history: [
          { budgeted: 0, activity: -300 },
          { budgeted: 0, activity: -100 },
        ],
      }),
    ]);
    expect(spent.changes).toEqual([{ category: 'a', amount: 200 }]);
  });

  it('reduce overfunding takes the excess back, not below zero', () => {
    const plan = planAutoAssign('reduce-overfunding', [
      cat({ id: 'a', budgeted: 7000, overfundedBy: 2000 }),
      cat({ id: 'b', budgeted: 500, overfundedBy: 900 }),
    ]);
    expect(plan.changes).toEqual([
      { category: 'a', amount: 5000 },
      { category: 'b', amount: 0 },
    ]);
    expect(plan.total).toBe(-2500);
  });

  it('reset available brings every Available to zero', () => {
    const plan = planAutoAssign('reset-available', [
      cat({ id: 'a', budgeted: 1000, balance: 300 }),
      cat({ id: 'b', budgeted: 0, balance: -200 }),
      cat({ id: 'c', budgeted: 50, balance: 0 }),
    ]);
    expect(plan.changes).toEqual([
      { category: 'a', amount: 700 },
      { category: 'b', amount: 200 },
    ]);
  });

  it('reset assigned sets assigned to zero', () => {
    const plan = planAutoAssign('reset-assigned', [
      cat({ id: 'a', budgeted: 1000 }),
      cat({ id: 'b', budgeted: 0 }),
    ]);
    expect(plan.changes).toEqual([{ category: 'a', amount: 0 }]);
    expect(plan.total).toBe(-1000);
  });
});
