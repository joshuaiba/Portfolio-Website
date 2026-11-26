/**
 * Installs the listening room's sleeve, label and wall art.
 *
 *   node scripts/listening-room-kit.ts <kit folder containing assets/>
 *
 * The kit's PNGs are re-encoded as WebP with their alpha kept exact, so the
 * page carries about a fifth of the weight:
 *   assets/sleeves/sleeve-shape.webp    mask: white inside, clear outside
 *   assets/sleeves/sleeve-overlay.webp  highlight, fibre and scuffs, real alpha
 *   assets/props/label-plate.webp       shelf label; the slip is x 3–897, y 79–221 of 900 × 300
 *   assets/props/vinyl-label.webp       neutral centre label, tinted in the page
 *   assets/surfaces/room-wall.webp      side wall, bright on its right edge, repeats top to bottom
 */
import { statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const kit = process.argv[2];
if (!kit) {
  console.error('Usage: node scripts/listening-room-kit.ts <kit folder>');
  process.exit(1);
}
const root = new URL('../assets/', import.meta.url).pathname;

const jobs: [string, string, sharp.WebpOptions][] = [
  ['sleeve-shape.png', 'sleeves/sleeve-shape.webp', { lossless: true }],
  ['sleeve-overlay.png', 'sleeves/sleeve-overlay.webp', { quality: 88, alphaQuality: 100 }],
  ['label-plate.png', 'props/label-plate.webp', { quality: 90, alphaQuality: 100 }],
  ['vinyl-label.png', 'props/vinyl-label.webp', { quality: 88, alphaQuality: 100 }],
  // Dark and nearly flat: a high quality keeps its fine grain from banding.
  ['room-wall.webp', 'surfaces/room-wall.webp', { quality: 96 }],
];

for (const [from, to, options] of jobs) {
  const source = join(kit, 'assets', from);
  const target = join(root, to);
  const { width, height } = await sharp(source).webp(options).toFile(target);
  console.log(`${to}  ${width} × ${height}  ${Math.round(statSync(source).size / 1024)} KB → ${Math.round(statSync(target).size / 1024)} KB`);
}
