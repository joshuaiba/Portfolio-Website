/**
 * Draws the worn edge of a cardboard record sleeve, laid over every cover in
 * the listening room (assets/sleeves/sleeve-wear.webp, 768 × 768, alpha;
 * drawn at 1024 and reduced).
 *
 *   node scripts/sleeve-wear.ts
 *
 * Deterministic (seeded noise), so re-running gives the same file. Layers,
 * back to front:
 *   - a soft brown shading that deepens toward the edges, as old card does;
 *   - scuffed, paler patches near the edges where the print has rubbed;
 *   - a frayed cream rim where the card shows through, wider at the corners;
 *   - a fine fibre grain across the whole face, faint enough that a white
 *     cover still reads white.
 * The face's mask (sleeve-shape.webp) trims everything outside the sleeve.
 */
import sharp from 'sharp';

const SIZE = 1024;
const out = new URL('../assets/sleeves/sleeve-wear.webp', import.meta.url).pathname;

// ---- seeded value noise --------------------------------------------------
function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

function noise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const tx = smooth(x - xi);
  const ty = smooth(y - yi);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(x, y, seed + o * 101);
    norm += amp;
    x *= 2.03;
    y *= 2.03;
    amp *= 0.5;
  }
  return sum / norm;
}

// ---- compositing helpers ----------------------------------------------------
const data = new Uint8ClampedArray(SIZE * SIZE * 4);

/** Source-over of a straight-alpha colour onto pixel i. */
function over(i: number, r: number, g: number, b: number, a: number) {
  if (a <= 0) return;
  const da = data[i + 3] / 255;
  const sa = Math.min(1, a);
  const oa = sa + da * (1 - sa);
  if (oa <= 0) return;
  data[i] = (r * sa + data[i] * da * (1 - sa)) / oa;
  data[i + 1] = (g * sa + data[i + 1] * da * (1 - sa)) / oa;
  data[i + 2] = (b * sa + data[i + 2] * da * (1 - sa)) / oa;
  data[i + 3] = oa * 255;
}

const CARD: [number, number, number] = [236, 224, 198];
const SHADE: [number, number, number] = [46, 28, 14];

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    // Distance to the edge, rounded at the corners (a smooth minimum), so the
    // shading has no diagonal seam where two edges meet.
    const ex = Math.min(x, SIZE - 1 - x);
    const ey = Math.min(y, SIZE - 1 - y);
    const k = 18;
    const edge = Math.max(0, -k * Math.log(Math.exp(-ex / k) + Math.exp(-ey / k)));
    // Distance into a corner: small where both edges are near.
    const corner = Math.max(0, 1 - Math.hypot(ex, ey) / 120);

    // 1. Age shading toward the edges.
    const shadeBand = 90;
    if (edge < shadeBand) {
      const t = 1 - edge / shadeBand;
      over(i, ...SHADE, 0.3 * t * t * (0.7 + 0.6 * fbm(x / 60, y / 60, 7)));
    }

    // 2. Rubbed patches near the edges.
    if (edge < 70) {
      const rub = fbm(x / 34, y / 34, 19);
      if (rub > 0.6) over(i, ...CARD, (rub - 0.6) * 0.55 * (1 - edge / 70));
    }

    // 3. The frayed rim: card showing through, uneven along the edge and
    //    wider at the corners.
    const fray = fbm(x / 18, y / 18, 3);
    const width = 4 + 9 * fray + 22 * corner * corner;
    if (edge < width) {
      const t = 1 - edge / width;
      const fibre = 0.55 + 0.45 * noise(x / 2.2, y / 2.2, 41);
      over(i, ...CARD, 0.86 * Math.pow(t, 0.55) * fibre);
    }

    // 4. Fibre grain, strongest near the edges and faint in the middle.
    const g = noise(x / 3, y / 3, 59) - 0.5;
    if (Math.abs(g) > 0.22) {
      const tone = g > 0 ? CARD : SHADE;
      const reach = 0.35 + 0.65 * Math.max(0, 1 - edge / 160);
      over(i, ...tone, (Math.abs(g) - 0.22) * 0.18 * reach);
    }
  }
}

await sharp(Buffer.from(data.buffer), { raw: { width: SIZE, height: SIZE, channels: 4 } })
  .resize(768, 768)
  .webp({ quality: 76, alphaQuality: 85, effort: 6 })
  .toFile(out);
console.log(`Wrote ${out}`);
