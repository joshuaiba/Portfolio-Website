import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMediaAdapter, type Catalog } from '../src/lib/media.ts';
import { loadCollection, type RawCollection } from '../src/lib/content.ts';
import { buildSiteMap, mediaKeysOf, type RouteSpec } from '../src/lib/routes.ts';
import { layoutScene } from '../src/lib/scene.ts';

const read = <T>(p: string): T => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')) as T;
const catalog = read<Catalog>('assets/catalog.json');
const routes = read<RouteSpec[]>('build/routes.json');
// The tests start from an all-draft copy with no photos, so they hold
// whatever is published or imported.
function asDraft(data: RawCollection): RawCollection {
  const copy = structuredClone(data);
  copy.visibility = 'draft';
  copy.media = [];
  for (const entry of [...copy.trips, ...copy.events, ...copy.projects]) entry.visibility = 'draft';
  for (const entry of [...copy.trips, ...copy.events]) {
    entry.coverMediaId = null;
    entry.mediaIds = [];
  }
  return copy;
}
const raw = asDraft(read<RawCollection>('content/collection.json'));

const approvedNewport = {
  id: 'lake-tahoe-cover',
  file: 'assets/photos/lake-tahoe-cover.webp',
  width: 1600,
  height: 1200,
  alt: 'Lake Tahoe in winter',
  publicApproved: true,
};

function setup(mode: 'draft' | 'public', data: RawCollection = raw) {
  const media = createMediaAdapter({ catalog, approved: data.media, mode });
  const illustrations = Object.fromEntries(routes.map((r) => [r.route, mediaKeysOf(r, (k) => media.isIllustration(k))]));
  const collection = loadCollection(data, { media, illustrations });
  return { media, collection, siteMap: buildSiteMap(routes, collection) };
}

test('every routes.json layer resolves in the catalog', () => {
  for (const r of routes) for (const g of r.groupsBackToFront) for (const k of g.layers) assert.ok(catalog[k], `${r.route}: ${k}`);
});

test('draft mode lists named draft entries with illustrations kept separate', () => {
  const { collection } = setup('draft');
  const tahoe = collection.trips.find((t) => t.slug === 'lake-tahoe')!;
  assert.equal(tahoe.isDraft, true);
  assert.equal(tahoe.approved.cover, null);
  // No kit drawing of its own, so no sample photo stands in for it.
  assert.equal(tahoe.illustration.cover, null);
  const flog = collection.events.find((e) => e.slug === 'camp-flog-gnaw')!;
  assert.equal(flog.illustration.cover?.id, 'festival-wheel');
  assert.equal(flog.illustration.cover?.illustrative, true);
  assert.equal(flog.approved.favoriteMoment, 'My favorite set was probably Steve Lacy.');
  // An unnamed entry stays hidden.
  const data: RawCollection = structuredClone(raw);
  data.trips.push({ slug: 'unnamed', name: null, date: null, note: null, coverMediaId: null, mediaIds: [], clipId: null, visibility: 'draft' });
  assert.ok(!setup('draft', data).collection.trips.some((t) => t.slug === 'unnamed'));
});

test('public mode hides drafts, illustrations and entries without an approved hero', () => {
  const { collection, siteMap, media } = setup('public');
  assert.equal(collection.all().length, 0);
  assert.equal(media.photo('lake-tahoe-cover', 'newport-pier'), null);
  // Detail links fall back to their section.
  assert.equal(siteMap.resolve('/field-trips/lake-tahoe'), '/field-trips');
  assert.ok(siteMap.has('/music') && siteMap.has('/index'));
});

test('a published entry with an approved hero appears publicly', () => {
  const data: RawCollection = structuredClone(raw);
  data.visibility = 'public';
  data.media = [approvedNewport];
  const t = data.trips.find((x) => x.slug === 'lake-tahoe')!;
  t.visibility = 'public';
  t.coverMediaId = 'lake-tahoe-cover';
  const { collection, siteMap } = setup('public', data);
  assert.deepEqual(collection.trips.map((x) => x.slug), ['lake-tahoe']);
  assert.equal(collection.trips[0].approved.cover?.src, '/assets/photos/lake-tahoe-cover.webp');
  assert.equal(collection.trips[0].illustration.cover, null);
  assert.equal(siteMap.resolve('/field-trips/lake-tahoe'), '/field-trips/lake-tahoe');
});

test('a new trip gets a page from a sibling composition', () => {
  const data: RawCollection = structuredClone(raw);
  data.trips.push({ slug: 'joshua-tree', name: 'Joshua Tree', region: 'California', date: null, note: null, coverMediaId: null, mediaIds: [], clipId: null, visibility: 'draft' });
  const { siteMap } = setup('draft', data);
  const d = siteMap.get('/field-trips/joshua-tree');
  assert.ok(d);
  assert.equal(d.label, 'Joshua Tree');
  assert.equal(d.spec.route, '/field-trips/joshua-tree');
});

test('every section and detail has a direct URL', () => {
  const { siteMap } = setup('draft');
  const paths = siteMap.destinations.map((d) => d.path);
  for (const p of ['/', '/music', '/live', '/field-trips', '/projects', '/photos', '/index', '/studio']) assert.ok(paths.includes(p), p);
  // Every named show, trip and project in the collection gets a page.
  assert.equal(siteMap.destinations.filter((d) => d.kind === 'detail').length, raw.events.length + raw.projects.length + raw.trips.filter((t) => t.name).length);
  assert.ok(siteMap.has('/projects/highlander-hub'));
});

test('aperture mounts use catalog geometry and moving parts record an origin', () => {
  const { media } = setup('draft');
  const board = routes.find((r) => r.route === '/')!;
  const groups = layoutScene(board.groupsBackToFront, { media, photoFor: (k) => media.photo(null, k) });
  const pier = groups[0].layers.find((l) => l.key === 'print-frame')!;
  const [x, y, w, h] = pier.mounts[0].rect;
  assert.ok(Math.abs(x - (28 / 615) * 100 + 0.25) < 0.01 && Math.abs(y - (37 / 453) * 100 + 0.25) < 0.01);
  assert.ok(w > (559 / 615) * 100 && h > (330 / 453) * 100);
  assert.equal(pier.mounts[0].media?.id, 'newport-pier');
  for (const g of groups) {
    if (g.bodyMotion) assert.match(g.bodyOrigin ?? '', /%/);
    for (const l of g.layers) if (l.motion) assert.match(l.origin ?? '', /%/, `${g.recipe}:${l.key}`);
  }
  const strip = groups[5].layers.find((l) => l.key === 'photo-strip')!;
  assert.equal(strip.mounts.length, 4);
});

test('board: six links, tacks on their own layer, lift pivots on the tack', async () => {
  const { media } = setup('draft');
  const { SCENE_OVERRIDES } = await import('../src/data/scene-overrides.ts');
  const board = routes.find((r) => r.route === '/')!;
  const groups = layoutScene(board.groupsBackToFront, { media, photoFor: (k) => media.photo(null, k) }, SCENE_OVERRIDES[board.drawing]);
  assert.deepEqual(
    groups.map((g) => g.action),
    ['/field-trips/newport', '/live', '/music', '/field-trips', '/projects', '/photos'],
  );
  for (const i of [0, 1, 4]) {
    const g = groups[i];
    const pin = g.layers.find((l) => l.key.startsWith('pin-'))!;
    assert.equal(pin.inBody, false, `${g.recipe} pin moves with the paper`);
    assert.equal(g.bodyMotion, 'free-edge');
    const [ox, oy] = (g.bodyOrigin ?? '').split(' ').map(parseFloat);
    assert.ok(Math.abs(ox - (pin.box.left + pin.box.width / 2)) < 0.05 && Math.abs(oy - (pin.box.top + pin.box.height / 2)) < 0.05);
  }
  assert.equal(groups[3].layers.find((l) => l.key === 'passport-cover')?.motion, 'slip');
});

test('photo roll: every photo once, reading order, filters by region', async () => {
  const { photoRoll, filterRoll, filtersFor } = await import('../src/lib/photos.ts');
  const data: RawCollection = structuredClone(raw);
  data.media.push(
    { id: 'rome-cover', file: 'assets/photos/rome-cover.webp', width: 10, height: 10, alt: 'Rome', publicApproved: true },
    { id: 'lake-tahoe-cover', file: 'assets/photos/lake-tahoe-cover.webp', width: 10, height: 10, alt: 'Tahoe', publicApproved: true },
  );
  data.trips.find((t) => t.slug === 'rome')!.coverMediaId = 'rome-cover';
  data.trips.find((t) => t.slug === 'lake-tahoe')!.coverMediaId = 'lake-tahoe-cover';
  const { collection } = setup('draft', data);
  assert.deepEqual(filtersFor(collection).map((f) => f.id), ['all', 'live', 'trips', 'california', 'abroad']);
  const roll = photoRoll(collection);
  const ids = roll.map((r) => r.media.id);
  assert.equal(new Set(ids).size, ids.length, 'no duplicates');
  assert.equal(roll[0].path.startsWith('/live/'), true, 'live memories first');
  assert.deepEqual(filterRoll(roll, 'abroad').map((r) => r.path), ['/field-trips/rome']);
  assert.deepEqual(filterRoll(roll, 'california').map((r) => r.path), ['/field-trips/lake-tahoe']);
  assert.equal(filterRoll(roll, 'trips').length, 2);
  assert.equal(filterRoll(roll, 'all').length, roll.length);
  // Public mode with nothing approved: an empty roll, never illustrations.
  assert.equal(photoRoll(setup('public').collection).length, 0);
});

test('intake: CSV round-trips and imports attach media to their entries in sheet order', async () => {
  const { parseCsv, readIntake, writeIntake, applyImport } = await import('../src/lib/intake.ts');
  assert.deepEqual(parseCsv('a,b\n"x, ""y""",z\n'), [['a', 'b'], ['x, "y"', 'z']]);
  const sheet = readFileSync(new URL('../content/import-assets.csv', import.meta.url), 'utf8');
  const rows = readIntake(sheet);
  assert.equal(rows.length, sheet.trim().split('\n').length - 1, 'one row per sheet line');
  assert.equal(readIntake(writeIntake(rows)).length, rows.length);
  const cover = { ...rows.find((r) => r.mediaId === 'lake-tahoe-cover')!, originalFilename: 'IMG_1.jpg', alt: 'Snow on the lake', publicApproved: true };
  const detail = { ...rows.find((r) => r.mediaId === 'lake-tahoe-detail')!, originalFilename: 'IMG_2.jpg', publicApproved: true };
  const next = applyImport(raw, [
    { row: cover, file: 'assets/photos/lake-tahoe-cover.webp', width: 2400, height: 1600, type: 'image' },
    { row: detail, file: 'assets/photos/lake-tahoe-detail.webp', width: 1600, height: 1600, type: 'image' },
  ]);
  const t = next.trips.find((x) => x.slug === 'lake-tahoe')!;
  assert.equal(t.coverMediaId, 'lake-tahoe-cover');
  assert.deepEqual(t.mediaIds, ['lake-tahoe-detail']);
  assert.equal(next.media.find((m) => m.id === 'lake-tahoe-detail')!.publicApproved, false, 'no alt text → stays private');
  assert.equal(raw.trips.find((x) => x.slug === 'lake-tahoe')!.coverMediaId, null, 'input untouched');
});

test('a project can be public on its repository link alone', () => {
  const data: RawCollection = structuredClone(raw);
  data.visibility = 'public';
  const p = data.projects.find((x) => x.slug === 'flock')!;
  p.visibility = 'public';
  const { collection } = setup('public', data);
  assert.deepEqual(collection.projects.map((x) => x.slug), ['flock']);
  assert.equal(collection.projects[0].approved.repoUrl, 'https://github.com/joshuaiba/flock');
  assert.equal(raw.places?.length, 24);
  assert.ok(raw.places!.every((pl) => Math.abs(pl.lat) <= 90 && Math.abs(pl.lng) <= 180));
});

test('board: the record sits in its sleeve, centered, about a third out', () => {
  const { media } = setup('draft');
  const board = routes.find((r) => r.route === '/')!;
  const [, , sleeve] = layoutScene(board.groupsBackToFront, { media, photoFor: (k) => media.photo(null, k) });
  const jacket = sleeve.layers.find((l) => l.key.startsWith('jacket-'))!.box;
  const disc = sleeve.layers.find((l) => l.key === 'vinyl')!.box;
  const centre = (b: { top: number; height: number }) => b.top + b.height / 2;
  assert.ok(Math.abs(centre(disc) - centre(jacket)) < 0.1, 'vertically centered on the sleeve');
  assert.ok(disc.height < jacket.height, 'no taller than the sleeve');
  const out = (disc.left + disc.width - (jacket.left + jacket.width)) / disc.width;
  assert.ok(out > 0.3 && out < 0.4, `about a third showing (${out.toFixed(2)})`);
});
