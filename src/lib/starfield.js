// Layered cosmic background: three parallax star depths, drifting nebulae,
// and occasional meteors. One shared rAF loop; pauses when the tab is hidden
// and renders a single static frame under prefers-reduced-motion.

const DPR_CAP = 2;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

// Pre-rendered radial-gradient sprite — drawing these per-frame with
// createRadialGradient would be far too slow at nebula scale.
function makeGlowSprite(size, stops) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

export function initStarfield() {
  const canvas = document.getElementById('starfield');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let w = 0;
  let h = 0;
  let dpr = 1;
  let stars = [];
  let meteors = [];
  let nextMeteorAt = performance.now() + rand(4000, 9000);
  let rafId = 0;
  let running = false;

  // Parallax targets (lerped for smoothness).
  let scrollTarget = 0;
  let scrollCurrent = 0;
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;

  const nebulae = [
    {
      sprite: makeGlowSprite(512, [[0, 'rgba(96, 126, 255, 0.16)'], [0.5, 'rgba(96, 126, 255, 0.05)'], [1, 'rgba(96, 126, 255, 0)']]),
      x: 0.16, y: 0.22, scale: 1.5, driftA: 0.00007, driftR: 0.05, phase: 0,
    },
    {
      sprite: makeGlowSprite(512, [[0, 'rgba(190, 122, 255, 0.12)'], [0.5, 'rgba(190, 122, 255, 0.04)'], [1, 'rgba(190, 122, 255, 0)']]),
      x: 0.82, y: 0.5, scale: 1.9, driftA: 0.00005, driftR: 0.07, phase: 2.1,
    },
    {
      sprite: makeGlowSprite(512, [[0, 'rgba(80, 220, 190, 0.09)'], [0.5, 'rgba(80, 220, 190, 0.03)'], [1, 'rgba(80, 220, 190, 0)']]),
      x: 0.42, y: 0.85, scale: 1.6, driftA: 0.00006, driftR: 0.06, phase: 4.4,
    },
  ];

  function buildStars() {
    const count = Math.min(340, Math.round((w * h) / 4200));
    stars = Array.from({ length: count }, () => {
      const depth = Math.random(); // 0 = far, 1 = near
      const tint = Math.random();
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        depth,
        r: 0.35 + depth * 1.15 + Math.random() * 0.35,
        base: 0.25 + depth * 0.5 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.0004, 0.0016),
        // Cool white → pale blue → occasional warm star.
        color: tint > 0.92 ? '255, 214, 170' : tint > 0.55 ? '205, 220, 255' : '235, 240, 255',
      };
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
    if (reducedMotion.matches) drawFrame(performance.now());
  }

  function spawnMeteor(now) {
    meteors.push({
      x: rand(w * 0.15, w * 0.95),
      y: rand(-40, h * 0.25),
      vx: -rand(340, 520),
      vy: rand(180, 300),
      born: now,
      life: rand(700, 1100),
      len: rand(70, 130),
    });
    nextMeteorAt = now + rand(6000, 14000);
  }

  function drawFrame(now) {
    ctx.clearRect(0, 0, w, h);

    scrollCurrent += (scrollTarget - scrollCurrent) * 0.06;
    pointerX += (pointerTargetX - pointerX) * 0.04;
    pointerY += (pointerTargetY - pointerY) * 0.04;

    // Nebulae — slow orbital drift, slight scroll parallax.
    for (const n of nebulae) {
      const s = Math.min(w, h) * n.scale;
      const dx = Math.cos(now * n.driftA + n.phase) * s * n.driftR;
      const dy = Math.sin(now * n.driftA * 0.8 + n.phase) * s * n.driftR;
      ctx.drawImage(
        n.sprite,
        n.x * w + dx - s / 2 + pointerX * 14,
        n.y * h + dy - s / 2 - scrollCurrent * 0.04 + pointerY * 14,
        s, s,
      );
    }

    // Stars — three implicit depth bands via per-star depth factor.
    for (const s of stars) {
      const twinkle = 0.72 + 0.28 * Math.sin(now * s.speed + s.phase);
      const px = s.x + pointerX * (6 + s.depth * 22);
      let py = s.y - scrollCurrent * (0.02 + s.depth * 0.1) + pointerY * (6 + s.depth * 22);
      py = ((py % h) + h) % h;
      ctx.globalAlpha = s.base * twinkle;
      ctx.fillStyle = `rgb(${s.color})`;
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Meteors.
    if (!reducedMotion.matches) {
      if (now > nextMeteorAt && document.visibilityState === 'visible') spawnMeteor(now);
      meteors = meteors.filter((m) => now - m.born < m.life);
      for (const m of meteors) {
        const t = (now - m.born) / 1000;
        const fade = 1 - (now - m.born) / m.life;
        const x = m.x + m.vx * t;
        const y = m.y + m.vy * t;
        const mag = Math.hypot(m.vx, m.vy);
        const ux = m.vx / mag;
        const uy = m.vy / mag;
        const grad = ctx.createLinearGradient(x, y, x - ux * m.len, y - uy * m.len);
        grad.addColorStop(0, `rgba(220, 232, 255, ${0.85 * fade})`);
        grad.addColorStop(1, 'rgba(220, 232, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - ux * m.len, y - uy * m.len);
        ctx.stroke();
      }
    }
  }

  function loop(now) {
    drawFrame(now);
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (running || reducedMotion.matches) return;
    running = true;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => { scrollTarget = window.scrollY; }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    pointerTargetX = e.clientX / w - 0.5;
    pointerTargetY = e.clientY / h - 0.5;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    document.visibilityState === 'visible' ? start() : stop();
  });
  reducedMotion.addEventListener?.('change', () => {
    stop();
    reducedMotion.matches ? drawFrame(performance.now()) : start();
  });

  resize();
  scrollTarget = window.scrollY;
  start();
  if (reducedMotion.matches) drawFrame(performance.now());
}
