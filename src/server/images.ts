/**
 * Upload processing. The public derivative is decoded and re-encoded with
 * sharp: auto-rotated, capped at 2400 px and written as WebP. Sharp writes no
 * EXIF/XMP/IPTC unless asked, so GPS location and camera details never reach
 * the public file. The untouched original is kept separately, encrypted.
 */

import sharp from 'sharp';

export const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif']);
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_EDGE = 2400;

export class UploadError extends Error {}

export interface Derivative {
  bytes: Buffer;
  width: number;
  height: number;
  contentType: 'image/webp';
}

export async function makePublicDerivative(input: Buffer, declaredType: string): Promise<Derivative> {
  if (!IMAGE_TYPES.has(declaredType)) throw new UploadError('Upload a JPEG, PNG, WebP, HEIC or AVIF photo.');
  if (input.length > MAX_UPLOAD_BYTES) throw new UploadError('That photo is over 25 MB.');
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(input, { failOn: 'error' }).metadata();
  } catch {
    throw new UploadError('That file isn’t a readable image.');
  }
  if (!meta.width || !meta.height) throw new UploadError('That file isn’t a readable image.');
  const { data, info } = await sharp(input, { failOn: 'error' })
    .rotate() // apply EXIF orientation before the metadata is dropped
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  return { bytes: data, width: info.width, height: info.height, contentType: 'image/webp' };
}
