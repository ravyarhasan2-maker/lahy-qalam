/* Lahy Qalam — paint engine: metals and multi-stop gradients, baked bevel, glow, inner shade, blur, reflection,
   page backgrounds and textures. One painter serves the canvas and every export, so what you see is what you save. */
(function () {
  'use strict';
  const LQ = window.LQ, P = LQ.P;
  const n3 = (v) => { const r = Math.round(v * 1000) / 1000; return (Object.is(r, -0) || !isFinite(r) ? 0 : r).toString(); };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const col = (c) => /^#[0-9a-f]{3,8}$/i.test(String(c || '').trim()) ? String(c).trim() : '#000000';

  /* ready metals: [name key, stops, angle] */
  LQ.METALS = {
    gold: { ku: 'زێڕ', ar: 'ذهب', en: 'Gold', a: 60, s: [[0, '#8A5A12'], [0.18, '#E9B93A'], [0.38, '#FFF3B0'], [0.55, '#F2C230'], [0.78, '#B87B12'], [1, '#F6D25A']] },
    goldLemon: { ku: 'زێڕی لیمۆیی', ar: 'ذهب ليموني', en: 'Lemon gold', a: 40, s: [[0, '#F3A81A'], [0.22, '#F9D722'], [0.5, '#F4E84A'], [0.75, '#F7D51F'], [1, '#E9E268']] },
    goldSoft: { ku: 'زێڕی نەرم', ar: 'ذهب ناعم', en: 'Soft gold', a: 90, s: [[0, '#F4CE68'], [0.5, '#D9A02C'], [1, '#A06A14']] },
    goldSun: { ku: 'زێڕی گەش', ar: 'ذهب لامع', en: 'Bright gold', a: 90, s: [[0, '#FFE45C'], [0.45, '#FFC61A'], [1, '#D98A00']] },
    rose: { ku: 'زێڕی گوڵی', ar: 'ذهب وردي', en: 'Rose gold', a: 60, s: [[0, '#8E4B3C'], [0.25, '#E9A58F'], [0.45, '#FFE3D8'], [0.65, '#DE957E'], [1, '#A65C49']] },
    silver: { ku: 'زیو', ar: 'فضة', en: 'Silver', a: 60, s: [[0, '#8D9096'], [0.2, '#E3E5E8'], [0.42, '#FFFFFF'], [0.62, '#C9CCD1'], [0.82, '#8F9299'], [1, '#F1F2F4']] },
    silverSoft: { ku: 'زیوی نەرم', ar: 'فضة ناعمة', en: 'Soft silver', a: 90, s: [[0, '#FFFFFF'], [0.55, '#E4E5E8'], [1, '#A9ABB1']] },
    steel: { ku: 'پۆڵا', ar: 'فولاذ', en: 'Steel', a: 20, s: [[0, '#3F464F'], [0.3, '#B7BFC8'], [0.5, '#EEF2F6'], [0.7, '#87909A'], [1, '#454C55']] },
    bronze: { ku: 'برۆنز', ar: 'برونز', en: 'Bronze', a: 60, s: [[0, '#4E2F12'], [0.3, '#B98745'], [0.5, '#E8C38A'], [0.75, '#8F6230'], [1, '#5A3816']] },
    copper: { ku: 'مس', ar: 'نحاس', en: 'Copper', a: 60, s: [[0, '#5B2410'], [0.3, '#C96B3B'], [0.5, '#FFC19B'], [0.75, '#A54A20'], [1, '#6B2B12']] },
    onyx: { ku: 'ڕەشی بریقەدار', ar: 'أسود لامع', en: 'Onyx', a: 60, s: [[0, '#050505'], [0.45, '#4A4540'], [0.6, '#22201E'], [1, '#050505']] },
    emerald: { ku: 'زمڕود', ar: 'زمرد', en: 'Emerald', a: 60, s: [[0, '#05382B'], [0.35, '#1E9B77'], [0.5, '#A5F0D6'], [0.7, '#0F7257'], [1, '#04362A']] },
    sapphire: { ku: 'یاقوتی شین', ar: 'ياقوت أزرق', en: 'Sapphire', a: 60, s: [[0, '#081A4A'], [0.35, '#2E62D9'], [0.5, '#B9D0FF'], [0.7, '#1A3FA3'], [1, '#07163F']] },
  };
  LQ.metalFill = (k) => { const m = LQ.METALS[k]; return { t: 'grad', c: m.s[0][1], c2: m.s[m.s.length - 1][1], a: m.a, stops: m.s.map(x => x.slice()), l: null }; };
  /* sorted, safe stops: [offset 0..1, colour, alpha] */
  LQ.stops = function (f) {
    const s = f.stops && f.stops.length > 1 ? f.stops : [[0, f.c], [1, f.c2 || f.c]];
    return s.map(x => [Math.max(0, Math.min(1, +x[0] || 0)), col(x[1]), x[2] == null ? 1 : Math.max(0, Math.min(1, +x[2]))]).sort((a, b) => a[0] - b[0]);
  };
  /* gradient line in document space. fill.l = [x1,y1,x2,y2] in bbox units when dragged on the canvas */
  LQ.fillLine = function (f, bb) {
    const w = bb[2] - bb[0], h = bb[3] - bb[1];
    if (f.l && f.l.length === 4) return [bb[0] + f.l[0] * w, bb[1] + f.l[1] * h, bb[0] + f.l[2] * w, bb[1] + f.l[3] * h];
    if (f.t === 'radial') { const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2; return [cx, cy, cx + Math.max(w, h) / 2, cy]; }
    return LQ.gradLine(bb, f.a);
  };
  function gradDef(id, f, bb, sh) {
    const g = LQ.fillLine(f, bb), a = sh(g[0], g[1]), b = sh(g[2], g[3]);
    const st = LQ.stops(f).map(s => `<stop offset="${n3(s[0])}" stop-color="${s[1]}"${s[2] < 1 ? ` stop-opacity="${n3(s[2])}"` : ''}/>`).join('');
    if (f.t === 'radial') {
      const rx = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let gt = '';
      // round glow stretched to the box, so a flat ellipse fades evenly (ground shadows)
      const w = bb[2] - bb[0], h = bb[3] - bb[1];
      if (!f.l && w > 0 && h > 0 && Math.abs(w - h) > 0.5) { const k = Math.min(w, h) / Math.max(w, h); const [sx, sy] = w > h ? [1, k] : [k, 1]; gt = ` gradientTransform="translate(${n3(a[0])} ${n3(a[1])}) scale(${n3(sx)} ${n3(sy)}) translate(${n3(-a[0])} ${n3(-a[1])})"`; }
      return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n3(a[0])}" cy="${n3(a[1])}" r="${n3(rx)}"${gt}>${st}</radialGradient>`;
    }
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n3(a[0])}" y1="${n3(a[1])}" x2="${n3(b[0])}" y2="${n3(b[1])}">${st}</linearGradient>`;
  }

  /* ---------- baked bevel: distance field -> height -> light. Result = transparent highlight/shade image ---------- */
  const INF = 1e12;
  function edt1(f, n, d, v, z) {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s;
      do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (2 * (q - r)); } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    for (let q = 0, j = 0; q < n; q++) { while (z[j + 1] < q) j++; const r = q - v[j]; d[q] = r * r + f[v[j]]; }
  }
  function distIn(alpha, W, H) { // distance to the outside, in px
    const g = new Float64Array(W * H), m = Math.max(W, H) + 1;
    for (let i = 0; i < g.length; i++) { const a = alpha[i * 4 + 3] / 255; g[i] = a <= 0 ? 0 : a >= 1 ? INF : a * a; }
    const f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
    for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) f[y] = g[y * W + x]; edt1(f, H, d, v, z); for (let y = 0; y < H; y++) g[y * W + x] = d[y]; }
    for (let y = 0; y < H; y++) { const o = y * W; for (let x = 0; x < W; x++) f[x] = g[o + x]; edt1(f, W, d, v, z); for (let x = 0; x < W; x++) g[o + x] = Math.sqrt(d[x]); }
    return g;
  }
  function boxBlur(a, W, H, r, times) {
    r = Math.round(r); if (r < 1) return a;
    const b = new Float32Array(a.length), k = 1 / (2 * r + 1);
    for (let t = 0; t < times; t++) {
      for (let y = 0; y < H; y++) { const o = y * W; let s = a[o] * (r + 1); for (let x = 0; x < r; x++) s += a[o + Math.min(W - 1, x)]; for (let x = 0; x < W; x++) { s += a[o + Math.min(W - 1, x + r)]; b[o + x] = s * k; s -= a[o + Math.max(0, x - r)]; } }
      for (let x = 0; x < W; x++) { let s = b[x] * (r + 1); for (let y = 0; y < r; y++) s += b[Math.min(H - 1, y) * W + x]; for (let y = 0; y < H; y++) { s += b[Math.min(H - 1, y + r) * W + x]; a[y * W + x] = s * k; s -= b[Math.max(0, y - r) * W + x]; } }
    }
    return a;
  }
  function rgb(c) { const h = LQ.Export.hex(c); return [h[0] * 255, h[1] * 255, h[2] * 255]; }
  function bake(pieces, bb, bv, res) {
    const pad = 2, w = bb[2] - bb[0], h = bb[3] - bb[1];
    const W = Math.max(4, Math.ceil(w * res) + pad * 2), H = Math.max(4, Math.ceil(h * res) + pad * 2);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.setTransform(res, 0, 0, res, pad - bb[0] * res, pad - bb[1] * res);
    cx.fill(new Path2D(pieces.map(p => P.d(p.cmds)).join('')));
    const im = cx.getImageData(0, 0, W, H), px = im.data;
    const D = distIn(px, W, H), wd = Math.max(1, bv.d * res), hgt = new Float32Array(W * H);
    const round = bv.k !== 'chisel', depth = (bv.h == null ? 1 : bv.h);
    for (let i = 0; i < hgt.length; i++) { const t = Math.min(1, D[i] / wd); hgt[i] = (round ? Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))) : t) * wd * depth; }
    boxBlur(hgt, W, H, wd * (bv.soft == null ? 0.12 : bv.soft) * 0.5, 2);
    const a = (bv.a == null ? -125 : bv.a) * Math.PI / 180, el = (bv.el || 42) * Math.PI / 180;
    const lx = Math.cos(a) * Math.cos(el), ly = Math.sin(a) * Math.cos(el), lz = Math.sin(el);
    const hl = Math.hypot(lx, ly, lz + 1), hx = lx / hl, hy = ly / hl, hz = (lz + 1) / hl;
    const hi = bv.hi == null ? 0.7 : bv.hi, lo = bv.lo == null ? 0.6 : bv.lo, gl = bv.g == null ? 0.5 : bv.g;
    const ch = rgb(bv.hc || '#ffffff'), cl = rgb(bv.lc || '#2a1400'), flat = Math.pow(hz, 40);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, q = i * 4; if (!px[q + 3]) continue;
      const gx = (hgt[y * W + Math.min(W - 1, x + 1)] - hgt[y * W + Math.max(0, x - 1)]) / 2, gy = (hgt[Math.min(H - 1, y + 1) * W + x] - hgt[Math.max(0, y - 1) * W + x]) / 2;
      const nl = Math.sqrt(gx * gx + gy * gy + 1), nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
      const dif = nx * lx + ny * ly + nz * lz - lz;
      let v = dif > 0 ? dif / (1 - lz) * hi : dif / lz * lo;
      if (gl) v += gl * Math.max(0, Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 40) - flat);
      const c = v > 0 ? ch : cl, al = Math.min(1, Math.abs(v));
      px[q] = c[0]; px[q + 1] = c[1]; px[q + 2] = c[2]; px[q + 3] = al * 255; // the vector clip gives the clean edge
    }
    // push colour one pixel outward so the clip never meets a transparent rim
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.putImageData(im, 0, 0);
    return { src: cv.toDataURL('image/png'), dx: -pad / res, dy: -pad / res, w: W / res, h: H / res };
  }
  const bakes = new Map(), lastBake = new Map();
  /* fast = a drag is running: show the previous light image and refresh when the hand stops */
  function bevelImage(o, g, bv, scale, fast, key0) {
    const bb = g.bbox; let hash = 5381; const ds = g.pieces.map(p => P.d(P.map(p.cmds, (x, y) => [x - bb[0], y - bb[1]]))).join('');
    for (let i = 0; i < ds.length; i++) hash = (hash * 33 ^ ds.charCodeAt(i)) >>> 0;
    const md = Math.max(bb[2] - bb[0], bb[3] - bb[1], 1);
    const res = Math.min(scale, 3600 / md);
    const key = [hash, ds.length, JSON.stringify(bv), n3(res)].join('|');
    let r = bakes.get(key);
    if (!r) {
      if (fast && lastBake.has(key0)) { const l = lastBake.get(key0); return Object.assign({}, l, { w: l.w * (bb[2] - bb[0]) / l.bw, h: l.h * (bb[3] - bb[1]) / l.bh, stale: true }); }
      r = bake(g.pieces, bb, bv, res); r.bw = bb[2] - bb[0]; r.bh = bb[3] - bb[1];
      if (bakes.size > 60) bakes.delete(bakes.keys().next().value);
      bakes.set(key, r);
    }
    lastBake.set(key0, r); return r;
  }

  /* ---------- the painter ----------
     it = {o, g (doc coords), st, flat, fx}; ctx = {id, sh(x,y), scale, fast, mono, monoColor, merge, attr(p), gattr}. Returns {defs, body} */
  LQ.paint = function (it, ctx) {
    const { g, st, o } = it, id = ctx.id, sh = ctx.sh, mono = ctx.mono; let defs = '', body = '';
    if (!g.bbox) return { defs, body };
    const D = (cmds) => P.d(P.map(cmds, sh));
    const attr = ctx.attr || (() => ''); let gi = 0;
    const paintOf = (f, bb) => { if (f.t === 'none') return 'none'; if (f.t === 'grad' || f.t === 'radial') { const gid = id + 'g' + (gi++); defs += gradDef(gid, f, bb, sh); return `url(#${gid})`; } return col(f.c); };
    const perPiece = !mono && !it.flat && (st.fill.t === 'grad' || st.fill.t === 'radial') && st.fill.scope === 'letter';
    let main = null; const pfill = (p) => {
      if (mono) return st.fill.t === 'none' && st.stroke.on ? 'none' : col(ctx.monoColor || '#000000');
      if (!it.flat && p.fill) return paintOf(p.fill, P.bbox(p.cmds));
      if (!it.flat && p.color) return col(p.color);
      if (perPiece) return paintOf(st.fill, P.bbox(p.cmds));
      return main || (main = paintOf(st.fill, g.bbox));
    };
    // letters keep their own gradient box, but the dots of a letter share it
    let stroke = '';
    if (st.stroke && st.stroke.on && (!mono || st.fill.t === 'none')) {
      const s = st.stroke, sc = !mono && s.m && LQ.METALS[s.m] ? paintOf(LQ.metalFill(s.m), g.bbox) : col(mono ? ctx.monoColor : s.c);
      stroke = ` stroke="${sc}" stroke-width="${n3(s.w)}" stroke-linejoin="round"${s.dash ? ` stroke-dasharray="${n3(s.dash)} ${n3(s.dash * 0.8)}"` : ''} paint-order="stroke"`;
    }
    const fills = g.pieces.map(pfill);
    if (ctx.merge) { const m = new Map(); g.pieces.forEach((p, i) => m.set(fills[i], (m.get(fills[i]) || '') + D(p.cmds))); for (const [f, d] of m) body += `<path d="${d}" fill="${f}"${stroke}/>`; }
    else g.pieces.forEach((p, i) => { body += `<path d="${D(p.cmds)}" fill="${fills[i]}"${stroke}${attr(p)}/>`; });
    const all = () => D([].concat(...g.pieces.map(p => p.cmds)));
    const bb = g.bbox, w = bb[2] - bb[0], h = bb[3] - bb[1];
    const region = (m) => { const a = sh(bb[0] - m, bb[1] - m); return `filterUnits="userSpaceOnUse" x="${n3(a[0])}" y="${n3(a[1])}" width="${n3(w + 2 * m)}" height="${n3(h + 2 * m)}" color-interpolation-filters="sRGB"`; };
    if (!mono && !it.flat) {
      const inner = st.inner, bv = st.bevel, folds = o && o.folds && o.folds.length ? o.folds : null;
      if (folds && !((inner && inner.on) || (bv && bv.on))) defs += `<clipPath id="${id}c"><path d="${all()}"/></clipPath>`;
      if (folds) { // ribbon shading: dark along the drawn line, fading out to one side
        const m = LQ.objMatrix(o), ks = Math.sqrt(Math.abs((o.sx || 1) * (o.sy || 1))); let b = '';
        folds.forEach((f, i) => {
          const A = LQ.M.ap(m, f.a[0], f.a[1]), B = LQ.M.ap(m, f.b[0], f.b[1]), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, s = (f.flip ? -1 : 1) * (((o.fx ? -1 : 1) * (o.fy ? -1 : 1)) < 0 ? -1 : 1), nx = -(B[1] - A[1]) / l * s * f.w * ks, ny = (B[0] - A[0]) / l * s * f.w * ks;
          const p = [A, B, [B[0] + nx, B[1] + ny], [A[0] + nx, A[1] + ny]].map(q => sh(q[0], q[1])), g1 = id + 'f' + i, c = col(f.c), e = [p[0][0] + p[3][0] - p[0][0], p[3][1]];
          defs += `<linearGradient id="${g1}" gradientUnits="userSpaceOnUse" x1="${n3(p[0][0])}" y1="${n3(p[0][1])}" x2="${n3(e[0])}" y2="${n3(e[1])}"><stop offset="0" stop-color="${c}" stop-opacity="${n3(f.o)}"/><stop offset=".35" stop-color="${c}" stop-opacity="${n3(f.o * 0.5)}"/><stop offset=".7" stop-color="${c}" stop-opacity="${n3(f.o * 0.14)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
          b += `<path d="M${p.map(q => n3(q[0]) + ' ' + n3(q[1])).join('L')}Z" fill="url(#${g1})"/>`;
        });
        body += `<g clip-path="url(#${id}c)" pointer-events="none">${b}</g>`;
      }
      if ((inner && inner.on) || (bv && bv.on)) defs += `<clipPath id="${id}c"><path d="${all()}"/></clipPath>`;
      if (inner && inner.on) {
        const m = inner.b * 2 + Math.abs(inner.x) + Math.abs(inner.y) + 4;
        defs += `<filter id="${id}n" ${region(m)}><feFlood flood-color="${col(inner.c)}" flood-opacity="${n3(inner.o)}" result="f"/><feComposite in="f" in2="SourceAlpha" operator="out"/><feOffset dx="${n3(inner.x)}" dy="${n3(inner.y)}"/><feGaussianBlur stdDeviation="${n3(inner.b / 2)}"/></filter>`;
        body += `<g clip-path="url(#${id}c)" pointer-events="none"><path d="${all()}" filter="url(#${id}n)"/></g>`;
      }
      if (bv && bv.on && bv.d > 0) {
        const r = bevelImage(o, g, bv, ctx.scale || 1, ctx.fast, ctx.key || o.id), p0 = sh(bb[0] + r.dx, bb[1] + r.dy);
        body += `<g clip-path="url(#${id}c)" pointer-events="none"><image href="${r.src}" x="${n3(p0[0])}" y="${n3(p0[1])}" width="${n3(r.w)}" height="${n3(r.h)}" preserveAspectRatio="none"/></g>`;
      }
    }
    // outside effects
    const sw = st.stroke && st.stroke.on ? st.stroke.w : 0;
    if (!mono) {
      const s = st.shadow, gl = st.glow, bl = st.blur || 0;
      if (bl > 0) { defs += `<filter id="${id}b" ${region(bl * 3 + sw)}><feGaussianBlur stdDeviation="${n3(bl)}"/></filter>`; body = `<g filter="url(#${id}b)">${body}</g>`; }
      if ((s && s.on) || (gl && gl.on)) {
        const m = sw + Math.max(s && s.on ? s.b * 1.6 + Math.max(Math.abs(s.x), Math.abs(s.y)) : 0, gl && gl.on ? gl.b * 3.2 : 0) + 4; let f = '', mg = '';
        if (s && s.on) { f += `<feGaussianBlur in="SourceAlpha" stdDeviation="${n3(s.b / 2)}"/><feOffset dx="${n3(s.x)}" dy="${n3(s.y)}" result="s1"/><feFlood flood-color="${col(s.c)}" flood-opacity="${n3(s.o)}"/><feComposite in2="s1" operator="in" result="s2"/>`; mg += '<feMergeNode in="s2"/>'; }
        if (gl && gl.on) { f += `<feGaussianBlur in="SourceAlpha" stdDeviation="${n3(gl.b)}" result="g1"/><feGaussianBlur in="SourceAlpha" stdDeviation="${n3(gl.b / 3)}" result="g2"/><feFlood flood-color="${col(gl.c)}" flood-opacity="${n3(gl.o)}" result="gf"/><feComposite in="gf" in2="g1" operator="in" result="g3"/><feComposite in="gf" in2="g2" operator="in" result="g4"/>`; mg += '<feMergeNode in="g3"/><feMergeNode in="g4"/>'; }
        defs += `<filter id="${id}s" ${region(m)}>${f}<feMerge>${mg}<feMergeNode in="SourceGraphic"/></feMerge></filter>`;
        body = `<g filter="url(#${id}s)">${body}</g>`;
      }
    }
    const op = st.op != null && st.op < 1 ? ` opacity="${n3(st.op)}"` : '', bm = !mono && st.blend && st.blend !== 'normal' ? ` style="mix-blend-mode:${esc(st.blend)}"` : '';
    // mirror on the floor: a flipped copy that fades out
    let refl = '';
    const rf = st.reflect;
    if (!mono && !it.flat && rf && rf.on) {
      const ax = o.y + (rf.y == null ? bb[3] - o.y : rf.y) + (rf.gap || 0) / 2, top = sh(0, ax)[1], len = Math.max(1, (rf.len == null ? 0.7 : rf.len) * (rf.h || h));
      const x0 = sh(bb[0], 0)[0];
      defs += `<linearGradient id="${id}rg" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${n3(top)}" y2="${n3(top + len)}"><stop offset="0" stop-color="#fff" stop-opacity="${n3(rf.o == null ? 0.45 : rf.o)}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="${id}rm" maskUnits="userSpaceOnUse" x="${n3(x0 - 60)}" y="${n3(top)}" width="${n3(w + 120)}" height="${n3(len)}"><rect x="${n3(x0 - 60)}" y="${n3(top)}" width="${n3(w + 120)}" height="${n3(len)}" fill="url(#${id}rg)"/></mask>`;
      refl = `<g mask="url(#${id}rm)" pointer-events="none"><g transform="translate(0 ${n3(2 * top)}) scale(1 -1)">${body.replace(/ class="pc"/g, '')}</g></g>`;
    }
    return { defs, body: `<g${ctx.gattr || ''}${op}${bm}>${refl}${body}</g>` };
  };

  /* ---------- page background: colour, gradient, texture, dark edges ---------- */
  const tiles = {};
  LQ.TEXTURES = ['leather', 'grain', 'paper', 'linen', 'concrete'];
  function textureTile(k) {
    if (tiles[k]) return tiles[k];
    const N = 256, a = new Float32Array(N * N); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const wrapNoise = (cell, amp) => { const n = Math.max(1, Math.round(N / cell)), g = Array.from({ length: n * n }, rnd); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v), s = (t) => t * t * (3 - 2 * t), fu = s(u - i), fv = s(v - j), G = (p, q) => g[(q % n) * n + p % n]; a[y * N + x] += amp * ((G(i, j) * (1 - fu) + G(i + 1, j) * fu) * (1 - fv) + (G(i, j + 1) * (1 - fu) + G(i + 1, j + 1) * fu) * fv); } };
    if (k === 'leather') { // pebbled cells
      const pts = []; for (let i = 0; i < 620; i++) pts.push([rnd() * N, rnd() * N]);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let d1 = 1e9, d2 = 1e9; for (const p of pts) { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } a[y * N + x] = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) / 4) * 2.4; }
    } else if (k === 'grain') { for (let i = 0; i < a.length; i++) a[i] = rnd() * 1.3; }
    else if (k === 'paper') { wrapNoise(3, 1); wrapNoise(9, 1.4); wrapNoise(40, 1.5); }
    else if (k === 'linen') { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] = 0.7 * Math.abs(Math.sin(x * Math.PI / 4)) + 0.7 * Math.abs(Math.sin(y * Math.PI / 4)) + rnd() * 0.5; }
    else { wrapNoise(64, 6); wrapNoise(20, 3); wrapNoise(5, 1.4); wrapNoise(2, 0.8); }
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), im = cx.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const at = (p, q) => a[((q + N) % N) * N + (p + N) % N]; const v = (at(x + 1, y + 1) - at(x - 1, y - 1)); const q = (y * N + x) * 4, c = v > 0 ? 255 : 0;
      im.data[q] = im.data[q + 1] = im.data[q + 2] = c; im.data[q + 3] = Math.min(255, Math.abs(v) * 90);
    }
    cx.putImageData(im, 0, 0); return (tiles[k] = cv.toDataURL('image/png'));
  }
  LQ.bgSVG = function (doc, ctx) {
    const b = doc.bg || {}, sh = ctx.sh; let defs = '', body = ''; if (!b.on) return { defs, body };
    const p = sh(0, 0), q = sh(doc.w, doc.h), area = ctx.area ? [ctx.area[0], ctx.area[1], ctx.area[2], ctx.area[3]] : [0, 0, doc.w, doc.h];
    const a = sh(area[0], area[1]), r = `x="${n3(a[0])}" y="${n3(a[1])}" width="${n3(area[2] - area[0])}" height="${n3(area[3] - area[1])}"`;
    let f = col(b.c);
    if (b.t === 'grad' || b.t === 'radial') { const fl = { t: b.t, c: b.c, c2: b.c2 || '#000000', a: b.a == null ? 90 : b.a, stops: b.stops, l: b.l || (b.t === 'radial' ? [0.5, 0.45, 1.15, 0.45] : null) }; defs += gradDef(ctx.id + 'bg', fl, [0, 0, doc.w, doc.h], sh); f = `url(#${ctx.id}bg)`; }
    body += `<rect ${r} fill="${f}"${ctx.battr || ''}/>`;
    if (b.tex && LQ.TEXTURES.indexOf(b.tex) >= 0) {
      const s = 256 * (b.texS || 1) * Math.max(doc.w, doc.h) / 2000;
      defs += `<pattern id="${ctx.id}bt" patternUnits="userSpaceOnUse" x="${n3(p[0])}" y="${n3(p[1])}" width="${n3(s)}" height="${n3(s)}"><image href="${textureTile(b.tex)}" width="${n3(s)}" height="${n3(s)}"/></pattern>`;
      body += `<rect ${r} fill="url(#${ctx.id}bt)" opacity="${n3(b.texO == null ? 0.35 : b.texO)}" pointer-events="none"/>`;
    }
    if (b.vig > 0) {
      defs += `<radialGradient id="${ctx.id}bv" gradientUnits="userSpaceOnUse" cx="${n3((p[0] + q[0]) / 2)}" cy="${n3((p[1] + q[1]) / 2)}" r="${n3(Math.hypot(doc.w, doc.h) / 2)}"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${n3(b.vig)}"/></radialGradient>`;
      body += `<rect ${r} fill="url(#${ctx.id}bv)" pointer-events="none"/>`;
    }
    return { defs, body };
  };
  /* photo with its own light, blur and colour controls */
  LQ.imageSVG = function (o, m, id, extra, href) {
    let defs = '', f = ''; const b = o.br == null ? 1 : o.br, s = o.sat == null ? 1 : o.sat, bl = o.blur || 0;
    if (b !== 1 || s !== 1 || bl) { defs = `<filter id="${id}i" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">${bl ? `<feGaussianBlur stdDeviation="${n3(bl)}" edgeMode="duplicate"/>` : ''}${s !== 1 ? `<feColorMatrix type="saturate" values="${n3(s)}"/>` : ''}${b !== 1 ? `<feComponentTransfer><feFuncR type="linear" slope="${n3(b)}"/><feFuncG type="linear" slope="${n3(b)}"/><feFuncB type="linear" slope="${n3(b)}"/></feComponentTransfer>` : ''}</filter>`; f = ` filter="url(#${id}i)"`; }
    const bm = o.blend && o.blend !== 'normal' ? ` style="mix-blend-mode:${esc(o.blend)}"` : '';
    return { defs, body: `<g opacity="${n3(o.op == null ? 1 : o.op)}"${bm}><image href="${href || o.src}" x="${n3(-o.w / 2)}" y="${n3(-o.h / 2)}" width="${n3(o.w)}" height="${n3(o.h)}" preserveAspectRatio="none" transform="matrix(${m.map(v => Math.round(v * 1e5) / 1e5).join(' ')})"${f}${extra || ''}/></g>` };
  };
  /* does this design use looks that pure vector files cannot carry? */
  LQ.needsRaster = function (doc) {
    const b = doc.bg || {}; if (b.on && (b.tex || b.vig > 0)) return true;
    return doc.objects.some(o => { if (o.visible === false || o.guide) return false; if (o.type === 'image' || (o.folds && o.folds.length)) return true; const s = LQ.style(o); return s.bevel.on || s.glow.on || s.inner.on || s.reflect.on || s.shadow.on || s.blur > 0 || (s.blend && s.blend !== 'normal') || (s.fill.t !== 'solid' && LQ.stops(s.fill).some(x => x[2] < 1)); });
  };
})();
