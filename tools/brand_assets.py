#!/usr/bin/env python3
"""Prepare Coogee Paints' brand assets for the web from the files Tonya sent (no hi-res originals yet).

    python3 tools/brand_assets.py

Writes into public/brand/ (built-in, not editable in the admin) and content/uploads/ (seed photos the admin manages):
  bubbles/*.png        the six menu bubbles, cut out of their white squares (Contact is drawn here, in the same style)
  logo-*.png           logos made transparent (green on clear, plus cream versions for dark backgrounds)
  hands/*.png          the "cheers" illustration split into its arms (same canvas, stack them) for animation
  content/uploads/     painting crops from the Eventbrite theme cards, class photos, Tonya's portrait
Re-run any time; it only reads from the brand folder and source/.
"""
import json
import pathlib
import re

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
BRAND_IN = ROOT
OUT = ROOT / 'public' / 'brand'
UP = ROOT / 'content' / 'uploads'
for d in (OUT / 'bubbles', OUT / 'hands', UP):
    d.mkdir(parents=True, exist_ok=True)

GREEN = (0, 57, 52)        # #003934
CREAM = (242, 235, 224)    # #F2EBE0
OFFWHITE = (252, 250, 247) # #FCFAF7
SAGE = (191, 214, 210)     # #BFD6D2


def save_png(im, path, size=None):
    if size:
        im = im.copy()
        im.thumbnail((size, size), Image.LANCZOS)
    im.save(path, optimize=True)


# ---------- bubbles ----------
def cut_circle(src, ring_ref=False):
    """Cut the disc out of its white square. The disc touches the square's edges in every file."""
    im = Image.open(src).convert('RGB')
    a = np.asarray(im).astype(np.int16)
    nonwhite = (np.abs(a - 255).sum(axis=2) > 14)
    ys, xs = np.nonzero(nonwhite)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    r = max(x1 - x0, y1 - y0) / 2
    size = int(round(2 * r))
    box = (int(cx - r), int(cy - r), int(cx - r) + size, int(cy - r) + size)
    crop = im.crop(box)
    # anti-aliased circular alpha (4× supersampled)
    S = 4
    m = Image.new('L', (size * S, size * S), 0)
    ImageDraw.Draw(m).ellipse((S, S, size * S - S, size * S - S), fill=255)
    m = m.resize((size, size), Image.LANCZOS)
    out = crop.convert('RGBA')
    out.putalpha(m)
    return out


BUBBLES = {
    'about': 'Brand Guidelines Coogee Paints-12.png',
    'cheers': 'Brand Guidelines Coogee Paints-13.png',
    'tuesdays': 'Brand Guidelines Coogee Paints-14.png',
    'little-paints': 'Brand Guidelines Coogee Paints-15.png',
    'private-events': 'Brand Guidelines Coogee Paints-16.png',
}


KHAKI = (188, 186, 162)    # #BCBAA2


def script_bubble(lines, disc, ink, ring, swash_y=None, size=1400):
    """A bubble in the family style: coloured disc, inner ring, script lettering (+ an optional brush swash).
    lines: [(text, size as a share of the width, centre y as a share of the width), ...].
    Lettering: Cookie (SIL Open Font License), the closest free match to the bubbles' hand lettering."""
    S = 2
    W = size * S
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, W - 1, W - 1), fill=disc + (255,))
    ring_w = int(W * 0.028)
    inset = int(W * 0.035)
    d.ellipse((inset, inset, W - inset, W - inset), outline=ring + (255,), width=ring_w)
    font_path = str(ROOT / 'source' / 'fonts' / 'Cookie-Regular.ttf')

    for text, fs, cy in lines:
        f = ImageFont.truetype(font_path, int(W * fs))
        stroke = int(W * (0.0018 if fs > 0.2 else 0.0012))
        bb = d.textbbox((0, 0), text, font=f, stroke_width=stroke)
        x = (W - (bb[2] - bb[0])) / 2 - bb[0]
        y = W * cy - (bb[3] - bb[1]) / 2 - bb[1]
        d.text((x, y), text, font=f, fill=ink + (255,), stroke_width=stroke, stroke_fill=ink + (255,))
    if swash_y is not None:
        # a round-ended brush curve, thicker in the middle
        pts = [(W * (0.31 + 0.38 * t), W * (swash_y - 0.045 * np.sin(np.pi * t) + 0.01 * t)) for t in np.linspace(0, 1, 60)]
        for i in range(len(pts) - 1):
            w = W * (0.006 + 0.011 * np.sin(np.pi * i / (len(pts) - 1)))
            r = w / 2
            d.line([pts[i], pts[i + 1]], fill=ink + (255,), width=int(w))
            d.ellipse((pts[i][0] - r, pts[i][1] - r, pts[i][0] + r, pts[i][1] + r), fill=ink + (255,))
    return im.resize((size, size), Image.LANCZOS)


# Bubbles drawn here, in the same style as Tonya's (she has no lettered versions of these yet).
DRAWN_BUBBLES = {
    'contact': dict(lines=[('Contact', 0.31, 0.42), ('say hello!', 0.15, 0.70)], disc=SAGE, ink=GREEN, ring=OFFWHITE, swash_y=0.585),
    'events': dict(lines=[('Upcoming', 0.235, 0.385), ('Events', 0.30, 0.60)], disc=GREEN, ink=CREAM, ring=CREAM, swash_y=0.775),
    'corporate': dict(lines=[('Corporate', 0.235, 0.43), ('& teams', 0.15, 0.70)], disc=KHAKI, ink=GREEN, ring=OFFWHITE, swash_y=0.585),
    'venues': dict(lines=[('Venues', 0.31, 0.42), ("let's collaborate!", 0.115, 0.70)], disc=CREAM, ink=GREEN, ring=GREEN, swash_y=0.585),
}


# ---------- logos ----------
def transparent_logo(src, rgb=GREEN, dark_ref=45):
    im = Image.open(src).convert('L')
    a = np.asarray(im).astype(np.float32)
    alpha = np.clip((255 - a) / (255 - dark_ref), 0, 1)
    alpha = (alpha * 255).astype(np.uint8)
    out = Image.new('RGBA', im.size, rgb + (0,))
    out.putalpha(Image.fromarray(alpha))
    # trim
    bb = out.getbbox()
    return out.crop(bb)


LOGOS = {
    'logo-primary': 'WhatsApp Image 2026-11-27 at 2.52.55 PM (4).jpeg',
    'logo-horizontal': 'WhatsApp Image 2026-11-27 at 2.52.55 PM (5).jpeg',
    'logo-stacked': 'WhatsApp Image 2026-11-27 at 2.52.55 PM (6).jpeg',
    'logo-mark': 'WhatsApp Image 2026-11-27 at 2.52.55 PM (7).jpeg',
}


# ---------- hands illustration ----------
def hands_layers(src, height=1600):
    """Split the cheers illustration into layers (one per arm + the 'cheers' lettering) on the same canvas.
    Each pixel is explained as ink × coverage over white; it goes to the brand ink that explains it best,
    so the soft edges of the pink and peach arms don't leak into the khaki one."""
    im = Image.open(src).convert('RGB')
    im.thumbnail((height * 4, height), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    H, W, _ = a.shape
    w = np.array([255, 255, 255], np.float32)
    inks = {  # sampled from the illustration
        'blush': (233, 193, 180), 'khaki': (214, 213, 192), 'green': (0, 57, 52), 'peach': (238, 210, 186),
    }
    v = a - w
    best = None
    for k, c in inks.items():
        cv = np.array(c, np.float32) - w
        alpha = np.clip((v @ cv) / (cv @ cv), 0, 1)
        resid = np.linalg.norm(v - alpha[..., None] * cv, axis=2)
        if best is None:
            best = {'k': np.full((H, W), k, object), 'r': resid, 'a': alpha}
        else:
            m = resid < best['r']
            best['k'][m] = k
            best['r'][m] = resid[m]
            best['a'][m] = alpha[m]
    ink = np.clip((np.linalg.norm(v, axis=2) - 6) / 40, 0, 1)        # how much ink there is at all
    yy, xx = np.mgrid[0:H, 0:W]
    lettering = (yy < H * 0.36) & (xx > W * 0.52)
    k = best['k']
    masks = {
        'arm-blush': (k == 'blush') & (xx < W * 0.42),
        'arm-khaki': (k == 'khaki'),
        'arm-green': (k == 'green') & ~lettering,
        'arm-peach': ((k == 'peach') | (k == 'blush')) & (xx >= W * 0.42),
        'cheers': (k == 'green') & lettering,
    }
    bboxes = {}
    rgb = Image.fromarray(a.astype(np.uint8))
    for name, m in masks.items():
        al = Image.fromarray((ink * m * 255).astype(np.uint8))
        lay = rgb.convert('RGBA')
        lay.putalpha(al)
        bboxes[name] = lay.getbbox()
        lay.save(OUT / 'hands' / f'{name}.png', optimize=True)
    whole = rgb.convert('RGBA')
    whole.putalpha(Image.fromarray((ink * 255).astype(np.uint8)))
    whole.save(OUT / 'hands' / 'all.png', optimize=True)
    (OUT / 'hands' / 'layers.json').write_text(json.dumps({'width': W, 'height': H, 'bboxes': bboxes}, indent=1))


# ---------- paintings from the Eventbrite theme cards ----------
def _largest_blob(mask):
    """Bounding box (x0, y0, x1, y1) of the largest 4-connected blob in a small boolean mask."""
    H, W = mask.shape
    seen = np.zeros_like(mask, bool)
    best, best_box = 0, None
    for y in range(H):
        for x in range(W):
            if not mask[y, x] or seen[y, x]:
                continue
            stack, n = [(y, x)], 0
            seen[y, x] = True
            x0 = x1 = x
            y0 = y1 = y
            while stack:
                cy, cx = stack.pop()
                n += 1
                x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                    if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
            if n > best:
                best, best_box = n, (x0, y0, x1, y1)
    return best_box


def crop_painting(src):
    """The theme cards are a cream card with logo, title and date on top and the painting (in a white frame) below."""
    im = Image.open(src).convert('RGB')
    im.thumbnail((2400, 2400), Image.LANCZOS)
    small = im.copy()
    small.thumbnail((360, 360), Image.LANCZOS)
    a = np.asarray(small).astype(np.int16)
    h, w, _ = a.shape
    ring = np.concatenate([a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(ring, axis=0)
    mask = np.abs(a - bg).sum(axis=2) > 36
    mask[: int(h * 0.27)] = False                  # the logo + title + date band
    box = _largest_blob(mask)
    if not box:
        return None
    k = im.width / w
    x0, y0, x1, y1 = (int(v * k) for v in box)
    x1, y1 = x1 + int(k), y1 + int(k)
    pad = int(min(x1 - x0, y1 - y0) * 0.04)       # drop the white frame / shadow around the canvas
    return im.crop((x0 + pad, y0 + pad, x1 - pad, y1 - pad))


TRIM_TOP = {'turtle-island': 0.075}


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def main():
    for name, f in BUBBLES.items():
        save_png(cut_circle(BRAND_IN / f), OUT / 'bubbles' / f'{name}.png', 900)
    for name, spec in DRAWN_BUBBLES.items():
        save_png(script_bubble(**spec), OUT / 'bubbles' / f'{name}.png', 900)

    for name, f in LOGOS.items():
        lg = transparent_logo(BRAND_IN / f)
        save_png(lg, OUT / f'{name}.png')
        save_png(transparent_logo(BRAND_IN / f, CREAM), OUT / f'{name}-cream.png')

    hands_layers(BRAND_IN / 'Brand Guidelines Coogee Paints-06.png')

    ev = ROOT / 'source' / 'eventbrite'
    for f in sorted(ev.glob('*.jpg')):
        kind = f.name.split('-')[0]
        if kind in ('past', 'upcoming'):
            p = crop_painting(f)
            if p is None:
                print('no painting found in', f.name)
                continue
            name = f.stem.split('-', 4)[-1]
            if name in TRIM_TOP:                      # cards whose date line sits right on the painting
                p = p.crop((0, int(p.height * TRIM_TOP[name]), p.width, p.height))
            p.thumbnail((1400, 1400), Image.LANCZOS)
            p.save(UP / f'painting-{name}.webp', 'WEBP', quality=84, method=6)
        elif kind == 'slide':
            im = Image.open(f).convert('RGB')
            im.thumbnail((1800, 1800), Image.LANCZOS)
            im.save(UP / f'class-{f.stem.split("-")[-1]}.webp', 'WEBP', quality=80, method=6)
    t = Image.open(BRAND_IN / 'tonya.png').convert('RGB')
    t.thumbnail((1400, 1400), Image.LANCZOS)
    t.save(UP / 'tonya.webp', 'WEBP', quality=84, method=6)
    print('done')


if __name__ == '__main__':
    main()
