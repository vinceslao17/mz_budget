import type { CSSProperties } from 'react';

/** Shared column widths for the MZ Plan header, groups and rows. */
export const PLAN_COLUMNS = {
  category: { flex: 1, minWidth: 180, paddingRight: 8 },
  amount: { width: 140, paddingRight: 12, alignItems: 'stretch' },
} satisfies Record<string, CSSProperties>;
