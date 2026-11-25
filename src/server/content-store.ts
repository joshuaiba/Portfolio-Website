/**
 * Studio content (prompt 09): one versioned draft of the whole collection and
 * a separately stored public projection.
 *
 * - Every save is a compare-and-set on the draft version, so two tabs (or two
 *   devices) can never silently overwrite each other; a conflict comes back
 *   with the newer version so the editor can show what changed.
 * - Save draft, Preview and Publish act on the same version of an entry.
 * - The public projection contains only published entries, only
 *   owner-approved media and only public fields.
 */

import type { ApprovedMediaRecord } from '../lib/media.ts';
import { safeUrl, type RawCollection, type RawEvent, type RawProject, type RawTrip } from '../lib/content.ts';
import type { Store, Versioned } from './store.ts';

export const DRAFT_KEY = 'content:draft';
export const PUBLISHED_KEY = 'content:published';

export type Kind = 'trips' | 'events' | 'projects';
type Row = RawTrip | RawEvent | RawProject;

export interface FieldErrors {
  [field: string]: string;
}

export class ValidationError extends Error {
  fields: FieldErrors;
  constructor(fields: FieldErrors) {
    super('Some fields need attention.');
    this.fields = fields;
  }
}

export class ConflictError extends Error {
  current: Versioned<RawCollection>;
  constructor(current: Versioned<RawCollection>) {
    super('This was changed somewhere else after you opened it.');
    this.current = current;
  }
}

export class PublishError extends Error {}

export async function loadDraft(store: Store, seed: RawCollection): Promise<Versioned<RawCollection>> {
  const existing = await store.get<Versioned<RawCollection>>(DRAFT_KEY);
  if (existing) return existing;
  const created = await store.cas(DRAFT_KEY, 0, structuredClone(seed));
  if (created.ok) return created.record;
  return created.current!;
}

export async function loadPublished(store: Store): Promise<RawCollection | null> {
  return (await store.get<Versioned<RawCollection>>(PUBLISHED_KEY))?.value ?? null;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = (v: FormDataEntryValue | null | undefined, max: number): string | null => {
  const s = typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '';
  return s ? s.slice(0, max) : null;
};

/** Parse and validate an entry form. Throws ValidationError with per-field messages. */
export function parseEntryForm(kind: Kind, form: FormData, mediaIds: Set<string>): Partial<Row> {
  const errors: FieldErrors = {};
  const media = (name: string) => {
    const id = text(form.get(name), 120);
    if (id && !mediaIds.has(id)) errors[name] = 'Choose a photo from this entry’s uploads.';
    return id;
  };
  const mediaList = (name: string) => form.getAll(name).map((v) => String(v)).filter((id) => mediaIds.has(id));
  const url = (name: string) => {
    const raw = text(form.get(name), 500);
    if (!raw) return null;
    const ok = safeUrl(raw);
    if (!ok) errors[name] = 'Use a full https:// link.';
    return ok;
  };

  let out: Partial<Row>;
  if (kind === 'trips') {
    const name = text(form.get('name'), 80);
    if (!name) errors.name = 'Give the trip a name.';
    out = {
      name,
      region: text(form.get('region'), 40),
      date: text(form.get('date'), 40),
      note: text(form.get('note'), 1200),
      coverMediaId: media('coverMediaId'),
      mediaIds: mediaList('mediaIds'),
      clipId: media('clipId'),
    } satisfies Partial<RawTrip>;
  } else if (kind === 'events') {
    const title = text(form.get('title'), 80);
    if (!title) errors.title = 'Give the show a name.';
    out = {
      title,
      category: text(form.get('category'), 40),
      date: text(form.get('date'), 40),
      venue: text(form.get('venue'), 120),
      favoriteMoment: text(form.get('favoriteMoment'), 1500),
      coverMediaId: media('coverMediaId'),
      mediaIds: mediaList('mediaIds'),
      clipId: media('clipId'),
    } satisfies Partial<RawEvent>;
  } else {
    const title = text(form.get('title'), 80);
    if (!title) errors.title = 'Give the project a name.';
    const evidence: { label: string; url: string }[] = [];
    for (const [n, line] of (text(form.get('evidence'), 3000) ?? '').split('\n').entries()) {
      if (!line.trim()) continue;
      const [label, link] = line.split('|').map((s) => s.trim());
      const ok = safeUrl(link);
      if (!label || !ok) errors.evidence = `Line ${n + 1}: write it as “Label | https://…”.`;
      else evidence.push({ label: label.slice(0, 80), url: ok });
    }
    out = {
      title,
      summary: text(form.get('summary'), 200),
      role: text(form.get('role'), 200),
      stack: (text(form.get('stack'), 300) ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12),
      liveUrl: url('liveUrl'),
      repoUrl: url('repoUrl'),
      evidence,
      overviewMediaId: media('overviewMediaId'),
      detailMediaIds: mediaList('detailMediaIds'),
      demoId: media('demoId'),
    } satisfies Partial<RawProject>;
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return out;
}

function rows(c: RawCollection, kind: Kind): Row[] {
  return c[kind] as Row[];
}

/** Read-modify-write on the draft, refusing stale versions. */
async function update(store: Store, expected: number, change: (draft: RawCollection) => void): Promise<Versioned<RawCollection>> {
  const current = await store.get<Versioned<RawCollection>>(DRAFT_KEY);
  if (!current) throw new Error('The draft is missing. Reload the studio.');
  if (current.version !== expected) throw new ConflictError(current);
  const next = structuredClone(current.value);
  change(next);
  const res = await store.cas(DRAFT_KEY, expected, next);
  if (!res.ok) throw new ConflictError(res.current!);
  return res.record;
}

export async function saveEntry(store: Store, kind: Kind, slug: string, fields: Partial<Row>, expected: number) {
  return update(store, expected, (draft) => {
    const row = rows(draft, kind).find((r) => r.slug === slug);
    if (!row) throw new Error('That entry no longer exists.');
    Object.assign(row, fields);
  });
}

export async function addTrip(store: Store, slug: string, name: string, expected: number) {
  if (!SLUG.test(slug)) throw new ValidationError({ slug: 'Use lowercase letters, numbers and hyphens, e.g. joshua-tree.' });
  return update(store, expected, (draft) => {
    if (draft.trips.some((t) => t.slug === slug)) throw new ValidationError({ slug: 'A trip with that address already exists.' });
    draft.trips.push({ slug, name, region: null, date: null, note: null, coverMediaId: null, mediaIds: [], clipId: null, visibility: 'draft' });
  });
}

export async function saveMedia(store: Store, id: string, fields: Partial<ApprovedMediaRecord>, expected: number) {
  return update(store, expected, (draft) => {
    const m = draft.media.find((x) => x.id === id);
    if (!m) throw new Error('That photo no longer exists.');
    Object.assign(m, fields);
  });
}

export async function addMedia(store: Store, record: ApprovedMediaRecord, attach?: { kind: Kind; slug: string }) {
  // Uploads append; retry on concurrent edits rather than failing the upload.
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = await store.get<Versioned<RawCollection>>(DRAFT_KEY);
    if (!current) throw new Error('The draft is missing. Reload the studio.');
    const next = structuredClone(current.value);
    next.media.push(record);
    if (attach) attachMedia(next, attach.kind, attach.slug, record);
    const res = await store.cas(DRAFT_KEY, current.version, next);
    if (res.ok) return res.record;
  }
  throw new Error('The studio was busy saving. Try the upload again.');
}

/** Put a new upload in its entry: the first cover/overview becomes the hero, the rest support it. */
function attachMedia(draft: RawCollection, kind: Kind, slug: string, m: ApprovedMediaRecord) {
  const row = rows(draft, kind).find((r) => r.slug === slug);
  if (!row) return;
  if (m.type === 'video') {
    if (kind === 'projects') (row as RawProject).demoId ??= m.id;
    else (row as RawTrip | RawEvent).clipId ??= m.id;
    return;
  }
  if (kind === 'projects') {
    const p = row as RawProject;
    if (m.role === 'overview' && !p.overviewMediaId) p.overviewMediaId = m.id;
    else p.detailMediaIds = [...p.detailMediaIds, m.id];
  } else {
    const r = row as RawTrip | RawEvent;
    if (m.role === 'cover' && !r.coverMediaId) r.coverMediaId = m.id;
    else r.mediaIds = [...r.mediaIds, m.id];
  }
}

export async function saveAbout(store: Store, about: RawCollection['about'], expected: number) {
  return update(store, expected, (draft) => {
    draft.about = about;
  });
}

export function parseAboutForm(form: FormData, name: string): RawCollection['about'] {
  const errors: FieldErrors = {};
  const links: { label: string; url: string }[] = [];
  for (const [n, line] of (text(form.get('links'), 2000) ?? '').split('\n').entries()) {
    if (!line.trim()) continue;
    const [label, link] = line.split('|').map((s) => s.trim());
    const ok = link?.startsWith('mailto:') && /^mailto:[^@\s]+@[^@\s]+$/.test(link) ? link : safeUrl(link);
    if (!label || !ok) errors.links = `Line ${n + 1}: write it as “Label | https://…” or “Email | mailto:you@example.com”.`;
    else links.push({ label: label.slice(0, 60), url: ok });
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return { name, bio: text(form.get('bio'), 300), publicContactLinks: links };
}

export async function publishAbout(store: Store, expected: number) {
  const current = await store.get<Versioned<RawCollection>>(DRAFT_KEY);
  if (!current) throw new Error('The draft is missing. Reload the studio.');
  if (current.version !== expected) throw new ConflictError(current);
  await writeProjection(store, current.value);
}

/** Requirements for showing an entry publicly. */
export function publishProblems(draft: RawCollection, kind: Kind, slug: string): string[] {
  const row = rows(draft, kind).find((r) => r.slug === slug);
  if (!row) return ['That entry no longer exists.'];
  const problems: string[] = [];
  const title = 'name' in row ? row.name : row.title;
  if (!title) problems.push('Add a title first.');
  const heroId = kind === 'projects' ? (row as RawProject).overviewMediaId : (row as RawTrip | RawEvent).coverMediaId;
  const hero = draft.media.find((m) => m.id === heroId);
  // A project can be published on its repository link alone.
  if (kind === 'projects' && !hero && safeUrl((row as RawProject).repoUrl)) return problems;
  if (!hero) problems.push(kind === 'projects' ? 'Add a repository link or choose an overview screenshot first.' : 'Choose a cover photo first.');
  else if (!hero.publicApproved) problems.push('Mark the cover photo “OK to show publicly” in Photos first.');
  else if (!hero.alt?.trim()) problems.push('Describe the cover photo (alt text) in Photos first.');
  return problems;
}

/** Only published entries, only approved media, only public fields. */
export function publicProjection(draft: RawCollection): RawCollection {
  const approved = draft.media.filter((m) => m.publicApproved && m.alt?.trim());
  const ok = new Set(approved.map((m) => m.id));
  const keep = (id: string | null) => (id && ok.has(id) ? id : null);
  const pub = <T extends Row>(list: T[]) => list.filter((r) => r.visibility === 'public');
  return {
    visibility: pub(draft.trips).length + pub(draft.events).length + pub(draft.projects).length ? 'public' : 'draft',
    music: draft.music,
    places: draft.places ?? [],
    about: {
      name: draft.about.name,
      bio: draft.about.bio ?? null,
      publicContactLinks: draft.about.publicContactLinks.filter((l) => safeUrl(l.url) || l.url.startsWith('mailto:')),
    },
    trips: pub(draft.trips).map((t) => ({ ...t, coverMediaId: keep(t.coverMediaId), mediaIds: t.mediaIds.filter((i) => ok.has(i)), clipId: keep(t.clipId) })),
    events: pub(draft.events).map((e) => ({ ...e, coverMediaId: keep(e.coverMediaId), mediaIds: e.mediaIds.filter((i) => ok.has(i)), clipId: keep(e.clipId) })),
    projects: pub(draft.projects).map((p) => ({
      ...p,
      overviewMediaId: keep(p.overviewMediaId),
      detailMediaIds: p.detailMediaIds.filter((i) => ok.has(i)),
      demoId: keep(p.demoId),
    })),
    // Strip studio bookkeeping and private originals from public records.
    media: approved.map(({ id, file, width, height, alt, caption, credit, publicApproved, focalX, focalY, type, poster, captions, transcript }) => ({
      id,
      file,
      width,
      height,
      alt,
      caption: caption ?? null,
      credit: credit ?? null,
      publicApproved,
      focalX,
      focalY,
      type,
      poster: poster ?? null,
      captions: captions ?? null,
      transcript: transcript ?? null,
    })),
  };
}

async function writeProjection(store: Store, draft: RawCollection) {
  const value = publicProjection(draft);
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = await store.get<Versioned<RawCollection>>(PUBLISHED_KEY);
    const res = await store.cas(PUBLISHED_KEY, current?.version ?? 0, value);
    if (res.ok) return res.record;
  }
  throw new Error('Publishing collided with another publish. Try again.');
}

export async function publishEntry(store: Store, kind: Kind, slug: string, expected: number) {
  const current = await store.get<Versioned<RawCollection>>(DRAFT_KEY);
  if (!current) throw new Error('The draft is missing. Reload the studio.');
  const problems = publishProblems(current.value, kind, slug);
  if (problems.length) throw new PublishError(problems.join(' '));
  const record = await update(store, expected, (draft) => {
    const row = rows(draft, kind).find((r) => r.slug === slug)!;
    row.visibility = 'public';
    draft.visibility = 'public';
  });
  await writeProjection(store, record.value);
  return record;
}

export async function unpublishEntry(store: Store, kind: Kind, slug: string, expected: number) {
  const record = await update(store, expected, (draft) => {
    const row = rows(draft, kind).find((r) => r.slug === slug);
    if (row) row.visibility = 'draft';
  });
  await writeProjection(store, record.value);
  return record;
}

/** Ask Vercel to rebuild the static pages with the new public collection. */
export async function requestRebuild(hookUrl: string | null, request: typeof fetch = fetch): Promise<'queued' | 'skipped' | 'failed'> {
  if (!hookUrl) return 'skipped';
  try {
    const res = await request(hookUrl, { method: 'POST', signal: AbortSignal.timeout(10000) });
    return res.ok ? 'queued' : 'failed';
  } catch {
    return 'failed';
  }
}
