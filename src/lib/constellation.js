// Interactive skills constellation. Nodes are technologies, edges are
// real pairings from the data layer. Positions come from a small seeded
// force simulation run once per aspect ratio, so the layout is organic
// but deterministic. The canvas is a progressive enhancement — the skill
// cards below it are the accessible ground truth and stay in sync.

import { SKILLS, CATEGORIES, LINKS, LEVEL_LABELS } from '../data/skills.js';

const PAD_TOP = 44;
const PAD_BOTTOM = 64;
const DPR_CAP = 2;

// On portrait stages the 2×2 centroid grid interleaves clusters, so stack
// the domains into vertical bands instead.
const PORTRAIT_CENTROIDS = {
  languages: [0.34, 0.12],
  systems: [0.66, 0.38],
  data: [0.34, 0.63],
  web: [0.66, 0.88],
};

// Deterministic PRNG so the constellation looks identical on every visit.
function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGlowSprite(color) {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, color + '66');
  grad.addColorStop(0.4, color + '1f');
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

export function initConstellation() {
  const canvas = document.getElementById('constellation');
  const stage = canvas?.parentElement;
  const tooltip = document.getElementById('skill-tooltip');
  const toolbar = document.getElementById('skill-toolbar');
  const cardsRoot = document.getElementById('skill-cards');
  if (!canvas || !stage || !toolbar || !cardsRoot) return;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
  const glowByCat = Object.fromEntries(CATEGORIES.map((c) => [c.id, makeGlowSprite(c.color)]));

  const nodes = SKILLS.filter((s) => !s.minor).map((s, i) => ({
    ...s,
    index: i,
    nx: 0, ny: 0,        // normalized layout position
    px: 0, py: 0,        // projected pixel position (with drift)
    baseR: 3.5 + s.level * 1.5,
    alpha: 1, targetAlpha: 1,
    phase: i * 1.7,
    neighbors: new Set(),
  }));
  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const edges = LINKS
    .filter(([a, b]) => nodeById[a] && nodeById[b])
    .map(([a, b]) => {
      nodeById[a].neighbors.add(b);
      nodeById[b].neighbors.add(a);
      return [nodeById[a], nodeById[b]];
    });

  let w = 0, h = 0, dpr = 1, lastAspect = 0;
  let hoverId = null;
  let focusCat = 'all';
  let rafId = 0;
  let running = false;
  let inView = false;
  let needsStaticRedraw = true;

  // ---------------------------------------------------------------- layout

  function runLayout(aspect) {
    const rnd = mulberry32(20260718);
    const portrait = aspect < 0.95;
    const centroidOf = (cat) => (portrait ? PORTRAIT_CENTROIDS[cat] : catById[cat].centroid);
    for (const n of nodes) {
      const [cx, cy] = centroidOf(n.cat);
      n.nx = cx + (rnd() - 0.5) * 0.22;
      n.ny = cy + (rnd() - 0.5) * 0.22;
    }
    const REPULSE = 0.0035;
    const SPRING = 0.02;
    const REST = 0.22;
    const GRAVITY = 0.015;
    for (let iter = 0; iter < 320; iter++) {
      const cool = 1 - iter / 340;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          let dx = (a.nx - b.nx) * aspect;
          let dy = a.ny - b.ny;
          const d2 = Math.max(dx * dx + dy * dy, 0.0004);
          const f = (REPULSE / d2) * cool;
          const d = Math.sqrt(d2);
          dx /= d; dy /= d;
          a.nx += (dx * f) / aspect; a.ny += dy * f;
          b.nx -= (dx * f) / aspect; b.ny -= dy * f;
        }
      }
      for (const [a, b] of edges) {
        const dx = (b.nx - a.nx) * aspect;
        const dy = b.ny - a.ny;
        const d = Math.max(Math.hypot(dx, dy), 0.001);
        const f = (d - REST) * SPRING * cool;
        a.nx += ((dx / d) * f) / aspect; a.ny += (dy / d) * f;
        b.nx -= ((dx / d) * f) / aspect; b.ny -= (dy / d) * f;
      }
      for (const n of nodes) {
        const [cx, cy] = centroidOf(n.cat);
        n.nx += (cx - n.nx) * (portrait ? GRAVITY * 1.8 : GRAVITY);
        n.ny += (cy - n.ny) * (portrait ? GRAVITY * 1.8 : GRAVITY);
        n.nx = Math.min(0.96, Math.max(0.04, n.nx));
        n.ny = Math.min(0.95, Math.max(0.05, n.ny));
      }
    }

    // Collision pass — enforce a minimum separation (adaptive to the stage's
    // usable area) so nodes and their labels never stack, on any aspect.
    const usable = 0.92 * aspect * 0.9;
    const minSep = Math.min(0.11, 0.75 * Math.sqrt(usable / nodes.length));
    for (let iter = 0; iter < 90; iter++) {
      let moved = false;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          let dx = (a.nx - b.nx) * aspect;
          let dy = a.ny - b.ny;
          let d = Math.hypot(dx, dy);
          if (d >= minSep) continue;
          moved = true;
          if (d < 0.0001) { dx = 0.001 * (i - j); dy = 0.001; d = Math.hypot(dx, dy); }
          const push = (minSep - d) / 2 / d;
          a.nx = Math.min(0.96, Math.max(0.04, a.nx + (dx * push) / aspect));
          a.ny = Math.min(0.95, Math.max(0.05, a.ny + dy * push));
          b.nx = Math.min(0.96, Math.max(0.04, b.nx - (dx * push) / aspect));
          b.ny = Math.min(0.95, Math.max(0.05, b.ny - dy * push));
        }
      }
      if (!moved) break;
    }
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    if (rect.width === 0) return;
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    w = rect.width;
    h = rect.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const aspect = w / h;
    if (Math.abs(aspect - lastAspect) > 0.12) {
      runLayout(aspect);
      lastAspect = aspect;
    }
    needsStaticRedraw = true;
  }

  // ---------------------------------------------------------------- state

  function computeTargets() {
    const hover = hoverId ? nodeById[hoverId] : null;
    for (const n of nodes) {
      let a = 1;
      if (focusCat !== 'all' && n.cat !== focusCat) a = 0.14;
      if (hover) a = (n === hover || hover.neighbors.has(n.id)) ? 1 : Math.min(a, 0.16);
      n.targetAlpha = a;
    }
    needsStaticRedraw = true;
  }

  function setHover(id) {
    if (hoverId === id) return;
    hoverId = id;
    computeTargets();
    updateTooltip();
    canvas.style.cursor = id ? 'pointer' : 'default';
    for (const row of cardsRoot.querySelectorAll('[data-skill]')) {
      row.classList.toggle('is-lit', row.dataset.skill === id);
    }
  }

  function setFocus(cat) {
    focusCat = cat;
    computeTargets();
    for (const chip of toolbar.querySelectorAll('[data-filter]')) {
      const active = chip.dataset.filter === cat;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    }
    for (const card of cardsRoot.querySelectorAll('[data-category]')) {
      card.classList.toggle('is-dimmed', cat !== 'all' && card.dataset.category !== cat);
    }
  }

  function updateTooltip() {
    const n = hoverId ? nodeById[hoverId] : null;
    if (!n) {
      tooltip.classList.remove('is-visible');
      return;
    }
    const cat = catById[n.cat];
    tooltip.innerHTML = `
      <div class="tip-head">
        <span class="tip-dot" style="background:${cat.color}"></span>
        <strong>${n.name}</strong>
        <span class="tip-level">${LEVEL_LABELS[n.level]}</span>
      </div>
      <p>${n.proof}</p>`;
    const tw = tooltip.offsetWidth;
    const x = Math.min(Math.max(n.px - tw / 2, 10), w - tw - 10);
    const above = n.py > 120;
    tooltip.style.left = `${x}px`;
    tooltip.style.top = above ? `${n.py - n.baseR - 14}px` : `${n.py + n.baseR + 46}px`;
    tooltip.classList.toggle('is-above', above);
    tooltip.classList.add('is-visible');
  }

  // ---------------------------------------------------------------- render

  function project(now) {
    const drift = reducedMotion.matches ? 0 : 1;
    const padX = w < 640 ? 42 : 64;
    const innerW = w - padX * 2;
    const innerH = h - PAD_TOP - PAD_BOTTOM;
    for (const n of nodes) {
      n.px = padX + n.nx * innerW + Math.sin(now * 0.00035 + n.phase) * 4 * drift;
      n.py = PAD_TOP + n.ny * innerH + Math.cos(now * 0.0003 + n.phase * 1.3) * 4 * drift;
    }
  }

  function draw(now) {
    project(now);
    let animatingAlpha = false;
    for (const n of nodes) {
      const diff = n.targetAlpha - n.alpha;
      if (Math.abs(diff) > 0.008) {
        n.alpha += diff * 0.14;
        animatingAlpha = true;
      } else {
        n.alpha = n.targetAlpha;
      }
    }

    ctx.clearRect(0, 0, w, h);

    // Edges.
    ctx.lineWidth = 1;
    for (const [a, b] of edges) {
      const lit = hoverId && (a.id === hoverId || b.id === hoverId);
      const alpha = Math.min(a.alpha, b.alpha) * (lit ? 0.85 : 0.3);
      if (alpha < 0.01) continue;
      const color = lit ? catById[(a.id === hoverId ? a : b).cat].color : '#8fa3cc';
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }

    // Nodes.
    for (const n of nodes) {
      const cat = catById[n.cat];
      const hovered = n.id === hoverId;
      const r = n.baseR * (hovered ? 1.25 : 1);
      ctx.globalAlpha = n.alpha;

      const glowSize = r * 5.5;
      ctx.drawImage(glowByCat[n.cat], n.px - glowSize / 2, n.py - glowSize / 2, glowSize, glowSize);

      // Proficiency ring: arc fraction = level / 5.
      ctx.strokeStyle = cat.color;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(n.px, n.py, r + 4, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * n.level) / 5);
      ctx.stroke();

      ctx.fillStyle = hovered ? '#ffffff' : '#e6ecfb';
      ctx.beginPath();
      ctx.arc(n.px, n.py, r * 0.52, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = n.alpha * (hovered ? 1 : 0.75);
      ctx.fillStyle = hovered ? '#ffffff' : '#aeb9d6';
      ctx.font = `500 ${w < 640 ? 9.5 : 11}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(n.name, n.px, n.py + r + 18);
    }
    ctx.globalAlpha = 1;
    return animatingAlpha;
  }

  function loop(now) {
    draw(now);
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (running) return;
    if (reducedMotion.matches) {
      draw(performance.now());
      return;
    }
    running = true;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  // Under reduced motion there is no loop, so redraw on state changes.
  function staticTick() {
    if (!reducedMotion.matches || !needsStaticRedraw) return;
    let settled = false;
    const step = () => {
      settled = !draw(performance.now());
      if (!settled) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    needsStaticRedraw = false;
  }

  // ---------------------------------------------------------------- DOM

  function renderToolbar() {
    const chips = [
      { id: 'all', name: 'All', color: '', count: SKILLS.length },
      ...CATEGORIES.map((c) => ({
        ...c, count: SKILLS.filter((s) => s.cat === c.id).length,
      })),
    ];
    toolbar.innerHTML = chips.map((c) => `
      <button type="button" class="chip${c.id === 'all' ? ' is-active' : ''}"
              data-filter="${c.id}" aria-pressed="${c.id === 'all'}">
        ${c.color ? `<span class="chip-dot" style="background:${c.color}"></span>` : ''}
        ${c.name}<span class="chip-count">${c.count}</span>
      </button>`).join('');
    toolbar.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-filter]');
      if (chip) setFocus(chip.dataset.filter);
    });
  }

  function renderCards() {
    cardsRoot.innerHTML = CATEGORIES.map((cat, ci) => {
      const rows = SKILLS.filter((s) => s.cat === cat.id).map((s) => `
        <li class="skill-row" data-skill="${s.id}">
          <span class="skill-name">${s.name}</span>
          <span class="skill-meter" role="img" aria-label="${LEVEL_LABELS[s.level]} — ${s.level} of 5">
            ${Array.from({ length: 5 }, (_, i) =>
              `<span class="seg${i < s.level ? ' is-on' : ''}"></span>`).join('')}
          </span>
        </li>`).join('');
      return `
        <article class="skill-card glow-card reveal" data-category="${cat.id}"
                 style="--i:${ci}; --cat:${cat.color}">
          <header class="skill-card-head">
            <span class="cat-dot" aria-hidden="true"></span>
            <h3>${cat.name}</h3>
          </header>
          <p class="skill-card-blurb">${cat.blurb}</p>
          <ul class="skill-list">${rows}</ul>
        </article>`;
    }).join('');

    // Hovering a row lights the matching node, when it's on the canvas.
    cardsRoot.addEventListener('pointerover', (e) => {
      const row = e.target.closest('[data-skill]');
      if (row && nodeById[row.dataset.skill]) { setHover(row.dataset.skill); staticTick(); }
    });
    cardsRoot.addEventListener('pointerleave', () => { setHover(null); staticTick(); });
  }

  // ---------------------------------------------------------------- events

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let best = null;
    let bestD = Infinity;
    for (const n of nodes) {
      const d = Math.hypot(n.px - x, n.py - y);
      if (d < n.baseR + 16 && d < bestD) { best = n; bestD = d; }
    }
    setHover(best ? best.id : null);
    staticTick();
  });
  canvas.addEventListener('pointerleave', () => { setHover(null); staticTick(); });
  canvas.addEventListener('click', () => {
    if (!hoverId) return;
    const cat = nodeById[hoverId].cat;
    setFocus(focusCat === cat ? 'all' : cat);
    staticTick();
  });

  new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    inView ? start() : stop();
  }, { rootMargin: '80px' }).observe(stage);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { if (inView) start(); }
    else stop();
  });

  new ResizeObserver(() => { resize(); staticTick(); }).observe(stage);
  reducedMotion.addEventListener?.('change', () => {
    stop();
    needsStaticRedraw = true;
    reducedMotion.matches ? staticTick() : (inView && start());
  });

  renderToolbar();
  renderCards();
  resize();
  computeTargets();
  staticTick();
}
