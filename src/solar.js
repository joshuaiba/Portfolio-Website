import { PLANETS, RING_BANDS, SUN_R } from './planets.js';
import { GRADIENTS } from './gradients.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CX = 500, CY = 500;

PLANETS.forEach(p => {
  p.b = p.a * Math.sqrt(1 - p.ecc * p.ecc);
  p.inclR = p.incl * Math.PI / 180;
  p.nodeR = p.node * Math.PI / 180;
  p.periR = p.periArg * Math.PI / 180;
  p.angle = p.start;
  if (p.moon) {
    p.moon.angle = p.moon.start ?? 0;
    p.moon._orbitR = p.size * p.moon.orbitR;
  }
});

function planetWorldXYZ(p, ang) {
  const c = p.a * p.ecc;
  const xL = Math.cos(ang) * p.a - c;
  const yL = Math.sin(ang) * p.b;
  const cw = Math.cos(p.periR), sw = Math.sin(p.periR);
  const x2 = xL * cw - yL * sw;
  const y2 = xL * sw + yL * cw;
  const ci = Math.cos(p.inclR), si = Math.sin(p.inclR);
  const y3 = y2 * ci;
  const z3 = y2 * si;
  const cn = Math.cos(p.nodeR), sn = Math.sin(p.nodeR);
  return {
    x: x2 * cn - y3 * sn,
    y: x2 * sn + y3 * cn,
    z: z3,
  };
}

function moonWorldXYZ(p, ma) {
  const parent = planetWorldXYZ(p, p.angle * Math.PI / 180);
  const lx = Math.cos(ma) * p.moon._orbitR;
  const ly = Math.sin(ma) * p.moon._orbitR;
  const ci = Math.cos(p.inclR), si = Math.sin(p.inclR);
  const y3 = ly * ci;
  const z3 = ly * si;
  const cn = Math.cos(p.nodeR), sn = Math.sin(p.nodeR);
  return {
    x: parent.x + (lx * cn - y3 * sn),
    y: parent.y + (lx * sn + y3 * cn),
    z: parent.z + z3,
  };
}

function makeProjector(yawDeg, pitchDeg) {
  const yawR = yawDeg * Math.PI / 180;
  const pitchR = pitchDeg * Math.PI / 180;
  const cy = Math.cos(yawR), sy = Math.sin(yawR);
  const cp = Math.cos(pitchR), sp = Math.sin(pitchR);
  return (x, y, z) => {
    const x1 = x * cy - y * sy;
    const y1 = x * sy + y * cy;
    return { x: x1, y: y1 * sp - z * cp, z: y1 * cp + z * sp };
  };
}

function buildGradients(defs) {
  GRADIENTS.forEach(def => {
    if (def.type === 'pattern') {
      const pat = document.createElementNS(SVG_NS, 'pattern');
      pat.setAttribute('id', def.id);
      pat.setAttribute('patternUnits', 'userSpaceOnUse');
      pat.setAttribute('width', def.width);
      pat.setAttribute('height', def.height);
      pat.innerHTML = def.content;
      defs.appendChild(pat);
      return;
    }
    const el = document.createElementNS(SVG_NS,
      def.type === 'linear' ? 'linearGradient' : 'radialGradient');
    el.setAttribute('id', def.id);
    if (def.type === 'radial') {
      el.setAttribute('cx', def.cx ?? '50%');
      el.setAttribute('cy', def.cy ?? '50%');
      el.setAttribute('r',  def.r  ?? '50%');
    } else {
      el.setAttribute('x1', def.x1 ?? 0);
      el.setAttribute('y1', def.y1 ?? 0);
      el.setAttribute('x2', def.x2 ?? 0);
      el.setAttribute('y2', def.y2 ?? 0);
    }
    def.stops.forEach(([offset, color, opacity = 1]) => {
      const s = document.createElementNS(SVG_NS, 'stop');
      s.setAttribute('offset', offset);
      s.setAttribute('stop-color', color);
      s.setAttribute('stop-opacity', opacity);
      el.appendChild(s);
    });
    defs.appendChild(el);
  });
}

function buildPlanetBody(p, defs) {
  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('class', 'planet-group');
  g.dataset.target = p.target;
  g.setAttribute('role', 'button');
  g.setAttribute('aria-label', p.name);
  g.setAttribute('tabindex', '0');

  const haloGrad = document.createElementNS(SVG_NS, 'radialGradient');
  haloGrad.setAttribute('id', `halo-${p.id}`);
  haloGrad.setAttribute('cx', '50%');
  haloGrad.setAttribute('cy', '50%');
  haloGrad.setAttribute('r',  '50%');
  defs.appendChild(haloGrad);
  p._haloGrad = haloGrad;

  const clip = document.createElementNS(SVG_NS, 'clipPath');
  clip.setAttribute('id', `clip-${p.id}`);
  const clipC = document.createElementNS(SVG_NS, 'circle');
  clipC.setAttribute('r', p.size);
  clip.appendChild(clipC);
  defs.appendChild(clip);

  const halo = document.createElementNS(SVG_NS, 'circle');
  halo.setAttribute('class', 'planet-glow');
  halo.setAttribute('r', p.size * 3);
  halo.setAttribute('fill', `url(#halo-${p.id})`);
  halo.setAttribute('opacity', 0.85);
  g.appendChild(halo);
  p._halo = halo;

  if (p.rings) {
    p._ringsBack = RING_BANDS.map(band => {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', band.color);
      path.setAttribute('opacity', band.op);
      g.appendChild(path);
      return path;
    });
  }

  const body = document.createElementNS(SVG_NS, 'circle');
  body.setAttribute('class', 'planet-body');
  body.setAttribute('r', p.size);
  body.setAttribute('fill', `url(#${p.grad})`);
  g.appendChild(body);

  (p.features || []).forEach(f => {
    const el = appendFeature(g, p, f);
    el.setAttribute('clip-path', `url(#clip-${p.id})`);
  });

  const shadow = document.createElementNS(SVG_NS, 'circle');
  shadow.setAttribute('r', p.size);
  shadow.setAttribute('fill', 'url(#atmo-shadow)');
  g.appendChild(shadow);

  const rim = document.createElementNS(SVG_NS, 'circle');
  rim.setAttribute('r', p.size);
  rim.setAttribute('fill', 'url(#rim-light)');
  rim.setAttribute('opacity', 0.7);
  g.appendChild(rim);

  if (p.rings) {
    p._ringsFront = RING_BANDS.map(band => {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', band.color);
      path.setAttribute('opacity', band.op);
      g.appendChild(path);
      return path;
    });
  }

  const hit = document.createElementNS(SVG_NS, 'circle');
  hit.setAttribute('class', 'planet-hit');
  hit.setAttribute('r', Math.max(p.size + 28, 48));
  g.appendChild(hit);

  return g;
}

function appendFeature(g, p, f) {
  const s = p.size;
  if (f.kind === 'circle') {
    const el = document.createElementNS(SVG_NS, 'circle');
    el.setAttribute('cx', f.x * s);
    el.setAttribute('cy', f.y * s);
    el.setAttribute('r',  f.r * s);
    el.setAttribute('fill', `url(#${f.fill})`);
    if (f.opacity != null) el.setAttribute('opacity', f.opacity);
    g.appendChild(el);
    return el;
  }
  if (f.kind === 'ellipse') {
    const el = document.createElementNS(SVG_NS, 'ellipse');
    el.setAttribute('cx', f.x * s);
    el.setAttribute('cy', f.y * s);
    el.setAttribute('rx', f.rx * s);
    el.setAttribute('ry', f.ry * s);
    el.setAttribute('fill', `url(#${f.fill})`);
    if (f.opacity != null) el.setAttribute('opacity', f.opacity);
    g.appendChild(el);
    return el;
  }
  if (f.kind === 'full-circle') {
    const el = document.createElementNS(SVG_NS, 'circle');
    el.setAttribute('r', s);
    el.setAttribute('fill', `url(#${f.fill})`);
    if (f.opacity != null) el.setAttribute('opacity', f.opacity);
    g.appendChild(el);
    return el;
  }
  if (f.kind === 'full-rect') {
    const el = document.createElementNS(SVG_NS, 'rect');
    el.setAttribute('x', -s);
    el.setAttribute('y', -s);
    el.setAttribute('width',  s * 2);
    el.setAttribute('height', s * 2);
    el.setAttribute('fill', `url(#${f.fill})`);
    if (f.opacity != null) el.setAttribute('opacity', f.opacity);
    g.appendChild(el);
    return el;
  }
  throw new Error(`unknown feature kind: ${f.kind}`);
}

function buildLabel(p) {
  const label = document.createElementNS(SVG_NS, 'g');
  label.setAttribute('class', 'planet-label');
  const name = document.createElementNS(SVG_NS, 'text');
  name.setAttribute('class', 'planet-name');
  name.setAttribute('font-size', 24);
  name.textContent = p.name;
  const tag = document.createElementNS(SVG_NS, 'text');
  tag.setAttribute('class', 'planet-tag');
  tag.setAttribute('font-size', 10);
  tag.textContent = p.tag;
  label.appendChild(name);
  label.appendChild(tag);
  p._labelName = name;
  p._labelTag = tag;
  return label;
}

function buildSun() {
  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('id', 'sun-group');
  g.style.cursor = 'pointer';
  g.setAttribute('role', 'button');
  g.setAttribute('aria-label', 'Atlas');
  g.setAttribute('tabindex', '0');

  const layers = [
    { r: SUN_R * 5.5, fill: 'sun-haze' },
    { r: SUN_R * 2.6, fill: 'sun-halo' },
    { r: SUN_R * 1.4, fill: 'sun-core' },
  ];
  const refs = layers.map(({ r, fill }) => {
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', CX);
    c.setAttribute('cy', CY);
    c.setAttribute('r', r);
    c.setAttribute('fill', `url(#${fill})`);
    g.appendChild(c);
    return c;
  });

  const hit = document.createElementNS(SVG_NS, 'circle');
  hit.setAttribute('cx', CX);
  hit.setAttribute('cy', CY);
  hit.setAttribute('r', SUN_R * 2);
  hit.setAttribute('fill', 'transparent');
  g.appendChild(hit);

  return { group: g, core: refs[2], halo: refs[1] };
}

// Emits coordinates in the planet group's LOCAL space (the group has
// `translate(sx,sy) scale(scale)` applied), so we subtract the planet's
// screen position and divide by scale.
function ringHalfPath(p, radius, halfStart, halfEnd, project, sx, sy, scale) {
  const parent = planetWorldXYZ(p, p.angle * Math.PI / 180);
  const ci = Math.cos(p.inclR), si = Math.sin(p.inclR);
  const cn = Math.cos(p.nodeR), sn = Math.sin(p.nodeR);
  const N = 48;
  let d = '';
  for (let i = 0; i <= N; i++) {
    const t = halfStart + (halfEnd - halfStart) * (i / N);
    const lx = Math.cos(t) * radius;
    const ly = Math.sin(t) * radius;
    const y3 = ly * ci, z3 = ly * si;
    const dx = lx * cn - y3 * sn;
    const dy = lx * sn + y3 * cn;
    const proj = project(parent.x + dx, parent.y + dy, parent.z + z3);
    const localX = ((CX + proj.x) - sx) / scale;
    const localY = ((CY + proj.y) - sy) / scale;
    d += (i === 0 ? 'M' : 'L') + localX.toFixed(2) + ' ' + localY.toFixed(2) + ' ';
  }
  return d;
}

function ringFrontIsA(p, radius, project) {
  const parent = planetWorldXYZ(p, p.angle * Math.PI / 180);
  const ci = Math.cos(p.inclR), si = Math.sin(p.inclR);
  const cn = Math.cos(p.nodeR), sn = Math.sin(p.nodeR);
  const sampleZ = (t) => {
    const lx = Math.cos(t) * radius;
    const ly = Math.sin(t) * radius;
    const y3 = ly * ci, z3 = ly * si;
    return project(parent.x + (lx * cn - y3 * sn),
                   parent.y + (lx * sn + y3 * cn),
                   parent.z + z3).z;
  };
  return sampleZ(Math.PI / 2) > sampleZ(3 * Math.PI / 2);
}

export function initSolar({ onSelect, getView }) {
  const svg = document.getElementById('orbit-svg');
  const defs = document.createElementNS(SVG_NS, 'defs');
  svg.appendChild(defs);
  const orbitsG = document.createElementNS(SVG_NS, 'g'); orbitsG.id = 'orbits';
  const bodiesG = document.createElementNS(SVG_NS, 'g'); bodiesG.id = 'bodies';
  svg.appendChild(orbitsG);
  svg.appendChild(bodiesG);

  buildGradients(defs);

  PLANETS.forEach(p => {
    p._orbitSegs = Array.from({ length: 96 }, (_, i) => {
      const seg = document.createElementNS(SVG_NS, 'line');
      seg.setAttribute('class', 'orbit-ring' + (PLANETS.indexOf(p) % 2 ? ' dashed' : ''));
      orbitsG.appendChild(seg);
      return seg;
    });
  });

  PLANETS.forEach(p => {
    p._g = buildPlanetBody(p, defs);
    p._label = buildLabel(p);
    bodiesG.appendChild(p._g);
    bodiesG.appendChild(p._label);

    const go = () => {
      onSelect(p.target);
      document.getElementById(p.target)?.scrollIntoView({ behavior: 'smooth' });
    };
    p._g.addEventListener('click', go);
    p._g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
    });
    p._g.addEventListener('pointerenter', () => p._halo.setAttribute('opacity', 1));
    p._g.addEventListener('pointerleave', () => p._halo.setAttribute('opacity', 0.85));

    if (p.moon) {
      const mg = document.createElementNS(SVG_NS, 'g');
      mg.setAttribute('class', 'moon-group');
      const mb = document.createElementNS(SVG_NS, 'circle');
      mb.setAttribute('r', p.moon.size);
      mb.setAttribute('fill', 'url(#moon-surface)');
      mg.appendChild(mb);
      const ms = document.createElementNS(SVG_NS, 'circle');
      ms.setAttribute('r', p.moon.size);
      ms.setAttribute('fill', 'url(#atmo-shadow)');
      mg.appendChild(ms);
      bodiesG.appendChild(mg);
      p.moon._g = mg;
      p.moon._body = mb;
      p.moon._shadow = ms;
    }
  });

  const sun = buildSun();
  bodiesG.appendChild(sun.group);
  sun.group.addEventListener('click', () => {
    onSelect('atlas');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  sun.group.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect('atlas');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  function refreshHalos() {
    const cs = getComputedStyle(document.body);
    const r  = cs.getPropertyValue('--glow-r').trim() || '244';
    const gv = cs.getPropertyValue('--glow-g').trim() || '201';
    const b  = cs.getPropertyValue('--glow-b').trim() || '142';
    PLANETS.forEach(p => {
      p._haloGrad.innerHTML = `
        <stop offset="0%"   stop-color="rgba(${r},${gv},${b},0.55)"/>
        <stop offset="35%"  stop-color="rgba(${r},${gv},${b},0.18)"/>
        <stop offset="70%"  stop-color="rgba(${r},${gv},${b},0.05)"/>
        <stop offset="100%" stop-color="rgba(${r},${gv},${b},0)"/>
      `;
    });
  }
  refreshHalos();

  let lastT = performance.now();
  let sunT = 0;

  function tick(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    const view = getView();
    const project = makeProjector(view.yaw, view.pitch);

    if (!view.paused) {
      PLANETS.forEach(p => {
        p.angle = (p.angle + p.speed * dt) % 360;
        if (p.moon) p.moon.angle = (p.moon.angle + p.moon.speed * dt) % 360;
      });
    }

    PLANETS.forEach(p => {
      const segs = p._orbitSegs;
      const N = segs.length;
      const verts = new Array(N + 1);
      for (let i = 0; i <= N; i++) {
        const ang = (i / N) * Math.PI * 2;
        const w = planetWorldXYZ(p, ang);
        const proj = project(w.x, w.y, w.z);
        verts[i] = { sx: CX + proj.x, sy: CY + proj.y, z: proj.z };
      }
      for (let i = 0; i < N; i++) {
        const a = verts[i], b = verts[i + 1];
        const seg = segs[i];
        seg.setAttribute('x1', a.sx.toFixed(2));
        seg.setAttribute('y1', a.sy.toFixed(2));
        seg.setAttribute('x2', b.sx.toFixed(2));
        seg.setAttribute('y2', b.sy.toFixed(2));
        seg._z = (a.z + b.z) / 2;
      }
    });

    const drawList = PLANETS.map(p => {
      const w = planetWorldXYZ(p, p.angle * Math.PI / 180);
      const proj = project(w.x, w.y, w.z);
      const scale = 1 + proj.z / 1600;
      return { p, sx: CX + proj.x, sy: CY + proj.y, z: proj.z, scale };
    });

    drawList.forEach(({ p, sx, sy, z, scale }) => {
      p._g.setAttribute('transform', `translate(${sx.toFixed(2)} ${sy.toFixed(2)}) scale(${scale.toFixed(3)})`);
      const r = p.size * scale;
      const labelX = sx + r + 14;
      p._labelName.setAttribute('x', labelX);
      p._labelName.setAttribute('y', sy);
      p._labelTag.setAttribute('x', labelX);
      p._labelTag.setAttribute('y', sy + 16);

      if (p.rings) {
        RING_BANDS.forEach((band, i) => {
          const radius = p.size * (band.ri + band.ro) / 2;
          const aFront = ringFrontIsA(p, radius, project);
          const halfA = ringHalfPath(p, radius, 0, Math.PI, project, sx, sy, scale);
          const halfB = ringHalfPath(p, radius, Math.PI, 2 * Math.PI, project, sx, sy, scale);
          const sw = ((band.ro - band.ri) * p.size).toFixed(2);
          p._ringsBack[i].setAttribute('stroke-width', sw);
          p._ringsFront[i].setAttribute('stroke-width', sw);
          p._ringsBack[i].setAttribute('d',  aFront ? halfB : halfA);
          p._ringsFront[i].setAttribute('d', aFront ? halfA : halfB);
        });
      }

      if (p.moon) {
        const mw = moonWorldXYZ(p, p.moon.angle * Math.PI / 180);
        const mp = project(mw.x, mw.y, mw.z);
        const msx = CX + mp.x, msy = CY + mp.y;
        const mscale = 1 + mp.z / 1600;
        p.moon._g.setAttribute('transform', `translate(${msx.toFixed(2)} ${msy.toFixed(2)}) scale(${mscale.toFixed(3)})`);
        p.moon._z = mp.z;
      }
    });

    PLANETS.forEach(p => {
      const sorted = p._orbitSegs.slice().sort((a, b) => a._z - b._z);
      sorted.forEach(s => orbitsG.appendChild(s));
    });

    const items = drawList.map(d => ({ z: d.z, node: d.p._g }));
    items.push({ z: 0, node: sun.group });
    PLANETS.forEach(p => { if (p.moon) items.push({ z: p.moon._z, node: p.moon._g }); });
    items.sort((a, b) => a.z - b.z);
    items.forEach(it => bodiesG.appendChild(it.node));

    sunT += 0.018;
    sun.core.setAttribute('r', (SUN_R * 1.4 * (1 + Math.sin(sunT) * 0.04)).toFixed(2));
    sun.halo.setAttribute('r', (SUN_R * 2.6 * (1 + Math.sin(sunT) * 0.06)).toFixed(2));

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return { refreshHalos };
}
