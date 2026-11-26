import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EXAMPLE_TOTAL,
  JACKETS,
  RANGES,
  appendPage,
  describe,
  examplePage,
  isRange,
  jacketFor,
  selectLabel,
  sleevePose,
  sleeveStyle,
  LEANS,
  type ShelfItem,
} from '../src/lib/shelf.ts';
import { dominantTint } from '../src/scripts/tint.ts';

test('jackets are chosen deterministically by item id', () => {
  assert.equal(jacketFor('4uLU6hMCjMI75M1A2tKUQC'), jacketFor('4uLU6hMCjMI75M1A2tKUQC'));
  const used = new Set(Array.from({ length: 200 }, (_, i) => jacketFor(`id-${i}`)));
  assert.equal(used.size, JACKETS.length, 'every original jacket is reachable');
  for (const j of JACKETS) {
    const sleeve = JSON.parse(readFileSync(new URL('../assets/catalog.json', import.meta.url), 'utf8'))[`jacket-${j}`];
    assert.ok(sleeve, `jacket-${j} exists in the catalog`);
  }
});

test('example pages keep rank order, page with next offsets and end with null', () => {
  for (const range of RANGES) {
    let items: ShelfItem[] = [];
    let next: number | null = 0;
    let pages = 0;
    while (next !== null) {
      const page = examplePage('tracks', range, next);
      assert.equal(page.source, 'example');
      items = appendPage(items, page);
      next = page.next;
      pages++;
    }
    assert.equal(items.length, EXAMPLE_TOTAL);
    assert.deepEqual(items.map((i) => i.rank), Array.from({ length: EXAMPLE_TOTAL }, (_, i) => i + 1));
    assert.ok(pages > 1, 'more than one page, so continuation is exercised');
    assert.ok(items.every((i) => i.url === null && i.imageURL === null), 'examples never pose as Spotify items');
  }
  assert.notEqual(examplePage('tracks', 'short_term').items[0].id, examplePage('tracks', 'long_term').items[0].id);
  assert.notEqual(examplePage('tracks', 'medium_term').items[0].id, examplePage('artists', 'medium_term').items[0].id);
});

test('appending pages preserves provider order and drops repeats', () => {
  const a = (id: string, rank: number): ShelfItem => ({ id, type: 'artists', name: id, artist: '', rank, imageURL: null, url: null });
  const merged = appendPage([a('x', 1), a('y', 2)], { items: [a('y', 3), a('z', 4), a('z', 5)] });
  assert.deepEqual(merged.map((i) => i.id), ['x', 'y', 'z']);
});

test('ranges and descriptions', () => {
  assert.ok(isRange('medium_term') && !isRange('lifetime') && !isRange(null));
  const t = examplePage('tracks', 'medium_term').items[2];
  assert.match(describe(t), /^Track 3, .+ by Example artist \d\d$/);
  assert.match(describe(examplePage('artists', 'medium_term').items[0]), /^Artist 1, Studio artist \d\d$/);
});

test('shelf records are named for selection, without ranks', () => {
  const track = examplePage('tracks', 'short_term').items[0];
  const artist = examplePage('artists', 'short_term').items[0];
  assert.equal(selectLabel(track), `Select ${track.name} by ${track.artist}`);
  assert.equal(selectLabel(artist), `Select ${artist.name}`);
});

test('sleeves lean the same way every time, and the first stands straight on top', () => {
  assert.deepEqual(sleevePose('abc', 0), { z: 200, lean: 0, pivot: '100%' });
  const poses = Array.from({ length: 40 }, (_, i) => sleevePose(`id-${i}`, i + 1));
  assert.ok(poses.every((p) => (LEANS as readonly number[]).includes(p.lean) && Math.abs(p.lean) <= 1.1));
  assert.ok(poses.every((p) => p.pivot === (p.lean >= 0 ? '100%' : '0%')), 'a sleeve turns on the corner it rests on');
  assert.ok(poses.every((p, i) => i === 0 || p.z < poses[i - 1].z), 'earlier records lie on top');
  assert.ok(new Set(poses.map((p) => p.lean)).size > 3, 'the row is not uniform');
  assert.equal(sleeveStyle('id-7', 3), sleeveStyle('id-7', 3));
  assert.match(sleeveStyle('id-7', 3), /^--z:197;--lean:-?[\d.]+deg;--pivot:(0|100)%$/);
});

test('the disc label takes the cover\'s dominant hue, softened, or stays neutral', () => {
  const px = (rgba: number[], n: number) => Array.from({ length: n }, () => rgba).flat();
  // Mostly saturated blue, some red, some near-black and transparent pixels.
  const tint = dominantTint([...px([20, 40, 200, 255], 300), ...px([200, 30, 30, 255], 60), ...px([5, 5, 5, 255], 200), ...px([0, 255, 0, 0], 100)])!;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16));
  assert.ok(b > r && b > g, 'blue wins');
  assert.ok(b < 200 && r > 60, 'pulled toward warm grey, never a pure ink');
  assert.equal(dominantTint(px([128, 128, 128, 255], 200)), null, 'a grey cover has no hue');
  assert.equal(dominantTint(px([255, 255, 255, 255], 200)), null);
  assert.equal(dominantTint([]), null);
});
