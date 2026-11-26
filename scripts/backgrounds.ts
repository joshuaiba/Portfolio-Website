/**
 * Installs the full-size backgrounds and cuts the listening room's phone bays.
 *
 *   node scripts/backgrounds.ts <folder with board.webp, after-hours.webp,
 *                                listening-room.webp and masters/*.png>
 *
 * Writes into assets/surfaces/:
 *   backdrop-board.webp, backdrop-after-hours.webp, listening-room.webp
 *     the 2560 × 1600 web exports, copied as they are;
 *   listening-room-top.webp, listening-room-tracks.webp, listening-room-artists.webp
 *     three horizontal bays cut from the 1586 × 992 master at source rows
 *     0–490, 490–740 and 740–992, so each phone section shows its own ledge.
 * Prints each image's average colour, used for the solid tones in the CSS.
 */
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const src = process.argv[2];
if (!src) {
  console.error('Usage: node scripts/backgrounds.ts <folder>');
  process.exit(1);
}
const out = new URL('../assets/surfaces/', import.meta.url).pathname;

const copies: Record<string, string> = {
  'board.webp': 'backdrop-board.webp',
  'after-hours.webp': 'backdrop-after-hours.webp',
  'listening-room.webp': 'listening-room.webp',
};
for (const [from, to] of Object.entries(copies)) copyFileSync(join(src, from), join(out, to));

const hex = (channels: { mean: number }[]) => '#' + channels.slice(0, 3).map((c) => Math.round(c.mean).toString(16).padStart(2, '0')).join('');

const master = join(src, 'masters', 'listening-room.png');
const { width = 0, height = 0 } = await sharp(master).metadata();
if (width !== 1586 || height !== 992) throw new Error(`Expected a 1586 × 992 master, got ${width} × ${height}.`);

// Bays: [name, first row, last row (exclusive)] in master pixels.
const bays: [string, number, number][] = [
  ['top', 0, 490],
  ['tracks', 490, 740],
  ['artists', 740, 992],
];
for (const [name, top, bottom] of bays) {
  // Upscaled to 2× a phone's tallest section, so the crop stays sharp.
  await sharp(master)
    .extract({ left: 0, top, width, height: bottom - top })
    .resize({ height: Math.round((bottom - top) * 1.6) })
    .webp({ quality: 82 })
    .toFile(join(out, `listening-room-${name}.webp`));
}

for (const name of ['board', 'after-hours', 'listening-room']) {
  console.log(name, hex((await sharp(join(src, 'masters', `${name}.png`)).stats()).channels));
}
const edge = await sharp(master).extract({ left: 0, top: 0, width: Math.round(width * 0.02), height }).stats();
console.log('listening-room upright', hex(edge.channels));
