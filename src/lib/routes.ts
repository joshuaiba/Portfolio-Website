/**
 * Site map built from build/routes.json plus the loaded collection.
 *
 * Section routes (/, /music, /live, /field-trips, /projects, /photos, /index)
 * always exist. Detail routes come from the collection, so a fifth trip or a
 * replaced example gets a page without touching routes.json; it borrows the
 * composition of a sibling route until it has its own drawing.
 */

import type { Rect } from './media.ts';
import type { Collection } from './content.ts';

export interface RouteGroup {
  layers: string[];
  boxPercent: Rect;
  tiltDegrees: number;
  action?: string;
}

export interface RouteSpec {
  route: string;
  label: string;
  drawing: string;
  surface: string;
  groupsBackToFront: RouteGroup[];
}

export interface Destination {
  path: string;
  label: string;
  parent: string | null;
  surface: string;
  kind: 'section' | 'detail' | 'private';
  /** Composition used for this page (its own, or a sibling's for new entries). */
  spec: RouteSpec;
  isDraft: boolean;
}

export const PRIVATE_ROUTES = new Set(['/studio']);

/** Short labels used by the directory card (design/screens/11-index.jpg). */
export const DIRECTORY_LABELS: Record<string, string> = {
  '/': 'The board',
  '/music': 'Listening room',
  '/live': 'After hours',
  '/field-trips': 'Field trips',
  '/projects': 'The workshop',
  '/photos': 'Photo roll',
  '/index': 'About & index',
};

export function parentOf(path: string): string | null {
  if (path === '/') return null;
  const i = path.lastIndexOf('/');
  return i <= 0 ? '/' : path.slice(0, i);
}

const area = (g: RouteGroup) => g.boxPercent[2] * g.boxPercent[3];

/** Illustrative media keys on a route, largest print first. */
export function mediaKeysOf(spec: RouteSpec, isIllustration: (key: string) => boolean): string[] {
  const seen = new Set<string>();
  return [...spec.groupsBackToFront]
    .sort((a, b) => area(b) - area(a))
    .flatMap((g) => g.layers.filter(isIllustration))
    .filter((k) => !seen.has(k) && seen.add(k));
}

export interface SiteMap {
  destinations: Destination[];
  get(path: string): Destination | undefined;
  has(path: string): boolean;
  /** The path itself when published, otherwise its nearest published ancestor. */
  resolve(path: string): string;
  children(path: string): Destination[];
}

export function buildSiteMap(routes: RouteSpec[], collection: Collection): SiteMap {
  const byRoute = new Map(routes.map((r) => [r.route, r]));
  const destinations: Destination[] = [];

  for (const spec of routes) {
    const depth = spec.route.split('/').filter(Boolean).length;
    if (depth > 1) continue; // details come from the collection below
    destinations.push({
      path: spec.route,
      label: spec.label,
      parent: parentOf(spec.route),
      surface: spec.surface,
      kind: PRIVATE_ROUTES.has(spec.route) ? 'private' : 'section',
      spec,
      isDraft: false,
    });
  }

  for (const entry of collection.all()) {
    const section = parentOf(entry.path) as string;
    const own = byRoute.get(entry.path);
    const sibling = routes.find((r) => parentOf(r.route) === section);
    const spec = own ?? sibling;
    if (!spec) throw new Error(`No composition available for ${entry.path}`);
    destinations.push({
      path: entry.path,
      label: entry.title,
      parent: section,
      surface: spec.surface,
      kind: 'detail',
      spec: { ...spec, route: entry.path, label: entry.title },
      isDraft: entry.isDraft,
    });
  }

  const index = new Map(destinations.map((d) => [d.path, d]));
  return {
    destinations,
    get: (p) => index.get(p),
    has: (p) => index.has(p),
    resolve(path) {
      let p: string | null = path;
      while (p && !index.has(p)) p = parentOf(p);
      return p ?? '/';
    },
    children: (p) => destinations.filter((d) => d.parent === p && d.kind !== 'private'),
  };
}
