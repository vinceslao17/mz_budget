import type { PostProcessorModule } from 'i18next';

import { isUpstreamCompat } from './compat';

export const MZ_APP_NAME = 'MZ Budget';

// "Actual" as the product name, but not "Actual Budget": that spelling is kept
// so credits to the upstream project stay accurate.
const PRODUCT_NAME = /\bActual\b(?! Budget)/g;

/**
 * YNAB-style terminology (UX-SPEC §2). Exact strings only: a word that means
 * different things in different places ("Balance", "Spent") is renamed in the
 * MZ components instead.
 */
export const MZ_TERMS: Readonly<Record<string, string>> = {
  'To Budget': 'Ready to Assign',
  'To Budget:': 'Ready to Assign:',
  Overbudgeted: 'Overassigned',
  'Overbudgeted:': 'Overassigned:',
  Budgeted: 'Assigned',
  Budget: 'Plan',
  Reports: 'Reflect',
  'Hold for next month': 'Assign to next month',
  'Transfer to another category': 'Move money',
};

/** Event that re-renders translated text when the terminology flag changes. */
export const MZ_TERMINOLOGY_EVENT = 'mzTerminologyChanged';

let isTerminologyEnabled = !isUpstreamCompat;

export function setMzTerminology(enabled: boolean) {
  isTerminologyEnabled = enabled;
}

export function rebrandText(text: string): string {
  if (isUpstreamCompat) return text;
  return text.replace(PRODUCT_NAME, MZ_APP_NAME);
}

export function applyMzTerms(text: string): string {
  return isTerminologyEnabled ? (MZ_TERMS[text] ?? text) : text;
}

/**
 * Rewrites the product name (always) and the terminology (when enabled) in
 * every translated string, so upstream UI copy needs no per-file edits.
 */
export const mzBrandPostProcessor: PostProcessorModule = {
  type: 'postProcessor',
  name: 'mzBrand',
  process: (value: string) => rebrandText(applyMzTerms(value)),
};
