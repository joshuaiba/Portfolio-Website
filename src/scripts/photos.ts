/** Photo roll filters with URL persistence and native Back navigation. */

type Filter = string;

interface Item {
  id: string;
}

export function initPhotoRoll() {
  const roll = document.querySelector<HTMLElement>('[data-roll]');
  if (!roll) return;
  const rows = [...roll.querySelectorAll<HTMLLIElement>('[data-sheet] > li')];
  const links = [...roll.querySelectorAll<HTMLAnchorElement>('[data-filter]')];
  const status = roll.querySelector<HTMLElement>('[data-roll-status]')!;
  const empty = roll.querySelector<HTMLElement>('[data-roll-empty]')!;
  const all: Item[] = JSON.parse(rows[0]?.querySelector<HTMLElement>('[data-lightbox]')?.dataset.lightbox ?? '[]');

  const known = new Set(links.map((a) => a.dataset.filter));
  const current = (): Filter => {
    const f = new URLSearchParams(location.search).get('filter');
    return f && known.has(f) ? f : 'all';
  };

  function apply(filter: Filter, announce: boolean) {
    const visible = rows.filter((li) => (li.dataset.tags ?? '').split(' ').includes(filter));
    const list = visible.map((li) => all.find((i) => i.id === li.querySelector<HTMLElement>('.exposure')!.dataset.id)!);
    rows.forEach((li) => (li.hidden = !visible.includes(li)));
    // Renumber the negatives and give each frame the filtered set for prev/next.
    visible.forEach((li, n) => {
      const b = li.querySelector<HTMLElement>('.exposure')!;
      b.dataset.lightbox = JSON.stringify(list);
      b.dataset.lightboxStart = String(n);
      const no = String(n + 1).padStart(2, '0');
      li.querySelector('[data-no]')!.textContent = no;
      b.setAttribute('aria-label', b.getAttribute('aria-label')!.replace(/photograph \d+/, `photograph ${no}`));
    });
    links.forEach((a) => (a.dataset.filter === filter ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    empty.hidden = visible.length > 0;
    if (announce) status.textContent = `${visible.length} photograph${visible.length === 1 ? '' : 's'}, ${filter === 'all' ? 'all groups' : filter}`;
  }

  links.forEach((a) =>
    a.addEventListener('click', (e) => {
      const filter = a.dataset.filter as Filter;
      if (e.metaKey || e.ctrlKey || e.shiftKey || filter === current()) return;
      e.preventDefault();
      const url = new URL(location.href);
      url.searchParams.delete('photo');
      if (filter === 'all') url.searchParams.delete('filter');
      else url.searchParams.set('filter', filter);
      history.pushState({ filter }, '', url);
      apply(filter, true);
    }),
  );

  addEventListener('popstate', () => apply(current(), true));

  apply(current(), false);

  // Deep link: ?photo=<id> opens that frame (replacing, so Back leaves the page as expected).
  const photo = new URLSearchParams(location.search).get('photo');
  const trigger = photo ? rows.find((li) => !li.hidden && li.querySelector<HTMLElement>('.exposure')!.dataset.id === photo)?.querySelector<HTMLElement>('.exposure') : null;
  if (trigger) {
    trigger.dataset.lightboxReplace = 'true';
    // Wait until every module script (including the lightbox) has run.
    document.addEventListener('DOMContentLoaded', () => trigger.click(), { once: true });
  }
}
