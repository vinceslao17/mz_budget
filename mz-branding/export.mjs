import { writeFileSync } from 'node:fs';
// Rasterises the MZ Budget icon set with sharp (a repo dependency).
// Run from the repo root: node mz-branding/export.mjs
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { COLORS, svg } from './gen.mjs';

const require = createRequire(join(process.cwd(), 'package.json'));
// sharp is a transitive dependency of the workspace; this script is a one-off tool.
// oxlint-disable-next-line actual/no-extraneous-dependencies
const sharp = require('sharp');
const out = join(dirname(fileURLToPath(import.meta.url)), 'export');

const tile = { fg: COLORS.white, bg: COLORS.teal };
const targets = [
  ['favicon-16x16.png', 16, tile],
  ['favicon-32x32.png', 32, tile],
  ['favicon-48x48.png', 48, tile],
  ['apple-touch-icon.png', 180, { ...tile, shape: 'square' }],
  ['android-chrome-192x192.png', 192, tile],
  ['android-chrome-512x512.png', 512, tile],
  // Maskable: full-bleed background, glyphs inside the 80 % safe circle.
  ['maskable-192x192.png', 192, { ...tile, shape: 'square', scale: 0.86 }],
  ['maskable-512x512.png', 512, { ...tile, shape: 'square', scale: 0.86 }],
  ['mstile-150x150.png', 150, { ...tile, shape: 'square', scale: 0.9 }],
];

function render(size, opts) {
  return sharp(Buffer.from(svg(opts)), { density: (72 * size) / 64 })
    .resize(size, size)
    .png()
    .toBuffer();
}

// ICO with embedded PNGs (supported by every current browser).
function ico(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach(({ size, buf }, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(buf.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += buf.length;
  });
  return Buffer.concat([header, ...pngs.map(p => p.buf)]);
}

const icoParts = [];
for (const [name, size, opts] of targets) {
  const buf = await render(size, opts);
  writeFileSync(join(out, name), buf);
  if (name.startsWith('favicon-')) icoParts.push({ size, buf });
}
writeFileSync(join(out, 'favicon.ico'), ico(icoParts));
console.log(`wrote ${targets.length + 1} files to ${out}`);
