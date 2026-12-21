import type { PostProcessorModule } from 'i18next';

export const MZ_APP_NAME = 'MZ Budget';

// "Actual" as the product name, but not "Actual Budget": that spelling is kept
// so credits to the upstream project stay accurate.
const PRODUCT_NAME = /\bActual\b(?! Budget)/g;

export function rebrandText(text: string): string {
  return text.replace(PRODUCT_NAME, MZ_APP_NAME);
}

/**
 * Rewrites the product name in every translated string, so upstream UI copy
 * needs no per-file edits (keeps upstream merges clean).
 */
export const mzBrandPostProcessor: PostProcessorModule = {
  type: 'postProcessor',
  name: 'mzBrand',
  process: (value: string) => rebrandText(value),
};
