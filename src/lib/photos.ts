/**
 * The photo roll: every photograph on the site, once, in reading order
 * (live memories, then trips), tagged for the filters: All, Live, Trips and
 * one per trip region (e.g. California, Abroad). Each item keeps the single
 * media ID it has everywhere else.
 */

import type { Collection, Entry, EventApproved, TripApproved } from './content.ts';
import type { Media } from './media.ts';

export type Filter = string;
export interface FilterOption {
  id: Filter;
  label: string;
}

export interface RollItem {
  media: Media;
  /** Where it belongs, e.g. "Camp Flog Gnaw". */
  from: string;
  path: string;
  tags: Filter[];
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** All, Live, Trips, then each trip region in collection order. */
export function filtersFor(collection: Pick<Collection, 'trips'>): FilterOption[] {
  const regions = [...new Set(collection.trips.map((t) => t.approved.region).filter((r): r is string => Boolean(r)))];
  return [
    { id: 'all', label: 'All' },
    { id: 'live', label: 'Live' },
    { id: 'trips', label: 'Trips' },
    ...regions.map((r) => ({ id: slugify(r), label: r })).filter((f) => !['all', 'live', 'trips'].includes(f.id)),
  ];
}

function photosOf(entry: Entry<TripApproved | EventApproved>): Media[] {
  const a = entry.approved;
  const approved = [a.cover, ...a.media].filter((m): m is Media => Boolean(m));
  return approved.length ? approved : entry.illustration.media;
}

export function photoRoll(collection: Pick<Collection, 'events' | 'trips'>): RollItem[] {
  const seen = new Set<string>();
  const out: RollItem[] = [];
  const push = (entry: Entry<TripApproved | EventApproved>, tags: Filter[]) => {
    for (const media of photosOf(entry)) {
      if (seen.has(media.id)) continue;
      seen.add(media.id);
      out.push({ media, from: entry.title, path: entry.path, tags: ['all', ...tags] });
    }
  };
  for (const e of collection.events) push(e, ['live']);
  for (const t of collection.trips) push(t, t.approved.region ? ['trips', slugify(t.approved.region)] : ['trips']);
  return out;
}

export const filterRoll = (items: RollItem[], filter: Filter) => items.filter((i) => i.tags.includes(filter));
