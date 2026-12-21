import { describe, expect, it } from 'vitest';

import {
  categorySnapshot,
  matchesFocusedView,
  resolveAssignedInput,
} from './plan';

describe('categorySnapshot', () => {
  it('is overspent below zero, whatever the target', () => {
    expect(
      categorySnapshot({ balance: -500, budgeted: 1000, goal: 1000 }).state,
    ).toBe('overspent');
  });

  it('is underfunded when assigned is short of a monthly target', () => {
    const s = categorySnapshot({ balance: 3000, budgeted: 3000, goal: 5000 });
    expect(s.state).toBe('underfunded');
    expect(s.needed).toBe(2000);
    expect(s.progress).toBe(60);
  });

  it('counts the balance for long-term goals', () => {
    const s = categorySnapshot({
      balance: 8000,
      budgeted: 0,
      goal: 6000,
      isLongGoal: true,
    });
    expect(s.state).toBe('funded');
    expect(s.needed).toBe(0);
  });

  it('is funded when the target is met and overfunded above it', () => {
    expect(
      categorySnapshot({ balance: 5000, budgeted: 5000, goal: 5000 }),
    ).toMatchObject({ state: 'funded', isOverfunded: false });
    expect(
      categorySnapshot({ balance: 7000, budgeted: 7000, goal: 5000 }),
    ).toMatchObject({ state: 'funded', isOverfunded: true });
  });

  it('is funded or zero without a target', () => {
    expect(categorySnapshot({ balance: 100, budgeted: 0 }).state).toBe(
      'funded',
    );
    expect(categorySnapshot({ balance: 0, budgeted: 0 }).state).toBe('zero');
  });

  it('ignores the target when snoozed', () => {
    const s = categorySnapshot({
      balance: 0,
      budgeted: 0,
      goal: 5000,
      isSnoozed: true,
    });
    expect(s.state).toBe('zero');
    expect(s.needed).toBe(0);
  });
});

describe('matchesFocusedView', () => {
  const underfunded = categorySnapshot({
    balance: 1000,
    budgeted: 1000,
    goal: 5000,
  });
  const overspent = categorySnapshot({ balance: -10, budgeted: 0 });
  const overfunded = categorySnapshot({
    balance: 9000,
    budgeted: 9000,
    goal: 5000,
  });

  it('shows everything for "all"', () => {
    expect(matchesFocusedView(overspent, 'all')).toBe(true);
  });

  it('includes overspent categories in "underfunded", like YNAB', () => {
    expect(matchesFocusedView(underfunded, 'underfunded')).toBe(true);
    expect(matchesFocusedView(overspent, 'underfunded')).toBe(true);
    expect(matchesFocusedView(overfunded, 'underfunded')).toBe(false);
  });

  it('filters overfunded, money available and overspent', () => {
    expect(matchesFocusedView(overfunded, 'overfunded')).toBe(true);
    expect(matchesFocusedView(overfunded, 'available')).toBe(true);
    expect(matchesFocusedView(overspent, 'available')).toBe(false);
    expect(matchesFocusedView(overspent, 'overspent')).toBe(true);
  });
});

describe('resolveAssignedInput', () => {
  it('replaces the value for a plain number', () => {
    expect(resolveAssignedInput('50', '300.00')).toBe('50');
  });

  it('does math on the current value after a leading operator', () => {
    expect(resolveAssignedInput('+25', '300.00')).toBe('300.00+25');
    expect(resolveAssignedInput(' -20', '300.00')).toBe('300.00-20');
    expect(resolveAssignedInput('*2', '300,00')).toBe('300,00*2');
    expect(resolveAssignedInput('/2', '300.00')).toBe('300.00/2');
  });

  it('treats an empty current value as zero', () => {
    expect(resolveAssignedInput('+25', '')).toBe('0+25');
  });
});

describe('categorySnapshot with an MZ target', () => {
  it('uses the target result and keeps overspent first', () => {
    const target = { needed: 2000, progress: 60, overfundedBy: 0 };
    expect(
      categorySnapshot({ balance: 3000, budgeted: 3000, target }),
    ).toMatchObject({ state: 'underfunded', needed: 2000, progress: 60 });
    expect(
      categorySnapshot({ balance: -1, budgeted: 3000, target }).state,
    ).toBe('overspent');
  });

  it('a snoozed target needs nothing and shows no progress', () => {
    const s = categorySnapshot({
      balance: 0,
      budgeted: 0,
      target: { needed: 2000, progress: 0, overfundedBy: 0 },
      isSnoozed: true,
    });
    expect(s).toMatchObject({ state: 'zero', needed: 0, progress: null });
  });
});
