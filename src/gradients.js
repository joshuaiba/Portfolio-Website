// SVG paints used by the orbit scene. Edit colors / stops here.
// Each stop is [offset, color, opacity?] — opacity defaults to 1.

export const GRADIENTS = [
  { id: 'sun-core', type: 'radial', stops: [
    ['0%',   '#fffbeb', 1],
    ['20%',  '#fee9c4', 1],
    ['55%',  '#f4c98e', 0.95],
    ['85%',  '#d49060', 0.55],
    ['100%', '#9a5a2c', 0],
  ]},
  { id: 'sun-halo', type: 'radial', stops: [
    ['0%',   '#f4c98e', 0.45],
    ['35%',  '#d49060', 0.18],
    ['70%',  '#a85e30', 0.08],
    ['100%', '#a85e30', 0],
  ]},
  { id: 'sun-haze', type: 'radial', stops: [
    ['0%',   '#f4c98e', 0.18],
    ['50%',  '#d49060', 0.06],
    ['100%', '#d49060', 0],
  ]},

  { id: 'p1-surface', type: 'radial', cx: '35%', cy: '32%', r: '75%', stops: [
    ['0%',   '#f0dcc0'],
    ['55%',  '#b89878'],
    ['100%', '#5a4530'],
  ]},
  { id: 'p1-crater', type: 'radial', stops: [
    ['0%',   '#1a0e06', 0.55],
    ['78%',  '#1a0e06', 0.42],
    ['92%',  '#f4d8a8', 0.35],
    ['100%', '#f4d8a8', 0],
  ]},
  { id: 'p1-mottle', type: 'pattern', width: 14, height: 14, content: `
    <rect width="14" height="14" fill="transparent"/>
    <circle cx="3"  cy="4"  r="1.5" fill="#0a0510" opacity="0.13"/>
    <circle cx="9"  cy="2"  r="0.8" fill="#0a0510" opacity="0.10"/>
    <circle cx="6"  cy="9"  r="1.2" fill="#0a0510" opacity="0.12"/>
    <circle cx="11" cy="11" r="0.6" fill="#0a0510" opacity="0.09"/>
    <circle cx="2"  cy="11" r="0.7" fill="#0a0510" opacity="0.10"/>
  `},

  { id: 'p2-surface', type: 'radial', cx: '35%', cy: '32%', r: '75%', stops: [
    ['0%',   '#f4dab0'],
    ['50%',  '#c89868'],
    ['100%', '#624028'],
  ]},
  { id: 'p2-bands', type: 'linear', y2: 1, stops: [
    ['0%',   '#000', 0],
    ['12%',  '#000', 0.18],
    ['22%',  '#fff', 0.05],
    ['35%',  '#000', 0.14],
    ['48%',  '#fff', 0.06],
    ['58%',  '#000', 0.12],
    ['72%',  '#fff', 0.04],
    ['85%',  '#000', 0.16],
    ['100%', '#000', 0.22],
  ]},
  { id: 'p2-polar', type: 'radial', cx: '50%', cy: '0%', r: '55%', stops: [
    ['0%',   '#3a2410', 0.42],
    ['100%', '#3a2410', 0],
  ]},
  { id: 'p2-storm', type: 'radial', stops: [
    ['0%',   '#fff3d8', 0.55],
    ['60%',  '#fff3d8', 0.15],
    ['100%', '#fff3d8', 0],
  ]},

  { id: 'p3-surface', type: 'radial', cx: '35%', cy: '32%', r: '75%', stops: [
    ['0%',   '#e8a878'],
    ['50%',  '#b8623a'],
    ['100%', '#4a1a0c'],
  ]},
  { id: 'p3-mare', type: 'radial', stops: [
    ['0%',   '#3a1808', 0.65],
    ['60%',  '#3a1808', 0.28],
    ['100%', '#3a1808', 0],
  ]},
  { id: 'p3-polar', type: 'radial', stops: [
    ['0%',   '#fbf3e4', 0.95],
    ['55%',  '#f0e0c4', 0.55],
    ['100%', '#f0e0c4', 0],
  ]},
  { id: 'storm-spot', type: 'radial', stops: [
    ['0%',   '#5a2210', 0.55],
    ['60%',  '#5a2210', 0.22],
    ['100%', '#5a2210', 0],
  ]},

  { id: 'p4-surface', type: 'radial', cx: '35%', cy: '32%', r: '75%', stops: [
    ['0%',   '#c8d4e0'],
    ['50%',  '#7c8ca0'],
    ['100%', '#2a3848'],
  ]},
  { id: 'p4-bands', type: 'linear', y2: 1, stops: [
    ['0%',   '#000', 0],
    ['40%',  '#000', 0.10],
    ['50%',  '#fff', 0.06],
    ['60%',  '#000', 0.10],
    ['100%', '#000', 0.18],
  ]},
  { id: 'p4-darkspot', type: 'radial', stops: [
    ['0%',   '#0a1830', 0.70],
    ['60%',  '#0a1830', 0.28],
    ['100%', '#0a1830', 0],
  ]},
  { id: 'p4-cirrus', type: 'radial', stops: [
    ['0%',   '#e8f0fa', 0.45],
    ['60%',  '#e8f0fa', 0.12],
    ['100%', '#e8f0fa', 0],
  ]},

  { id: 'moon-surface', type: 'radial', cx: '35%', cy: '32%', r: '75%', stops: [
    ['0%',   '#e8e0d0'],
    ['60%',  '#a09080'],
    ['100%', '#3a3024'],
  ]},

  // Shading shared by every body — applies the day/night terminator.
  { id: 'atmo-shadow', type: 'radial', cx: '32%', cy: '28%', r: '90%', stops: [
    ['35%',  '#000',    0],
    ['70%',  '#0a0410', 0.30],
    ['100%', '#0a0410', 0.65],
  ]},
  { id: 'rim-light', type: 'radial', cx: '32%', cy: '28%', r: '50%', stops: [
    ['60%',  '#f4c98e', 0],
    ['92%',  '#f4c98e', 0.20],
    ['100%', '#f4c98e', 0],
  ]},
];
