/**
 * Draft-aware content loader.
 *
 * Reads content/collection.json and returns entries with two separate fields:
 *
 *  - `approved`: Joshua's own words and approved media. Null fields stay null;
 *    nothing is invented.
 *  - `illustration`: kit development artwork (assets/media) that stands in
 *    until approved media arrives. Empty in public mode.
 *
 * Visibility rules
 *  - draft mode (local dev, or SHOW_DRAFTS=true): every named entry is listed
 *    and marked `isDraft` when it is not public.
 *  - public mode (production): an entry is listed only when the collection
 *    itself and the entry are both "public" and the entry has an approved
 *    hero image. Draft entries with no hero stay hidden.
 */

import type { ApprovedMediaRecord, Media, MediaAdapter, Mode } from './media.ts';

export type Visibility = 'draft' | 'public';

export interface RawTrip {
  slug: string;
  name: string | null;
  /** Journal section, e.g. "Coast" or "Mountains". */
  region?: string | null;
  date: string | null;
  note: string | null;
  coverMediaId: string | null;
  mediaIds: string[];
  clipId: string | null;
  visibility: Visibility;
}

export interface RawEvent {
  slug: string;
  title: string | null;
  /** Printed under the name on the ticket, e.g. "Festival", "Concert". */
  category?: string | null;
  date: string | null;
  venue: string | null;
  favoriteMoment: string | null;
  coverMediaId: string | null;
  mediaIds: string[];
  clipId: string | null;
  visibility: Visibility;
}

export interface RawProject {
  slug: string;
  title: string | null;
  /** One line in Joshua's words: what it is. */
  summary?: string | null;
  /** Tools actually used, e.g. ["Swift", "SwiftUI"]. */
  stack?: string[];
  /** Verified links that back up claims (write-ups, results, store pages). */
  evidence?: { label: string; url: string }[];
  overviewMediaId: string | null;
  detailMediaIds: string[];
  demoId: string | null;
  liveUrl: string | null;
  repoUrl: string | null;
  role: string | null;
  visibility: Visibility;
}

/** A pin on the places map (prompts/13-places-map-build.md). */
export interface Place {
  slug: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  /** Featured places get the large coral pins and link to their trip. */
  featured: boolean;
  trip?: string | null;
  /** A short aside, e.g. "Pinned at Athens". */
  note?: string | null;
}

export interface RawCollection {
  visibility: Visibility;
  places?: Place[];
  music: { source: string; defaultRange: string; publishApproved: boolean };
  trips: RawTrip[];
  events: RawEvent[];
  projects: RawProject[];
  about: { name: string; bio?: string | null; publicContactLinks: { label: string; url: string }[] };
  media: ApprovedMediaRecord[];
}

export interface Entry<Approved> {
  kind: 'trip' | 'event' | 'project';
  slug: string;
  title: string;
  path: string;
  visibility: Visibility;
  /** True when shown only because the site is in draft mode. */
  isDraft: boolean;
  approved: Approved;
  illustration: { cover: Media | null; media: Media[] };
}

export interface TripApproved {
  region: string | null;
  date: string | null;
  note: string | null;
  cover: Media | null;
  media: Media[];
  clipId: string | null;
}

export interface EventApproved {
  category: string | null;
  date: string | null;
  venue: string | null;
  favoriteMoment: string | null;
  cover: Media | null;
  media: Media[];
  clipId: string | null;
}

export interface ProjectApproved {
  summary: string | null;
  stack: string[];
  evidence: { label: string; url: string }[];
  role: string | null;
  liveUrl: string | null;
  repoUrl: string | null;
  overview: Media | null;
  details: Media[];
  demoId: string | null;
}

export interface Collection {
  mode: Mode;
  trips: Entry<TripApproved>[];
  events: Entry<EventApproved>[];
  projects: Entry<ProjectApproved>[];
  about: RawCollection['about'];
  music: RawCollection['music'] & { publicVisible: boolean };
  /** Every entry, for directories and the site map. */
  all(): Entry<unknown>[];
}

/** Illustrative catalog keys for each entry, in display order (cover first). */
export type IllustrationMap = Record<string, string[]>;

export interface LoadOptions {
  media: MediaAdapter;
  /** Keyed by entry path, e.g. "/field-trips/newport". */
  illustrations?: IllustrationMap;
}

const SECTION = { trip: '/field-trips', event: '/live', project: '/projects' } as const;

/** Only absolute https links reach the page. */
export function safeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

function approvedOnly(media: MediaAdapter, ids: (string | null)[]): Media[] {
  return ids.flatMap((id) => {
    const m = id ? media.photo(id) : null;
    return m ? [m] : [];
  });
}

function illustrationsFor(media: MediaAdapter, keys: string[] | undefined) {
  if (media.mode !== 'draft' || !keys?.length) return { cover: null, media: [] };
  const list = keys.filter((k) => media.isIllustration(k)).map((k) => media.prop(k));
  return { cover: list[0] ?? null, media: list };
}

export function isVisible(
  collectionVisibility: Visibility,
  entry: { visibility: Visibility; title: string | null },
  hasApprovedHero: boolean,
  mode: Mode,
): boolean {
  if (!entry.title) return false;
  if (mode === 'draft') return true;
  return collectionVisibility === 'public' && entry.visibility === 'public' && hasApprovedHero;
}

export function loadCollection(raw: RawCollection, options: LoadOptions): Collection {
  const { media } = options;
  const mode = media.mode;
  const ill = options.illustrations ?? {};

  function build<R extends { slug: string; visibility: Visibility }, A>(
    kind: Entry<A>['kind'],
    rows: R[],
    title: (r: R) => string | null,
    approved: (r: R) => A,
    /** What an entry needs before it can be public (a photo, or a project's repo). */
    hero: (a: A) => unknown,
  ): Entry<A>[] {
    return rows.flatMap((row) => {
      const a = approved(row);
      const name = title(row);
      if (!isVisible(raw.visibility, { visibility: row.visibility, title: name }, Boolean(hero(a)), mode)) {
        return [];
      }
      const path = `${SECTION[kind]}/${row.slug}`;
      return [
        {
          kind,
          slug: row.slug,
          title: name as string,
          path,
          visibility: row.visibility,
          isDraft: raw.visibility !== 'public' || row.visibility !== 'public',
          approved: a,
          illustration: illustrationsFor(media, ill[path]),
        },
      ];
    });
  }

  const trips = build<RawTrip, TripApproved>(
    'trip',
    raw.trips,
    (t) => t.name,
    (t) => ({
      region: t.region ?? null,
      date: t.date,
      note: t.note,
      cover: t.coverMediaId ? media.photo(t.coverMediaId) : null,
      media: approvedOnly(media, t.mediaIds),
      clipId: t.clipId,
    }),
    (a) => a.cover,
  );

  const events = build<RawEvent, EventApproved>(
    'event',
    raw.events,
    (e) => e.title,
    (e) => ({
      category: e.category ?? null,
      date: e.date,
      venue: e.venue,
      favoriteMoment: e.favoriteMoment,
      cover: e.coverMediaId ? media.photo(e.coverMediaId) : null,
      media: approvedOnly(media, e.mediaIds),
      clipId: e.clipId,
    }),
    (a) => a.cover,
  );

  const projects = build<RawProject, ProjectApproved>(
    'project',
    raw.projects,
    (p) => p.title,
    (p) => ({
      summary: p.summary ?? null,
      stack: (p.stack ?? []).filter((s) => typeof s === 'string' && s.trim()),
      evidence: (p.evidence ?? []).filter((e) => e?.label && safeUrl(e.url)),
      role: p.role,
      liveUrl: safeUrl(p.liveUrl),
      repoUrl: safeUrl(p.repoUrl),
      overview: p.overviewMediaId ? media.photo(p.overviewMediaId) : null,
      details: approvedOnly(media, p.detailMediaIds),
      demoId: p.demoId,
    }),
    // A project can go public on its repository link alone.
    (a) => a.overview ?? a.repoUrl,
  );

  const about = {
    name: raw.about.name,
    bio: raw.about.bio ?? null,
    publicContactLinks: raw.about.publicContactLinks.filter((l) => /^(https:|mailto:)/.test(l.url)),
  };

  return {
    mode,
    trips,
    events,
    projects,
    about,
    music: {
      ...raw.music,
      publicVisible: mode === 'draft' || (raw.visibility === 'public' && raw.music.publishApproved),
    },
    all: () => [...trips, ...events, ...projects],
  };
}

/** Approved media first, then the illustration, for a single hero slot. */
export function heroOf(entry: Entry<TripApproved | EventApproved | ProjectApproved>): Media | null {
  const a = entry.approved as Partial<TripApproved & ProjectApproved>;
  return a.cover ?? a.overview ?? entry.illustration.cover;
}
