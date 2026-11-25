import type { SceneOverrides } from '../lib/scene.ts';

/**
 * Per-drawing adjustments to the default layer recipes, keyed by the route's
 * drawing (so entries that borrow a sibling's composition get them too).
 * Values are fractions of the group box (areas) or percentages (label boxes).
 */
export const SCENE_OVERRIDES: Record<string, SceneOverrides> = {
  // The board (01-board.jpg at 1440 × 900; phone column from 13-mobilea.jpg, left view).
  'design/screens/01-board.jpg': {
    0: { pin: { x: 0.43, y: 0.045, w: 0.085 }, mobile: { width: 90, tilt: -2, align: 'center' } },
    1: { pin: { x: 0.5, y: 0.09, w: 0.085 }, mobile: { width: 74, tilt: 4, align: 'end' } },
    2: { pin: { x: 0.39, y: 0.035, w: 0.11 }, mobile: { width: 96, tilt: -3, align: 'start' } },
    // Cover rides high in the pocket; the pocket runs off the bottom edge.
    3: {
      areas: {
        // Centred on the pocket's notch so the cover sits squarely in its sleeve.
        'passport-cover': { x: 0.105, y: 0, w: 0.86, h: 1.1, ay: 0 },
        'pocket-front': { x: 0.08, y: 0.5, w: 0.91, h: 1.07, ay: 0 },
      },
      mobile: { width: 60, tilt: -3, align: 'center' },
    },
    4: {
      areas: { floppy: { x: -0.08, y: -0.1, w: 0.95, h: 1.1, ax: 0, ay: 0 } },
      pin: { x: 0.45, y: 0.08, w: 0.13 },
      mobile: { width: 46, tilt: -6, align: 'start' },
    },
    5: { mobile: { width: 34, tilt: 4, align: 'end' } },
  },
  // Field trips (06-trips.jpg): Newport print taped to the left page over the
  // map; the contents sit on the right leaf above the Big Bear print.
  'design/screens/06-trips.jpg': {
    1: { label: { left: 56, top: 7, width: 37, height: 54 } },
    2: {
      areas: {
        'print-frame': { x: 0, y: -0.05, w: 1, h: 0.6, ay: 0 },
        'coast-map': { x: 0, y: 0.6, w: 1, h: 0.44, ay: 0 },
      },
    },
  },
  ...Object.fromEntries(
    ['07-newport', '15-huntington', '16-seal', '17-bigbear'].map((name) => [
      `design/screens/${name}.jpg`,
      {
        // Trip pages: title and contents on the left page; the map peeks out
        // from the right page beside the hero print.
        0: {
          label: { left: 6, top: 18, width: 40, height: 66 },
          labelStyle: 'sheet' as const,
          areas: { 'coast-map': { x: 0.56, y: 0.55, w: 0.3, h: 0.36, ax: 0 } },
        },
      },
    ]),
  ),
  // After hours: each souvenir stub overlaps the bottom of its print (03-live.jpg).
  'design/screens/03-live.jpg': {
    0: { areas: { 'ticket-coral': { x: 0.17, y: 0.73, w: 0.8, h: 0.36, ax: 0, ay: 0 } }, mobile: { width: 94, tilt: -2, align: 'center' } },
    1: { areas: { 'ticket-buff': { x: 0.22, y: 0.68, w: 0.76, h: 0.4, ax: 0, ay: 0 } }, mobile: { width: 94, tilt: 2, align: 'center' } },
  },
  // The stage print takes most of the sheet; title, small print and ticket
  // stack in the left column.
  'design/screens/05-daniel.jpg': {
    0: { label: { left: 4.3, top: 4.5, width: 29, height: 20 } },
    1: {
      areas: {
        'print-frame': { x: -0.08, y: 0.045, w: 1.16, h: 0.7, ay: 0 },
        'ticket-buff': { x: -0.06, y: 0.645, w: 1.16, h: 0.4, ax: 0, ay: 0 },
      },
      mobile: { width: 78, tilt: -2, align: 'center' },
    },
    2: { areas: { 'print-frame': { x: -0.04, y: -0.02, w: 1.02, h: 1.1 } }, mobile: { width: 96, tilt: 1, align: 'center' } },
  },
  // The large print fills the liner note under a title band, pinned through
  // its top edge; the strip is two frames long (the rest is cut off in live.css).
  'design/screens/04-flog.jpg': {
    0: {
      areas: { 'print-frame': { x: 0.06, y: 0.235, w: 0.88, h: 0.745, ay: 1 } },
      label: { left: 5, top: 3.5, width: 90, height: 17 },
      pin: { x: 0.5, y: 0.25, w: 0.05 },
    },
    1: { mobile: { width: 94, tilt: 2, align: 'center' } },
    2: { areas: { 'photo-strip': { x: 0, y: 0, w: 1, h: 1.686, ay: 0 } }, mobile: { width: 50, tilt: -3, align: 'center' } },
  },
  // Bio on the upper sheet, cyanotype print lower left (11-index.jpg).
  'design/screens/11-index.jpg': {
    0: { areas: { 'print-frame': { x: 0.1, y: 0.55, w: 0.75, h: 0.47, ax: 0, ay: 1 } }, label: { left: 8, top: 12, width: 86, height: 40 } },
  },
  'design/screens/10-photos.jpg': { 0: { label: { left: 6, top: 6, width: 88, height: 22 } } },
  'design/screens/12-studio.jpg': { 1: { label: { left: 6, top: 8, width: 40, height: 84 } } },
};

export const overridesFor = (drawing: string): SceneOverrides => SCENE_OVERRIDES[drawing] ?? {};
