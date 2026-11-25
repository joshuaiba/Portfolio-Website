/**
 * Workshop file stack (ported from preview/motion.html "Workshop files").
 * Selecting a folder pulls it 6 px (build/motion.css .file-tab), crossfades
 * its product image onto the monitor in ~180 ms and repoints the explicit
 * "Open project" link and the floppy. Selection updates in one frame.
 */

interface Preview {
  src: string;
  width: number;
  height: number;
  alt: string;
  illustrative: boolean;
  contain: boolean;
}

interface WorkshopFile {
  id: string;
  label: string;
  path: string;
  preview: Preview | null;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initWorkshop() {
  const data = document.querySelector<HTMLScriptElement>('script[data-workshop]');
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('button[data-tab]')];
  const screen = document.querySelector<HTMLElement>('.obj[data-recipe="monitor"] .mount');
  if (!data || !tabs.length || !screen) return;
  const mount: HTMLElement = screen;
  const files = new Map((JSON.parse(data.textContent ?? '[]') as WorkshopFile[]).map((f) => [f.id, f]));
  const open = document.querySelector<HTMLAnchorElement>('[data-open-project]');
  const openTitle = document.querySelector<HTMLElement>('[data-project-title]');
  const screenTitle = document.querySelector<HTMLElement>('[data-screen-title]');
  const floppy = document.querySelector<HTMLAnchorElement>('a.obj[data-recipe="floppy"]');
  let fade: Animation | null = null;
  let cleanup: (() => void) | null = null;
  let token = 0;

  async function select(id: string) {
    const file = files.get(id);
    if (!file) return;
    const mine = ++token;

    // Prepare the incoming image before anything changes.
    let incoming: HTMLImageElement | null = null;
    if (file.preview) {
      incoming = new Image(file.preview.width, file.preview.height);
      incoming.src = file.preview.src;
      incoming.alt = '';
      incoming.decoding = 'async';
      await incoming.decode().catch(() => undefined);
      if (mine !== token) return; // a newer selection won
    }

    // One frame: tabs, labels, links and the monitor all change together.
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.tab === id)));
    if (open) open.href = file.path;
    if (openTitle) openTitle.textContent = file.label;
    if (screenTitle) screenTitle.textContent = file.label;
    if (floppy) {
      floppy.href = file.path;
      const name = floppy.querySelector('.sr-only');
      if (name) name.textContent = `Open ${file.label}`;
    }
    mount.dataset.media = file.id;
    mount.dataset.fit = file.preview?.contain ? 'contain' : '';
    mount.querySelector('.illus-tag')?.toggleAttribute('hidden', !file.preview?.illustrative);

    // Finish any interrupted fade, keep only the current picture, then fade in.
    fade?.cancel();
    fade = null;
    cleanup?.();
    const old = [...mount.querySelectorAll('img')];
    if (!incoming) {
      old.forEach((img) => img.remove());
      return;
    }
    mount.append(incoming);
    let timer = 0;
    const done = () => {
      clearTimeout(timer);
      old.forEach((img) => img.remove());
      cleanup = null;
    };
    if (reduced() || !old.length) {
      done();
      return;
    }
    cleanup = done;
    fade = incoming.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    // Release the outgoing picture on a timer, not the animation event, which
    // some engines throttle; an interrupting selection runs it immediately.
    timer = window.setTimeout(() => {
      fade = null;
      done();
    }, 200);
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => void select(tab.dataset.tab!));
    // Arrow keys move between folders; Enter/Space select (native buttons).
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      tabs[(i + step + tabs.length) % tabs.length].focus();
    });
  });
}
