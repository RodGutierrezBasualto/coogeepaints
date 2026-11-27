/** Shared admin helpers: DOM, dialogs, toasts, API calls, photo cropping/compressing/uploading, videos. */

/* ===================================================================== */
/* Helpers                                                               */
/* ===================================================================== */
export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

/** The site's base path ("/" normally), so the admin also works under a sub-folder. */
export const BASE = document.body.dataset.base || '/';
export const adminUrl = (p: string) => `${BASE}admin/${p.replace(/^\//, '')}`;
export const apiUrl = (p: string) => `${BASE}api/admin/${p.replace(/^\//, '')}`;
export const uploadUrl = (name: string) => `${BASE}uploads/${name}`;

export type Attrs = Record<string, string | number | boolean | undefined | null | ((e: Event) => void)>;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: (Node | string | null | false | undefined)[]) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v as EventListener);
    else if (k === 'value') (el as HTMLInputElement).value = String(v);
    else if (k === 'checked') (el as HTMLInputElement).checked = !!v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c) el.append(c);
  return el;
}

/** The same icons as AdminIcon.astro, for elements built in the browser. */
const ICONS: Record<string, string> = {
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
  photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-8 8"/>',
  play: '<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor" stroke="none"/>',
};
export function icon(name: keyof typeof ICONS, size = 20) {
  const span = document.createElement('span');
  span.innerHTML = `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  return span.firstElementChild!;
}

let toastTimer = 0;
export function toast(message: string, isError = false) {
  const el = $('[data-toast]');
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('is-error', isError);
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('is-on'), isError ? 6000 : 3000);
}

export function confirmDialog(title: string, text: string, okLabel = 'Delete'): Promise<boolean> {
  const dialog = $<HTMLDialogElement>('[data-confirm]')!;
  $('[data-confirm-title]', dialog)!.textContent = title;
  $('[data-confirm-text]', dialog)!.textContent = text;
  $('[data-confirm-ok]', dialog)!.textContent = okLabel;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true }));
}

export type ApiError = Error & { errors?: string[] };
const loginAgain = () => {
  toast('You’ve been logged out. Taking you to the login page…', true);
  setTimeout(() => (location.href = `${adminUrl('login/')}?next=${encodeURIComponent(location.pathname)}`), 1500);
  return Object.assign(new Error('unauthorised'), { errors: ['Please log in again.'] });
};

async function parse(res: Response) {
  if (res.status === 401) throw loginAgain();
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error('request failed'), { errors: data.errors ?? [data.error ?? 'Something went wrong. Please try again.'] });
  return data;
}

export async function api(method: string, path: string, body?: unknown) {
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw Object.assign(new Error('offline'), { errors: ['Couldn’t reach the website. Please check your internet connection and try again.'] });
  }
  return parse(res);
}

export const errorText = (err: unknown, fallback = 'Something went wrong. Please try again.') => (err as ApiError).errors?.[0] ?? fallback;
export const fmtBytes = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

/* ===================================================================== */
/* Photos: crop, compress, upload                                        */
/* ===================================================================== */
/** Longest side of photos saved to the website (sharp on phones and laptops, small to download). */
const MAX_EDGE = 1600;

export interface Processed { blob: Blob; w: number; h: number; originalSize: number }

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
    im.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}
/** WebP where the browser can make it; high-quality JPEG otherwise (Safari). */
async function encode(canvas: HTMLCanvasElement) {
  const webp = await toBlob(canvas, 'image/webp', 0.82);
  if (webp && webp.type === 'image/webp') return webp;
  return toBlob(canvas, 'image/jpeg', 0.85);
}

/** Draws part of an image (source rectangle) at no more than MAX_EDGE pixels and compresses it. */
async function render(src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, originalSize: number): Promise<Processed | null> {
  const k = Math.min(1, MAX_EDGE / Math.max(sw, sh));
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(sw * k));
  out.height = Math.max(1, Math.round(sh * k));
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, out.width, out.height);
  const blob = await encode(out);
  return blob ? { blob, w: out.width, h: out.height, originalSize } : null;
}

const notAPhoto = () => toast('Please choose a photo (JPG, PNG or WebP).', true);
const cantOpen = () => toast('Sorry, this photo can’t be opened here. Please try a JPG or PNG.', true);

/** Resizes and compresses a whole photo, without asking (used when adding several photos at once). */
export async function compressImage(file: File): Promise<Processed | null> {
  if (!file.type.startsWith('image/')) { notAPhoto(); return null; }
  let im: HTMLImageElement;
  try { im = await loadImage(file); } catch { cantOpen(); return null; }
  const result = await render(im, 0, 0, im.naturalWidth, im.naturalHeight, file.size);
  URL.revokeObjectURL(im.src);
  return result;
}

/**
 * Opens the cropper. `ratio` is a fixed shape (width ÷ height), or 'free' to offer "As is / Portrait / Square /
 * Landscape" (starting with the photo's own shape). Resolves with the cropped, compressed photo, or null.
 */
export async function cropImage(file: File, ratio: number | 'free' = 'free'): Promise<Processed | null> {
  if (!file.type.startsWith('image/')) { notAPhoto(); return null; }
  let im: HTMLImageElement;
  try { im = await loadImage(file); } catch { cantOpen(); return null; }
  const dialog = $<HTMLDialogElement>('[data-cropper]')!;
  const frame = $('[data-crop-frame]', dialog)!;
  const stage = $('[data-crop-stage]', dialog)!;
  const canvas = $<HTMLCanvasElement>('[data-crop-canvas]', dialog)!;
  const zoomEl = $<HTMLInputElement>('[data-crop-zoom]', dialog)!;
  const info = $('[data-crop-info]', dialog)!;
  const warn = $('[data-crop-warn]', dialog)!;
  const shapes = $('[data-crop-shapes]', dialog)!;
  const ctx = canvas.getContext('2d')!;
  const iw = im.naturalWidth, ih = im.naturalHeight;
  const own = iw / ih;
  let shape = ratio === 'free' ? own : ratio;
  shapes.hidden = ratio !== 'free';
  $$('[data-shape]', shapes).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shape === 'original')));
  info.textContent = `${iw} × ${ih} px · ${fmtBytes(file.size)}`;

  dialog.showModal();
  await new Promise(requestAnimationFrame);
  let sw = 0, sh = 0, cover = 1, zoom = 1, scale = 1, ox = 0, oy = 0;
  const dpr = Math.min(devicePixelRatio || 1, 2);

  const clamp = () => {
    ox = Math.min(0, Math.max(sw - iw * scale, ox));
    oy = Math.min(0, Math.max(sh - ih * scale, oy));
  };
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#10201e';
    ctx.fillRect(0, 0, sw, sh);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, ox, oy, iw * scale, ih * scale);
    const srcW = sw / scale, srcH = sh / scale;
    warn.hidden = Math.max(srcW, srcH) >= 900;
    warn.textContent = 'Heads up: this part of the photo is quite small, so it may look a little soft. A bigger photo will look sharper.';
  };
  /** Fits the crop frame (in the chosen shape) inside the available space and resets the zoom. */
  const layout = () => {
    const fw = frame.clientWidth, fh = frame.clientHeight;
    sw = Math.min(fw, fh * shape);
    sh = sw / shape;
    stage.style.width = `${sw}px`;
    stage.style.height = `${sh}px`;
    canvas.width = Math.round(sw * dpr);
    canvas.height = Math.round(sh * dpr);
    cover = Math.max(sw / iw, sh / ih);
    zoom = 1;
    scale = cover;
    ox = (sw - iw * scale) / 2;
    oy = (sh - ih * scale) / 2;
    zoomEl.value = '1';
    draw();
  };
  const setZoom = (z: number, cx = sw / 2, cy = sh / 2) => {
    zoom = Math.min(4, Math.max(1, z));
    const next = cover * zoom;
    ox = cx - ((cx - ox) / scale) * next;
    oy = cy - ((cy - oy) / scale) * next;
    scale = next;
    zoomEl.value = String(zoom);
    clamp();
    draw();
  };
  layout();

  // Drag with one finger (or the mouse); pinch with two fingers.
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; zoom: number } | null = null;
  const dist = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const onDown = (e: PointerEvent) => {
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) pinch = { d: dist(), zoom };
  };
  const onMove = (e: PointerEvent) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinch) {
      const r = stage.getBoundingClientRect();
      const [a, b] = [...pointers.values()];
      setZoom(pinch.zoom * (dist() / pinch.d), (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    } else if (pointers.size === 1) {
      ox += e.clientX - prev.x;
      oy += e.clientY - prev.y;
      clamp();
      draw();
    }
  };
  const onUp = (e: PointerEvent) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    setZoom(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top);
  };
  const onZoom = () => setZoom(Number(zoomEl.value));
  const onShape = (e: Event) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-shape]');
    if (!b) return;
    shape = b.dataset.shape === 'original' ? own : Number(b.dataset.shape);
    $$('[data-shape]', shapes).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    layout();
  };
  stage.addEventListener('pointerdown', onDown);
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerup', onUp);
  stage.addEventListener('pointercancel', onUp);
  stage.addEventListener('wheel', onWheel, { passive: false });
  zoomEl.addEventListener('input', onZoom);
  shapes.addEventListener('click', onShape);
  window.addEventListener('resize', layout);

  const ok = await new Promise<boolean>((resolve) => {
    $('[data-crop-ok]', dialog)!.addEventListener('click', () => resolve(true), { once: true });
    $('[data-crop-cancel]', dialog)!.addEventListener('click', () => resolve(false), { once: true });
    dialog.addEventListener('cancel', () => resolve(false), { once: true });
  });

  stage.removeEventListener('pointerdown', onDown);
  stage.removeEventListener('pointermove', onMove);
  stage.removeEventListener('pointerup', onUp);
  stage.removeEventListener('pointercancel', onUp);
  stage.removeEventListener('wheel', onWheel);
  zoomEl.removeEventListener('input', onZoom);
  shapes.removeEventListener('click', onShape);
  window.removeEventListener('resize', layout);
  dialog.close();
  if (!ok) { URL.revokeObjectURL(im.src); return null; }

  const result = await render(im, -ox / scale, -oy / scale, sw / scale, sh / scale, file.size);
  URL.revokeObjectURL(im.src);
  if (!result) toast('Sorry, the photo couldn’t be processed. Please try another one.', true);
  return result;
}

/** Sends photos to the website. `path` is the API endpoint ("upload", or "gallery" to add them to Cheers). */
export async function uploadPhotos(items: Processed[], kind: string, nameHint: string, path = 'upload', extra: Record<string, string> = {}) {
  const fd = new FormData();
  items.forEach((p, i) => {
    const ext = p.blob.type === 'image/webp' ? 'webp' : 'jpg';
    fd.append('file', p.blob, `photo-${i}.${ext}`);
    fd.append('w', String(p.w));
    fd.append('h', String(p.h));
  });
  fd.append('kind', kind);
  fd.append('name', (nameHint || kind).slice(0, 40));
  for (const [k, v] of Object.entries(extra)) fd.append(k, v);
  let res: Response;
  try {
    res = await fetch(apiUrl(path), { method: 'POST', body: fd });
  } catch {
    throw Object.assign(new Error('offline'), { errors: ['The upload didn’t go through. Please check your internet connection and try again.'] });
  }
  return parse(res);
}

/* ===================================================================== */
/* "Choose from my photos"                                               */
/* ===================================================================== */
type LibraryPhoto = { name: string; url: string; inUse: boolean };
let libraryCache: Promise<LibraryPhoto[]> | null = null;
export const forgetLibrary = () => (libraryCache = null);

export async function chooseFromLibrary(): Promise<LibraryPhoto | null> {
  const dialog = $<HTMLDialogElement>('[data-library]')!;
  const grid = $('[data-library-grid]', dialog)!;
  const status = $('[data-library-status]', dialog)!;
  status.hidden = false;
  status.textContent = 'Loading your photos…';
  grid.replaceChildren();
  dialog.showModal();
  return new Promise((resolve) => {
    let picked: LibraryPhoto | null = null;
    const close = () => dialog.close();
    $('[data-library-close]', dialog)!.addEventListener('click', close, { once: true });
    dialog.addEventListener('close', () => resolve(picked), { once: true });
    libraryCache ??= api('GET', 'photos').then((d) => d.photos as LibraryPhoto[]);
    libraryCache.then((photos) => {
      status.textContent = photos.length ? 'Tap a photo to use it. Newest uploads first.' : 'No photos yet.';
      grid.replaceChildren(...photos.map((p) =>
        h('button', { type: 'button', title: p.name, 'aria-label': `Use ${p.name}`, onclick: () => { picked = p; close(); } },
          h('img', { src: p.url, alt: '', loading: 'lazy', decoding: 'async' }))));
    }).catch((err) => {
      libraryCache = null;
      status.textContent = errorText(err, 'Couldn’t load your photos. Please try again.');
    });
  });
}

/* ===================================================================== */
/* Videos                                                                */
/* ===================================================================== */
export const MAX_VIDEO_BYTES = 25_000_000; // "25 MB", as sizes are shown to Tonya

/** Takes a cover photo from a video (a frame about a second in). Null when the browser can't read the video. */
export async function videoPoster(file: File): Promise<Processed | null> {
  const url = URL.createObjectURL(file);
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.src = url;
  const once = (ev: string) => new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), 10000);
    v.addEventListener(ev, () => { clearTimeout(t); resolve(); }, { once: true });
    v.addEventListener('error', () => { clearTimeout(t); reject(new Error('error')); }, { once: true });
  });
  try {
    await once('loadeddata');
    const seek = once('seeked');
    v.currentTime = Math.min(1, (v.duration || 2) / 3);
    await seek;
    if (!v.videoWidth) return null;
    return await render(v, 0, 0, v.videoWidth, v.videoHeight, 0);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/** Uploads an MP4 (sent as base64 text: see src/pages/api/admin/upload-video.ts). Reports progress from 0 to 1. */
export async function uploadVideo(file: File, nameHint: string, onProgress: (p: number) => void): Promise<{ name: string; url: string }> {
  const b64 = await readBase64(file);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${apiUrl('upload-video')}?name=${encodeURIComponent(nameHint || 'video')}`);
    xhr.setRequestHeader('Content-Type', 'text/plain');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    xhr.onerror = () => reject(Object.assign(new Error('offline'), { errors: ['The video didn’t upload. Please check your internet connection and try again.'] }));
    xhr.onload = () => {
      if (xhr.status === 401) return reject(loginAgain());
      let data: { name?: string; url?: string; errors?: string[] } = {};
      try { data = JSON.parse(xhr.responseText); } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && data.name) resolve(data as { name: string; url: string });
      else reject(Object.assign(new Error('failed'), { errors: data.errors ?? ['The video didn’t upload. Please try again.'] }));
    };
    xhr.send(b64);
  });
}
