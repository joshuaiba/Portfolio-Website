/**
 * Listening-room cabinet behaviour (ported from preview/cabinet.js).
 *
 * - Two independent shelves (top tracks, top artists), each a scrollable
 *   ordered list with one button per returned item, in provider order.
 * - Arrow buttons scroll one row at a time; the "More" record fetches the
 *   next page only when asked.
 * - Range switches discard stale responses by revision.
 * - Selecting a record updates the featured jacket and the liner note in one
 *   frame. Disc motion is decorative and never tied to playback.
 */

import {
  DEFAULT_RANGE,
  KINDS,
  RANGE_LABELS,
  SHELF_TITLES,
  appendPage,
  describe,
  examplePage,
  isRange,
  jacketFor,
  jacketUrl,
  selectLabel,
  sleeveStyle,
  type Kind,
  type Range,
  type ShelfItem,
  type ShelfPage,
  type Source,
} from '../lib/shelf.ts';
import { PARCHMENT, sampleTint } from './tint.ts';

export class ShelfError extends Error {
  status: number;
  retryAfter: number | null;
  constructor(status: number, message: string, retryAfter: number | null = null) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export interface ShelfSource {
  kind: Source;
  page(kind: Kind, range: Range, offset: number, signal: AbortSignal): Promise<ShelfPage>;
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });

/**
 * Offline example collection. `?simulate=empty|429|error|slow` exercises the
 * shelf states (example mode only).
 */
export function exampleSource(simulate: string | null): ShelfSource {
  return {
    kind: 'example',
    async page(kind, range, offset, signal) {
      if (simulate === 'slow') await wait(1200, signal);
      if (simulate === '429') throw new ShelfError(429, 'Spotify is rate limiting requests.', 30);
      if (simulate === 'error') throw new ShelfError(502, 'This shelf could not load.');
      if (simulate === 'empty') return { source: 'example', kind, range, items: [], next: null };
      return examplePage(kind, range, offset);
    },
  };
}

/** Server-backed shelves: the published snapshot, or (preview=1) the owner's live data. */
export function httpSource(extra: Record<string, string> = {}, endpoint = '/api/shelf'): ShelfSource {
  return {
    kind: 'spotify',
    async page(kind, range, offset, signal) {
      const url = `${endpoint}?${new URLSearchParams({ kind, range, offset: String(offset), ...extra })}`;
      const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const retry = Number(res.headers.get('retry-after'));
        throw new ShelfError(res.status, body.error ?? 'This shelf could not load.', Number.isFinite(retry) && retry > 0 ? retry : null);
      }
      return body as ShelfPage;
    },
  };
}

const pad = (n: number) => String(n).padStart(2, '0');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}

/**
 * Puts an item's picture on a jacket face. Provider artwork is marked
 * `official` and the face records the item's kind: album covers are shown
 * whole, artist portraits fill the square. The kit's printed jacket stands in
 * when there is no artwork or it fails to load.
 */
function setArt(img: HTMLImageElement, item: ShelfItem) {
  const fallback = jacketUrl(jacketFor(item.id));
  const face = img.closest<HTMLElement>('.face');
  if (face) face.dataset.kind = item.type;
  img.classList.toggle('official', Boolean(item.imageURL));
  img.onerror = item.imageURL
    ? () => {
        img.onerror = null;
        img.classList.remove('official');
        img.src = fallback;
      }
    : null;
  img.src = item.imageURL ?? fallback;
}

interface ShelfState {
  items: ShelfItem[];
  next: number | null;
  busy: boolean;
  controller: AbortController | null;
}

/**
 * Scroll a shelf by one row: forward starts the view at the first record that
 * was cut off; back moves one view width, aligned to a record edge.
 */
export function stepRail(rail: HTMLElement, dir: number) {
  const start = rail.scrollLeft;
  const box = rail.getBoundingClientRect();
  const pad = parseFloat(getComputedStyle(rail).paddingLeft) || 0;
  // List items never move: only the carrier inside one leans or lifts, so
  // these are the true shelf positions, overlap included.
  const lefts = [...rail.children].map((li) => li.getBoundingClientRect().left - box.left + start - pad);
  const widths = [...rail.children].map((li) => li.getBoundingClientRect().width);
  const max = rail.scrollWidth - rail.clientWidth;
  let target: number;
  if (dir > 0) {
    const i = lefts.findIndex((l, n) => l + widths[n] > start + rail.clientWidth - pad + 1);
    target = i < 0 ? max : lefts[i];
  } else {
    const goal = Math.max(0, start - rail.clientWidth + pad * 2);
    target = lefts.find((l) => l >= goal - 1) ?? 0;
  }
  target = Math.max(0, Math.min(max, target));
  rail.scrollTo({ left: target, behavior: reduced() ? 'auto' : 'smooth' });
  // Some engines drop smooth scrolling on snap containers; land on the row anyway.
  setTimeout(() => {
    if (Math.abs(rail.scrollLeft - target) >= 2) rail.scrollTo({ left: target, behavior: 'auto' });
  }, 650);
}

interface ResolvedSource {
  source: ShelfSource;
  note: string;
  attribution: boolean;
}

const EXAMPLE_NOTE = 'Example collection · not real listening data';

/**
 * Which shelves to show: the owner's private live preview (?preview=1, the
 * server checks the session), the published snapshot when one is shared, or
 * the labeled example collection.
 */
export async function resolveSource(root: HTMLElement, params: URLSearchParams): Promise<ResolvedSource> {
  const example = { source: exampleSource(params.get('simulate')), note: EXAMPLE_NOTE, attribution: false };
  if (root.dataset.source === 'example') return example;
  if (params.get('preview') === '1') {
    return { source: httpSource({ preview: '1' }), note: 'Private preview · live from your Spotify · not public', attribution: true };
  }
  try {
    const res = await fetch('/api/music', { headers: { Accept: 'application/json' } });
    const body = res.ok ? ((await res.json()) as { published?: boolean; publishedAt?: string | null }) : null;
    if (body?.published) {
      const date = body.publishedAt ? new Date(body.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
      return { source: httpSource(), note: `From Joshua’s Spotify${date ? ` · updated ${date}` : ''}`, attribution: true };
    }
  } catch {
    // No server (static preview) or offline: fall back to the examples.
  }
  return example;
}

export async function initCabinet(root: HTMLElement, sourceOverride?: ShelfSource) {
  const $ = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = root) => scope.querySelector<T & Element>(sel) as T;
  const params = new URLSearchParams(location.search);
  const resolved: ResolvedSource = sourceOverride
    ? { source: sourceOverride, note: '', attribution: sourceOverride.kind === 'spotify' }
    : await resolveSource(root, params);
  const source = resolved.source;
  if (resolved.note) $('[data-mode]').textContent = resolved.note;
  const attrib = root.querySelector<HTMLElement>('[data-attrib]');
  if (attrib && resolved.attribution) {
    const logo = attrib.querySelector<HTMLImageElement>('img');
    if (logo && !logo.src) logo.src = logo.dataset.src ?? '';
    attrib.hidden = false;
  }

  const featured = $('[data-featured]');
  const jacket = $<HTMLImageElement>('[data-jacket]');
  const spin = $('[data-spin]');
  const label = $('[data-label]');
  const setTint = (colour: string) => label.style.setProperty('--tint', colour);

  // The lamp is fixed in the room: a sleeve nearer the left upright catches
  // more of it. Recomputed when a shelf settles, loads or the window resizes.
  let lightTimer = 0;
  function relight() {
    const cab = root.getBoundingClientRect();
    if (!cab.width) return;
    for (const li of root.querySelectorAll<HTMLElement>('[data-rail] > li:not(.more-slot)')) {
      const r = li.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (r.left + r.width / 2 - cab.left) / cab.width));
      li.style.setProperty('--light', (0.08 - 0.05 * x).toFixed(3));
    }
  }
  const relightSoon = () => {
    clearTimeout(lightTimer);
    lightTimer = window.setTimeout(relight, 140);
  };
  const out = $<HTMLAnchorElement>('[data-out]');
  const live = $('[data-live]');

  const configured = root.dataset.defaultRange;
  const defaultRange: Range = isRange(configured) ? configured : DEFAULT_RANGE;
  let range: Range = isRange(params.get('range')) ? (params.get('range') as Range) : defaultRange;
  let revision = 0;
  let selection = 0;
  let selected: ShelfItem | null = null;
  let spinning: Animation | null = null;
  const shelves = new Map<Kind, ShelfState>();

  // ---- selection: featured jacket + liner note change together ----------
  async function choose(item: ShelfItem, animate = true) {
    const token = ++selection;
    // Preload official artwork so the jacket and note swap in the same frame.
    if (item.imageURL) {
      const probe = new Image();
      probe.src = item.imageURL;
      await probe.decode().catch(() => undefined);
      if (token !== selection) return;
    }
    selected = item;
    setArt(jacket, item);
    // The centre label takes the cover's colour; a late sample for a record
    // that is no longer selected is dropped.
    const art = item.imageURL ?? jacketUrl(jacketFor(item.id));
    void sampleTint(art).then((tint) => {
      if (token === selection) setTint(tint ?? PARCHMENT);
    });
    $('[data-title]').textContent = item.name;
    $('[data-artist]').textContent = item.artist;
    $('[data-meta]').textContent = `${SHELF_TITLES[item.type]} · No. ${pad(item.rank)} · ${RANGE_LABELS[range]}`;
    out.hidden = !item.url;
    if (item.url) out.href = item.url;
    else out.removeAttribute('href');
    root.querySelectorAll<HTMLButtonElement>('.record').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.id === item.id && b.dataset.type === item.type));
    });
    spinning?.cancel();
    spinning = null;
    // The selected record's disc is pulled about 45% clear of its jacket.
    featured.classList.add('pulled');
    if (animate) {
      if (!reduced()) {
        spinning = spin.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(150deg)' }], { duration: 640, easing: 'ease-out' });
        spinning.onfinish = () => {
          spinning = null;
        };
      }
      live.textContent = `${describe(item)} selected`;
    }
  }

  function clearSelection() {
    selection++;
    selected = null;
    spinning?.cancel();
    featured.classList.remove('pulled');
    jacket.classList.remove('official');
    jacket.onerror = null;
    jacket.src = jacketUrl('moon');
    setTint(PARCHMENT);
    $('[data-title]').textContent = 'Choose a record';
    $('[data-artist]').textContent = '';
    $('[data-meta]').textContent = RANGE_LABELS[range];
    out.hidden = true;
  }

  // ---- shelves ---------------------------------------------------------
  function recordButton(item: ShelfItem, index: number) {
    const li = el('li');
    li.style.cssText = sleeveStyle(item.id, index);
    const b = el('button', 'record');
    b.type = 'button';
    b.dataset.id = item.id;
    b.dataset.type = item.type;
    b.setAttribute('aria-pressed', String(selected?.id === item.id && selected.type === item.type));
    b.setAttribute('aria-label', selectLabel(item));
    // Artwork only: the name, artist and link live in the liner note. Same
    // structure as Cabinet.astro: carrier (leans, lifts) > face (mask) > image.
    const carrier = el('span', 'carrier');
    const face = el('span', 'face');
    const img = el('img');
    img.alt = '';
    img.width = 640;
    img.height = 640;
    img.loading = 'lazy';
    img.decoding = 'async';
    face.append(img);
    carrier.append(face);
    setArt(img, item);
    b.append(carrier);
    b.addEventListener('click', () => void choose(item));
    li.append(b);
    return li;
  }

  function status(rack: HTMLElement, message: string, retry?: () => void, retryAfter?: number | null) {
    const p = $('[data-status]', rack);
    p.replaceChildren(message);
    if (retry) {
      const b = el('button', 'retry', 'Try again');
      b.type = 'button';
      b.addEventListener('click', retry);
      if (retryAfter) {
        // Respect the provider's Retry-After before offering another request.
        b.disabled = true;
        setTimeout(() => {
          b.disabled = false;
        }, retryAfter * 1000);
      }
      p.append(' ', b);
    }
  }

  function updateNav(rack: HTMLElement) {
    const rail = $('[data-rail]', rack);
    const [prev, next] = rack.querySelectorAll<HTMLButtonElement>('[data-step]');
    prev.disabled = rail.scrollLeft <= 2;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
    // A shelf that fits needs no arrows.
    $('[data-nav]', rack).hidden = rail.scrollWidth <= rail.clientWidth + 1;
  }

  async function load(kind: Kind, offset: number, rev: number) {
    const rack = $(`[data-rack="${kind}"]`);
    const rail = $('[data-rail]', rack);
    const state = shelves.get(kind)!;
    if (state.busy) return;
    state.busy = true;
    state.controller = new AbortController();
    rail.setAttribute('aria-busy', 'true');
    rail.querySelector('.more-slot')?.remove();
    status(rack, offset ? `Loading more ${kind}…` : '');
    try {
      const page = await source.page(kind, range, offset, state.controller.signal);
      if (rev !== revision) return;
      const before = state.items.length;
      state.items = appendPage(state.items, page);
      state.next = page.next;
      const fresh = state.items.slice(before);
      rail.append(...fresh.map((item, i) => recordButton(item, before + i)));
      if (state.next !== null) {
        const li = el('li', 'more-slot');
        const more = el('button', 'more', `More ${kind}`);
        more.type = 'button';
        more.dataset.more = String(state.next);
        more.addEventListener('click', () => {
          const target = state.items.length;
          void load(kind, state.next!, revision).then(() => {
            // Move focus to the first new record so keyboard users continue in place.
            rail.querySelectorAll<HTMLButtonElement>('.record')[target]?.focus();
          });
        });
        li.append(more);
        rail.append(li);
      }
      status(rack, state.items.length ? '' : `No ${kind} returned for ${RANGE_LABELS[range]}.`);
      if (offset && fresh.length) live.textContent = `${fresh.length} more ${kind} loaded`;
    } catch (e) {
      if (rev !== revision || (e instanceof DOMException && e.name === 'AbortError')) return;
      const err = e as ShelfError;
      const wait = err.retryAfter ? ` Available again in ${err.retryAfter} s.` : '';
      // "Try again" repeats this exact page, so a failed "More" keeps its place.
      status(rack, `${err.message ?? 'This shelf could not load.'}${wait}`, () => void load(kind, offset, revision), err.retryAfter);
    } finally {
      if (rev === revision) {
        state.busy = false;
        rail.removeAttribute('aria-busy');
        updateNav(rack);
        relight();
      }
    }
  }

  async function draw() {
    const rev = ++revision;
    for (const s of shelves.values()) s.controller?.abort();
    clearSelection();
    root.dataset.range = range;
    root.querySelectorAll<HTMLButtonElement>('[data-range]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.range === range)));
    for (const kind of KINDS) {
      shelves.set(kind, { items: [], next: null, busy: false, controller: null });
      const rack = $(`[data-rack="${kind}"]`);
      $('[data-rail]', rack).replaceChildren();
      $('[data-rail]', rack).scrollLeft = 0;
    }
    await Promise.all(KINDS.map((k) => load(k, 0, rev)));
    if (rev !== revision) return;
    const first = shelves.get('tracks')!.items[0] ?? shelves.get('artists')!.items[0];
    if (first) await choose(first, false);
    else live.textContent = `Nothing on the shelves for ${RANGE_LABELS[range]}.`;
  }

  // ---- wiring ----------------------------------------------------------
  root.querySelector('[data-ranges]')!.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-range]');
    const next = b?.dataset.range;
    if (!isRange(next) || next === range) return;
    range = next;
    const url = new URL(location.href);
    if (range === defaultRange) url.searchParams.delete('range');
    else url.searchParams.set('range', range);
    history.replaceState(null, '', url);
    void draw();
  });

  for (const rack of root.querySelectorAll<HTMLElement>('[data-rack]')) {
    const rail = $('[data-rail]', rack);
    rack.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) =>
      b.addEventListener('click', () => stepRail(rail, Number(b.dataset.step))),
    );
    rail.addEventListener(
      'scroll',
      () => {
        updateNav(rack);
        relightSoon();
      },
      { passive: true },
    );
    // Arrow keys move between records on a shelf; Home/End jump to its ends.
    rail.addEventListener('keydown', (e) => {
      const buttons = [...rail.querySelectorAll<HTMLButtonElement>('button')];
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (i < 0) return;
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const target = buttons[Math.max(0, Math.min(buttons.length - 1, to))];
      target.focus();
      target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
    });
  }

  addEventListener(
    'resize',
    () => {
      root.querySelectorAll<HTMLElement>('[data-rack]').forEach(updateNav);
      relightSoon();
    },
    { passive: true },
  );
  root.classList.add('is-live');
  void draw();

  return { draw, get range() { return range; }, get selected() { return selected; } };
}
