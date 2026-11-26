/**
 * Listening-room shelf model, shared by the server render and the cabinet
 * script. Mirrors the page shape returned by spotify/provider.mjs so the
 * Spotify connection (prompt 05) drops in without changing the cabinet.
 */

export type Kind = 'tracks' | 'artists';
export type Range = 'short_term' | 'medium_term' | 'long_term';
export type Source = 'example' | 'spotify';

export interface ShelfItem {
  id: string;
  type: Kind;
  name: string;
  /** Track artists joined with ", "; empty for artist records. */
  artist: string;
  /** 1-based position in Spotify's order for this range. */
  rank: number;
  /** Official provider artwork (album or artist image), shown whole. */
  imageURL: string | null;
  /** Direct open.spotify.com link for the item. */
  url: string | null;
}

export interface ShelfPage {
  source: Source;
  kind: Kind;
  range: Range;
  items: ShelfItem[];
  /** Offset of the next page, or null on the last page. */
  next: number | null;
  fetchedAt?: string;
}

export const KINDS: Kind[] = ['tracks', 'artists'];
export const RANGES: Range[] = ['short_term', 'medium_term', 'long_term'];
export const DEFAULT_RANGE: Range = 'medium_term';
/** The listening room always shows the last four weeks. */
export const SHELF_RANGE: Range = 'short_term';
export const RANGE_LABELS: Record<Range, string> = {
  short_term: '4 weeks',
  medium_term: '6 months',
  long_term: '1 year',
};
export const SHELF_TITLES: Record<Kind, string> = { tracks: 'Top tracks', artists: 'Top artists' };

/** The kit's original printed jackets, used when an item has no official art. */
export const JACKETS = ['moon', 'botanical', 'window', 'dunes', 'pier', 'cloud', 'mountains', 'wave'] as const;
export type Jacket = (typeof JACKETS)[number];

export function hashId(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Same item → same jacket, on every page and every visit. */
export function jacketFor(id: string): Jacket {
  return JACKETS[hashId(id) % JACKETS.length];
}

export const jacketUrl = (jacket: Jacket) => `/assets/sleeves/jacket-${jacket}.webp`;

/** The small angles a resting sleeve can lean at, in degrees. */
export const LEANS = [-1.1, -0.65, -0.35, 0, 0.4, 0.7, 1] as const;

export interface SleevePose {
  /** Stacking order: the first record in a row lies on top of the next. */
  z: number;
  lean: number;
  /** The lower corner the sleeve rests on: a clockwise lean turns on its right corner. */
  pivot: '0%' | '100%';
}

/**
 * How a record stands on its shelf: the same item leans the same way on every
 * render and visit. The first record in a row stands straight.
 */
export function sleevePose(id: string, index: number): SleevePose {
  // Scrambled so ids that differ by one (the examples) do not lean in sequence.
  const mixed = Math.imul(hashId(id) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  const lean = index === 0 ? 0 : LEANS[(mixed >>> 13) % LEANS.length];
  return { z: Math.max(1, 200 - index), lean, pivot: lean >= 0 ? '100%' : '0%' };
}

/** The pose as inline custom properties for the record's list item. */
export function sleeveStyle(id: string, index: number): string {
  const { z, lean, pivot } = sleevePose(id, index);
  return `--z:${z};--lean:${lean}deg;--pivot:${pivot}`;
}

export function isRange(value: unknown): value is Range {
  return typeof value === 'string' && (RANGES as string[]).includes(value);
}

/**
 * Append a page to a shelf, preserving provider order and dropping repeats
 * (Spotify pages can overlap when the ranking shifts between requests).
 */
export function appendPage(existing: ShelfItem[], page: Pick<ShelfPage, 'items'>): ShelfItem[] {
  const seen = new Set(existing.map((i) => i.id));
  const fresh = page.items.filter((i) => !seen.has(i.id) && seen.add(i.id));
  return [...existing, ...fresh];
}

// ---------------------------------------------------------------------------
// Example collection: layout proof only, clearly labeled, never Spotify data.

const EXAMPLE_TRACKS = [
  'Moon over water', 'Pressed flowers', 'Window light', 'Plum dunes', 'The old pier', 'Blue hour',
  'Fog line', 'Whitewater', 'Last light', 'Paper moon', 'Silver coast', 'Pine shade',
  'Low tide', 'Salt air', 'Night ferry', 'Slow return', 'Porch lamp', 'Ember',
  'Glasshouse', 'Driftwood', 'North shore', 'Quiet hours', 'Longboard', 'Tidepool',
];

export const EXAMPLE_TOTAL = EXAMPLE_TRACKS.length;
export const EXAMPLE_PAGE = 10;

const SHIFT: Record<Range, number> = { short_term: 5, medium_term: 0, long_term: 11 };

export function examplePage(kind: Kind, range: Range, offset = 0, pageSize = EXAMPLE_PAGE): ShelfPage {
  const total = EXAMPLE_TOTAL;
  const items: ShelfItem[] = [];
  for (let i = offset; i < Math.min(offset + pageSize, total); i++) {
    const n = (i + SHIFT[range] + (kind === 'artists' ? 7 : 0)) % total;
    items.push({
      id: `example-${kind}-${n}`,
      type: kind,
      name: kind === 'tracks' ? EXAMPLE_TRACKS[n] : `Studio artist ${String(n + 1).padStart(2, '0')}`,
      artist: kind === 'tracks' ? `Example artist ${String(((n * 7) % 12) + 1).padStart(2, '0')}` : '',
      rank: i + 1,
      imageURL: null,
      url: null,
    });
  }
  return { source: 'example', kind, range, items, next: offset + pageSize < total ? offset + pageSize : null };
}

/** Accessible description of a record, e.g. "Track 3, Plum dunes by Example artist 05". */
/** The name of an artwork-only record button: the shelf shows no captions. */
export function selectLabel(item: ShelfItem): string {
  return item.type === 'tracks' && item.artist ? `Select ${item.name} by ${item.artist}` : `Select ${item.name}`;
}

export function describe(item: ShelfItem): string {
  const what = item.type === 'tracks' ? 'Track' : 'Artist';
  return `${what} ${item.rank}, ${item.name}${item.artist ? ` by ${item.artist}` : ''}`;
}
