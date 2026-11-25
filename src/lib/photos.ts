/**
 * The photo roll: every photograph on the site, once, in reading order
 * (live memories, then trips), tagged for the All / Live / Coast / Trips
 * filters. Each item keeps the single media ID it has everywhere else.
 */

import type { Collection, Entry, EventApproved, TripApproved } from './content.ts';
import type { Media } from './media.ts';

export type Filter = 'all' | 'live' | 'coast' | 'trips';
export const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live' },
  { id: 'coast', label: 'Coast' },
  { id: 'trips', label: 'Trips' },
];

export interface RollItem {
  media: Media;
  /** Where it belongs, e.g. "Camp Flog Gnaw". */
  from: string;
  path: string;
  tags: Filter[];
}

export const isFilter = (v: unknown): v is Filter => FILTERS.some((f) => f.id === v);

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
  for (const t of collection.trips) push(t, t.approved.region?.toLowerCase() === 'coast' ? ['trips', 'coast'] : ['trips']);
  return out;
}

export const filterRoll = (items: RollItem[], filter: Filter) => items.filter((i) => i.tags.includes(filter));
