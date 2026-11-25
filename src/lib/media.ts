/**
 * Media adapter.
 *
 * Every image on the site goes through here so that one media ID resolves to
 * the same file, size, alt text and crop everywhere it appears. Two sources:
 *
 *  - Approved media: Joshua's own photos and product captures, listed in
 *    content/collection.json → media[]. Shown publicly only when
 *    publicApproved is true.
 *  - Catalog assets: the kit's props, sleeves, surfaces and illustrative
 *    development photos (assets/catalog.json). Illustrative photos carry a
 *    `usage` note and are only shown in draft mode.
 */

export type Rect = [x: number, y: number, width: number, height: number];

export interface CatalogEntry {
  file: string;
  size: [number, number];
  alpha: boolean;
  aperturesPx?: Rect[];
  usage?: string;
}

export type Catalog = Record<string, CatalogEntry>;

export interface ApprovedMediaRecord {
  id: string;
  file: string;
  width: number;
  height: number;
  alt: string;
  caption?: string | null;
  credit?: string | null;
  publicApproved: boolean;
  focalX?: number;
  focalY?: number;
  /** 'video' for clips; images omit it. */
  type?: 'image' | 'video';
  /** Clips: poster image file, WebVTT captions file and plain-text transcript. */
  poster?: string | null;
  captions?: string | null;
  transcript?: string | null;
  /** Studio bookkeeping (ignored by pages, never published). */
  collection?: string;
  entrySlug?: string;
  role?: string;
  originalKey?: string;
}

export interface Clip {
  id: string;
  src: string;
  width: number;
  height: number;
  title: string;
  poster: string | null;
  captions: string | null;
  transcript: string | null;
}

export type Mode = 'draft' | 'public';

export interface Media {
  /** Media ID (approved) or catalog key (prop / illustration). */
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string | null;
  credit: string | null;
  /** Development artwork standing in for a personal photo or product capture. */
  illustrative: boolean;
  /** Crop focus for object-position, 0–1 on each axis. */
  focal: [number, number];
  /** Transparent openings, as percentages of the asset's own width/height. */
  apertures: Rect[];
}

export interface MediaAdapter {
  readonly mode: Mode;
  /** A prop, sleeve or surface. Throws on an unknown key so typos fail the build. */
  prop(key: string): Media;
  /**
   * A photograph. Prefers the approved media record `id`; falls back to the
   * illustrative catalog key in draft mode only. Returns null when nothing
   * may be shown.
   */
  photo(id: string | null | undefined, standIn?: string | null): Media | null;
  isIllustration(key: string): boolean;
  has(key: string): boolean;
  /** A video clip, or null — a missing clip removes the play affordance. */
  clip(id: string | null | undefined): Clip | null;
}

export function assetUrl(file: string): string {
  if (/^https:\/\//.test(file)) return file; // uploaded media (Vercel Blob)
  return '/' + file.replace(/^\/+/, '');
}

export function aperturePercents(entry: CatalogEntry): Rect[] {
  const [w, h] = entry.size;
  return (entry.aperturesPx ?? []).map(
    ([x, y, aw, ah]) => [(x / w) * 100, (y / h) * 100, (aw / w) * 100, (ah / h) * 100] as Rect,
  );
}

export function isIllustrationEntry(entry: CatalogEntry): boolean {
  return Boolean(entry.usage) || entry.file.startsWith('assets/media/');
}

export function createMediaAdapter(options: {
  catalog: Catalog;
  approved: ApprovedMediaRecord[];
  mode: Mode;
  /** Optional alt text for illustrative stand-ins, keyed by catalog key. */
  illustrationAlt?: Record<string, string>;
}): MediaAdapter {
  const { catalog, mode } = options;
  const approved = new Map(options.approved.map((m) => [m.id, m]));

  function fromCatalog(key: string): Media {
    const entry = catalog[key];
    if (!entry) throw new Error(`Unknown catalog key "${key}". Check assets/catalog.json.`);
    const illustrative = isIllustrationEntry(entry);
    return {
      id: key,
      src: assetUrl(entry.file),
      width: entry.size[0],
      height: entry.size[1],
      alt: illustrative ? (options.illustrationAlt?.[key] ?? `Illustrative ${key.replace(/-/g, ' ')}`) : '',
      caption: null,
      credit: null,
      illustrative,
      focal: [0.5, 0.5],
      apertures: aperturePercents(entry),
    };
  }

  return {
    mode,
    prop: fromCatalog,
    has: (key) => key in catalog,
    isIllustration: (key) => (catalog[key] ? isIllustrationEntry(catalog[key]) : false),
    clip(id) {
      const r = id ? approved.get(id) : undefined;
      if (!r || r.type !== 'video' || !(mode === 'draft' || r.publicApproved)) return null;
      return {
        id: r.id,
        src: assetUrl(r.file),
        width: r.width,
        height: r.height,
        title: r.caption ?? r.alt,
        poster: r.poster ? assetUrl(r.poster) : null,
        captions: r.captions ? assetUrl(r.captions) : null,
        transcript: r.transcript ?? null,
      };
    },
    photo(id, standIn) {
      const record = id ? approved.get(id) : undefined;
      if (record && record.type !== 'video' && (mode === 'draft' || record.publicApproved)) {
        return {
          id: record.id,
          src: assetUrl(record.file),
          width: record.width,
          height: record.height,
          alt: record.alt,
          caption: record.caption ?? null,
          credit: record.credit ?? null,
          illustrative: false,
          focal: [record.focalX ?? 0.5, record.focalY ?? 0.5],
          apertures: [],
        };
      }
      if (standIn && mode === 'draft' && catalog[standIn]) return fromCatalog(standIn);
      return null;
    },
  };
}
