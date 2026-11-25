import type { APIRoute } from 'astro';
import { randomBytes } from 'node:crypto';
import { backToStudio } from '../../../server/context.ts';
import { getStore } from '../../../server/store.ts';
import { addMedia, loadDraft, type Kind } from '../../../server/content-store.ts';
import { makePublicDerivative, UploadError } from '../../../server/images.ts';
import { mediaStorage } from '../../../server/media-storage.ts';
import { fileCollection } from '../../../lib/site.ts';
import type { ApprovedMediaRecord } from '../../../lib/media.ts';

export const prerender = false;

const ROLES = new Set(['cover', 'detail', 'moment', 'stage', 'candid', 'overview', 'interaction', 'result']);
const KINDS = new Set<Kind>(['trips', 'events', 'projects']);

/**
 * Owner-only photo upload: validate, make the public WebP derivative (no
 * location metadata), store the encrypted original privately, and add the
 * record to the draft with its alt text, caption, credit and crop focus.
 */
export const POST: APIRoute = async ({ locals, request }) => {
  if (!locals.owner) return new Response('Owner only.', { status: 401 });
  const form = await request.formData();
  const [kind, slug] = String(form.get('entry') ?? '').split(':') as [Kind, string];
  const role = String(form.get('role') ?? 'detail');
  const alt = String(form.get('alt') ?? '').trim().slice(0, 300);
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) return backToStudio('photos', { error: 'upload-missing' });
  if (!KINDS.has(kind) || !ROLES.has(role)) return backToStudio('photos', { error: 'upload-entry' });
  if (!alt) return backToStudio('photos', { error: 'upload-alt' });

  const store = getStore();
  const draft = await loadDraft(store, fileCollection);
  if (!(draft.value[kind] as { slug: string }[]).some((r) => r.slug === slug)) return backToStudio('photos', { error: 'upload-entry' });

  try {
    const original = Buffer.from(await file.arrayBuffer());
    const derivative = await makePublicDerivative(original, file.type);
    const base = `${slug}-${role}`;
    const taken = new Set(draft.value.media.map((m) => m.id));
    let id = base;
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
    const storage = mediaStorage();
    const url = await storage.putPublic(`${id}-${randomBytes(4).toString('hex')}.webp`, derivative.bytes, derivative.contentType);
    const originalKey = await storage.putPrivateOriginal(id, original);
    const record: ApprovedMediaRecord = {
      id,
      file: url,
      width: derivative.width,
      height: derivative.height,
      alt,
      caption: String(form.get('caption') ?? '').trim().slice(0, 200) || null,
      credit: String(form.get('credit') ?? '').trim().slice(0, 120) || null,
      publicApproved: false,
      focalX: 0.5,
      focalY: 0.5,
      collection: kind,
      entrySlug: slug,
      role,
      originalKey,
    };
    await addMedia(store, record, { kind, slug });
    return new Response(null, { status: 303, headers: { Location: `/studio?tab=photos&notice=uploaded#media-${id}` } });
  } catch (e) {
    return backToStudio('photos', { error: e instanceof UploadError ? (e.message.includes('25 MB') ? 'upload-size' : 'upload-type') : 'upload-failed' });
  }
};
