// Site-wide interaction layer: navigation state, scrollspy, scroll progress,
// staggered reveals, spotlight card glow, and the copy-email affordance.

export function initInteractions() {
  initNav();
  initReveals();
  initSpotlight();
  initCopyEmail();
  document.getElementById('year')?.append(String(new Date().getFullYear()));
  requestAnimationFrame(() => document.body.classList.add('is-loaded'));
}

// ------------------------------------------------------------------ nav

function initNav() {
  const nav = document.getElementById('site-nav');
  const progress = document.getElementById('scroll-progress');
  const menuBtn = document.getElementById('menu-toggle');
  const links = [...document.querySelectorAll('[data-nav-link]')];

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      nav?.classList.toggle('is-scrolled', window.scrollY > 24);
      if (progress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      }
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Scrollspy — the link whose section owns the viewport center wins.
  const sections = links
    .map((l) => document.querySelector(l.hash))
    .filter(Boolean);
  if (sections.length) {
    const spy = () => {
      const mid = window.scrollY + window.innerHeight * 0.4;
      let current = null;
      for (const s of sections) if (s.offsetTop <= mid) current = s;
      for (const l of links) {
        const active = current && l.hash === `#${current.id}`;
        l.classList.toggle('is-active', !!active);
        active ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
      }
    };
    window.addEventListener('scroll', spy, { passive: true });
    spy();
  }

  // Mobile menu.
  if (menuBtn) {
    const close = () => {
      document.body.classList.remove('menu-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    };
    menuBtn.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    for (const l of links) l.addEventListener('click', close);
    document.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  }
}

// -------------------------------------------------------------- reveals

function initReveals() {
  const els = document.querySelectorAll('.reveal');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const el of els) el.classList.add('is-visible');
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  for (const el of els) io.observe(el);
}

// ------------------------------------------------------------ spotlight

// Cursor-tracked glow on .glow-card elements (border + interior wash).
// Cards are added dynamically (skill cards), so delegate from document.
function initSpotlight() {
  if (window.matchMedia('(hover: none)').matches) return;
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.glow-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, { passive: true });
}

// ----------------------------------------------------------- copy email

function initCopyEmail() {
  const btn = document.getElementById('copy-email');
  if (!btn) return;
  const label = btn.querySelector('.copy-label');
  const original = label.textContent;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.email);
      label.textContent = 'Copied to clipboard';
      btn.classList.add('is-copied');
      setTimeout(() => {
        label.textContent = original;
        btn.classList.remove('is-copied');
      }, 1800);
    } catch {
      window.location.href = `mailto:${btn.dataset.email}`;
    }
  });
}
