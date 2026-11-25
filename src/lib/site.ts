/**
 * Build-time bindings: reads the kit's JSON and exposes one media adapter,
 * one loaded collection and one site map for every page.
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
const raw = collectionJson as unknown as RawCollection;

export const media = createMediaAdapter({
  catalog,
  approved: raw.media,
  mode,
  illustrationAlt: ILLUSTRATION_ALT,
});

const isIllustration = (k: string) => media.isIllustration(k);

const illustrations: IllustrationMap = Object.fromEntries(
  routes.map((r) => [r.route, mediaKeysOf(r, isIllustration)]),
);

export const collection = loadCollection(raw, { media, illustrations });
export const siteMap = buildSiteMap(routes, collection);

export function specFor(path: string): RouteSpec {
  const d = siteMap.get(path);
  if (!d) throw new Error(`No destination for ${path}`);
  return d.spec;
}

/** Default photo resolver: approved media for the stand-in's ID, else the illustration. */
export function photoFor(key: string): Media | null {
  return media.photo(STAND_INS[key], key);
}

/**
 * Photo resolver for a detail page: the page's media keys (largest first)
 * map onto the entry's approved hero and supporting images in order.
 */
export function detailPhotoResolver(spec: RouteSpec, approved: (Media | null)[], ownDrawing: boolean) {
  const keys = mediaKeysOf(spec, isIllustration);
  const list = approved.filter((m): m is Media => Boolean(m));
  const map = new Map(keys.map((k, i) => [k, list[i] ?? (ownDrawing ? photoFor(k) : null)]));
  return (key: string) => (map.has(key) ? (map.get(key) ?? null) : photoFor(key));
}

export const hasOwnDrawing = (path: string) => routes.some((r) => r.route === path);
