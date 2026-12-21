// MZ Budget logo — concept C "Blocks", letters scaled 110% around the centre.
// Run: node mz-branding/gen.mjs  (writes the SVG masters next to this file)
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export const COLORS = {
  teal: '#0E7C66',
  ink: '#12302A',
  mint: '#5FD3B3',
  night: '#0F1E1B',
  amber: '#F2B84B',
  white: '#FFFFFF',
};

// Glyphs drawn on a 64×64 grid, centred on (32, 32).
const M = 'M9 46V18h6l6 10 6-10h6v28h-5V29l-7 11-7-11v17z';
const Z_BARS = 'M36 18h19v5H36zM36 41h19v5H36z';
const Z_DIAGONAL = 'M49 23h6L42 41h-6z';

export function glyphs(fg, accent, scale) {
  const t = 32 * (1 - scale);
  return (
    `<g transform="matrix(${scale} 0 0 ${scale} ${t.toFixed(2)} ${t.toFixed(2)})">` +
    `<path fill="${fg}" d="${M}"/><path fill="${fg}" d="${Z_BARS}"/>` +
    `<path fill="${accent}" d="${Z_DIAGONAL}"/></g>`
  );
}

/**
 * @param {{ fg: string, accent?: string, bg?: string | null, shape?: string, scale?: number }} options
 */
// bg: tile colour; shape: 'rounded' (favicons, in-app), 'square' (OS masks it), null (bare mark)
export function svg({
  fg,
  accent = COLORS.amber,
  bg = null,
  shape = 'rounded',
  scale = 1.1,
}) {
  const rect = !bg
    ? ''
    : `<rect width="64" height="64"${shape === 'rounded' ? ' rx="14"' : ''} fill="${bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${rect}${glyphs(fg, accent, scale)}</svg>\n`;
}

export const MASTERS = {
  'logo.svg': { fg: COLORS.teal },
  'logo-dark.svg': { fg: COLORS.mint },
  'icon.svg': { fg: COLORS.white, bg: COLORS.teal },
  'icon-dark.svg': { fg: COLORS.mint, bg: COLORS.night },
};

if (import.meta.url === `file://${String(process.argv[1])}`) {
  for (const [name, opts] of Object.entries(MASTERS)) {
    writeFileSync(join(here, name), svg(opts));
  }
}
