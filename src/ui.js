import { BLURBS, NAMES, NUMERALS } from './content.js';

export function initStars(count = 280) {
  const c = document.getElementById('stars');
  for (let i = 0; i < count; i++) {
    const s = document.createElement('div');
    s.className = 'star';
    const r = Math.random();
    const big = r >= 0.85;
    const size = big ? (Math.random() * 1.5 + 1.4) : (Math.random() * 1.0 + 0.3);
    if (big) s.classList.add('bright');
    s.style.width = s.style.height = size + 'px';
    s.style.left = Math.random() * 100 + '%';
    s.style.top = Math.random() * 100 + '%';
    s.style.setProperty('--peak', (big ? 0.65 + Math.random() * 0.3 : 0.25 + Math.random() * 0.4).toFixed(2));
    s.style.animationDelay = (Math.random() * 4) + 's';
    s.style.animationDuration = (3 + Math.random() * 5) + 's';
    c.appendChild(s);
  }
}

export function initAxis() {
  const yawEl = document.getElementById('yaw');
  const pitchEl = document.getElementById('pitch');
  const yawVal = document.getElementById('yaw-val');
  const pitchVal = document.getElementById('pitch-val');
  const resetBtn = document.getElementById('btn-reset');
  const pauseBtn = document.getElementById('btn-pause');

  const state = { yaw: 0, pitch: 55, paused: false };

  function apply() {
    state.yaw = parseFloat(yawEl.value);
    state.pitch = parseFloat(pitchEl.value);
    yawVal.textContent = Math.round(state.yaw);
    pitchVal.textContent = Math.round(state.pitch);
  }
  yawEl.addEventListener('input', apply);
  pitchEl.addEventListener('input', apply);
  apply();

  resetBtn.addEventListener('click', () => {
    yawEl.value = 0; pitchEl.value = 55; apply();
  });

  pauseBtn.addEventListener('click', () => {
    state.paused = !state.paused;
    pauseBtn.classList.toggle('active', state.paused);
    pauseBtn.innerHTML = state.paused
      ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>';
  });

  return { getView: () => state };
}

export function initTheme(onChange) {
  document.querySelectorAll('.theme-pill button').forEach(b => {
    b.addEventListener('click', () => {
      document.body.dataset.theme = b.dataset.theme;
      document.querySelectorAll('.theme-pill button').forEach(x => x.classList.toggle('active', x === b));
      requestAnimationFrame(onChange);
    });
  });
}

export function initNav() {
  const blurbEl = document.getElementById('blurb');
  const nameEl  = document.getElementById('active-name');
  const numEl   = document.getElementById('active-num');

  function setActive(target) {
    document.querySelectorAll('.index-item').forEach(li => {
      li.classList.toggle('active', li.dataset.target === target);
    });
    document.querySelectorAll('.planet-group').forEach(g => {
      g.classList.toggle('active', g.dataset.target === target);
    });
    blurbEl.textContent = BLURBS[target] || BLURBS.atlas;
    nameEl.textContent  = NAMES[target]  || NAMES.atlas;
    numEl.textContent   = NUMERALS[target] || NUMERALS.atlas;
  }

  document.querySelectorAll('.index-item').forEach(li => {
    li.addEventListener('click', () => {
      const t = li.dataset.target;
      setActive(t);
      if (t !== 'atlas') document.getElementById(t)?.scrollIntoView({ behavior: 'smooth' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  const sections = ['profile', 'builds', 'signals', 'connect']
    .map(id => ({ id, el: document.getElementById(id) }));
  window.addEventListener('scroll', () => {
    const y = window.scrollY + window.innerHeight * 0.4;
    if (y < window.innerHeight * 0.6) { setActive('atlas'); return; }
    let current = 'atlas';
    for (const s of sections) if (s.el && s.el.offsetTop <= y) current = s.id;
    setActive(current);
  }, { passive: true });

  return { setActive };
}

export function initReveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal, .build, .insight, .timeline li').forEach(el => {
    el.classList.add('reveal');
    io.observe(el);
  });
}

export function initObserverCount() {
  const el = document.getElementById('observer-count');
  let n = 1;
  setInterval(() => {
    if (Math.random() > 0.7) {
      n = Math.max(1, n + (Math.random() > 0.3 ? 1 : -1));
      el.textContent = n;
    }
  }, 4000);
}
