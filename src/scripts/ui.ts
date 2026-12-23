/* Client-side UI behaviour. Runs on every page (also after view transitions). */

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel as any)) as T[];

/* ------------------------------------------------------------------ nav */
function navState() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!nav) return;
  nav.classList.toggle('is-scrolled', window.scrollY > 24);
}

function navActive() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!nav) return;
  const key = document.body.dataset.active ?? '';
  $$<HTMLAnchorElement>('a[data-key]', nav).forEach((a) => {
    if (a.dataset.key === key) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  nav.classList.remove('menu-open');
  nav.querySelector('[data-menu-toggle]')?.setAttribute('aria-expanded', 'false');
}

/* ------------------------------------------------------------------ reveal */
let revealObs: IntersectionObserver | undefined;
function reveal() {
  revealObs?.disconnect();
  const els = $$('.reveal:not(.is-in)');
  if (reduced() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
  revealObs = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      el.classList.add('is-in');
      revealObs!.unobserve(el);
      // drop the GPU layer once the fade is done
      el.addEventListener('transitionend', () => el.classList.add('is-done'), { once: true });
    }
  }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
  els.forEach((e) => revealObs!.observe(e));
}

/* ------------------------------------------------------------------ count-up */
// Evenly paced (every step takes the same time, no long pause before the last one),
// one shared animation loop for all counters, digits of fixed width (CSS).
const counting = new Map<HTMLElement, { to: number; t0: number; dur: number; shown: number }>();
let countLoop = 0;
function countTick(t: number) {
  for (const [el, c] of counting) {
    const p = Math.min(1, (t - c.t0) / c.dur);
    const v = Math.min(c.to, Math.floor(c.to * (p * (2 - p)) + 0.5 * p)); // gentle ease-out, ends exactly on c.to
    if (v !== c.shown) { el.textContent = String(v); c.shown = v; }
    if (p >= 1) { el.textContent = String(c.to); counting.delete(el); }
  }
  countLoop = counting.size ? requestAnimationFrame(countTick) : 0;
}
let countObs: IntersectionObserver | undefined;
function countUp() {
  countObs?.disconnect();
  counting.clear();
  const els = $$('[data-count]');
  if (reduced() || !('IntersectionObserver' in window)) return; // numbers are already in the HTML
  const start = (el: HTMLElement) => {
    const to = Number(el.dataset.count);
    if (!Number.isFinite(to) || to <= 0) { el.textContent = el.dataset.count ?? ''; return; }
    counting.set(el, { to, t0: performance.now(), dur: Math.min(900, Math.max(300, to * 70)), shown: 0 });
    if (!countLoop) countLoop = requestAnimationFrame(countTick);
  };
  countObs = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { start(e.target as HTMLElement); countObs!.unobserve(e.target); }
  }, { threshold: 0 }); // start as soon as any part is visible, so no "0" peeks in at the edge
  const h = window.innerHeight;
  for (const el of els) {
    const to = Number(el.dataset.count);
    if (!Number.isFinite(to) || to <= 0) continue;
    const r = el.getBoundingClientRect();
    if (r.top < h && r.bottom > 0) { start(el); continue; } // on screen now: count right away
    el.textContent = '0'; // start from 0 – no visible jump back from the final number
    countObs.observe(el);
  }
}

/* ------------------------------------------------------------------ upcoming / countdown */
function timeline() {
  const now = Date.now();
  $$('[data-when]').forEach((el) => {
    const past = new Date(el.dataset.when!).getTime() < now - 3 * 3600e3;
    el.classList.toggle('is-past', past);
    el.classList.toggle('is-upcoming', !past);
  });
  // lists that only show the first N upcoming entries
  $$('[data-upcoming-list]').forEach((list) => {
    const n = Number(list.dataset.upcomingList || 3);
    const items = $$('[data-when]', list);
    let shown = 0;
    items.forEach((i) => {
      const show = i.classList.contains('is-upcoming') && shown < n;
      if (show) shown++;
      i.hidden = !show;
    });
    const empty = list.closest('section')?.querySelector<HTMLElement>('[data-upcoming-empty]');
    if (empty) empty.hidden = shown > 0;
  });
  const cd = document.querySelector<HTMLElement>('[data-countdown]');
  if (cd) {
    const first = $$('[data-upcoming-list] [data-when]').find((i) => !i.hidden && i.classList.contains('is-upcoming'));
    const box = cd.closest<HTMLElement>('[data-countdown-box]');
    if (!first) { if (box) box.hidden = true; return; }
    const target = new Date(first.dataset.when!).getTime();
    const label = cd.querySelector('[data-countdown-label]');
    if (label) label.textContent = first.dataset.label ?? '';
    const meta = cd.querySelector('[data-countdown-meta]');
    if (meta) meta.textContent = first.dataset.meta ?? '';
    const link = cd.querySelector<HTMLAnchorElement>('[data-countdown-link]');
    if (link && first.dataset.href) link.href = first.dataset.href;
    const route = cd.querySelector<HTMLAnchorElement>('[data-countdown-route]');
    if (route) { route.hidden = !first.dataset.route; if (first.dataset.route) routeLink(route, first.dataset.route); }
    // the featured match is not repeated in the "Danach" list
    first.hidden = true;
    const after = first.closest<HTMLElement>('[data-upcoming-list]')?.parentElement;
    if (after) after.hidden = !$$('[data-when]', first.parentElement!).some((i) => !i.hidden);
    const tick = () => {
      const d = Math.max(0, target - Date.now());
      const parts = [Math.floor(d / 864e5), Math.floor(d / 36e5) % 24, Math.floor(d / 6e4) % 60, Math.floor(d / 1e3) % 60];
      $$('[data-cd]', cd).forEach((el, i) => (el.textContent = String(parts[i]).padStart(2, '0')));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    document.addEventListener('astro:before-swap', () => clearInterval(id), { once: true });
  }
}

/* ------------------------------------------------------------------ parallax */
let parallaxEls: HTMLElement[] = [];
function parallax() {
  parallaxEls = reduced() ? [] : $$('[data-parallax]');
  onScroll();
}
let scrollTicking = false;
function onScroll() {
  scrollTicking = false;
  navState();
  const y = window.scrollY;
  if (y > window.innerHeight * 1.2) return; // hero is out of view: nothing to move
  for (const el of parallaxEls) {
    const k = Number(el.dataset.parallax || 0.3);
    el.style.transform = `translate3d(0, ${Math.round(y * k)}px, 0)`;
  }
}

/* ------------------------------------------------------------------ carousel */
function carousels() {
  $$('[data-carousel]').forEach((root) => {
    const track = root.querySelector<HTMLElement>('[data-track]')!;
    const slides = $$('[data-slide]', root);
    const dots = $$('[data-dot]', root);
    const idx = () => Math.round(track.scrollLeft / track.clientWidth);
    const go = (i: number) => track.scrollTo({ left: ((i + slides.length) % slides.length) * track.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
    root.querySelector('[data-prev]')?.addEventListener('click', () => go(idx() - 1));
    root.querySelector('[data-next]')?.addEventListener('click', () => go(idx() + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    const sync = () => { const i = idx(); dots.forEach((d, j) => d.classList.toggle('is-active', i === j)); slides.forEach((s, j) => s.classList.toggle('is-active', i === j)); };
    track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    sync();
  });
}

/* ------------------------------------------------------------------ lightbox */
let lb: { items: HTMLElement[]; i: number } | null = null;
function lbShow(i: number) {
  const dlg = document.querySelector<HTMLDialogElement>('[data-lightbox]');
  if (!dlg || !lb) return;
  lb.i = (i + lb.items.length) % lb.items.length;
  const it = lb.items[lb.i];
  const img = dlg.querySelector<HTMLImageElement>('[data-lb-img]')!;
  img.classList.add('is-swapping');
  const next = new Image();
  next.src = it.dataset.full!;
  const apply = () => {
    img.src = next.src;
    img.alt = it.dataset.caption || '';
    img.classList.remove('is-swapping');
  };
  next.decode().then(apply, apply);
  dlg.querySelector('[data-lb-cap]')!.textContent = it.dataset.caption || '';
  dlg.querySelector('[data-lb-count]')!.textContent = lb.items.length > 1 ? `${lb.i + 1} / ${lb.items.length}` : '';
  dlg.querySelectorAll<HTMLElement>('[data-lb-prev],[data-lb-next]').forEach((b) => (b.hidden = lb!.items.length < 2));
  // preload neighbour
  const n = lb.items[(lb.i + 1) % lb.items.length];
  if (n) new Image().src = n.dataset.full!;
}
function lbOpen(el: HTMLElement) {
  const dlg = document.querySelector<HTMLDialogElement>('[data-lightbox]');
  if (!dlg) return;
  const items = $$(`[data-lb="${el.dataset.lb}"]`).filter((x, i, a) => a.findIndex((y) => y.dataset.full === x.dataset.full) === i);
  lb = { items, i: Math.max(0, items.findIndex((x) => x.dataset.full === el.dataset.full)) };
  lbShow(lb.i);
  dlg.showModal();
}

/* ------------------------------------------------------------------ OSM map (2-click) */
function maps() {
  $$('[data-osm]').forEach((box) => {
    box.querySelector('button')?.addEventListener('click', () => {
      const { lat, lng } = box.dataset as { lat: string; lng: string };
      const d = 0.006;
      const f = document.createElement('iframe');
      f.title = 'Karte der Glückaufhalle (OpenStreetMap)';
      f.loading = 'lazy';
      f.src = `https://www.openstreetmap.org/export/embed.html?bbox=${+lng - d * 1.6}%2C${+lat - d}%2C${+lng + d * 1.6}%2C${+lat + d}&layer=mapnik&marker=${+lat}%2C${+lng}`;
      box.replaceChildren(f);
      box.classList.add('is-live');
    }, { once: true });
  });
}

/* ------------------------------------------------------------------ global, bound once */
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const toggle = t.closest('[data-menu-toggle]');
  if (toggle) {
    const nav = toggle.closest('[data-nav]')!;
    const open = !nav.classList.contains('menu-open');
    nav.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    return;
  }
  const lbEl = t.closest<HTMLElement>('[data-lb]');
  if (lbEl) { e.preventDefault(); lbOpen(lbEl); return; }
  if (t.closest('[data-lb-close]')) { document.querySelector<HTMLDialogElement>('[data-lightbox]')?.close(); return; }
  if (t.closest('[data-lb-prev]')) { lbShow((lb?.i ?? 0) - 1); return; }
  if (t.closest('[data-lb-next]')) { lbShow((lb?.i ?? 0) + 1); return; }
  if (t.matches('[data-lightbox]')) (t as HTMLDialogElement).close(); // click on backdrop
});
document.addEventListener('keydown', (e) => {
  const dlg = document.querySelector<HTMLDialogElement>('[data-lightbox]');
  if (!dlg?.open) return;
  if (e.key === 'ArrowLeft') lbShow((lb?.i ?? 0) - 1);
  if (e.key === 'ArrowRight') lbShow((lb?.i ?? 0) + 1);
});
let touchX = 0;
document.addEventListener('touchstart', (e) => { if ((e.target as HTMLElement).closest('[data-lightbox]')) touchX = e.touches[0].clientX; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!(e.target as HTMLElement).closest('[data-lightbox]') || !touchX) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) lbShow((lb?.i ?? 0) + (dx < 0 ? 1 : -1));
  touchX = 0;
});
// at most one update per frame, however many scroll events arrive
window.addEventListener('scroll', () => {
  if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(onScroll); }
}, { passive: true });

/* ------------------------------------------------------------------ training closures */
function closures() {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
  const minus = (iso: string, n: number) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d) - n * 864e5).toISOString().slice(0, 10);
  };
  $$('[data-closures]').forEach((box) => {
    const days = Number(box.dataset.closures || 0);
    let shown = 0;
    $$('[data-closure]', box).forEach((el) => {
      const on = today <= el.dataset.to! && (!days || today >= minus(el.dataset.from!, days));
      el.hidden = !on;
      if (on) shown++;
    });
    box.hidden = !shown;
    box.closest<HTMLElement>('[data-closures-section]')?.toggleAttribute('hidden', !shown);
  });
}

/* ------------------------------------------------------------------ route links */
/** Opens the device's own maps app: Apple Maps on iPhone/iPad/Mac, the default maps app on Android. */
function routeLink(a: HTMLAnchorElement, q: string) {
  const ua = navigator.userAgent;
  const enc = encodeURIComponent(q);
  if (/iPhone|iPad|iPod|Macintosh/.test(ua)) a.href = `https://maps.apple.com/?daddr=${enc}&dirflg=d`;
  else if (/Android/.test(ua)) { a.href = `geo:0,0?q=${enc}`; a.removeAttribute('target'); }
  else a.href = `https://www.google.com/maps/dir/?api=1&destination=${enc}`;
}
function routes() {
  const now = Date.now();
  $$<HTMLAnchorElement>('a[data-route]').forEach((a) => {
    if (a.dataset.routeUntil && new Date(a.dataset.routeUntil).getTime() < now) { a.hidden = true; return; }
    routeLink(a, a.dataset.route!);
  });
}

document.addEventListener('astro:page-load', () => {
  navActive();
  reveal();
  countUp();
  timeline();
  parallax();
  carousels();
  maps();
  closures();
  routes();
});
