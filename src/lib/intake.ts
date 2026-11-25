/**
 * Media intake (prompt 10): content/import-assets.csv maps each original
 * filename to a stable media ID. These pure helpers parse the sheet and fold
 * imported files into content/collection.json; scripts/import-media.ts does
 * the file work.
 */

import type { ApprovedMediaRecord } from './media.ts';
import type { RawCollection, RawEvent, RawProject, RawTrip } from './content.ts';

export interface IntakeRow {
  mediaId: string;
  collection: 'trips' | 'events' | 'projects';
  entrySlug: string;
  role: string;
  originalFilename: string;
  caption: string;
  alt: string;
  credit: string;
  publicApproved: boolean;
  focalX: number;
  focalY: number;
}

export const CSV_HEADER = ['mediaId', 'collection', 'entrySlug', 'role', 'originalFilename', 'caption', 'alt', 'credit', 'publicApproved', 'focalX', 'focalY'] as const;

/** RFC 4180-style CSV (quoted fields, doubled quotes, commas and newlines inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== '')) rows.push(row);
  return rows;
}

export function readIntake(text: string): IntakeRow[] {
  const [header, ...rows] = parseCsv(text);
  const at = (name: string) => header.indexOf(name);
  return rows.map((r) => {
    const get = (name: string) => (r[at(name)] ?? '').trim();
    const focal = (name: string) => {
      const n = Number(get(name));
      return Number.isFinite(n) && n >= 0 && n <= 1 ? n : 0.5;
    };
    return {
      mediaId: get('mediaId'),
      collection: get('collection') as IntakeRow['collection'],
      entrySlug: get('entrySlug'),
      role: get('role'),
      originalFilename: get('originalFilename'),
      caption: get('caption'),
      alt: get('alt'),
      credit: get('credit'),
      publicApproved: /^(true|yes|1)$/i.test(get('publicApproved')),
      focalX: focal('focalX'),
      focalY: focal('focalY'),
    };
  });
}

const quote = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function writeIntake(rows: IntakeRow[]): string {
  const lines = rows.map((r) => CSV_HEADER.map((k) => quote(String(r[k]))).join(','));
  return [CSV_HEADER.join(','), ...lines].join('\n') + '\n';
}

export interface ImportedFile {
  row: IntakeRow;
  file: string;
  width: number;
  height: number;
  type: 'image' | 'video';
  poster?: string | null;
}

/** Upsert media records and attach them to their entries, in sheet order. */
export function applyImport(collection: RawCollection, imported: ImportedFile[]): RawCollection {
  const next = structuredClone(collection);
  for (const { row, file, width, height, type, poster } of imported) {
    const record: ApprovedMediaRecord = {
      id: row.mediaId,
      file,
      width,
      height,
      // Publishing needs a description: no alt text, no public approval.
      alt: row.alt,
      caption: row.caption || null,
      credit: row.credit || null,
      publicApproved: row.publicApproved && Boolean(row.alt),
      focalX: row.focalX,
      focalY: row.focalY,
      ...(type === 'video' ? { type: 'video' as const, poster: poster ?? null } : {}),
      collection: row.collection,
      entrySlug: row.entrySlug,
      role: row.role,
    };
    const i = next.media.findIndex((m) => m.id === record.id);
    if (i >= 0) next.media[i] = { ...next.media[i], ...record };
    else next.media.push(record);

    const list = next[row.collection] as (RawTrip | RawEvent | RawProject)[];
    const entry = list.find((e) => e.slug === row.entrySlug);
    if (!entry) continue;
    if (row.collection === 'projects') {
      const p = entry as RawProject;
      if (type === 'video') p.demoId = record.id;
      else if (row.role === 'overview') p.overviewMediaId = record.id;
      else if (!p.detailMediaIds.includes(record.id)) p.detailMediaIds.push(record.id);
    } else {
      const e = entry as RawTrip | RawEvent;
      if (type === 'video') e.clipId = record.id;
      else if (row.role === 'cover') e.coverMediaId = record.id;
      else if (!e.mediaIds.includes(record.id)) e.mediaIds.push(record.id);
    }
  }
  return next;
}
