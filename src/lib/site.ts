/**
 * Build-time bindings: one media adapter, one loaded collection and one site
 * map for every page.
 *
 * Content source:
 *  - public builds read the studio's published collection when storage is
 *    configured, otherwise content/collection.json;
 *  - draft builds (dev, SHOW_DRAFTS=true) read the studio draft when there is
 *    one, otherwise content/collection.json.
 * `makeSite` builds the same bindings from any collection (studio preview).
 */

import catalogJson from '../../assets/catalog.json';
import routesJson from '../../build/routes.json';
import collectionJson from '../../content/collection.json';
import { createMediaAdapter, type Catalog, type Media, type Mode } from './media.ts';
import { loadCollection, type RawCollection, type IllustrationMap } from './content.ts';
import { buildSiteMap, mediaKeysOf, type RouteSpec } from './routes.ts';
import { STAND_INS, ILLUSTRATION_ALT } from '../data/stand-ins.ts';

/**
 * Draft mode shows draft entries and the kit's illustrative photos, each
 * marked as such. Production builds are public unless SHOW_DRAFTS=true
 * (useful for a protected preview deployment).
 */
export const mode: Mode = import.meta.env.DEV || process.env.SHOW_DRAFTS === 'true' ? 'draft' : 'public';

export const catalog = catalogJson as unknown as Catalog;
export const routes = routesJson as unknown as RouteSpec[];
export const fileCollection = collectionJson as unknown as RawCollection;

export function makeSite(raw: RawCollection, siteMode: Mode) {
  const media = createMediaAdapter({ catalog, approved: raw.media, mode: siteMode, illustrationAlt: ILLUSTRATION_ALT });
  const isIllustration = (k: string) => media.isIllustration(k);
  const illustrations: IllustrationMap = Object.fromEntries(routes.map((r) => [r.route, mediaKeysOf(r, isIllustration)]));
  const collection = loadCollection(raw, { media, illustrations });
  const siteMap = buildSiteMap(routes, collection);

  /** Default photo resolver: approved media for the stand-in's ID, else the illustration. */
  const photoFor = (key: string): Media | null => media.photo(STAND_INS[key], key);

  /**
   * Photo resolver for a detail page: the page's media keys (largest first)
   * map onto the entry's approved hero and supporting images in order.
   */
  const detailPhotoResolver = (spec: RouteSpec, approved: (Media | null)[], ownDrawing: boolean) => {
    const keys = mediaKeysOf(spec, isIllustration);
    const list = approved.filter((m): m is Media => Boolean(m));
    const map = new Map(keys.map((k, i) => [k, list[i] ?? (ownDrawing ? photoFor(k) : null)]));
    return (key: string) => (map.has(key) ? (map.get(key) ?? null) : photoFor(key));
  };

  return { mode: siteMode, media, collection, siteMap, photoFor, detailPhotoResolver };
}

export type SiteContext = ReturnType<typeof makeSite>;

async function buildCollection(): Promise<RawCollection> {
  const hasStore = Boolean(process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL) || import.meta.env.DEV;
  if (!hasStore) return fileCollection;
  try {
    const { getStore } = await import('../server/store.ts');
    const { loadPublished, DRAFT_KEY } = await import('../server/content-store.ts');
    const store = getStore();
    if (mode === 'public') return (await loadPublished(store)) ?? fileCollection;
    const draft = await store.get<{ value: RawCollection }>(DRAFT_KEY);
    return draft?.value ?? fileCollection;
  } catch {
    return fileCollection;
  }
}

export const site = makeSite(await buildCollection(), mode);
export const { media, collection, siteMap, photoFor, detailPhotoResolver } = site;

export function specFor(path: string): RouteSpec {
  const d = siteMap.get(path);
  if (!d) throw new Error(`No destination for ${path}`);
  return d.spec;
}

export const hasOwnDrawing = (path: string) => routes.some((r) => r.route === path);
