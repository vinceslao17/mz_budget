import {
  mzDarkColors,
  mzDarkThemeCss,
  mzLightColors,
  mzLightThemeCss,
  mzPalette,
} from './mz';
import { contrastMinimums, contrastPairs } from './source/contrastPairs';
import { composite, contrastRatio, resolveToken } from './source/resolve';
import type { ThemeName, TokenDefinition } from './source/types';

type Colors = Record<string, TokenDefinition>;

const themes: Array<{ label: string; base: ThemeName; colors: Colors }> = [
  { label: 'mz', base: 'light', colors: mzLightColors },
  { label: 'mz-dark', base: 'dark', colors: mzDarkColors },
];

function measure(
  base: ThemeName,
  colors: Colors,
  pair: (typeof contrastPairs)[number],
) {
  let background = resolveToken(pair.background, base, colors, mzPalette);
  if (pair.over != null) {
    background = composite(
      background,
      resolveToken(pair.over, base, colors, mzPalette),
    );
  }
  return contrastRatio(
    resolveToken(pair.text, base, colors, mzPalette),
    background,
  );
}

describe('MZ themes', () => {
  it('inline every palette colour (no shared --palette-* references)', () => {
    expect(mzLightThemeCss).not.toContain('var(--palette-');
    expect(mzDarkThemeCss).not.toContain('var(--palette-');
  });

  it('use the MZ accent', () => {
    expect(mzLightThemeCss).toContain('--color-accent: #0e7c66;');
    expect(mzDarkThemeCss).toContain('--color-accent: #5fd3b3;');
  });

  const failures: string[] = [];
  for (const { label, base, colors } of themes) {
    for (const pair of contrastPairs) {
      const ratio = measure(base, colors, pair);
      if (ratio < contrastMinimums[pair.level]) {
        failures.push(
          `${label}: ${pair.text} on ${pair.background} (${ratio.toFixed(2)})`,
        );
      }
    }
  }

  it('meet the contrast minimums', () => {
    expect(failures).toEqual([]);
  });
});
