// <painted-hero>: a Coogee beach painted entirely in canvas brush strokes: sky and sea bands, headlands, the sun,
// palms, a toucan that flies off when tapped (or on its own now and then) and a surfer. Moving the pointer (or
// scrolling the painting away) turns the day into sunset.
// Ported from Tonya's reference file (REFERENCE PAINTS 2/brush-painting.js): only the painted-hero element and the
// helpers it needs. Changes from the original: it starts lazily (when it's near the screen and the browser is idle),
// and its label describes the scene.
(function () {
  if (customElements.get('painted-hero')) return;
  const GROUND = '#F4EFE4';
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hex = h => { const n = parseInt(String(h).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const idle = (fn, timeout) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, 60));

  // One painted brush stroke along a polyline: a body, bristle streaks, a highlight and a shadow edge.
  const c255 = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
  function drawStroke(c, s) {
    const r = rng(s.seed), P = s.pts, m = P.length, w = s.w, [R0, G0, B0] = s.c, k = s.k ?? 1;
    const N = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
    const at = (t, o) => { const f = t * (m - 1), i = Math.min(m - 2, Math.floor(f)), u = f - i, p = P[i], q = P[i + 1], n0 = N[i], n1 = N[i + 1]; return [p[0] + (q[0] - p[0]) * u + (n0[0] + (n1[0] - n0[0]) * u) * o, p[1] + (q[1] - p[1]) * u + (n0[1] + (n1[1] - n0[1]) * u) * o]; };
    const line = (t0, t1, o) => { const n = Math.max(2, (m - 1) * 2); c.beginPath(); for (let q = 0; q <= n; q++) { const p = at(t0 + (t1 - t0) * q / n, o); q ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = `rgba(${c255(R0)},${c255(G0)},${c255(B0)},.9)`; c.lineWidth = w * .72;
    c.beginPath(); c.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < m - 1; i++) c.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
    c.lineTo(P[m - 1][0], P[m - 1][1]); c.stroke();
    const n = Math.max(3, Math.min(12, Math.round(w / 1.7)));
    c.lineCap = 'butt';
    for (let i = 0; i < n; i++) {
      const o = (i / (n - 1) - .5) * w * .92 + (r() - .5) * w * .08, j = (r() - .5) * 34 * k;
      c.strokeStyle = `rgba(${c255(R0 + j + (r() - .5) * 10 * k)},${c255(G0 + j + (r() - .5) * 10 * k)},${c255(B0 + j + (r() - .5) * 10 * k)},${(.35 + r() * .55).toFixed(2)})`;
      c.lineWidth = w / n * (.8 + r() * .9);
      line(r() * .12, r() < .35 ? .55 + r() * .4 : 1, o);
    }
    const mn = N[(m / 2) | 0], side = (mn[0] * -.7 + mn[1] * -.7) > 0 ? 1 : -1;
    c.lineCap = 'round';
    c.lineWidth = Math.max(.6, w * .06); c.strokeStyle = `rgba(255,255,255,${.32 * k})`; line(.05, .9, side * w * .3);
    c.strokeStyle = `rgba(0,0,0,${.16 * k})`; line(.08, .95, -side * w * .44);
  }

  let tile;
  function texture() {
    if (tile) return tile;
    const S = 120, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), r = rng(42);
    const im = x.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) {
      const weave = ((X % 3 === 0) ? 14 : 0) + ((y % 3 === 0) ? 14 : 0) + (((X >> 1) + (y >> 1)) % 2 ? 6 : 0);
      const v = 255 - weave - r() * 26, i = (y * S + X) * 4; im.data[i] = im.data[i + 1] = v; im.data[i + 2] = v - 4; im.data[i + 3] = 255;
    }
    x.putImageData(im, 0, 0); return (tile = cv);
  }

  // ---------- The scene ----------
  const HOR = 590, HH = 900, M = 60, SILC = '#2A2140', TS = .85;
  const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const mixC = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
  const pick = (r, a) => a[(r() * a.length) | 0];
  const gradAt = (st, v) => { v = cl(v); for (let i = 1; i < st.length; i++) if (v <= st[i][0]) { const a = st[i - 1], b = st[i]; return mixC(hex(a[1]), hex(b[1]), (v - a[0]) / ((b[0] - a[0]) || 1)); } return hex(st[st.length - 1][1]); };
  const cub = (p, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]]; };
  const qb = (a, b, c, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };
  const qt = (a, b, c, t) => { const x = 2 * (1 - t) * (b[0] - a[0]) + 2 * t * (c[0] - b[0]), y = 2 * (1 - t) * (b[1] - a[1]) + 2 * t * (c[1] - b[1]), l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const rs = (c, r, pts, w, col, k = .6) => drawStroke(c, { pts, w, c: typeof col === 'string' ? hex(col) : col, seed: (r() * 1e9) | 0, k });
  const css = a => `rgb(${a.map(v => c255(v)).join(',')})`;

  const SKY_D = [[0, '#8FCDE8'], [.42, '#BFE2EC'], [.72, '#F4EDC8'], [1, '#FBE2A8']];
  const SKY_S = [[0, '#B99AD2'], [.3, '#EFA3C6'], [.6, '#F7B08A'], [.85, '#FBCF6E'], [1, '#FDE3A0']];
  const SEA_D = [[0, '#3B93B8'], [.22, '#56B6D2'], [.6, '#7BCFDF'], [1, '#94DAE0']];
  const SEA_S = [[0, '#6B5C9E'], [.18, '#C77BB0'], [.42, '#E79AB6'], [.7, '#6FA9BF'], [1, '#3F8296']];
  const HD_D = { base: '#4F8A80', cols: ['#5E9A86', '#447A73', '#6FA889', '#3E6F6C'], ridge: '#8CC2A0' };
  const HD_S = { base: '#6D5687', cols: ['#7A6094', '#5F4A7A', '#8A6A9E', '#523F6E'], ridge: '#E79AB0' };
  const FR = [[-178, .95, .45], [-150, 1, .32], [-124, .9, .2], [-98, .7, .12], [-72, .85, .18], [-45, 1, .3], [-18, .98, .42], [12, .85, .55], [38, .7, .6], [142, .7, .6], [166, .85, .55]];
  const TD = '#141826', TDC = ['#1B2033', '#0E1220', '#262C44', '#141826'], BIB = ['#FFF3C4', '#F7D77A', '#FBE7A1', '#FFFFFF'];

  function spr(k, w, h, ox, oy, fn) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k)); const x = cv.getContext('2d'); x.scale(k, k); x.translate(ox, oy); fn(x); return { cv, w, h, ox, oy }; }
  function sil(cv, a) { const s = document.createElement('canvas'); s.width = cv.width; s.height = cv.height; const x = s.getContext('2d'); x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = SILC; x.fillRect(0, 0, s.width, s.height); return s; }
  function blob(c, r, shape, bb, base, cols, n, ang, w) {
    const p = new Path2D(); shape(p); c.fillStyle = base; c.fill(p); c.save(); c.clip(p);
    for (let i = 0; i < n; i++) { const x = lerp(bb[0], bb[2], r()), y = lerp(bb[1], bb[3], r()), a = ang + (r() - .5) * .5, L = 8 + r() * 14, d = [Math.cos(a), Math.sin(a)]; rs(c, r, [[x - d[0] * L / 2, y - d[1] * L / 2], [x, y], [x + d[0] * L / 2, y + d[1] * L / 2]], w * (.7 + r() * .6), pick(r, cols), .5); }
    c.restore();
  }
  function bands(c, r, x0, x1, y0, y1, st, rowAt, lenAt, jit, k) {
    const g = c.createLinearGradient(0, y0, 0, y1); st.forEach(([p, h]) => g.addColorStop(p, h)); c.fillStyle = g; c.fillRect(x0, y0 - 2, x1 - x0, y1 - y0 + 4);
    for (let y = y0; y < y1 + 6;) {
      const row = rowAt(y); let x = x0 - r() * 90;
      while (x < x1) {
        const L = lenAt(y) * (.6 + r() * .8), n = Math.max(2, Math.ceil(L / 32)), wob = (r() - .5) * row * .35, ph = r() * 6, pts = [];
        for (let q = 0; q <= n; q++) { const u = q / n; pts.push([x + L * u, y + wob * Math.sin(u * 3 + ph)]); }
        const cc = gradAt(st, (y - y0) / (y1 - y0) + (r() - .5) * 2 * jit), j = (r() - .5) * 12;
        drawStroke(c, { pts, w: row * (1.25 + r() * .4), c: [cc[0] + j, cc[1] + j, cc[2] + j], seed: (r() * 1e9) | 0, k });
        x += L * (.5 + r() * .35);
      }
      y += row * .6;
    }
  }
  function seaPaint(c, W, st) { c.save(); c.beginPath(); c.rect(-M, HOR, W + 2 * M, HH + 40 - HOR); c.clip(); bands(c, rng(2), -M, W + M, HOR, HH + 40, st, y => 3 + cl((y - HOR) / (HH - HOR)) * 15, y => 40 + cl((y - HOR) / (HH - HOR)) * 190, .06, .6); c.restore(); }
  function clouds(c, W, seed, top, bot) {
    const r = rng(seed), n = Math.round(W / 300) + 2, T = hex(top), B = hex(bot);
    for (let i = 0; i < n; i++) { const cx = -M + r() * (W + 2 * M), cy = 90 + r() * 260, s = .6 + r() * .8, m = 6 + ((r() * 6) | 0);
      for (let j = 0; j < m; j++) { const v = j / m, L = (70 + r() * 110) * s * (1 - Math.abs(v - .5)), y = cy + (v - .5) * 34 * s, x = cx + (r() - .5) * 60 * s; rs(c, r, [[x - L / 2, y], [x, y + (r() - .5) * 4], [x + L / 2, y]], (10 + r() * 6) * s, mixC(T, B, v), .5); } }
  }
  function headland(c, r, pts, P) {
    const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) { const n = pts[i + 1]; p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + n[0]) / 2, (pts[i][1] + n[1]) / 2); }
    const e = pts[pts.length - 1]; p.lineTo(e[0], e[1]); p.closePath();
    c.fillStyle = P.base; c.fill(p); c.save(); c.clip(p);
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), n = Math.round((x1 - x0) * (HOR - y0) / 110);
    for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), y = lerp(y0, HOR + 2, r()), L = 24 + r() * 50, a = (r() - .5) * .5; rs(c, r, [[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L]], 6 + r() * 5, pick(r, P.cols), .5); }
    c.restore();
  }
  function foam(c, W, seed) { const r = rng(seed); for (let i = 0; i < 260; i++) { const f = Math.pow(r(), 1.3), y = HOR + 6 + f * (HH - HOR), x = -M + r() * (W + 2 * M), L = 8 + f * 60 * (.5 + r()); c.globalAlpha = .4 + r() * .4; rs(c, r, [[x - L / 2, y], [x, y - 1], [x + L / 2, y]], 1.4 + f * 3.2, '#FFFFFF', .3); } c.globalAlpha = 1; }
  function sunPaint(c, r, R, inner, outer) {
    const I = hex(inner), O = hex(outer), g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, inner); g.addColorStop(.55, css(mixC(I, O, .35))); g.addColorStop(1, outer); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * .97, 0, 6.3); c.fill();
    for (let i = 0; i < 90; i++) { const rad = R * Math.sqrt(r()) * .95, a0 = r() * 6.28, al = .4 + r() * 1.1, pts = []; for (let q = 0; q <= 4; q++) { const a = a0 + al * q / 4; pts.push([Math.cos(a) * rad, Math.sin(a) * rad]); } rs(c, r, pts, 5 + r() * 6, mixC(I, O, Math.pow(rad / R, 1.5)), .12); }
  }
  function foliage(c, r, W) {
    const LC = ['#1C9A8F', '#168A86', '#22A99B', '#2B8FB3', '#2E9E7A'];
    for (let i = 0; i < 180; i++) { const left = r() < .5, x = left ? -M + r() * (W * .3 + M) : W * .7 + r() * (W * .3 + M), y = HH - 70 + r() * 110, L = 18 + r() * 40, a = -Math.PI / 2 + (r() - .5) * 1.2; rs(c, r, [[x, y], [x + Math.cos(a) * L * .5, y + Math.sin(a) * L * .5], [x + Math.cos(a) * L, y + Math.sin(a) * L]], 5 + r() * 6, pick(r, ['#8FD33A', '#5DB848', '#B7E54A', '#2E8F5A', '#3FA34D']), .5); }
    const leaf = (cx, cy, a, L, w) => {
      const d = [Math.cos(a), Math.sin(a)], nr = [-d[1], d[0]], bend = (r() - .5) * .35, tip = [cx + d[0] * L + nr[0] * bend * L, cy + d[1] * L + nr[1] * bend * L + L * .08], mid = [cx + d[0] * L * .5, cy + d[1] * L * .5];
      const p = new Path2D(); p.moveTo(cx + nr[0] * w / 2, cy + nr[1] * w / 2); p.quadraticCurveTo(mid[0] + nr[0] * w * .45, mid[1] + nr[1] * w * .45, tip[0], tip[1]); p.quadraticCurveTo(mid[0] - nr[0] * w * .45, mid[1] - nr[1] * w * .45, cx - nr[0] * w / 2, cy - nr[1] * w / 2); p.closePath();
      const col = pick(r, LC); c.fillStyle = col; c.fill(p);
      c.save(); c.clip(p); for (let i = 0; i < 5; i++) { const u = .1 + r() * .7, o = (r() - .5) * w * .5; rs(c, r, [[cx + d[0] * L * u + nr[0] * o, cy + d[1] * L * u + nr[1] * o], [cx + d[0] * L * (u + .2) + nr[0] * o, cy + d[1] * L * (u + .2) + nr[1] * o]], w * .3, mixC(hex(col), [255, 255, 255], r() * .25), .5); } c.restore();
      rs(c, r, [[cx + nr[0] * 2, cy + nr[1] * 2], [mid[0] + nr[0] * 3, mid[1] + nr[1] * 3], tip], 3, '#8FE0B4', .4);
      rs(c, r, [[cx - nr[0] * w * .45, cy - nr[1] * w * .45], [mid[0] - nr[0] * w * .4, mid[1] - nr[1] * w * .4], tip], 2.2, '#174F6B', .4);
    };
    const agave = (cx, cy, n, a0, a1, L0, L1) => { for (let i = 0; i < n; i++) leaf(cx + (r() - .5) * 30, cy, (a0 + (a1 - a0) * i / (n - 1) + (r() - .5) * 8) * Math.PI / 180, L0 + r() * (L1 - L0), 16 + r() * 12); };
    agave(W * .03, HH + 30, 12, -172, -30, 110, 250); agave(W * .17, HH + 25, 7, -150, -40, 60, 130);
    agave(W * .97, HH + 30, 12, -150, -8, 110, 250); agave(W * .84, HH + 25, 7, -140, -30, 60, 130);
    const fl = (x0, x1, y0, y1, n) => { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), pr = 8 + r() * 7, col = hex(pick(r, ['#F49AD6', '#E77FD2', '#C55BCB', '#F8B9E4', '#D46BD8'])), rot = r() * 6.28;
      c.save(); c.translate(x, y); c.rotate(rot); for (let p = 0; p < 5; p++) { const a = p * 1.2566; c.fillStyle = css(p % 2 ? col : mixC(col, [255, 255, 255], .2)); c.beginPath(); c.ellipse(Math.cos(a) * pr * .55, Math.sin(a) * pr * .55, pr * .6, pr * .45, a, 0, 6.3); c.fill(); }
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.arc(-1, -1, pr * .7, 3.6, 4.6); c.stroke();
      c.fillStyle = '#F7E36A'; c.beginPath(); c.arc(0, 0, pr * .2, 0, 6.3); c.fill(); c.restore(); } };
    fl(-20, W * .22, HH - 100, HH + 10, 24); fl(W * .78, W + 20, HH - 100, HH + 10, 24);
  }
  function frond(k, r, cr, a, L, droop) {
    const dir = [Math.cos(a), Math.sin(a)], end = [cr[0] + dir[0] * L, cr[1] + dir[1] * L + droop * L], mid = [cr[0] + dir[0] * L * .55, cr[1] + dir[1] * L * .55 - L * .12], leaves = [];
    for (let i = 2; i < 19; i++) { const t = i / 20, p = qb(cr, mid, end, t), tg = qt(cr, mid, end, t), nr = [-tg[1], tg[0]], ll = L * .34 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), .7) * (.8 + r() * .4);
      for (const sd of [-1, 1]) { let dx = nr[0] * sd + tg[0] * .55, dy = nr[1] * sd + tg[1] * .55 + .55; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        const at = u => [p[0] + dx * ll * u, p[1] + dy * ll * u + ll * .12 * u * u];
        leaves.push({ navy: [at(0), at(.35), at(.7)], teal: [at(.2), at(.6), at(1)], hl: r() < .7 ? [at(.5), at(.95)] : null, hc: r() < .6 ? '#C6E53A' : '#F1F15C' }); } }
    const all = [cr, mid, end, ...leaves.flatMap(l => l.teal)], xs = all.map(q => q[0]), ys = all.map(q => q[1]);
    const x0 = Math.min(...xs) - 12, y0 = Math.min(...ys) - 12, x1 = Math.max(...xs) + 12, y1 = Math.max(...ys) + 12;
    const s = spr(k, x1 - x0, y1 - y0, -x0, -y0, c => {
      leaves.forEach(l => rs(c, r, l.navy, 7, '#233C93', .5));
      leaves.forEach(l => rs(c, r, l.teal, 5.5, pick(r, ['#17A3A6', '#1BB0A8', '#139A9E']), .5));
      leaves.forEach(l => l.hl && rs(c, r, l.hl, 2.6, l.hc, .3));
      rs(c, r, [cr, qb(cr, mid, end, .45), qb(cr, mid, end, .88)], 4, '#1E2F7A', .4);
    });
    s.ox = cr[0] - x0; s.oy = cr[1] - y0; s.sil = sil(s.cv, .8); return s;
  }
  function palm(k, d) {
    const r = rng(d.seed), N = 40, P = [];
    for (let i = 0; i <= N; i++) P.push(qb(d.base, d.ctrl, d.crown, i / N));
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs) - 30, y0 = Math.min(...ys) - 30, x1 = Math.max(...xs) + 30, y1 = Math.max(...ys) + 30;
    const trunk = spr(k, x1 - x0, y1 - y0, -x0, -y0, c => {
      for (let i = 0; i < N; i++) rs(c, r, [P[i], P[i + 1]], lerp(d.w0, d.w1, i / N), pick(r, ['#E06A26', '#D9621F', '#EA7A2E', '#C85419']), .5);
      for (let i = 1; i < N; i++) { const t = i / N, w = lerp(d.w0, d.w1, t), tg = qt(d.base, d.ctrl, d.crown, t), nr = [-tg[1], tg[0]], p = P[i];
        rs(c, r, [[p[0] - nr[0] * w * .3, p[1] - nr[1] * w * .3], [p[0] - nr[0] * w * .3 + tg[0] * 10, p[1] - nr[1] * w * .3 + tg[1] * 10]], w * .2, '#F59A50', .3);
        if (i % 2) rs(c, r, [[p[0] + nr[0] * w * .46, p[1] + nr[1] * w * .46], [p[0] + tg[0] * 3, p[1] + tg[1] * 3], [p[0] - nr[0] * w * .46, p[1] - nr[1] * w * .46]], 2.4, '#9A3E16', .3);
        const s = (r() - .5) * .7 * w, q = [p[0] + nr[0] * s, p[1] + nr[1] * s], l = 5 + r() * 9; rs(c, r, [q, [q[0] + tg[0] * l, q[1] + tg[1] * l]], 3, pick(r, ['#F4C531', '#F4C531', '#22357F', '#F6E04A']), .3); }
      for (let i = 0; i < 5; i++) rs(c, r, [[d.crown[0] - 10 + i * 5, d.crown[1] + 6], [d.crown[0] - 8 + i * 5, d.crown[1] + 12]], 9, '#6B3A1E', .4);
    });
    trunk.x = x0; trunk.y = y0; trunk.sil = sil(trunk.cv, .8);
    return Object.assign({}, d, { trunk, fr: FR.map(([deg, kk, dr]) => frond(k, r, d.crown, deg * Math.PI / 180, d.L * kk, dr)) });
  }
  function eye(c, x, y, R) { c.fillStyle = '#3E8EDB'; c.beginPath(); c.arc(x, y, R, 0, 6.3); c.fill(); c.fillStyle = '#0B0D14'; c.beginPath(); c.arc(x, y, R * .46, 0, 6.3); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x + R * .2, y - R * .25, R * .18, 0, 6.3); c.fill(); }
  function beak(c, r, o, a, b, e) {
    const p = new Path2D(); p.moveTo(o[0][0], o[0][1]); p.quadraticCurveTo(o[1][0], o[1][1], o[2][0], o[2][1]); p.quadraticCurveTo(o[3][0], o[3][1], o[4][0], o[4][1]); p.closePath();
    c.fillStyle = '#F5A623'; c.fill(p); c.save(); c.clip(p);
    for (let i = 0; i < 46; i++) { const u = r(), q = qb(a, b, e, u), tg = qt(a, b, e, u), off = (r() - .5) * 14 * (1 - u * .7), nr = [-tg[1], tg[0]];
      const col = u < .14 ? '#9BC53D' : u > .84 ? '#D7322B' : off > 1.5 ? '#F0712C' : pick(r, ['#F7B733', '#F9C74F', '#F5A623']);
      const x = q[0] + nr[0] * off, y = q[1] + nr[1] * off; rs(c, r, [[x - tg[0] * 7, y - tg[1] * 7], [x + tg[0] * 7, y + tg[1] * 7]], 4.5, col, .5); }
    c.restore();
    rs(c, r, [o[4], [(o[4][0] + o[2][0]) / 2, o[3][1] + 1], o[2]], 1.8, '#2A1A12', .3);
  }
  function toucanPerched(c, r) {
    rs(c, r, [[-16, -20], [-26, 0], [-32, 24]], 13, TD, .5);
    blob(c, r, p => p.ellipse(-6, -34, 19, 27, .35, 0, 6.3), [-30, -64, 18, -4], TD, TDC, 18, 1.92, 5);
    rs(c, r, [[-15, -8], [-8, -4]], 8, '#D23A2E', .4);
    blob(c, r, p => p.ellipse(8, -46, 10, 13, .1, 0, 6.3), [-3, -60, 19, -32], '#FBE7A1', BIB, 10, 1.57, 3.5);
    rs(c, r, [[0, -35], [8, -32], [16, -36]], 3, '#E8552F', .4);
    blob(c, r, p => p.ellipse(6, -62, 13, 12, 0, 0, 6.3), [-8, -75, 20, -50], TD, TDC, 8, 0, 4);
    beak(c, r, [[15, -71], [48, -80], [68, -49], [44, -58], [17, -55]], [16, -63], [44, -69], [66, -50]);
    eye(c, 12, -64, 5);
    rs(c, r, [[-6, -1], [0, 1]], 4, '#56566A', .3); rs(c, r, [[-14, -1], [-8, 1]], 4, '#56566A', .3);
  }
  function toucanBody(c, r) {
    rs(c, r, [[-22, 0], [-36, 3], [-50, 7]], 12, TD, .5);
    blob(c, r, p => p.ellipse(0, 0, 28, 12, 0, 0, 6.3), [-28, -12, 28, 12], TD, TDC, 16, 0, 5);
    rs(c, r, [[-20, 7], [-12, 9]], 6, '#D23A2E', .4);
    blob(c, r, p => p.ellipse(20, 3, 9, 8, 0, 0, 6.3), [11, -5, 29, 11], '#FBE7A1', BIB, 6, 0, 3);
    rs(c, r, [[13, 9], [20, 11], [27, 8]], 2.5, '#E8552F', .4);
    blob(c, r, p => p.ellipse(27, -5, 11, 10, 0, 0, 6.3), [16, -15, 38, 5], TD, TDC, 6, 0, 4);
    beak(c, r, [[34, -13], [62, -18], [80, 3], [60, -3], [35, -2]], [34, -7], [60, -10], [79, 2]);
    eye(c, 31, -7, 4);
    rs(c, r, [[-10, 10], [-17, 11]], 3, '#56566A', .3);
  }
  function wing(c, r, s, far) {
    const cols = far ? ['#0B0E18', '#121626', '#0E1220'] : ['#1A1F30', '#252B42', '#10141F', '#2C3350'];
    const sh = [4, -5], wr = [-2, -5 - 26 * s], tip = [-24, -5 - 48 * s], tr = [-20, -4 - 16 * s], bk = [-16, -2];
    const p = new Path2D(); p.moveTo(sh[0], sh[1]); p.quadraticCurveTo(wr[0] + 4, wr[1], tip[0], tip[1]); p.quadraticCurveTo(tr[0], tr[1], bk[0], bk[1]); p.closePath();
    c.fillStyle = cols[0]; c.fill(p);
    for (let j = 0; j <= 6; j++) { const u = j / 6, b = [lerp(sh[0], bk[0], u), lerp(sh[1], bk[1], u)], e = [lerp(wr[0], tip[0], .4 + u * .6), lerp(wr[1], tip[1], .4 + u * .6)]; rs(c, r, [b, [(b[0] + e[0]) / 2, (b[1] + e[1]) / 2], e], 6, pick(r, cols), .5); }
  }


  // ---------- The element ----------
  class PaintedHero extends HTMLElement {
    connectedCallback() {
      if (this._on) return; this._on = true;
      Object.assign(this.style, { display: 'block', position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: GROUND });
      this.setAttribute('role', 'img');
      this.setAttribute('aria-label', this.getAttribute('label') || 'A painted Coogee beach at sunset with palm trees, a toucan and a surfer');
      this.cv = document.createElement('canvas'); this.tx = document.createElement('canvas');
      Object.assign(this.cv.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' });
      Object.assign(this.tx.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', mixBlendMode: 'multiply', opacity: '.45', pointerEvents: 'none' });
      this.append(this.cv, this.tx); this.ctx = this.cv.getContext('2d');
      this.reduced = reducedMotion();
      this.T = 0; this.tm = .15; this.pxs = 0; this.pys = 0; this.wind = 1; this.speed = 0; this.vis = false; this.parts = [];
      this.tc = { mode: 'perch', u: 0, cool: 0, auto: 6, face: -1, x: 0, y: 0, tilt: 0 };
      this.onMove = e => {
        const r = this.getBoundingClientRect(); if (!r.width || !this.W) return;
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
        const x = (e.clientX - r.left) / r.width * this.W, y = (e.clientY - r.top) / r.height * HH, now = performance.now();
        if (this.ptr) { const dt = Math.max(16, now - this.ptr.time) / 1000; this.speed = Math.max(this.speed, Math.hypot(x - this.ptr.x, y - this.ptr.y) / dt); }
        this.ptr = { x, y, time: now }; this.kick();
      };
      this.onDown = e => { this.onMove(e); const p = this.ptr, t = this.tc; if (p && t.mode === 'perch' && Math.hypot(p.x - t.x, p.y - (t.y - 40)) < 110) { t.cool = 0; this.takeoff(this.perch); } };
      addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true });
      // Lazy start: paint the scene only once it's near the screen and the browser has a quiet moment.
      this.io = new IntersectionObserver(es => {
        this.vis = es[0].isIntersecting;
        if (this.vis && !this.started) this.start();
        this.kick();
      }, { rootMargin: '200px 0px' });
      this.io.observe(this);
    }
    start() {
      this.started = true;
      this.ro = new ResizeObserver(() => { clearTimeout(this.rt); this.rt = setTimeout(() => this.build(), this.built ? 220 : 0); });
      idle(() => {
        if (!this._on) return;
        this.ro.observe(this); this.build();
        this.poll = setInterval(() => { if (this.built) clearInterval(this.poll); else this.build(); }, 400);
      }, 700);
    }
    disconnectedCallback() { this._on = false; this.ro?.disconnect(); this.io.disconnect(); clearTimeout(this.rt); clearInterval(this.poll); cancelAnimationFrame(this.raf); this.raf = 0; removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); this.cv.remove(); this.tx.remove(); }
    kick() { if (this.raf || !this.vis || !this.built) return; this.raf = requestAnimationFrame(n => { this.raf = 0; try { this.frame(n); } catch (e) { console.error('painted-hero frame', e && e.stack || e); return; } this.kick(); }); }
    build() { try { this._build(); } catch (e) { console.error('painted-hero build', e && e.stack || e); } }
    _build() {
      const cw = this.clientWidth, ch = this.clientHeight; if (!cw || !ch) return;
      const pr = Math.min(1.5, window.devicePixelRatio || 1), Wp = Math.round(cw * pr), Hp = Math.round(ch * pr);
      if (this.built && Wp === this.cv.width && Hp === this.cv.height) return;
      const xr = this.surf ? this.surf.x / this.W : .5;
      this.cv.width = this.tx.width = Wp; this.cv.height = this.tx.height = Hp;
      const tc = this.tx.getContext('2d'); tc.fillStyle = tc.createPattern(texture(), 'repeat'); tc.fillRect(0, 0, Wp, Hp);
      const k = this.k = Hp / HH, W = this.W = HH * cw / ch;
      const lay = fn => { const cv = document.createElement('canvas'); cv.width = Math.ceil((W + 2 * M) * k); cv.height = Math.ceil((HH + 40) * k); const x = cv.getContext('2d'); x.scale(k, k); x.translate(M, 0); fn(x); return cv; };
      const L = this.lay = {};
      L.skyD = lay(c => bands(c, rng(1), -M, W + M, -10, HOR + 30, SKY_D, () => 15, () => 170, .07, .7));
      L.skyS = lay(c => bands(c, rng(1), -M, W + M, -10, HOR + 30, SKY_S, () => 15, () => 170, .07, .7));
      L.clD = lay(c => clouds(c, W, 5, '#FFFFFF', '#DCEBEF'));
      L.clS = lay(c => clouds(c, W, 5, '#FDD7E4', '#EE8E9C'));
      const hr = [[W * .6, HOR + 2], [W * .66, HOR - 14], [W * .72, HOR - 30], [W * .8, HOR - 44], [W * .9, HOR - 52], [W + M, HOR - 58], [W + M, HOR + 2]];
      const hl = [[-M, HOR + 2], [-M, HOR - 34], [W * .06, HOR - 30], [W * .14, HOR - 18], [W * .22, HOR - 6], [W * .28, HOR + 2]];
      L.hdD = lay(c => { headland(c, rng(7), hr, HD_D); headland(c, rng(8), hl, HD_D); });
      L.hdS = lay(c => { headland(c, rng(7), hr, HD_S); headland(c, rng(8), hl, HD_S); });
      L.seaD = lay(c => seaPaint(c, W, SEA_D)); L.seaS = lay(c => seaPaint(c, W, SEA_S));
      L.foA = lay(c => foam(c, W, 21)); L.foB = lay(c => foam(c, W, 22));
      L.fg = lay(c => foliage(c, rng(31), W)); L.fgS = sil(L.fg, .8);
      this.sunD = spr(k, 148, 148, 74, 74, c => sunPaint(c, rng(3), 58, '#FFFEF4', '#FCEBB8'));
      this.sunS = spr(k, 148, 148, 74, 74, c => sunPaint(c, rng(3), 58, '#FFE59A', '#F5944A'));
      const r = rng(13); this.refl = [];
      for (let y = HOR + 3; y < HH + 10;) { const f = (y - HOR) / (HH - HOR), hw = 14 + f * 170, n = 3 + ((r() * 3) | 0);
        for (let i = 0; i < n; i++) this.refl.push({ y, ox: (r() - .5) * 2 * hw * (.3 + .7 * r()), len: 10 + r() * (20 + f * 70), w: 3 + r() * 3 + f * 4, ph: r() * 6.28, sp: 1.2 + r() * 1.8, seed: (r() * 1e9) | 0, cD: hex(pick(r, ['#FFFFFF', '#FFF6D8', '#F9F1C8', '#E9F6F3'])), cS: hex(pick(r, ['#FFE48A', '#FFC266', '#FBA25C', '#FFF1B8'])) });
        y += 3 + f * 8; }
      this.palms = [
        palm(k, { base: [W * .9, HH + 40], ctrl: [W * .93, 600], crown: [W * .86, 300], w0: 32, w1: 16, L: 225, seed: 41, ph: 0, depth: .95 }),
        palm(k, { base: [W * 1.02, HH + 40], ctrl: [W * .99, 640], crown: [W * .975, 430], w0: 28, w1: 14, L: 195, seed: 42, ph: 2.1, depth: 1.1 }),
      ];
      this.tPer = spr(k * TS, 120, 116, 46, 86, c => toucanPerched(c, rng(51))); this.tPer.sil = sil(this.tPer.cv, .45);
      this.tBody = spr(k * TS, 140, 48, 58, 26, c => toucanBody(c, rng(52))); this.tBody.sil = sil(this.tBody.cv, .45);
      const ss = [0, 1, 2, 3, 4, 5, 6, 7].map(i => Math.sin(i / 8 * 6.283)).concat([.25]);
      this.wN = ss.map((s, i) => spr(k * TS, 62, 124, 40, 62, c => wing(c, rng(60 + i), s, false)));
      this.wF = ss.map((s, i) => spr(k * TS, 62, 124, 40, 62, c => wing(c, rng(70 + i), s, true)));
      this.surf = this.surf || { v: 0, face: 1, ph: 0, wk: 0 }; this.surf.x = xr * W;
      this.built = true; this.last = performance.now(); this.frame(this.last); this.kick();
    }
    takeoff(p) { const t = this.tc; if (t.mode !== 'perch' || t.cool > 0 || !p) return; t.mode = 'out'; t.u = 0; t.path = [p, [p[0] + 120, p[1] - 190], [this.W * .95, 30], [this.W + 180, 90]]; }
    mv(p, dt) { const t = this.tc, d = Math.max(dt, 1e-3), vx = (p[0] - t.x) / d, vy = (p[1] - t.y) / d; if (Math.abs(vx) > 5) t.face = vx > 0 ? 1 : -1; t.tilt += (Math.atan2(vy, Math.abs(vx) + 1) * .5 - t.tilt) * Math.min(1, dt * 6); t.x = p[0]; t.y = p[1]; }
    updToucan(dt, active, ptr, perch) {
      const t = this.tc, W = this.W;
      if (t.mode === 'perch') {
        t.x = perch[0]; t.y = perch[1]; t.cool -= dt; t.tilt = 0;
        if (active) { if (Math.abs(ptr.x - t.x) > 30) t.face = ptr.x > t.x ? 1 : -1; if (t.cool <= 0 && Math.hypot(ptr.x - t.x, ptr.y - (t.y - 40)) < 120) this.takeoff(perch); }
        else { t.face = -1; if (!this.reduced) { t.auto -= dt; if (t.auto <= 0) this.takeoff(perch); } }
      } else if (t.mode === 'out') { t.u += dt / 2.1; this.mv(cub(t.path, Math.pow(Math.min(1, t.u), 1.3)), dt); if (t.u >= 1) { t.mode = 'away'; t.wait = 2 + Math.random() * 2; } }
      else if (t.mode === 'away') { t.wait -= dt; if (t.wait <= 0) { t.mode = 'in'; t.u = 0; t.x = -160; t.y = 250; t.path = [[-160, 250], [W * .3, 70], [perch[0] - 260, perch[1] - 170], perch]; } }
      else if (t.mode === 'in') { t.u += dt / 5.5; t.path[3] = perch; const u = Math.min(1, t.u); this.mv(cub(t.path, 1 - Math.pow(1 - u, 2.2)), dt); if (t.u >= 1) { t.mode = 'perch'; t.cool = 3; t.auto = 18 + Math.random() * 8; } }
    }
    frame(now) {
      if (!this.built) return;
      const dt = Math.min(.05, Math.max(0, (now - (this.last || now)) / 1000)); this.last = now;
      const mo = this.reduced ? 0 : 1; this.T += dt * mo;
      const T = this.T, W = this.W, c = this.ctx, k = this.k, Ly = this.lay;
      const ptr = this.ptr, active = !!ptr && now - ptr.time < 6000;
      const tgt = active ? cl((ptr.y - 110) / 520) : (mo ? .5 - .4 * Math.cos(T * 2 * Math.PI / 48) : .45);
      this.tm += (tgt - this.tm) * Math.min(1, dt * 2.4);
      const rect = this.getBoundingClientRect(), sp = rect.height ? cl(-rect.top / (rect.height * .8)) : 0;
      const t = this.tm + (1 - this.tm) * sp, ts = sm((t - .08) / .84);
      const mx = active ? ptr.x / W - .5 : Math.sin(T * .13) * .25, my = active ? ptr.y / HH - .5 : Math.cos(T * .11) * .2;
      this.pxs += (mx - this.pxs) * Math.min(1, dt * 3); this.pys += (my - this.pys) * Math.min(1, dt * 3);
      const PX = -this.pxs * 22, PY = -this.pys * 10;
      this.speed *= Math.exp(-dt * 2.5); this.wind += (1 + Math.min(2.5, this.speed / 500) - this.wind) * Math.min(1, dt * 1.5);
      const wind = this.wind * mo;

      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = GROUND; c.fillRect(0, 0, this.cv.width, this.cv.height); c.setTransform(k, 0, 0, k, 0, 0);
      if (this.t0 == null && this.vis) this.t0 = now;
      const rev = mo && this.t0 != null ? (now - this.t0) / 1700 : 1;
      if (rev < 1) { c.save(); c.beginPath(); const rows = 16, bh = HH / rows; for (let i = 0; i < rows; i++) { const w = cl(rev * 1.8 - i / rows * .8) * (W + 40); if (w > 0) i % 2 ? c.rect(W - w, i * bh - 1, w + 1, bh + 2) : c.rect(-1, i * bh - 1, w + 1, bh + 2); } c.clip(); }
      const L = (cv, d, a = 1, dx = 0) => { if (a <= .003) return; c.globalAlpha = a; c.drawImage(cv, -M + PX * d + dx, PY * d, W + 2 * M, HH + 40); };

      L(Ly.skyD, .1); L(Ly.skyS, .1, ts);
      const sunX = W * .56 + PX * .2, sunY = lerp(150, 618, t) + PY * .2, R = lerp(44, 58, ts), gc = mixC([255, 250, 225], [255, 186, 120], ts).map(v => v | 0).join(',');
      const g = c.createRadialGradient(sunX, sunY, R * .6, sunX, sunY, R * 3.4); g.addColorStop(0, `rgba(${gc},${.45 + .2 * ts})`); g.addColorStop(1, `rgba(${gc},0)`);
      c.globalAlpha = 1; c.fillStyle = g; c.fillRect(sunX - R * 3.4, sunY - R * 3.4, R * 6.8, R * 6.8);
      const sz = 148 * R / 58; c.drawImage(this.sunD.cv, sunX - sz / 2, sunY - sz / 2, sz, sz); if (ts > .003) { c.globalAlpha = ts; c.drawImage(this.sunS.cv, sunX - sz / 2, sunY - sz / 2, sz, sz); }
      const drift = Math.sin(T * .04) * 40; L(Ly.clD, .25, .92 * (1 - ts), drift); L(Ly.clS, .25, .92 * ts, drift);
      L(Ly.hdD, .35); L(Ly.hdS, .35, ts);
      L(Ly.seaD, .4); L(Ly.seaS, .4, ts);
      L(Ly.foA, .45, (.35 + .25 * Math.sin(T * .9)) * (1 - ts * .3), Math.sin(T * .3) * 6); L(Ly.foB, .45, (.35 + .25 * Math.sin(T * .9 + Math.PI)) * (1 - ts * .3), -Math.sin(T * .3) * 6);

      const refA = (.3 + .7 * ts) * cl((HOR + 50 - sunY) / 40);
      if (refA > .01) { c.save(); c.beginPath(); c.rect(-M, HOR + 1 + PY * .4, W + 2 * M, HH); c.clip();
        for (const d of this.refl) { const a = refA * cl(.35 + .65 * Math.sin(T * d.sp + d.ph)); if (a < .04) continue; c.globalAlpha = a;
          const x = sunX + d.ox * (.75 + .45 * ts) + Math.sin(T * .7 + d.ph) * 3, y = d.y + PY * .4;
          drawStroke(c, { pts: [[x - d.len / 2, y], [x + d.len / 2, y]], w: d.w, c: mixC(d.cD, d.cS, ts), seed: d.seed, k: .4 }); }
        c.restore(); }

      const s = this.surf;
      const tx = active ? cl(ptr.x, W * .3, W * .84) : W * (.56 + .2 * Math.sin(T * .09));
      s.v += (cl((tx - s.x) * .9, -58, 58) - s.v) * Math.min(1, dt * 1.4); s.x += s.v * dt * mo;
      if (s.v > 6) s.face = 1; else if (s.v < -6) s.face = -1;
      const prevPh = s.ph; s.ph += dt * mo * (1.1 + Math.abs(s.v) / 12);
      const sx = s.x + PX * .55, sy = 762 + Math.sin(T * 1.5) * 2.5 + PY * .55;
      if (Math.floor(prevPh / 6.283) !== Math.floor(s.ph / 6.283)) for (let i = 0; i < 3; i++) this.parts.push({ x: s.x + s.face * (44 + i * 6), y: 765 + i, age: 0, life: .9, len: 6 + Math.random() * 8, vx: -s.face * 10, seed: (Math.random() * 1e9) | 0 });
      s.wk -= dt; if (Math.abs(s.v) > 10 && s.wk <= 0 && mo) { s.wk = .07; this.parts.push({ x: s.x - s.face * (60 + Math.random() * 10), y: 765 + (Math.random() - .5) * 6, age: 0, life: 1.4, len: 10 + Math.random() * 14, vx: -s.face * 6, seed: (Math.random() * 1e9) | 0 }); }
      this.parts = this.parts.filter(p => (p.age += dt) < p.life);
      for (const p of this.parts) { p.x += p.vx * dt; c.globalAlpha = (1 - p.age / p.life) * .75; const x = p.x + PX * .55, y = p.y + PY * .55; drawStroke(c, { pts: [[x - p.len / 2, y], [x + p.len / 2, y]], w: 3, c: [255, 255, 255], seed: p.seed, k: .3 }); }
      c.globalAlpha = 1; this.drawSurfer(c, s, sx, sy, ts, T);

      this.palms.forEach((p, pi) => {
        const dx = PX * p.depth, dy = PY * p.depth, tr = p.trunk, base = Math.sin(T * .7 + p.ph) * .03 * wind;
        c.save(); c.translate(dx, dy); c.globalAlpha = 1;
        c.drawImage(tr.cv, tr.x, tr.y, tr.w, tr.h); if (ts > .01) { c.globalAlpha = ts * .75; c.drawImage(tr.sil, tr.x, tr.y, tr.w, tr.h); }
        p.fr.forEach((f, i) => { const a = base + Math.sin(T * 1.25 + p.ph + i * .7) * (.015 + .03 * wind); c.save(); c.translate(p.crown[0], p.crown[1]); c.rotate(a); c.globalAlpha = 1; c.drawImage(f.cv, -f.ox, -f.oy, f.w, f.h); if (ts > .01) { c.globalAlpha = ts * .75; c.drawImage(f.sil, -f.ox, -f.oy, f.w, f.h); } c.restore(); });
        c.restore();
        if (pi === 0) {
          const ca = Math.cos(base), sa = Math.sin(base), o = [-50, 16];
          this.perch = [p.crown[0] + dx + o[0] * ca - o[1] * sa, p.crown[1] + dy + o[0] * sa + o[1] * ca];
          this.updToucan(dt, active, ptr, this.perch);
          if (this.tc.mode === 'perch') this.drawPerched(c, ts, T);
        }
      });
      if (this.tc.mode === 'out' || this.tc.mode === 'in') this.drawFlying(c, ts, T);
      L(Ly.fg, 1.4); L(Ly.fgS, 1.4, ts * .55);
      c.globalAlpha = 1;
      if (rev < 1) c.restore();
    }
    drawPerched(c, ts, T) {
      const t = this.tc, sp = this.tPer, b = 1 + Math.sin(T * 2.2) * .012;
      c.save(); c.translate(t.x, t.y); c.scale(t.face * TS, TS * b); c.globalAlpha = 1; c.drawImage(sp.cv, -sp.ox, -sp.oy, sp.w, sp.h);
      if (ts > .01) { c.globalAlpha = ts * .7; c.drawImage(sp.sil, -sp.ox, -sp.oy, sp.w, sp.h); } c.restore();
    }
    drawFlying(c, ts, T) {
      const t = this.tc, u = t.u, flap = t.mode === 'out' || u < .3 || u > .75 || Math.sin(T * 1.7) > .3, fi = flap ? Math.floor(T * 12) % 8 : 8;
      const wn = this.wN[fi], wf = this.wF[fi], b = this.tBody;
      c.save(); c.translate(t.x, t.y); c.scale(t.face * TS, TS); c.rotate(t.tilt); c.globalAlpha = 1;
      c.drawImage(wf.cv, -wf.ox - 5, -wf.oy - 3, wf.w, wf.h);
      c.drawImage(b.cv, -b.ox, -b.oy, b.w, b.h); if (ts > .01) { c.globalAlpha = ts * .7; c.drawImage(b.sil, -b.ox, -b.oy, b.w, b.h); c.globalAlpha = 1; }
      c.drawImage(wn.cv, -wn.ox, -wn.oy, wn.w, wn.h);
      c.restore();
    }
    drawSurfer(c, s, x, y, ts, T) {
      const suit = mixC(hex('#1E2334'), hex('#130F1C'), ts), board = mixC(hex('#F3E8D8'), hex('#4E3B5C'), ts * .85), stripe = mixC(hex('#E07F9E'), hex('#3E2C4C'), ts), hair = mixC(hex('#5A3420'), hex('#1A1220'), ts), skin = mixC(hex('#C98A64'), hex('#2A1E2E'), ts * .9);
      c.save(); c.translate(x, y); c.rotate(Math.sin(T * 1.2) * .03); c.scale(s.face, 1);
      const arm = (ph, col, seed) => { const S = [18, -14], h = [S[0] + 6 + 24 * Math.cos(ph), S[1] + 10 + 15 * Math.sin(ph)], el = [(S[0] + h[0]) / 2, (S[1] + h[1]) / 2 - 5];
        c.save(); c.beginPath(); c.rect(-120, -120, 240, 123); c.clip(); drawStroke(c, { pts: [S, el, h], w: 5.5, c: col, seed, k: .4 }); c.restore(); };
      arm(s.ph + Math.PI, mixC(suit, [0, 0, 0], .3), 101);
      drawStroke(c, { pts: [[-62, 2], [-20, 3], [30, 2], [64, -1]], w: 11, c: board, seed: 102, k: .5 });
      drawStroke(c, { pts: [[-50, 0], [0, 0], [52, -1]], w: 2.2, c: stripe, seed: 103, k: .3 });
      drawStroke(c, { pts: [[-52, -5], [-30, -7], [-8, -8]], w: 9, c: suit, seed: 104, k: .5 });
      drawStroke(c, { pts: [[-10, -9], [6, -12], [22, -14]], w: 13, c: suit, seed: 105, k: .5 });
      drawStroke(c, { pts: [[29, -20], [35, -19]], w: 13, c: skin, seed: 106, k: .4 });
      drawStroke(c, { pts: [[36, -25], [28, -26], [20, -22], [12, -20]], w: 6.5, c: hair, seed: 107, k: .4 });
      arm(s.ph, suit, 108);
      c.restore();
      const sc = mixC(gradAt(SEA_D, .5), gradAt(SEA_S, .5), ts);
      drawStroke(c, { pts: [[x - 74, y + 6], [x, y + 7], [x + 74, y + 6]], w: 7, c: sc, seed: 109, k: .4 });
      c.globalAlpha = .7; drawStroke(c, { pts: [[x - 60, y + 3], [x + 60, y + 3]], w: 1.6, c: [255, 255, 255], seed: 110, k: .2 }); c.globalAlpha = 1;
    }
  }
  customElements.define('painted-hero', PaintedHero);
})();

export {}; // an ES module, so pages can import() it lazily
