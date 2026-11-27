// Lightbox for the past themes wall and the Cheers gallery. Links marked data-lb-item open in the viewer instead of
// navigating; items in the same data-lb-group can be browsed with the arrows, arrow keys or a swipe. Items hidden by
// a filter are skipped.
//   data-lb-type     photo | mp4 | youtube | link   (link = a video we can't embed, e.g. Instagram: poster + button)
//   data-lb-src      the photo / mp4 / YouTube id / external link
//   data-lb-poster   poster image for videos
//   data-lb-title, data-lb-meta, data-lb-alt

let items: HTMLElement[] = [];
let index = 0;

const $ = <T extends Element>(root: ParentNode, sel: string) => root.querySelector<T>(sel)!;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

function render(dlg: HTMLDialogElement) {
  const item = items[index];
  const d = item.dataset;
  const stage = $<HTMLElement>(dlg, '[data-lb-stage]');
  stage.replaceChildren();
  const type = d.lbType || 'photo';
  if (type === 'mp4') {
    const v = el('video', { src: d.lbSrc!, controls: '', playsinline: '', preload: 'metadata' });
    if (d.lbPoster) v.poster = d.lbPoster;
    stage.append(v);
    v.play().catch(() => {});
  } else if (type === 'youtube') {
    const box = el('div', { class: `lightbox__frame${d.lbTall ? ' lightbox__frame--tall' : ''}` });
    box.append(el('iframe', {
      src: `https://www.youtube-nocookie.com/embed/${d.lbSrc}?autoplay=1&rel=0&playsinline=1`,
      title: d.lbTitle || 'Video',
      allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
      allowfullscreen: '',
    }));
    stage.append(box);
  } else if (type === 'link') {
    const box = el('div', { class: 'lightbox__link' });
    if (d.lbPoster) box.append(el('img', { src: d.lbPoster, alt: d.lbAlt || '' }));
    const host = /instagram\.com/.test(d.lbSrc || '') ? 'Instagram' : /tiktok\.com/.test(d.lbSrc || '') ? 'TikTok' : 'the video';
    const a = el('a', { class: 'btn btn--cream', href: d.lbSrc!, target: '_blank', rel: 'noopener' });
    a.textContent = `Watch on ${host}`;
    box.append(a);
    stage.append(box);
  } else {
    stage.append(el('img', { src: d.lbSrc || item.getAttribute('href') || '', alt: d.lbAlt || '' }));
  }
  const cap = $<HTMLElement>(dlg, '[data-lb-caption]');
  cap.replaceChildren();
  if (d.lbTitle) cap.append(Object.assign(el('strong'), { textContent: d.lbTitle }));
  const meta = [d.lbMeta, items.length > 1 ? `${index + 1} of ${items.length}` : ''].filter(Boolean).join(' · ');
  if (meta) cap.append(document.createTextNode(meta));
  const single = items.length < 2;
  $<HTMLElement>(dlg, '[data-lb-prev]').style.visibility = single ? 'hidden' : '';
  $<HTMLElement>(dlg, '[data-lb-next]').style.visibility = single ? 'hidden' : '';
}

function go(dlg: HTMLDialogElement, step: number) {
  if (items.length < 2) return;
  index = (index + step + items.length) % items.length;
  render(dlg);
}

function setup(dlg: HTMLDialogElement) {
  if (dlg.dataset.ready) return;
  dlg.dataset.ready = '1';
  $<HTMLElement>(dlg, '[data-lb-close]').addEventListener('click', () => dlg.close());
  $<HTMLElement>(dlg, '[data-lb-prev]').addEventListener('click', () => go(dlg, -1));
  $<HTMLElement>(dlg, '[data-lb-next]').addEventListener('click', () => go(dlg, 1));
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(dlg, -1);
    if (e.key === 'ArrowRight') go(dlg, 1);
  });
  // Tap the dark area around the photo to close.
  dlg.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === dlg || t.matches('.lightbox__inner, [data-lb-stage]')) dlg.close();
  });
  // Swipe left/right on phones.
  let x0: number | null = null;
  const stage = $<HTMLElement>(dlg, '[data-lb-stage]');
  stage.addEventListener('pointerdown', (e) => { x0 = e.clientX; }, { passive: true });
  stage.addEventListener('pointerup', (e) => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 50) go(dlg, e.clientX < x0 ? 1 : -1);
    x0 = null;
  }, { passive: true });
  // Stop videos when closing.
  dlg.addEventListener('close', () => $<HTMLElement>(dlg, '[data-lb-stage]').replaceChildren());
}

document.addEventListener('click', (e) => {
  const link = (e.target as Element | null)?.closest<HTMLElement>('[data-lb-item]');
  if (!link || (e as MouseEvent).metaKey || (e as MouseEvent).ctrlKey || (e as MouseEvent).shiftKey) return;
  const dlg = document.querySelector<HTMLDialogElement>('[data-lightbox]');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  e.preventDefault();
  setup(dlg);
  const group = link.dataset.lbGroup;
  items = [...document.querySelectorAll<HTMLElement>(`[data-lb-item][data-lb-group="${group}"]`)].filter((x) => !x.closest('[hidden]'));
  index = Math.max(0, items.indexOf(link));
  render(dlg);
  dlg.showModal();
}, true); // capture: before Astro's router sees the click
