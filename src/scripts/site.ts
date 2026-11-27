// Public site behaviour: the bubble menu overlay, bubble → page-header view transitions, the header (hide on scroll,
// home logo hand-off), the floating Menu button and gentle scroll reveals. Astro's <ClientRouter /> swaps pages
// without a reload, so per-page setup runs on every `astro:page-load` and cleans up after itself.

type Cleanup = () => void;
let cleanups: Cleanup[] = [];

const idle = (fn: () => void, timeout = 2000) =>
  'requestIdleCallback' in window ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, 400);

// iOS Safari only applies :active (the bubbles' squash) when a touch listener exists.
document.addEventListener('touchstart', () => {}, { passive: true });

/* ---------- Bubble → header morph ----------
   Every bubble image knows its view-transition name (data-vt). The home grid and the page headers carry theirs all
   the time; the menu overlay's bubbles get theirs when tapped. Before navigating, only the tapped bubble keeps its
   name, so exactly one element per name exists and it flies into the new page's header. Runs in the capture phase,
   before Astro's router handles the click. */
document.addEventListener(
  'click',
  (e) => {
    const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[data-bubble]');
    if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (link.getAttribute('aria-current') === 'page') return;
    const img = link.querySelector<HTMLElement>('[data-vt]');
    if (!img?.dataset.vt) return;
    document.querySelectorAll<HTMLElement>('[data-vt]').forEach((el) => {
      if (el !== img) el.style.viewTransitionName = 'none';
    });
    img.style.viewTransitionName = img.dataset.vt;
    // The current page's header stays part of the page snapshot (under the menu overlay) instead of floating above it.
    document.querySelectorAll<HTMLElement>('.page-head__band').forEach((band) => (band.style.viewTransitionName = 'none'));
    link.classList.remove('is-going');
    void link.offsetWidth; // restart the pop animation
    link.classList.add('is-going');
  },
  true,
);

/* ---------- Bubble menu overlay ---------- */
function initMenu() {
  const menu = document.querySelector<HTMLDialogElement>('[data-menu]');
  if (!menu || typeof menu.showModal !== 'function') return; // no <dialog>: the buttons stay links to the home bubbles
  document.querySelectorAll<HTMLElement>('[data-menu-open]').forEach((btn) =>
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (!menu.open) menu.showModal();
    }),
  );
  menu.querySelector('[data-menu-close]')?.addEventListener('click', () => menu.close());
  // Tapping the bubble of the page you're on just closes the menu.
  menu.addEventListener('click', (e) => {
    const here = (e.target as Element).closest('a[aria-current="page"]');
    if (here) {
      e.preventDefault();
      menu.close();
      window.scrollTo({ top: 0 });
    }
  });
  // Fetch the menu's bubbles in a quiet moment, so they're ready before anyone opens it.
  idle(() => menu.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => (img.loading = 'eager')), 3000);
}

/* ---------- Header + floating button ---------- */
function initHeader() {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  const fab = document.querySelector<HTMLElement>('[data-fab]');
  if (!header) return;

  // Hide the header while scrolling down (more room on phones), bring it back on the way up.
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    header.toggleAttribute('data-scrolled', y > 8);
    if (Math.abs(y - lastY) > 8) {
      header.toggleAttribute('data-hidden', y > lastY && y > 240);
      lastY = y;
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  const onFocus = (e: FocusEvent) => {
    if (header.contains(e.target as Node)) header.removeAttribute('data-hidden');
  };
  header.addEventListener('focusin', onFocus);
  cleanups.push(() => window.removeEventListener('scroll', onScroll));

  // Home: the header logo appears once the big logo has scrolled away; the floating Menu button steps aside while
  // the page's own bubbles are on screen.
  const bigLogo = document.querySelector('[data-home-logo]');
  const homeBubbles = document.querySelector('#bubbles');
  if (!('IntersectionObserver' in window)) return;
  if (bigLogo) {
    const io = new IntersectionObserver(([en]) => header.toggleAttribute('data-past-logo', !en.isIntersecting), {
      rootMargin: `-${header.offsetHeight}px 0px 0px 0px`,
    });
    io.observe(bigLogo);
    cleanups.push(() => io.disconnect());
  }
  if (homeBubbles && fab) {
    const io = new IntersectionObserver(([en]) => fab.toggleAttribute('data-away', en.isIntersecting), { threshold: 0.25 });
    io.observe(homeBubbles);
    cleanups.push(() => io.disconnect());
  }
}

/* ---------- Scroll reveals (once, calm) ---------- */
function initReveal() {
  const items = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
  );
  items.forEach((el) => io.observe(el));
  cleanups.push(() => io.disconnect());
}

document.addEventListener('astro:page-load', () => {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  initMenu();
  initHeader();
  initReveal();
});
