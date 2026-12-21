/**
 * MZ Budget themes (light and dark).
 *
 * Built on top of upstream's token definitions (`source/colors.ts`) instead of
 * a new column there, so upstream token changes merge cleanly:
 *
 * 1. Every token is resolved against the MZ palette: the navy and gray
 *    neutrals become teal-tinted neutrals and the purple accent ramp becomes
 *    teal. Upstream names are kept, so each token shifts automatically.
 * 2. A short list of overrides sets the surfaces that define the MZ look.
 * 3. Palette references are inlined as hex values, because `--palette-*`
 *    variables are global and shared with the upstream themes.
 */
import { colors } from './source/colors';
import { generateThemeCss } from './source/generate';
import { palette } from './source/palette';
import type { ThemeName, TokenDefinition, TokenValue } from './source/types';

export const mzPalette: Record<string, string> = {
  ...palette,

  // Teal-tinted neutrals (replace upstream navy).
  navy50: '#f6f9f8',
  navy100: '#eef3f1',
  navy150: '#dce6e2',
  navy200: '#c2d2cc',
  navy300: '#a3b8b1',
  navy400: '#839a93',
  navy500: '#5e7770',
  navy600: '#4a635d',
  navy700: '#2c4640',
  navy800: '#1c3530',
  navy900: '#12302a',

  // Teal-tinted greys (replace upstream gray; used mostly by dark surfaces).
  gray50: '#f5f8f7',
  gray80: '#eff3f2',
  gray100: '#e6ecea',
  gray150: '#d2dbd8',
  gray200: '#bac6c2',
  gray300: '#95a39f',
  gray400: '#71807c',
  gray500: '#4c5b57',
  gray600: '#36433f',
  gray700: '#232e2b',
  gray800: '#15201d',
  gray900: '#0b1412',

  // Teal accent ramp (replaces upstream purple).
  purple50: '#f2fbf8',
  purple100: '#e2f5ef',
  purple125: '#cdeee3',
  purple150: '#b5e6d6',
  purple200: '#8ad8bf',
  purple300: '#5fc6a6',
  purple400: '#2fa785',
  purple500: '#0e7c66',
  purple600: '#0b6a57',
  purple700: '#095846',
  purple800: '#074636',
  purple900: '#053428',

  // MZ brand colours.
  mzTeal: '#0e7c66',
  mzMint: '#5fd3b3',
  mzAmber: '#f2b84b',
  mzPage: '#f4f7f5',
  mzNight: '#0f1e1b',
  mzNightSurface: '#162a26',
  mzNightSidebar: '#0b1714',
};

// Upstream palette names plus the MZ colours added above.
type MzTokenValue = TokenValue | keyof typeof mzPalette;
type Overrides = Record<string, MzTokenValue>;

const lightOverrides: Overrides = {
  accent: 'mzTeal',
  pageBackground: 'mzPage',
  pageBackgroundTopLeft: 'mzPage',
  pageBackgroundBottomRight: 'purple125',
  pageBackgroundLineTop: 'white',
  pageBackgroundLineMid: 'mzPage',
  pageBackgroundLineBottom: 'purple150',
  mobilePageBackground: 'mzPage',
  // Readability: upstream's light theme misses AA on these pairs.
  pageTextSubdued: 'navy500',
  tableTextLight: 'navy500',
  mobileNavItem: 'navy500',
  formInputTextPlaceholder: 'navy500',
  sidebarItemTextSelected: 'white',
  noticeText: 'green800',
  noticeTextLight: 'green700',
  warningText: 'orange800',
  errorText: 'red700',
};

const darkOverrides: Overrides = {
  accent: 'mzMint',
  pageBackground: 'mzNight',
  pageBackgroundTopLeft: 'mzNight',
  pageBackgroundBottomRight: 'gray800',
  pageBackgroundLineTop: 'purple400',
  pageBackgroundLineMid: 'mzNight',
  pageBackgroundLineBottom: 'navy700',
  sidebarBackground: 'mzNightSidebar',
  tableBackground: 'mzNightSurface',
  tableHeaderBackground: 'mzNightSurface',
  cardBackground: 'mzNightSurface',
  menuBackground: 'mzNightSurface',
  modalBackground: 'mzNightSurface',
  mobilePageBackground: 'mzNight',
  noticeText: 'green200',
};

function withOverrides(overrides: Overrides) {
  const result: Record<string, TokenDefinition> = { ...colors };
  for (const [name, value] of Object.entries(overrides)) {
    if (!(name in colors)) {
      throw new Error(`MZ theme: unknown token "${name}"`);
    }
    result[name] = {
      ...(colors as Record<string, TokenDefinition>)[name],
      all: value as TokenValue,
    } as TokenDefinition;
  }
  return result;
}

function inlinePalette(css: string) {
  return css.replace(/var\(--palette-([A-Za-z0-9]+)\)/g, (match, name) => {
    const value = mzPalette[name as string];
    return value ?? match;
  });
}

export const mzLightColors = withOverrides(lightOverrides);
export const mzDarkColors = withOverrides(darkOverrides);

function buildTheme(base: ThemeName, themeColors: typeof mzLightColors) {
  return inlinePalette(generateThemeCss(base, themeColors, mzPalette));
}

export const mzLightThemeCss = buildTheme('light', mzLightColors);
export const mzDarkThemeCss = buildTheme('dark', mzDarkColors);
