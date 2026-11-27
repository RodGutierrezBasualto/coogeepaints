// Checks and names files uploaded through the admin. Photos arrive already resized and compressed by the browser
// (WebP, or JPEG on browsers that can't make WebP); videos arrive as base64 text (see upload-video.ts).
import crypto from 'node:crypto';
import { slugify } from './store';

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 25_000_000; // "25 MB", as sizes are shown to Tonya
const KINDS = new Set(['painting', 'photo', 'product', 'poster', 'venue', 'portrait']);

export function detectImage(buf: Buffer): 'webp' | 'jpg' | 'png' | null {
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.toString('hex', 0, 8) === '89504e470d0a1a0a') return 'png';
  return null;
}

/** MP4 (and other ISO media) files have "ftyp" at byte 4. */
export const isMp4 = (head: Buffer) => head.length >= 12 && head.toString('ascii', 4, 8) === 'ftyp';

/** A new, unique file name, e.g. "painting-tropical-toucan-3fa2c1.webp". */
export function uploadName(kind: string, hint: string, ext: string) {
  const k = KINDS.has(kind) ? kind : 'photo';
  const words = slugify(hint || '', 40).replace(new RegExp(`^${k}(-|$)`), '');
  return `${k}${words && words !== 'item' ? `-${words}` : ''}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
}

/** Reads the photos from an upload form: files "file" (repeated), with "w"/"h" (repeated) and a "kind" + "name" hint. */
export async function readPhotos(form: FormData) {
  const files = form.getAll('file').filter((f): f is File => f instanceof File);
  const ws = form.getAll('w').map(Number);
  const hs = form.getAll('h').map(Number);
  const kind = String(form.get('kind') ?? 'photo');
  const hint = String(form.get('name') ?? '');
  if (!files.length) return { error: 'No photo received.' } as const;
  if (files.length > 12) return { error: 'Please add up to 12 photos at a time.' } as const;
  const out: { name: string; body: Buffer; w: number; h: number }[] = [];
  for (const [i, f] of files.entries()) {
    if (f.size > MAX_PHOTO_BYTES) return { error: 'That photo is too large.' } as const;
    const w = ws[i], h = hs[i];
    if (![w, h].every((n) => Number.isInteger(n) && n >= 50 && n <= 4000)) return { error: 'Invalid photo size.' } as const;
    const body = Buffer.from(await f.arrayBuffer());
    const ext = detectImage(body);
    if (!ext) return { error: 'Only photos (JPG, PNG or WebP) can be uploaded.' } as const;
    out.push({ name: uploadName(kind, hint, ext), body, w, h });
  }
  return { files: out } as const;
}
