/**
 * The colour of a record's centre label, taken from its cover.
 *
 * `dominantTint` is pure (RGBA bytes in, hex colour out) so it can be tested;
 * `sampleTint` does the browser work: it reads a small copy of the artwork
 * through a separate, CORS-enabled request, so the visible image is never
 * turned into a failing one. Any failure yields null and the label stays
 * parchment.
 */

export const PARCHMENT = '#cdbf9f';
/** Paper is matte: every tint is pulled toward this warm grey. */
const WARM_GREY: [number, number, number] = [176, 166, 148];
const BINS = 12;

const hex = (rgb: number[]) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

/** Dominant hue of the opaque midtones, softened; null when the cover has no real colour. */
export function dominantTint(data: ArrayLike<number>): string | null {
  const weight = new Array<number>(BINS).fill(0);
  const sum = Array.from({ length: BINS }, () => [0, 0, 0]);
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const light = (max + min) / 2;
    const chroma = max - min;
    if (light < 0.18 || light > 0.85 || chroma < 0.12) continue;
    let hue = max === r ? ((g - b) / chroma) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
    if (hue < 0) hue += 6;
    const bin = Math.min(BINS - 1, Math.floor((hue / 6) * BINS));
    weight[bin] += chroma;
    sum[bin][0] += data[i] * chroma;
    sum[bin][1] += data[i + 1] * chroma;
    sum[bin][2] += data[i + 2] * chroma;
  }
  const best = weight.indexOf(Math.max(...weight));
  if (weight[best] <= 0) return null;
  const colour = sum[best].map((v) => v / weight[best]);
  return hex(colour.map((v, i) => v * 0.55 + WARM_GREY[i] * 0.45));
}

const cache = new Map<string, string | null>();

/** Samples an artwork URL once; later calls for the same URL are instant. */
export async function sampleTint(url: string): Promise<string | null> {
  if (cache.has(url)) return cache.get(url) ?? null;
  let tint: string | null = null;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 24;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(img, 0, 0, 24, 24);
      tint = dominantTint(ctx.getImageData(0, 0, 24, 24).data);
    }
  } catch {
    // No CORS permission, a decode failure or a tainted canvas: stay neutral.
    tint = null;
  }
  cache.set(url, tint);
  return tint;
}
