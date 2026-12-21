import { useSyncedPref } from '#hooks/useSyncedPref';
import { useSyncedPrefs } from '#hooks/useSyncedPrefs';

import type { MzTarget } from './targets';
import { parseTarget, serializeTarget } from './targets';

const TARGET_PREFIX = 'mz.target.';

export function targetPrefKey(categoryId: string) {
  return `${TARGET_PREFIX}${categoryId}` as const;
}

export function snoozePrefKey(categoryId: string, month: string) {
  return `mz.snooze.${categoryId}.${month}` as const;
}

/** A category's MZ target and a setter (null removes it). */
export function useMzTarget(categoryId: string) {
  const [raw, setRaw] = useSyncedPref(targetPrefKey(categoryId));
  const target = parseTarget(raw);
  function setTarget(next: MzTarget | null) {
    setRaw(next ? serializeTarget(next) : '');
  }
  return [target, setTarget] as const;
}

/** Whether the category's target is snoozed in `month` (YNAB: per month). */
export function useMzSnooze(categoryId: string, month: string) {
  const [raw, setRaw] = useSyncedPref(snoozePrefKey(categoryId, month));
  const isSnoozed = raw === 'true';
  function setSnoozed(next: boolean) {
    setRaw(next ? 'true' : '');
  }
  return [isSnoozed, setSnoozed] as const;
}

/** Every category's target, keyed by category id. */
export function useAllMzTargets(): Map<string, MzTarget> {
  const [prefs] = useSyncedPrefs();
  const targets = new Map<string, MzTarget>();
  for (const [key, raw] of Object.entries(prefs)) {
    if (!key.startsWith(TARGET_PREFIX)) continue;
    const target = parseTarget(raw);
    if (target) targets.set(key.slice(TARGET_PREFIX.length), target);
  }
  return targets;
}
