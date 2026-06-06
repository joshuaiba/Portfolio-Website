// EDIT THIS FILE to change planets, their orbits, or their surface features.
//
// Orbital elements (a / ecc / incl / node / periArg) follow real planets in our
// solar system. a is the semi-major axis in SVG units (the canvas is 1000x1000).
// Surface `features` are layered on top of the body, all positions/sizes are
// expressed as proportions of `size` so editing a value moves the feature
// predictably regardless of planet scale.

export const SUN_R = 38;

// Sized to stay well within Saturn's own orbital lane.
// ri/ro are multiples of the planet's radius.
export const RING_BANDS = [
  { ri: 1.16, ro: 1.30, op: 0.25, color: '#8a6a40' }, // C ring
  { ri: 1.33, ro: 1.48, op: 0.55, color: '#d4a878' }, // B ring
  { ri: 1.51, ro: 1.54, op: 0.08, color: '#3a2a18' }, // Cassini division
  { ri: 1.57, ro: 1.78, op: 0.45, color: '#b8946a' }, // A ring
];

export const PLANETS = [
  {
    id: 'p1', name: 'Profile', tag: 'I · timeline', target: 'profile',
    a: 110, ecc: 0.2056, incl: 7.00, node: 48, periArg: 29,
    speed: 22, start: 30, size: 16,
    grad: 'p1-surface',
    features: [
      { kind: 'full-circle', fill: 'p1-mottle', opacity: 0.7 },
      { kind: 'circle', fill: 'p1-crater', x: -0.42, y: -0.28, r: 0.22 },
      { kind: 'circle', fill: 'p1-crater', x:  0.34, y: -0.08, r: 0.13 },
      { kind: 'circle', fill: 'p1-crater', x: -0.14, y:  0.36, r: 0.18 },
      { kind: 'circle', fill: 'p1-crater', x:  0.22, y:  0.44, r: 0.10 },
      { kind: 'circle', fill: 'p1-crater', x:  0.10, y: -0.42, r: 0.09 },
    ],
  },
  {
    id: 'p2', name: 'Builds', tag: 'II · projects', target: 'builds',
    a: 240, ecc: 0.0541, incl: 2.49, node: 113, periArg: 339,
    speed: 11, start: 140, size: 34,
    grad: 'p2-surface',
    rings: true,
    moon: { size: 4, orbitR: 2.2, speed: 90, start: 0 },
    features: [
      { kind: 'full-rect', fill: 'p2-bands' },
      { kind: 'full-circle', fill: 'p2-polar' },
      { kind: 'ellipse', fill: 'p2-storm', x: -0.18, y: -0.08, rx: 0.18, ry: 0.07 },
    ],
  },
  {
    id: 'p3', name: 'Signals', tag: 'III · insights', target: 'signals',
    a: 320, ecc: 0.0934, incl: 1.85, node: 49, periArg: 286,
    speed: 7, start: 220, size: 17,
    grad: 'p3-surface',
    features: [
      { kind: 'ellipse', fill: 'p3-mare', x: -0.15, y:  0.05, rx: 0.45, ry: 0.26 },
      { kind: 'ellipse', fill: 'storm-spot', x: 0.30, y: 0.22, rx: 0.28, ry: 0.16 },
      { kind: 'ellipse', fill: 'p3-polar', x: 0, y: -0.88, rx: 0.42, ry: 0.16 },
      { kind: 'ellipse', fill: 'p3-polar', x: 0, y:  0.90, rx: 0.52, ry: 0.18 },
    ],
  },
  {
    id: 'p4', name: 'Connect', tag: 'IV · channels', target: 'connect',
    a: 440, ecc: 0.0086, incl: 1.77, node: 131, periArg: 276,
    speed: 4.0, start: 320, size: 26,
    grad: 'p4-surface',
    features: [
      { kind: 'full-rect', fill: 'p4-bands' },
      { kind: 'ellipse', fill: 'p4-darkspot', x:  0.18, y:  0.22, rx: 0.34, ry: 0.20 },
      { kind: 'ellipse', fill: 'p4-cirrus',   x: -0.22, y: -0.16, rx: 0.30, ry: 0.08 },
    ],
  },
];
