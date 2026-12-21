import { createContext, useContext, useSyncExternalStore } from 'react';

import type { CategorySnapshot, FocusedView } from './plan';
import { matchesFocusedView } from './plan';

export type PlanCounts = Record<Exclude<FocusedView, 'all'>, number> & {
  /** Total still needed to fund every active target this month. */
  totalNeeded: number;
};

const EMPTY_COUNTS: PlanCounts = {
  underfunded: 0,
  overfunded: 0,
  available: 0,
  snoozed: 0,
  overspent: 0,
  totalNeeded: 0,
};

/**
 * Collects each visible category's snapshot so page-level UI (focused-view
 * chips, the Inspector) can show totals without re-reading the spreadsheet.
 */
export function createPlanStore() {
  const snapshots = new Map<string, CategorySnapshot>();
  const keys = new Map<string, string>();
  const listeners = new Set<() => void>();
  let counts = EMPTY_COUNTS;
  let version = 0;
  // Replaced (never mutated) on every change, so React and the React
  // Compiler see a new value when a snapshot changes.
  let snapshotMap: ReadonlyMap<string, CategorySnapshot> = new Map();

  function notify() {
    version += 1;
    snapshotMap = new Map(snapshots);
    listeners.forEach(listener => listener());
  }

  function recount() {
    const next = { ...EMPTY_COUNTS };
    for (const snapshot of snapshots.values()) {
      for (const view of [
        'underfunded',
        'overfunded',
        'available',
        'snoozed',
        'overspent',
      ] as const) {
        if (matchesFocusedView(snapshot, view)) next[view] += 1;
      }
      next.totalNeeded += snapshot.needed;
    }
    const isChanged = (Object.keys(next) as Array<keyof PlanCounts>).some(
      key => next[key] !== counts[key],
    );
    if (isChanged) {
      counts = next;
    }
  }

  return {
    set(id: string, snapshot: CategorySnapshot) {
      snapshots.set(id, snapshot);
      // Notify only when something a view, count or total depends on changes.
      const key = [
        snapshot.state,
        snapshot.isOverfunded,
        snapshot.isSnoozed,
        snapshot.balance,
        snapshot.budgeted,
        snapshot.activity,
        snapshot.needed,
        snapshot.progress,
        snapshot.overfundedBy,
      ].join('|');
      if (keys.get(id) !== key) {
        keys.set(id, key);
        recount();
        notify();
      }
    },
    remove(id: string) {
      if (snapshots.delete(id)) {
        keys.delete(id);
        recount();
        notify();
      }
    },
    get: (id: string) => snapshots.get(id),
    entries: () => [...snapshots.entries()],
    getSnapshotMap: () => snapshotMap,
    getCounts: () => counts,
    /** Changes whenever any category's view-relevant state changes. */
    getVersion: () => version,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type PlanStore = ReturnType<typeof createPlanStore>;

export const PlanStoreContext = createContext<PlanStore | null>(null);

export function usePlanStore() {
  const store = useContext(PlanStoreContext);
  if (!store) throw new Error('usePlanStore must be used inside MzPlan');
  return store;
}

/** Re-renders the caller whenever any category's values or state change. */
export function usePlanVersion() {
  const store = usePlanStore();
  return useSyncExternalStore(store.subscribe, store.getVersion);
}

/**
 * All category snapshots as an immutable map; read snapshots through this
 * in render (not `store.get`) so memoised components update.
 */
export function usePlanSnapshots() {
  const store = usePlanStore();
  return useSyncExternalStore(store.subscribe, store.getSnapshotMap);
}

export function usePlanCounts() {
  const store = usePlanStore();
  return useSyncExternalStore(store.subscribe, store.getCounts);
}
