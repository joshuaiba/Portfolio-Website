/**
 * Scene layout: turns one routes.json group into positioned layers.
 *
 * Coordinates follow build/layers.md:
 *  - Group boxes are percentages [left, top, width, height] of a 1440 × 900
 *    desktop viewport (masthead included).
 *  - Inside a group, every layer gets a box in percentages of that group,
 *    painted in listed order (back to front).
 *  - Photos listed before a print-frame, monitor, photo-strip or film-strip
 *    are mounted behind that cutout's transparent apertures.
 *  - Every moving part records its CSS transform-origin.
 *
 * Recipes mirror the scene table in build/layers.md. A page can override any
 * layer's area or the label slot through `SceneOverrides`.
 */

import type { Media, MediaAdapter, Rect } from './media.ts';
import type { RouteGroup } from './routes.ts';

export const STAGE = { width: 1440, height: 900 } as const;

export type Motion = 'free-edge' | 'slip' | 'hinge' | 'disc' | 'file-tab' | null;
export type Role = 'body' | 'fastener' | 'frame' | 'photo' | 'shelf' | 'sheet';
export type Recipe =
  | 'print'
  | 'ticket'
  | 'sleeve'
  | 'passport'
  | 'floppy'
  | 'strip'
  | 'contact'
  | 'monitor'
  | 'files'
  | 'case'
  | 'journal'
  | 'rack'
  | 'sheet'
  | 'loose';

/** Percentages of the group box. */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Fractions (0–1) of the group box, plus alignment of the fitted asset. */
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
  ax?: number;
  ay?: number;
  /** Stretch to the area instead of preserving the asset's aspect ratio. */
  stretch?: boolean;
}

export interface Mount {
  media: Media | null;
  /** Aperture in percentages of the frame, extended by ~1.5 px to hide seams. */
  rect: Rect;
  /** Catalog key this mount stands in for (stable across approved/illustrative). */
  slot: string;
}

export interface PlacedLayer {
  key: string;
  media: Media;
  role: Role;
  box: Box;
  z: number;
  motion: Motion;
  /** CSS transform-origin for moving parts; null for parts that never move. */
  origin: string | null;
  mounts: Mount[];
  /** A non-rotating highlight that travels with this layer (vinyl glint). */
  glint: Media | null;
  /** Inside the group's moving paper wrapper (lifts with it). */
  inBody: boolean;
  /** Drawn mirrored (a file folder with its tab on the other side). */
  mirror?: boolean;
}

export type LabelStyle = 'script' | 'ticket' | 'cover' | 'sticker' | 'sheet' | 'leaf' | 'shelf' | 'screen';

export interface LabelSlot {
  box: Box;
  style: LabelStyle;
}

export interface SceneGroup {
  index: number;
  recipe: Recipe;
  /** Stage percentages [left, top, width, height]. */
  stage: Rect;
  /** Width / height of the group box at 1440 × 900. */
  aspect: number;
  tilt: number;
  action: string | null;
  layers: PlacedLayer[];
  label: LabelSlot | null;
  bodyMotion: Motion;
  bodyOrigin: string | null;
  discText: string | null;
  mobile: MobileLayout;
}

export interface MobileLayout {
  /** Width as a percentage of the column. */
  width?: number;
  /** Tilt in degrees below 768 px (defaults to the desktop tilt). */
  tilt?: number;
  align?: 'start' | 'center' | 'end';
}

export interface GroupOverride {
  areas?: Record<string, Area>;
  label?: Box | null;
  labelStyle?: LabelStyle;
  /** Fastener anchor on its target, as fractions (x, y) and width. */
  pin?: { x: number; y: number; w?: number };
  /** Printed text on the record label; it turns with the disc. */
  discText?: string;
  /** Layer ids (e.g. "folder-closed:0") drawn mirrored. */
  mirror?: string[];
  mobile?: MobileLayout;
}

export type SceneOverrides = Record<number, GroupOverride>;

export interface LayoutContext {
  media: MediaAdapter;
  /** Resolve the photograph shown for a media key on this page. */
  photoFor(key: string): Media | null;
}

const FRAMES = new Set(['print-frame', 'monitor', 'photo-strip', 'film-strip']);
const FASTENERS = new Set(['pin-nickel', 'pin-brass', 'tape', 'clip-wire', 'clip-bulldog', 'corner-mount', 'pencil']);
const SHEETS = new Set(['liner-note', 'index-card']);
const SEAM = 0.25; // percent of frame size added on each side of an aperture
const SLEEVE_PEEK = 0.36; // share of a record's width showing outside its sleeve

export function recipeOf(layers: string[]): Recipe {
  const has = (k: string) => layers.includes(k);
  const any = (p: string) => layers.some((l) => l.startsWith(p));
  if (has('shelf-lip')) return 'rack';
  if (has('journal-spread')) return 'journal';
  if (has('passport-cover')) return 'passport';
  if (has('vinyl')) return 'sleeve';
  if (has('monitor')) return 'monitor';
  if (has('film-strip')) return 'contact';
  if (has('photo-strip')) return 'strip';
  if (has('folder-open')) return 'case';
  if (has('folder-closed')) return 'files';
  if (layers.some((l) => SHEETS.has(l))) return 'sheet';
  if (has('print-frame')) return 'print';
  if (any('ticket-')) return 'ticket';
  if (has('floppy')) return 'floppy';
  return 'loose';
}

function fit(media: Media, a: Area, aspect: number): Box {
  if (a.stretch) return { left: a.x * 100, top: a.y * 100, width: a.w * 100, height: a.h * 100 };
  // Work in box-width units: the box is 1 wide and 1/aspect tall.
  const areaW = a.w;
  const areaH = a.h / aspect;
  const r = media.width / media.height;
  const [w, h] = areaW / areaH > r ? [areaH * r, areaH] : [areaW, areaW / r];
  const ax = a.ax ?? 0.5;
  const ay = a.ay ?? 0.5;
  return {
    left: (a.x + (areaW - w) * ax) * 100,
    top: (a.y + (a.h - h * aspect) * ay) * 100,
    width: w * 100,
    height: h * aspect * 100,
  };
}

/** Place a fastener centred at (x, y) of a target box, `w` of its width. */
function attach(media: Media, target: Box, x: number, y: number, w: number, aspect: number): Box {
  const width = target.width * w;
  const height = (width / (media.width / media.height)) * aspect;
  return {
    left: target.left + target.width * x - width / 2,
    top: target.top + target.height * y - height / 2,
    width,
    height,
  };
}

const pct = (b: Box, x: number, y: number) => `${round(((x - b.left) / b.width) * 100)}% ${round(((y - b.top) / b.height) * 100)}%`;
const center = (b: Box): [number, number] => [b.left + b.width / 2, b.top + b.height / 2];
const round = (n: number) => Math.round(n * 100) / 100;
const roundBox = (b: Box): Box => ({ left: round(b.left), top: round(b.top), width: round(b.width), height: round(b.height) });
const FULL: Box = { left: 0, top: 0, width: 100, height: 100 };

const inside = (b: Box, x: number, y: number, w: number, h: number): Box => ({
  left: b.left + b.width * x,
  top: b.top + b.height * y,
  width: b.width * w,
  height: b.height * h,
});

export function layoutGroup(group: RouteGroup, index: number, ctx: LayoutContext, override: GroupOverride = {}): SceneGroup {
  const [, , gw, gh] = group.boxPercent;
  const aspect = (gw * STAGE.width) / (gh * STAGE.height);
  const recipe = recipeOf(group.layers);
  const keys = group.layers;
  const has = (k: string) => keys.includes(k);
  const placed: PlacedLayer[] = [];
  const area = (key: string, fallback: Area): Area => override.areas?.[key] ?? fallback;
  let label: LabelSlot | null = null;
  let bodyMotion: Motion = null;
  let bodyOrigin: string | null = null;

  // Collect photos waiting for the next frame.
  let pending: string[] = [];
  const frameTargets: Box[] = [];

  const add = (key: string, role: Role, box: Box, extra: Partial<PlacedLayer> = {}): PlacedLayer => {
    const layer: PlacedLayer = {
      key,
      media: ctx.media.prop(key),
      role,
      box: roundBox(box),
      z: placed.length,
      motion: null,
      origin: null,
      mounts: [],
      glint: null,
      inBody: role !== 'fastener',
      ...extra,
    };
    placed.push(layer);
    return layer;
  };

  const mountsFor = (frameKey: string, photos: string[]): Mount[] => {
    const apertures = ctx.media.prop(frameKey).apertures;
    return apertures.map((rect, i) => {
      const slot = photos[i];
      const [x, y, w, h] = rect;
      return {
        slot: slot ?? '',
        media: slot ? ctx.photoFor(slot) : null,
        rect: [round(x - SEAM), round(y - SEAM), round(w + SEAM * 2), round(h + SEAM * 2)] as Rect,
      };
    });
  };

  // Default areas for the primary objects in each recipe.
  const primary: Record<Recipe, (key: string) => Area | null> = {
    print: (k) =>
      k === 'print-frame'
        ? has('coast-map')
          ? { x: 0.18, y: 0, w: 0.82, h: 0.78, ay: 0 }
          : keys.some((l) => l.startsWith('ticket-'))
            ? { x: 0, y: 0, w: 1, h: 0.8, ay: 0 }
            : { x: 0, y: 0, w: 1, h: 1 }
        : k.startsWith('ticket-')
          ? { x: 0.38, y: 0.66, w: 0.62, h: 0.34, ax: 1, ay: 1 }
          : k === 'coast-map'
            ? { x: 0, y: 0.48, w: 0.45, h: 0.52, ax: 0, ay: 1 }
            : null,
    ticket: () => ({ x: 0, y: 0, w: 1, h: 1 }),
    sleeve: (k) =>
      k === 'vinyl' ? { x: 0.3, y: 0.05, w: 0.7, h: 0.9, ax: 1 } : k.startsWith('jacket-') ? { x: 0, y: 0, w: 0.72, h: 1, ax: 0 } : null,
    passport: (k) =>
      k === 'passport-cover'
        ? { x: 0.12, y: 0, w: 0.76, h: 0.82, ay: 0 }
        : k === 'pocket-front'
          ? { x: 0.04, y: 0.4, w: 0.92, h: 0.6, ay: 1 }
          : null,
    floppy: () => ({ x: 0, y: 0, w: 1, h: 1 }),
    strip: () => ({ x: 0, y: 0, w: 1, h: 1 }),
    contact: () => null, // handled below
    monitor: () => ({ x: 0, y: 0, w: 1, h: 1 }),
    files: () => null, // handled below
    case: (k) => (k === 'folder-open' ? { x: 0, y: 0.06, w: 1, h: 0.94, stretch: true } : null),
    journal: (k) => (k === 'journal-spread' ? { x: 0, y: 0, w: 1, h: 1 } : null),
    rack: () => null, // handled below
    sheet: (k) =>
      SHEETS.has(k)
        ? { x: 0, y: 0, w: 1, h: 1, stretch: true }
        : k === 'print-frame'
          ? { x: 0.46, y: 0.12, w: 0.5, h: 0.8, ax: 1 }
          : k === 'envelope-front'
            ? { x: 0, y: 0.5, w: 1, h: 0.5, ay: 1 }
            : null,
    loose: () => ({ x: 0, y: 0, w: 1, h: 1 }),
  };

  // --- Recipes that lay out a repeated object -----------------------------
  if (recipe === 'contact') {
    const photos = keys.filter((k) => ctx.media.has(k) && ctx.media.isIllustration(k));
    const per = ctx.media.prop('film-strip').apertures.length || 2;
    const count = Math.max(1, Math.ceil(photos.length / per));
    for (let i = 0; i < count; i++) {
      const box = fit(ctx.media.prop('film-strip'), area(`film-strip:${i}`, { x: i / count, y: 0, w: 1 / count, h: 1 }), aspect);
      add('film-strip', 'frame', box, { mounts: mountsFor('film-strip', photos.slice(i * per, i * per + per)) });
    }
  } else if (recipe === 'rack') {
    const jackets = keys.filter((k) => k.startsWith('jacket-'));
    const slot = 1 / jackets.length;
    jackets.forEach((k, i) => {
      add(k, 'body', fit(ctx.media.prop(k), area(`${k}:${i}`, { x: i * slot + slot * 0.08, y: 0, w: slot * 0.84, h: 0.9, ay: 1 }), aspect));
    });
    add('shelf-lip', 'shelf', { left: 0, top: 90, width: 100, height: 10 });
  } else if (recipe === 'files') {
    const folders = keys.filter((k) => k === 'folder-closed');
    const n = folders.length;
    const step = { x: 0.07, y: 0.1 };
    folders.forEach((k, i) => {
      const a = area(`${k}:${i}`, { x: i * step.x, y: i * step.y, w: 1 - (n - 1) * step.x, h: n > 1 ? 1 - (n - 1) * step.y : 0.6, ay: 0 });
      add(k, 'body', fit(ctx.media.prop(k), a, aspect), { motion: 'file-tab', origin: '50% 100%', mirror: override.mirror?.includes(`${k}:${i}`) });
    });
    const top = placed[placed.length - 1]?.box ?? FULL;
    if (has('envelope-front')) add('envelope-front', 'body', fit(ctx.media.prop('envelope-front'), area('envelope-front', { x: 0, y: 0.55, w: 1, h: 0.45, ay: 1 }), aspect));
    if (has('divider-tab')) add('divider-tab', 'fastener', attach(ctx.media.prop('divider-tab'), top, 0.3, 0.02, 0.5, aspect));
    label = { box: inside(top, 0.1, 0.18, 0.8, 0.5), style: 'sheet' };
  } else {
    // --- Generic pass: listed order, back to front ------------------------
    for (const key of keys) {
      if (!ctx.media.has(key)) throw new Error(`Route layer "${key}" is missing from assets/catalog.json`);
      if (ctx.media.isIllustration(key)) {
        pending.push(key);
        continue;
      }
      if (FASTENERS.has(key) || key === 'vinyl-glint' || (key === 'divider-tab' && recipe === 'case')) continue; // after bodies
      const a = primary[recipe](key) ?? { x: 0, y: 0, w: 1, h: 1 };
      const box = fit(ctx.media.prop(key), area(key, a), aspect);
      if (FRAMES.has(key)) {
        add(key, 'frame', box, { mounts: mountsFor(key, pending) });
        frameTargets.push(box);
        pending = [];
      } else if (SHEETS.has(key) && recipe === 'sheet') {
        add(key, 'sheet', box);
      } else if (key === 'vinyl') {
        add(key, 'body', box, {
          motion: 'disc',
          origin: '50% 50%',
          glint: has('vinyl-glint') ? ctx.media.prop('vinyl-glint') : null,
          inBody: false,
        });
      } else if (key === 'passport-cover') {
        add(key, 'body', box, { motion: 'slip', origin: '50% 100%', inBody: false });
      } else if (key === 'journal-leaf') {
        const spread = placed.find((l) => l.key === 'journal-spread')?.box ?? FULL;
        const leafArea = { x: (spread.left + spread.width * 0.5) / 100, y: spread.top / 100, w: (spread.width * 0.49) / 100, h: spread.height / 100, ax: 0 };
        add(key, 'body', fit(ctx.media.prop(key), area(key, leafArea), aspect), { motion: 'hinge', origin: '0% 50%' });
      } else if (key === 'coast-map' && recipe === 'journal') {
        const spread = placed.find((l) => l.key === 'journal-spread')?.box ?? FULL;
        const m = ctx.media.prop(key);
        add(key, 'body', override.areas?.[key] ? fit(m, override.areas[key], aspect) : attach(m, spread, 0.24, 0.72, 0.36, aspect));
      } else {
        add(key, 'body', box);
      }
    }
    // Loose photos with no frame after them get mounted as plain prints.
    for (const key of pending) {
      const m = ctx.photoFor(key);
      if (!m) continue;
      const box = fit(m, area(key, { x: 0.05, y: 0.05, w: 0.9, h: 0.9 }), aspect);
      placed.push({ key, media: m, role: 'photo', box: roundBox(box), z: placed.length, motion: null, origin: null, mounts: [], glint: null, inBody: true });
    }
  }

  // --- A record sits in its sleeve: same height, centered, a quarter out ----
  if (recipe === 'sleeve' && !override.areas?.vinyl) {
    const jacket = placed.find((l) => l.key.startsWith('jacket-'));
    const disc = placed.find((l) => l.key === 'vinyl');
    if (jacket && disc) {
      const r = disc.media.width / disc.media.height;
      const h = jacket.box.height * 0.94;
      const w = (r * h) / aspect;
      disc.box = roundBox({
        left: jacket.box.left + jacket.box.width - w * (1 - SLEEVE_PEEK),
        top: jacket.box.top + (jacket.box.height - h) / 2,
        width: w,
        height: h,
      });
    }
  }

  // --- Fasteners and accessories, attached to the object they hold --------
  const target =
    (recipe === 'sheet' && placed.find((l) => l.role === 'sheet')?.box) ||
    (recipe === 'sleeve' && placed.find((l) => l.key.startsWith('jacket-'))?.box) ||
    (recipe === 'passport' && placed.find((l) => l.key === 'pocket-front')?.box) ||
    frameTargets[0] ||
    placed.find((l) => l.role === 'sheet' || l.role === 'body' || l.role === 'frame')?.box ||
    FULL;

  let anchor: [number, number] | null = null;
  for (const key of keys) {
    if (!FASTENERS.has(key) && !(key === 'divider-tab' && recipe === 'case')) continue;
    const m = ctx.media.prop(key);
    if (override.areas?.[key]) {
      const l = add(key, 'fastener', fit(m, override.areas[key], aspect));
      anchor ??= center(l.box);
      continue;
    }
    let box: Box;
    switch (key) {
      case 'pin-nickel':
      case 'pin-brass': {
        if (override.pin) {
          box = attach(m, target, override.pin.x, override.pin.y, override.pin.w ?? 0.09, aspect);
          anchor ??= center(box);
          break;
        }
        const at: [number, number] =
          recipe === 'ticket' ? [0.5, 0.09] : recipe === 'sleeve' ? [0.44, 0.08] : recipe === 'floppy' ? [0.5, 0.1] : recipe === 'sheet' ? [0.5, 0.06] : [0.5, 0.04];
        box = attach(m, target, at[0], at[1], recipe === 'floppy' ? 0.13 : recipe === 'sheet' ? 0.08 : 0.09, aspect);
        anchor ??= center(box);
        break;
      }
      case 'tape':
        // Passport: centred on the cover's top edge where it rests (the slip sits 6% low); passport.css moves the two together.
        box = recipe === 'passport'
          ? attach(m, placed.find((l) => l.key === 'passport-cover')?.box ?? target, 0.5, 0.06, 0.38, aspect)
          : attach(m, target, 0.5, 0.0, recipe === 'strip' ? 0.5 : 0.32, aspect);
        anchor ??= center(box);
        break;
      case 'clip-bulldog':
        box = attach(m, target, 0.45, 0.0, 0.16, aspect);
        anchor ??= center(box);
        break;
      case 'clip-wire':
        box = attach(m, frameTargets[0] ?? target, 0.12, 0.04, 0.07, aspect);
        break;
      case 'corner-mount':
        box = attach(m, frameTargets[0] ?? target, 0.08, 0.08, 0.22, aspect);
        break;
      case 'pencil':
        box = fit(m, { x: 0.92, y: 0.15, w: 0.06, h: 0.72 }, aspect);
        break;
      case 'divider-tab':
        box = attach(m, target, 0.22, 0.04, 0.3, aspect);
        break;
      default:
        box = attach(m, target, 0.5, 0.05, 0.1, aspect);
    }
    add(key, 'fastener', box);
  }

  // Pinned or taped paper lifts about its fastener; the fastener stays still.
  if (anchor && ['print', 'ticket', 'floppy', 'strip', 'sheet'].includes(recipe)) {
    bodyMotion = 'free-edge';
    bodyOrigin = pct(FULL, anchor[0], anchor[1]);
  }

  // --- Live text label slot ------------------------------------------------
  const find = (pred: (l: PlacedLayer) => boolean) => placed.find(pred)?.box;
  if (!label) {
    switch (recipe) {
      case 'print': {
        const ticket = find((l) => l.key.startsWith('ticket-'));
        const frame = frameTargets[0];
        if (ticket) label = { box: inside(ticket, 0.06, 0.12, 0.66, 0.76), style: 'ticket' };
        else if (frame) label = { box: inside(frame, 0.5, 0.83, 0.46, 0.14), style: 'script' };
        break;
      }
      case 'ticket': {
        const t = find((l) => l.key.startsWith('ticket-')) ?? FULL;
        label = { box: inside(t, 0.06, 0.12, 0.66, 0.74), style: 'ticket' };
        break;
      }
      case 'passport': {
        const c = find((l) => l.key === 'passport-cover') ?? FULL;
        // Upper cover only: the pocket hides the lower half at rest.
        label = { box: inside(c, 0.08, 0.06, 0.84, 0.34), style: 'cover' };
        break;
      }
      case 'floppy': {
        const f = find((l) => l.key === 'floppy') ?? FULL;
        label = { box: inside(f, 0.2, 0.5, 0.6, 0.28), style: 'sticker' };
        break;
      }
      case 'sheet': {
        const s = find((l) => l.role === 'sheet') ?? FULL;
        label = frameTargets[0]
          ? { box: inside(s, 0.07, 0.1, 0.38, 0.8), style: 'sheet' }
          : { box: inside(s, 0.07, 0.1, 0.86, 0.8), style: 'sheet' };
        break;
      }
      case 'case': {
        const f = find((l) => l.key === 'folder-open') ?? FULL;
        label = { box: inside(f, 0.05, 0.1, 0.4, 0.8), style: 'sheet' };
        break;
      }
      case 'journal': {
        const leaf = find((l) => l.key === 'journal-leaf');
        if (leaf) label = { box: inside(leaf, 0.12, 0.1, 0.76, 0.8), style: 'leaf' };
        break;
      }
      default:
        label = null;
    }
  }
  if (override.label !== undefined) label = override.label ? { box: override.label, style: override.labelStyle ?? label?.style ?? 'script' } : null;
  else if (override.labelStyle && label) label = { ...label, style: override.labelStyle };

  return {
    index,
    recipe,
    stage: group.boxPercent,
    aspect: round(aspect * 1000) / 1000,
    tilt: group.tiltDegrees,
    action: group.action ?? null,
    layers: placed,
    label: label ? { ...label, box: roundBox(label.box) } : null,
    bodyMotion,
    bodyOrigin,
    discText: override.discText ?? null,
    mobile: override.mobile ?? {},
  };
}

export function layoutScene(groups: RouteGroup[], ctx: LayoutContext, overrides: SceneOverrides = {}): SceneGroup[] {
  return groups.map((g, i) => layoutGroup(g, i, ctx, overrides[i]));
}
