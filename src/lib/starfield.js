// Minimal ambient background: a sparse field of faint particles with a
// hint of depth — slow twinkle, gentle scroll and pointer parallax.
// Pauses when the tab is hidden; renders one static frame under
// prefers-reduced-motion.

const DPR_CAP = 2;

export function initStarfield() {
  const canvas = document.getElementById('starfield');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let w = 0;
  let h = 0;
  let dpr = 1;
  let stars = [];
  let rafId = 0;
  let running = false;

  // Parallax targets (lerped for smoothness).
  let scrollTarget = 0;
  let scrollCurrent = 0;
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;

  function buildStars() {
    const count = Math.min(150, Math.round((w * h) / 9500));
    stars = Array.from({ length: count }, () => {
      const depth = Math.random(); // 0 = far, 1 = near
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        depth,
        r: 0.3 + depth * 0.9 + Math.random() * 0.3,
        base: 0.12 + depth * 0.3 + Math.random() * 0.15,
        phase: Math.random() * Math.PI * 2,
        speed: 0.0003 + Math.random() * 0.0007,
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

  function drawFrame(now) {
    ctx.clearRect(0, 0, w, h);

    scrollCurrent += (scrollTarget - scrollCurrent) * 0.06;
    pointerX += (pointerTargetX - pointerX) * 0.04;
    pointerY += (pointerTargetY - pointerY) * 0.04;

    ctx.fillStyle = 'rgb(225, 232, 248)';
    for (const s of stars) {
      const twinkle = 0.86 + 0.14 * Math.sin(now * s.speed + s.phase);
      const px = s.x + pointerX * (3 + s.depth * 10);
      let py = s.y - scrollCurrent * (0.015 + s.depth * 0.07) + pointerY * (3 + s.depth * 10);
      py = ((py % h) + h) % h;
      ctx.globalAlpha = s.base * twinkle;
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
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
