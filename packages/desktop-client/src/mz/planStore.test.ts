import { describe, expect, it, vi } from 'vitest';

import { categorySnapshot } from './plan';
import { createPlanStore } from './planStore';

describe('createPlanStore', () => {
  it('counts categories per focused view and the total needed', () => {
    const store = createPlanStore();
    store.set('a', categorySnapshot({ balance: 0, budgeted: 0, goal: 500 }));
    store.set('b', categorySnapshot({ balance: -10, budgeted: 0 }));
    store.set('c', categorySnapshot({ balance: 900, budgeted: 900 }));

    expect(store.getCounts()).toMatchObject({
      underfunded: 2,
      overspent: 1,
      available: 1,
      totalNeeded: 500,
    });
  });

  it('notifies when a snapshot changes, not for identical ones', () => {
    const store = createPlanStore();
    const listener = vi.fn();
    store.subscribe(listener);
    store.set('a', categorySnapshot({ balance: 100, budgeted: 100 }));
    store.set('a', categorySnapshot({ balance: 100, budgeted: 100 }));
    expect(listener).toHaveBeenCalledTimes(1);
    store.set('a', categorySnapshot({ balance: 200, budgeted: 200 }));
    expect(listener).toHaveBeenCalledTimes(2);
    store.remove('a');
    expect(listener).toHaveBeenCalledTimes(3);
  });
});

describe('getSnapshotMap', () => {
  it('returns a new map after a change and the same one otherwise', () => {
    const store = createPlanStore();
    const empty = store.getSnapshotMap();
    store.set('a', categorySnapshot({ balance: 100, budgeted: 100 }));
    const first = store.getSnapshotMap();
    expect(first).not.toBe(empty);
    expect(first.get('a')?.balance).toBe(100);
    store.set('a', categorySnapshot({ balance: 100, budgeted: 100 }));
    expect(store.getSnapshotMap()).toBe(first);
  });
});
