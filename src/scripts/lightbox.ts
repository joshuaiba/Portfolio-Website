/**
 * Enlarged print viewer (ported from preview/motion.html).
 * - Opens with a brief fade (build/motion.css dialog[open]).
 * - ←/→ and the buttons step through a gallery; Escape closes.
 * - Focus returns to the exact frame that opened it.
 * - Interrupted swaps are cancelled; no transient styles are left behind.
 */

export interface LightboxItem {
  /** Media ID; with data-lightbox-param the open photo is kept in the URL. */
  id?: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string | null;
  credit: string | null;
  illustrative: boolean;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initLightbox() {
  const found = document.querySelector<HTMLDialogElement>('[data-lightbox-dialog]');
  if (!found) return;
  const dialog: HTMLDialogElement = found;
  const img = dialog.querySelector<HTMLImageElement>('[data-lightbox-img]')!;
  const text = dialog.querySelector<HTMLElement>('[data-lightbox-text]')!;
  const count = dialog.querySelector<HTMLElement>('[data-lightbox-count]')!;
  const prev = dialog.querySelector<HTMLButtonElement>('[data-lightbox-prev]')!;
  const next = dialog.querySelector<HTMLButtonElement>('[data-lightbox-next]')!;
  const archive = dialog.querySelector<HTMLAnchorElement>('[data-lightbox-archive-link]');

  let items: LightboxItem[] = [];
  let index = 0;
  let opener: HTMLElement | null = null;
  let fade: Animation | null = null;
  // URL integration (photo roll): ?photo=<id> while open; Back closes.
  let param: string | null = null;
  let pushed = false;
  let closingFromHistory = false;

  function syncUrl(mode: 'push' | 'replace') {
    const id = items[index]?.id;
    if (!param || !id) return;
    const url = new URL(location.href);
    url.searchParams.set(param, id);
    if (mode === 'push') history.pushState({ lightbox: true }, '', url);
    else history.replaceState(history.state, '', url);
  }

  function show(i: number, animate: boolean) {
    index = (i + items.length) % items.length;
    const item = items[index];
    fade?.cancel();
    fade = null;
    img.src = item.src;
    img.width = item.width;
    img.height = item.height;
    img.alt = item.alt;
    const parts = [item.caption ?? item.alt, item.credit ? `Photo: ${item.credit}` : null, item.illustrative ? 'Illustrative artwork' : null];
    text.textContent = parts.filter(Boolean).join(' · ');
    count.textContent = items.length > 1 ? `${index + 1} of ${items.length}` : '';
    prev.hidden = next.hidden = items.length < 2;
    if (param && dialog.open) syncUrl('replace');
    if (animate && !reduced()) {
      fade = img.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
      fade.onfinish = () => {
        fade = null;
      };
    }
  }

  document.addEventListener('click', (e) => {
    const trigger = (e.target as Element).closest<HTMLElement>('[data-lightbox]');
    if (!trigger) return;
    e.preventDefault();
    try {
      items = JSON.parse(trigger.dataset.lightbox ?? '[]') as LightboxItem[];
    } catch {
      items = [];
    }
    if (!items.length) return;
    opener = trigger;
    if (archive) archive.href = trigger.dataset.lightboxArchive ?? '/photos';
    param = trigger.dataset.lightboxParam ?? null;
    show(Number(trigger.dataset.lightboxStart ?? 0), false);
    dialog.showModal();
    if (param) {
      // A deep link (?photo= on load) replaces; a click adds a history entry so Back closes.
      const replace = trigger.dataset.lightboxReplace === 'true';
      delete trigger.dataset.lightboxReplace;
      syncUrl(replace ? 'replace' : 'push');
      pushed = !replace;
    }
  });

  addEventListener('popstate', () => {
    if (!dialog.open) return;
    closingFromHistory = true;
    dialog.close();
  });

  prev.addEventListener('click', () => show(index - 1, true));
  next.addEventListener('click', () => show(index + 1, true));
  dialog.addEventListener('keydown', (e) => {
    if (items.length < 2) return;
    if (e.key === 'ArrowLeft') show(index - 1, true);
    else if (e.key === 'ArrowRight') show(index + 1, true);
    else return;
    e.preventDefault();
  });
  // A click on the backdrop (outside the print and controls) closes.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    fade?.cancel();
    fade = null;
    if (param) {
      if (pushed && !closingFromHistory) history.back();
      else if (!pushed) {
        const url = new URL(location.href);
        url.searchParams.delete(param);
        history.replaceState(history.state, '', url);
      }
    }
    param = null;
    pushed = false;
    closingFromHistory = false;
    img.removeAttribute('src');
    opener?.focus({ preventScroll: true });
    opener = null;
  });
}
