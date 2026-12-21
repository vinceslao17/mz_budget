import { describe, expect, it } from 'vitest';

import { computeTarget, parseTarget, serializeTarget } from './targets';

// Amounts in cents. carry-in = balance - budgeted - activity.
function values(budgeted: number, activity: number, carryIn: number) {
  return { budgeted, activity, balance: carryIn + budgeted + activity };
}

describe('computeTarget: needed for spending, monthly', () => {
  it('set aside another: needs the amount assigned this month', () => {
    const r = computeTarget(
      {
        type: 'need',
        cadence: 'monthly',
        behavior: 'set-aside',
        amount: 50000,
      },
      '2026-12',
      values(20000, 0, 99999),
    );
    expect(r.needed).toBe(30000);
    expect(r.progress).toBe(40);
  });

  it('refill up to: counts money carried in from last month', () => {
    const r = computeTarget(
      { type: 'need', cadence: 'monthly', behavior: 'refill', amount: 50000 },
      '2026-12',
      values(10000, -5000, 30000),
    );
    expect(r.needed).toBe(10000);
    expect(r.progress).toBe(80);
  });

  it('spending does not make a funded target underfunded', () => {
    const r = computeTarget(
      {
        type: 'need',
        cadence: 'monthly',
        behavior: 'set-aside',
        amount: 50000,
      },
      '2026-12',
      values(50000, -45000, 0),
    );
    expect(r.needed).toBe(0);
    expect(r.progress).toBe(100);
  });

  it('flags overfunding', () => {
    const r = computeTarget(
      {
        type: 'need',
        cadence: 'monthly',
        behavior: 'set-aside',
        amount: 50000,
      },
      '2026-12',
      values(70000, 0, 0),
    );
    expect(r.isOverfunded).toBe(true);
    expect(r.overfundedBy).toBe(20000);
  });
});

describe('computeTarget: weekly', () => {
  it('multiplies by the number of that weekday in the month', () => {
    // December 2026 has five Tuesdays (1, 8, 15, 22, 29).
    const r = computeTarget(
      {
        type: 'need',
        cadence: 'weekly',
        weekday: 2,
        behavior: 'set-aside',
        amount: 2000,
      },
      '2026-12',
      values(0, 0, 0),
    );
    expect(r.needed).toBe(10000);
  });
});

describe('computeTarget: yearly and every N months (refill by date)', () => {
  it('spreads what is missing over the months left until the due month', () => {
    // Due in March 2027: Dec, Jan, Feb, Mar = 4 months.
    const r = computeTarget(
      {
        type: 'need',
        cadence: 'yearly',
        dueMonth: '2027-03',
        behavior: 'refill',
        amount: 120000,
      },
      '2026-12',
      values(0, 0, 40000),
    );
    expect(r.needed).toBe(20000);
    expect(r.dueMonth).toBe('2027-03');
  });

  it('rolls to the next cycle once the due month has passed', () => {
    const r = computeTarget(
      {
        type: 'need',
        cadence: 'every-n-months',
        everyMonths: 6,
        dueMonth: '2026-06',
        behavior: 'refill',
        amount: 60000,
      },
      '2026-07',
      values(0, 0, 0),
    );
    expect(r.dueMonth).toBe('2026-12');
    expect(r.needed).toBe(10000);
  });

  it('rounds the monthly share up to the cent', () => {
    const r = computeTarget(
      {
        type: 'need',
        cadence: 'yearly',
        dueMonth: '2027-02',
        behavior: 'refill',
        amount: 10000,
      },
      '2026-12',
      values(0, 0, 0),
    );
    expect(r.needed).toBe(3334);
  });
});

describe('computeTarget: have a balance of', () => {
  it('without a date needs everything still missing', () => {
    const r = computeTarget(
      { type: 'balance', amount: 100000 },
      '2026-12',
      values(10000, 0, 30000),
    );
    expect(r.needed).toBe(60000);
    expect(r.progress).toBe(40);
  });

  it('with a date spreads the rest over the months left', () => {
    const r = computeTarget(
      { type: 'balance', amount: 100000, byMonth: '2027-01' },
      '2026-12',
      values(0, 0, 0),
    );
    expect(r.needed).toBe(50000);
  });

  it('is funded once the balance is reached', () => {
    const r = computeTarget(
      { type: 'balance', amount: 100000 },
      '2026-12',
      values(0, 0, 100000),
    );
    expect(r.needed).toBe(0);
    expect(r.progress).toBe(100);
  });
});

describe('parseTarget / serializeTarget', () => {
  it('round-trips and rejects garbage', () => {
    const target = {
      type: 'need',
      cadence: 'monthly',
      behavior: 'refill',
      amount: 1234,
    } as const;
    expect(parseTarget(serializeTarget(target))).toEqual(target);
    expect(parseTarget('not json')).toBeNull();
    expect(parseTarget(undefined)).toBeNull();
    expect(parseTarget('{"type":"need","amount":"x"}')).toBeNull();
  });
});
