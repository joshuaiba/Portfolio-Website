/**
 * npm run import-media [-- --dir content/originals]
 *
 * For every row of content/import-assets.csv with an originalFilename:
 *  - photos → assets/photos/<mediaId>.webp (auto-rotated, ≤ 2400 px, all
 *    EXIF/GPS removed);
 *  - clips  → assets/photos/<mediaId>.mp4 (re-encoded with ffmpeg, all
 *    metadata including location removed) plus a WebP poster frame.
 * Originals stay in the git-ignored source folder; only derivatives are
 * published. Records and entry links are written to content/collection.json
 * and a crop preview is written to content/crop-preview.html.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { extname, join } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { applyImport, readIntake, type ImportedFile } from '../src/lib/intake.ts';
import type { RawCollection } from '../src/lib/content.ts';

const args = process.argv.slice(2);
const dir = args.includes('--dir') ? args[args.indexOf('--dir') + 1] : 'content/originals';
const OUT = 'assets/photos';
const IMAGES = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.avif']);
const VIDEOS = new Set(['.mp4', '.mov', '.m4v', '.webm']);

const rows = readIntake(readFileSync('content/import-assets.csv', 'utf8')).filter((r) => r.originalFilename);
if (!rows.length) {
  console.log('No rows in content/import-assets.csv have an originalFilename yet. Fill some in and run again.');
  process.exit(0);
}
mkdirSync(OUT, { recursive: true });

const imported: ImportedFile[] = [];
const problems: string[] = [];

for (const row of rows) {
  const src = join(dir, row.originalFilename);
  const ext = extname(row.originalFilename).toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.mediaId)) {
    problems.push(`${row.mediaId}: media IDs use lowercase letters, numbers and hyphens.`);
    continue;
  }
  if (!existsSync(src)) {
    problems.push(`${row.mediaId}: ${src} not found.`);
    continue;
  }
  if (row.publicApproved && !row.alt) problems.push(`${row.mediaId}: marked public but has no alt text — kept private.`);
  try {
    if (IMAGES.has(ext)) {
      const out = join(OUT, `${row.mediaId}.webp`);
      const info = await sharp(src, { failOn: 'error' })
        .rotate()
        .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(out);
      imported.push({ row, file: out, width: info.width, height: info.height, type: 'image' });
    } else if (VIDEOS.has(ext)) {
      const out = join(OUT, `${row.mediaId}.mp4`);
      execFileSync('ffmpeg', [
        '-y', '-loglevel', 'error', '-i', src,
        '-map_metadata', '-1', '-map_chapters', '-1',
        '-vf', "scale='min(1280,iw)':-2", '-c:v', 'libx264', '-crf', '24', '-preset', 'medium',
        '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out,
      ]);
      const probe = JSON.parse(
        execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', out]).toString(),
      ) as { streams: { width: number; height: number }[] };
      const frame = join(tmpdir(), `${row.mediaId}-poster.jpg`);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1', '-i', out, '-frames:v', '1', frame]);
      const poster = join(OUT, `${row.mediaId}-poster.webp`);
      await sharp(frame).webp({ quality: 80 }).toFile(poster);
      imported.push({ row, file: out, width: probe.streams[0].width, height: probe.streams[0].height, type: 'video', poster });
    } else {
      problems.push(`${row.mediaId}: ${ext} isn’t a supported photo or clip type.`);
    }
  } catch (e) {
    problems.push(`${row.mediaId}: couldn’t process ${row.originalFilename} (${(e as Error).message.split('\n')[0]}).`);
  }
}

const collectionPath = 'content/collection.json';
const before = JSON.parse(readFileSync(collectionPath, 'utf8')) as RawCollection;
const after = applyImport(before, imported);
writeFileSync(collectionPath, JSON.stringify(after, null, 2) + '\n');

// Crop preview: how each photo sits in a print, a strip frame and a square.
const crops = [
  ['Print', '559 / 330'],
  ['Strip', '139 / 107'],
  ['Square', '1 / 1'],
] as const;
const cards = imported
  .filter((i) => i.type === 'image')
  .map(({ row, file }) => {
    const pos = `${row.focalX * 100}% ${row.focalY * 100}%`;
    const tiles = crops
      .map(([name, ratio]) => `<figure><img src="../${file}" alt="" style="aspect-ratio:${ratio};object-position:${pos}"><figcaption>${name}</figcaption></figure>`)
      .join('');
    return `<section><h2>${row.mediaId} <small>${row.publicApproved && row.alt ? 'public' : 'private'}</small></h2><p>${row.alt || '<em>No alt text yet</em>'}</p><div>${tiles}</div></section>`;
  })
  .join('\n');
writeFileSync(
  'content/crop-preview.html',
  `<!doctype html><meta charset="utf-8"><title>Crop preview</title><style>body{font:16px Georgia,serif;margin:24px;background:#f3ead8}section{margin:0 0 28px}div{display:grid;grid-template-columns:1.4fr 1fr .8fr;gap:10px;max-width:900px}img{width:100%;object-fit:cover;display:block;background:#ddd}figure{margin:0}small{font:12px monospace;color:#7a2e1c}</style><h1>Crop preview</h1><p>Adjust focalX / focalY in content/import-assets.csv and run the import again.</p>${cards}`,
);

console.log(`Imported ${imported.length} of ${rows.length} (${imported.filter((i) => i.row.publicApproved && i.row.alt).length} approved for public display).`);
if (problems.length) console.log('Needs attention:\n- ' + problems.join('\n- '));
console.log('Crop preview: content/crop-preview.html');
