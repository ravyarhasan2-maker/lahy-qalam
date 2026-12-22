/* Lahy Qalam — calligraphy engine: fonts, shaping, glyph geometry, layout.
   (c) Lahy Space. Uses HarfBuzz (MIT) for OpenType shaping. */
(function () {
  'use strict';
  const LQ = window.LQ = window.LQ || {};
  window.LQ_FONTDATA = window.LQ_FONTDATA || {};

  /* ---------- matrices: [a,b,c,d,e,f] like SVG ---------- */
  const M = LQ.M = {
    id: () => [1, 0, 0, 1, 0, 0],
    mul: (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
    tr: (x, y) => [1, 0, 0, 1, x, y],
    sc: (x, y) => [x, 0, 0, y === undefined ? x : y, 0, 0],
    rot: (deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, 0, 0]; },
    ap: (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
    inv: (m) => { const det = m[0] * m[3] - m[1] * m[2] || 1e-12; return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det]; },
    vec: (m, x, y) => [m[0] * x + m[2] * y, m[1] * x + m[3] * y],
  };

  /* ---------- path helpers. cmds: [['M',x,y],['L',x,y],['Q',x1,y1,x,y],['C',x1,y1,x2,y2,x,y],['Z']] ---------- */
  const P = LQ.P = {};
  P.parse = function (str) {
    /* full SVG path grammar (M L H V C S Q T A Z, absolute and relative); arcs become cubic curves */
    const out = []; const re = /([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g; let m, cx = 0, cy = 0, sx = 0, sy = 0, lc = null, lq = null;
    while ((m = re.exec(str))) {
      const t = m[1], up = t.toUpperCase(), rel = t !== up;
      const n = (m[2].match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi) || []).map(Number);
      if (up === 'Z') { out.push(['Z']); cx = sx; cy = sy; lc = lq = null; continue; }
      const step = { M: 2, L: 2, H: 1, V: 1, Q: 4, T: 2, C: 6, S: 4, A: 7 }[up];
      for (let i = 0; i + step <= n.length; i += step) {
        const a = n.slice(i, i + step); let c = up;
        if (up === 'H') { c = 'L'; a.splice(0, 1, rel ? cx + a[0] : a[0], cy); }
        else if (up === 'V') { c = 'L'; a.splice(0, 1, cx, rel ? cy + a[0] : a[0]); }
        else if (up === 'A') {
          const ex = rel ? cx + a[5] : a[5], ey = rel ? cy + a[6] : a[6];
          for (const seg of arcToCubic(cx, cy, a[0], a[1], a[2], a[3], a[4], ex, ey)) out.push(['C'].concat(seg));
          cx = ex; cy = ey; lc = lq = null; continue;
        } else if (rel) for (let j = 0; j < a.length; j += 2) { a[j] += cx; a[j + 1] += cy; }
        if (c === 'S') { const r = lc ? [2 * cx - lc[0], 2 * cy - lc[1]] : [cx, cy]; c = 'C'; a.unshift(r[0], r[1]); }
        if (c === 'T') { const r = lq ? [2 * cx - lq[0], 2 * cy - lq[1]] : [cx, cy]; c = 'Q'; a.unshift(r[0], r[1]); }
        if (c === 'M' && i > 0) c = 'L';
        out.push([c].concat(a)); cx = a[a.length - 2]; cy = a[a.length - 1];
        lc = c === 'C' ? [a[2], a[3]] : null; lq = c === 'Q' ? [a[0], a[1]] : null;
        if (c === 'M') { sx = cx; sy = cy; }
      }
    }
    return out;
  };
  function arcToCubic(x1, y1, rx, ry, phi, fa, fs, x2, y2) {
    rx = Math.abs(rx); ry = Math.abs(ry);
    if (!rx || !ry || (x1 === x2 && y1 === y2)) return [[x1, y1, x2, y2, x2, y2]];
    const ph = phi * Math.PI / 180, cs = Math.cos(ph), sn = Math.sin(ph);
    const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, xp = cs * dx + sn * dy, yp = -sn * dx + cs * dy;
    const lam = xp * xp / (rx * rx) + yp * yp / (ry * ry); if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
    const sg = (fa == fs ? -1 : 1), num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
    const co = sg * Math.sqrt(Math.max(0, num / (rx * rx * yp * yp + ry * ry * xp * xp)));
    const cxp = co * rx * yp / ry, cyp = -co * ry * xp / rx;
    const ccx = cs * cxp - sn * cyp + (x1 + x2) / 2, ccy = sn * cxp + cs * cyp + (y1 + y2) / 2;
    const ang = (ux, uy, vx, vy) => { const d = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return d; };
    const t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry); let dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
    if (!fs && dt > 0) dt -= 2 * Math.PI; else if (fs && dt < 0) dt += 2 * Math.PI;
    const nseg = Math.ceil(Math.abs(dt) / (Math.PI / 2)), d = dt / nseg, kk = 4 / 3 * Math.tan(d / 4), segs = [];
    const pt = (t) => [ccx + rx * Math.cos(t) * cs - ry * Math.sin(t) * sn, ccy + rx * Math.cos(t) * sn + ry * Math.sin(t) * cs];
    const dv = (t) => [-rx * Math.sin(t) * cs - ry * Math.cos(t) * sn, -rx * Math.sin(t) * sn + ry * Math.cos(t) * cs];
    for (let i = 0; i < nseg; i++) {
      const a = t1 + i * d, b = a + d, p0 = pt(a), p1 = pt(b), d0 = dv(a), d1 = dv(b);
      segs.push([p0[0] + kk * d0[0], p0[1] + kk * d0[1], p1[0] - kk * d1[0], p1[1] - kk * d1[1], p1[0], p1[1]]);
    }
    return segs;
  }
  P.map = function (cmds, f) {
    const out = new Array(cmds.length);
    for (let i = 0; i < cmds.length; i++) {
      const c = cmds[i]; if (c[0] === 'Z') { out[i] = c; continue; }
      const r = [c[0]];
      for (let j = 1; j < c.length; j += 2) { const p = f(c[j], c[j + 1]); r.push(p[0], p[1]); }
      out[i] = r;
    }
    return out;
  };
  P.mat = (cmds, m) => P.map(cmds, (x, y) => M.ap(m, x, y));
  const fx = (v) => { const r = Math.round(v * 100) / 100; return (Object.is(r, -0) ? 0 : r).toString(); };
  P.d = function (cmds) {
    let s = '';
    for (const c of cmds) { s += c[0]; for (let j = 1; j < c.length; j++) s += (j > 1 ? ' ' : '') + fx(c[j]); }
    return s;
  };
  P.bbox = function (cmds, bb) {
    bb = bb || [Infinity, Infinity, -Infinity, -Infinity];
    for (const c of cmds) for (let j = 1; j < c.length; j += 2) {
      const x = c[j], y = c[j + 1];
      if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (x > bb[2]) bb[2] = x; if (y > bb[3]) bb[3] = y;
    }
    return bb;
  };
  P.contours = function (cmds) { const out = []; let cur = null; for (const c of cmds) { if (c[0] === 'M') { cur = [c]; out.push(cur); } else if (cur) cur.push(c); } return out; };
  P.flatten = function (contour) {
    const pts = []; let x = 0, y = 0;
    for (const c of contour) {
      if (c[0] === 'M' || c[0] === 'L') { x = c[1]; y = c[2]; pts.push([x, y]); }
      else if (c[0] === 'Q') { for (let t = 0.25; t <= 1.001; t += 0.25) { const u = 1 - t; pts.push([u * u * x + 2 * u * t * c[1] + t * t * c[3], u * u * y + 2 * u * t * c[2] + t * t * c[4]]); } x = c[3]; y = c[4]; }
      else if (c[0] === 'C') { for (let t = 0.2; t <= 1.001; t += 0.2) { const u = 1 - t; pts.push([u * u * u * x + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5], u * u * u * y + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6]]); } x = c[5]; y = c[6]; }
    }
    return pts;
  };
  P.area = (pts) => { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]); return a / 2; };
  P.inside = function (pts, x, y) {
    let ins = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins;
    }
    return ins;
  };
  /* Quadratic -> cubic for PDF/EPS */
  P.toCubic = function (cmds) {
    const out = []; let x = 0, y = 0, sx = 0, sy = 0;
    for (const c of cmds) {
      if (c[0] === 'M') { x = sx = c[1]; y = sy = c[2]; out.push(c); }
      else if (c[0] === 'L') { x = c[1]; y = c[2]; out.push(c); }
      else if (c[0] === 'Q') { out.push(['C', x + 2 / 3 * (c[1] - x), y + 2 / 3 * (c[2] - y), c[3] + 2 / 3 * (c[1] - c[3]), c[4] + 2 / 3 * (c[2] - c[4]), c[3], c[4]]); x = c[3]; y = c[4]; }
      else if (c[0] === 'C') { out.push(c); x = c[5]; y = c[6]; }
      else { out.push(c); x = sx; y = sy; }
    }
    return out;
  };

  /* best x to stretch a glyph for kashida: a vertical cut that crosses one thin stroke only,
     on the glyph's left (joining) side; cached per glyph */
  LQ.kashidaSplit = function (gl, pref) {
    const k = 'ks' + pref; if (gl[k] != null) return gl[k];
    const bb = gl.bbox, w = bb[2] - bb[0];
    let best = bb[0] + pref * w;
    if (!gl.empty && w > 0) {
      const polys = P.contours(gl.parts[0].cmds).map(P.flatten);
      let bestScore = Infinity;
      for (let t = 0.03; t <= 0.6; t += 0.01) {
        const x = bb[0] + t * w; const ys = [];
        for (const poly of polys) for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const a = poly[j], b = poly[i];
          if ((a[0] <= x) !== (b[0] <= x)) ys.push(a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]));
        }
        if (ys.length !== 2) continue;
        const th = Math.abs(ys[0] - ys[1]);
        const score = th + Math.abs(t - pref) * w * 0.25;
        if (score < bestScore) { bestScore = score; best = x; }
      }
    }
    gl[k] = best; return best;
  };

  /* split long segments so non-linear warps (arc, wave) bend them smoothly */
  P.subdiv = function (cmds, maxLen) {
    const out = []; let x = 0, y = 0, sx = 0, sy = 0;
    const lerp = (a, b, t) => a + (b - a) * t;
    for (const c of cmds) {
      if (c[0] === 'M') { x = sx = c[1]; y = sy = c[2]; out.push(c); continue; }
      if (c[0] === 'Z') { const L = Math.hypot(sx - x, sy - y), n = Math.ceil(L / maxLen); for (let i = 1; i < n; i++) out.push(['L', lerp(x, sx, i / n), lerp(y, sy, i / n)]); out.push(c); x = sx; y = sy; continue; }
      const ex = c[c.length - 2], ey = c[c.length - 1];
      let L = Math.hypot(ex - x, ey - y);
      if (c[0] === 'Q') L = Math.max(L, Math.hypot(c[1] - x, c[2] - y) + Math.hypot(ex - c[1], ey - c[2]));
      if (c[0] === 'C') L = Math.max(L, Math.hypot(c[1] - x, c[2] - y) + Math.hypot(c[3] - c[1], c[4] - c[2]) + Math.hypot(ex - c[3], ey - c[4]));
      const n = Math.min(64, Math.ceil(L / maxLen));
      if (n <= 1) { out.push(c); x = ex; y = ey; continue; }
      if (c[0] === 'L') { for (let i = 1; i <= n; i++) out.push(['L', lerp(x, ex, i / n), lerp(y, ey, i / n)]); }
      else if (c[0] === 'Q') {
        const pt = (t) => { const u = 1 - t; return [u * u * x + 2 * u * t * c[1] + t * t * ex, u * u * y + 2 * u * t * c[2] + t * t * ey]; };
        const d = (t) => [2 * (1 - t) * (c[1] - x) + 2 * t * (ex - c[1]), 2 * (1 - t) * (c[2] - y) + 2 * t * (ey - c[2])];
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p0 = pt(t0), p1 = pt(t1), d0 = d(t0), h = (t1 - t0) / 2; out.push(['Q', p0[0] + d0[0] * h, p0[1] + d0[1] * h, p1[0], p1[1]]); }
      } else if (c[0] === 'C') {
        const pt = (t) => { const u = 1 - t; return [u * u * u * x + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * ex, u * u * u * y + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * ey]; };
        const d = (t) => { const u = 1 - t; return [3 * u * u * (c[1] - x) + 6 * u * t * (c[3] - c[1]) + 3 * t * t * (ex - c[3]), 3 * u * u * (c[2] - y) + 6 * u * t * (c[4] - c[2]) + 3 * t * t * (ey - c[4])]; };
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p0 = pt(t0), p1 = pt(t1), d0 = d(t0), d1 = d(t1), h = (t1 - t0) / 3; out.push(['C', p0[0] + d0[0] * h, p0[1] + d0[1] * h, p1[0] - d1[0] * h, p1[1] - d1[1] * h, p1[0], p1[1]]); }
      }
      x = ex; y = ey;
    }
    return out;
  };

  /* ---------- HarfBuzz + fonts ---------- */
  let hbReady = null;
  LQ.init = function () {
    if (hbReady) return hbReady;
    hbReady = (async () => {
      const s = atob(window.HB_WASM); const bin = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) bin[i] = s.charCodeAt(i);
      await HB.setup({ wasmBinary: bin });
    })();
    return hbReady;
  };

  const fonts = LQ.fonts = {};        // id -> record
  const fontLoads = {};
  LQ.catalog = function () { return (window.LQ_FONTS || []).concat(LQ.customFonts || []); };
  LQ.customFonts = [];
  LQ.fontMeta = (id) => LQ.catalog().find(f => f.id === id);

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); });
  }
  function b64ToBuf(b64) { const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  LQ.b64ToBuf = b64ToBuf;
  LQ.bufToB64 = function (u8) { let s = ''; const CH = 0x8000; for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); };

  LQ.loadFont = function (id) {
    if (fonts[id]) return Promise.resolve(fonts[id]);
    if (fontLoads[id]) return fontLoads[id];
    fontLoads[id] = (async () => {
      await LQ.init();
      if (!window.LQ_FONTDATA[id]) {
        const meta = LQ.fontMeta(id);
        if (!meta || meta.custom) throw new Error('font missing: ' + id);
        await loadScript('js/fonts/' + id + '.js');
      }
      return makeFont(id, b64ToBuf(window.LQ_FONTDATA[id]));
    })();
    fontLoads[id].catch(() => { delete fontLoads[id]; });
    return fontLoads[id];
  };
  LQ.fontReady = (id) => !!fonts[id];
  /* letters of this text that the font cannot draw (they would come out as empty boxes) */
  LQ.missingChars = (id, text) => { const r = fonts[id]; if (!r || !r.unis || !r.unis.size) return []; const out = []; for (const ch of String(text || '')) { const u = ch.codePointAt(0); if (u <= 32 || u === 0x640 || (u >= 0x200B && u <= 0x200F) || (u >= 0x2028 && u <= 0x202E) || (u >= 0x2066 && u <= 0x2069) || u === 0xFEFF || r.unis.has(u) || out.indexOf(ch) >= 0) continue; out.push(ch); } return out; };

  function makeFont(id, bytes) {
    const blob = new HB.Blob(bytes);
    const face = new HB.Face(blob, 0);
    const base = new HB.Font(face);
    const ext = base.hExtents();
    const upm = face.upem;
    let axes = {};
    try { axes = face.getAxisInfos() || {}; } catch (e) { axes = {}; }
    let gsub = [];
    try { gsub = Array.from(new Set(face.getTableFeatureTags('GSUB'))); } catch (e) { gsub = []; }
    let unis = null;
    try { unis = new Set(face.collectUnicodes()); } catch (e) { unis = null; }
    const rec = {
      id, face, base, upm, asc: ext.ascender || upm * 0.8, desc: ext.descender || -upm * 0.3, gap: ext.lineGap || 0,
      axes, wght: axes.wght || null, gsub, unis, inst: {}, gcache: {},
    };
    fonts[id] = rec;
    return rec;
  }
  LQ.registerCustomFont = function (id, name, bytes) {
    if (!LQ.customFonts.find(f => f.id === id)) LQ.customFonts.push({ id, name, ku: name, script: 'custom', custom: true, kurdish: true });
    if (fonts[id]) return fonts[id];
    window.LQ_FONTDATA[id] = LQ.bufToB64(bytes);
    return makeFont(id, bytes);
  };
  LQ.hasChars = function (id, text) {
    const r = fonts[id]; if (!r || !r.unis) return [];
    const miss = new Set();
    for (const ch of text) { const c = ch.codePointAt(0); if (c > 0x20 && c !== 0x640 && c !== 0x200c && c !== 0x200d && !r.unis.has(c)) miss.add(ch); }
    return Array.from(miss);
  };

  function instance(rec, wght) {
    if (!rec.wght || !wght || Math.abs(wght - rec.wght.default) < 0.5) return rec.base;
    const k = Math.round(wght);
    if (!rec.inst[k]) { const f = new HB.Font(rec.face); f.setVariations([new HB.Variation('wght', k)]); rec.inst[k] = f; }
    return rec.inst[k];
  }
  LQ.instance = instance;

  /* glyph outline + parts (contours grouped into connected pieces: body, dots, marks) */
  LQ.glyph = function (rec, wght, gid) {
    const key = (rec.wght ? Math.round(wght || rec.wght.default) : 0) + ':' + gid;
    let g = rec.gcache[key];
    if (g) return g;
    const font = instance(rec, wght);
    const cmds = P.parse(font.glyphToPath(gid));
    const cons = P.contours(cmds);
    const polys = cons.map(P.flatten);
    const bbs = cons.map(c => P.bbox(c));
    const n = cons.length, par = Array.from({ length: n }, (_, i) => i);
    const find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = bbs[i], b = bbs[j];
      if (a[0] > b[2] || b[0] > a[2] || a[1] > b[3] || b[1] > a[3]) continue;
      let hit = false;
      for (const p of polys[i]) if (P.inside(polys[j], p[0], p[1])) { hit = true; break; }
      if (!hit) for (const p of polys[j]) if (P.inside(polys[i], p[0], p[1])) { hit = true; break; }
      if (hit) par[find(i)] = find(j);
    }
    const groups = {};
    for (let i = 0; i < n; i++) { const r = find(i); (groups[r] = groups[r] || []).push(i); }
    let parts = Object.values(groups).map(idx => {
      const pc = [].concat(...idx.map(i => cons[i]));
      const bb = P.bbox(pc);
      return { cmds: pc, bbox: bb, size: (bb[2] - bb[0]) * (bb[3] - bb[1]) };
    });
    parts.sort((a, b) => b.size - a.size);
    if (parts.length > 1) { const body = parts[0]; const rest = parts.slice(1).sort((a, b) => (b.bbox[0] + b.bbox[2]) - (a.bbox[0] + a.bbox[2])); parts = [body].concat(rest); }
    const bbox = cmds.length ? P.bbox(cmds) : [0, 0, 0, 0];
    g = { gid, cmds, parts, bbox, adv: font.glyphHAdvance(gid), mark: rec.face.getGlyphClass ? rec.face.getGlyphClass(gid) === 3 : false, empty: cmds.length === 0 };
    rec.gcache[key] = g;
    return g;
  };

  /* ---------- shaping ---------- */
  const shapeCache = new Map();
  function featList(features) {
    const out = [];
    for (const k in (features || {})) { const v = features[k]; if (v === undefined || v === null || v === '') continue; out.push(new HB.Feature(k, +v)); }
    return out;
  }
  LQ.shape = function (rec, wght, text, features, dir) {
    const key = rec.id + '|' + (wght || '') + '|' + (dir || '') + '|' + JSON.stringify(features || {}) + '|' + text;
    let r = shapeCache.get(key);
    if (r) return r;
    const font = instance(rec, wght);
    const buf = new HB.Buffer();
    buf.addText(text);
    buf.guessSegmentProperties();
    if (dir === 'ltr') buf.setDirection(4);
    try { buf.setFlags(16); } catch (e) { /* older hb */ }
    HB.shape(font, buf, featList(features));
    r = buf.getGlyphInfosAndPositions().map(g => ({ gid: g.codepoint, cl: g.cluster, ax: g.xAdvance, dx: g.xOffset, dy: g.yOffset }));
    if (shapeCache.size > 400) shapeCache.clear();
    shapeCache.set(key, r);
    return r;
  };

  /* ---------- simple bidi for one right-to-left line: numbers and Latin words keep left-to-right order ---------- */
  const isLat = (c) => /[A-Za-z\u00C0-\u024F]/.test(c);
  const isNum = (c) => /[0-9\u0660-\u0669\u06F0-\u06F9\u06DD\u0600-\u0605]/.test(c);
  const isNumSep = (c) => /[.,:\/\u066B\u066C\-]/.test(c);
  const isStrongR = (c) => { const u = c.codePointAt(0); return (u >= 0x0590 && u <= 0x08FF && !isNum(c)) || (u >= 0xFB1D && u <= 0xFDFF && u !== 0xFD3E && u !== 0xFD3F) || (u >= 0xFE70 && u <= 0xFEFF); };
  LQ.bidiSegments = function (line) {
    const segs = []; let i = 0, rs = 0; const n = line.length;
    const push = (a, b, ltr) => { if (b > a) segs.push({ s: a, e: b, ltr }); };
    while (i < n) {
      const c = line[i];
      if (isLat(c) || isNum(c)) {
        const latin = isLat(c); let j = i + 1, last = i + 1;
        while (j < n) {
          const d = line[j];
          if (isStrongR(d)) break;
          if (latin) { if (isLat(d) || isNum(d)) last = j + 1; }
          else { if (isLat(d)) break; if (isNum(d)) last = j + 1; else if (!(isNumSep(d) && j + 1 < n && isNum(line[j + 1]))) break; }
          j++;
        }
        push(rs, i, false); push(i, last, true); i = last; rs = last;
      } else i++;
    }
    push(rs, n, false);
    return segs;
  };
  /* base direction of a line: 'rtl', 'ltr', or by its first strong character ('auto') */
  LQ.baseDir = function (line, dir) {
    if (dir === 'rtl' || dir === 'ltr') return dir;
    for (const c of line) { if (isStrongR(c)) return 'rtl'; if (isLat(c)) return 'ltr'; }
    return 'rtl';
  };
  LQ.shapeLine = function (rec, wght, line, features, dir) {
    const segs = LQ.bidiSegments(line);
    const ltrBase = LQ.baseDir(line, dir) === 'ltr';
    if (!ltrBase && segs.length <= 1 && !(segs[0] && segs[0].ltr)) return LQ.shape(rec, wght, line, features);
    const out = [];
    const order = segs.map((_, i) => i); if (!ltrBase) order.reverse();
    for (const k of order) {
      const sg = segs[k]; const r = LQ.shape(rec, wght, line.slice(sg.s, sg.e), features, sg.ltr ? 'ltr' : null);
      for (const g of r) out.push({ gid: g.gid, cl: g.cl + sg.s, ax: g.ax, dx: g.dx, dy: g.dy, ltr: sg.ltr });
    }
    return out;
  };

  /* ---------- Arabic joining classes (for kashida placement and word pieces) ---------- */
  const RJ = new Set(Array.from('آأؤإاةدذرزوٱٲٳٵٶٷڈډڊڋڌڍڎڏڐڑڒړڔڕږڗژڙۄۅۆۇۈۉۊۋۍۏەۓےۀۃ'));
  const isAr = (c) => { if (!c) return false; const u = c.codePointAt(0); return (u >= 0x0620 && u <= 0x064A) || (u >= 0x066E && u <= 0x06D3) || u === 0x06D5 || (u >= 0x06FA && u <= 0x06FC) || u === 0x06FF || (u >= 0x0750 && u <= 0x077F) || u === 0x0640; };
  const isMarkCh = (c) => { if (!c) return false; const u = c.codePointAt(0); return (u >= 0x064B && u <= 0x065F) || u === 0x0670 || (u >= 0x06D6 && u <= 0x06ED) || u === 0x200C || u === 0x200D; };
  LQ.joinsLeft = (c) => isAr(c) && !RJ.has(c) && c !== 'ء';
  LQ.isArabicLetter = (c) => isAr(c) && c !== 'ء';
  const SEEN = new Set(Array.from('سشصضښڜۺ'));
  const FIN_HIGH = new Set(Array.from('ةهەھدذۀ'));
  const FIN_ALK = new Set(Array.from('الكکگطظڵڷ'));
  const BEH = new Set(Array.from('بتثنيپیٮيئ'));
  const REH_YEH = new Set(Array.from('رزژڕيىیێ'));
  const FIN_WAW = new Set(Array.from('وۆۇعغقفڤ'));
  /* kashida candidates of one line: [{ci (char index of the letter that stretches), pr (priority), word}] — after Microsoft's scheme */
  LQ.kashidaPoints = function (line) {
    const chars = Array.from(line); // code points
    // map code-point index -> utf16 index
    const u16 = []; let acc = 0; for (const ch of chars) { u16.push(acc); acc += ch.length; }
    const out = []; let word = 0;
    const letters = []; // indices of letters (skip marks)
    for (let i = 0; i < chars.length; i++) { if (chars[i] === ' ' || chars[i] === '\u00a0') word++; if (!isMarkCh(chars[i])) letters.push({ i, word }); }
    for (let k = 0; k + 1 < letters.length; k++) {
      const a = letters[k], b = letters[k + 1];
      if (a.word !== b.word) continue;
      const ca = chars[a.i], cb = chars[b.i];
      if (!LQ.joinsLeft(ca) || !LQ.isArabicLetter(cb)) continue;
      if (ca === 'ل' && 'اأإآٱ'.indexOf(cb) >= 0) continue; // lam-alef ligature
      const c = letters[k + 2];
      const bFinal = !LQ.joinsLeft(cb) || !c || c.word !== b.word || !LQ.isArabicLetter(chars[c.i]);
      let pr = 0.5;
      if (ca === 'ـ') pr = 7;
      else if (SEEN.has(ca)) pr = 6;
      else if (bFinal && FIN_HIGH.has(cb)) pr = 5;
      else if (bFinal && FIN_ALK.has(cb)) pr = 4;
      else if (BEH.has(ca) && REH_YEH.has(cb)) pr = 3;
      else if (bFinal && FIN_WAW.has(cb)) pr = 2;
      else if (bFinal) pr = 1;
      out.push({ cl: u16[a.i], pr, word: a.word });
    }
    // best point per word; ties go toward the end of the word
    const best = {};
    for (const p of out) { const b = best[p.word]; if (!b || p.pr >= b.pr) best[p.word] = p; }
    return Object.values(best);
  };
  /* connected pieces (letters that join) of a line: returns array of cluster-index arrays */
  LQ.joinRuns = function (line) {
    const chars = Array.from(line); const runs = []; let cur = []; let pos = 0; let prevJoin = false;
    for (const ch of chars) {
      const cl = pos; pos += ch.length;
      if (isMarkCh(ch)) { if (cur.length) cur.push(cl); continue; }
      if (!LQ.isArabicLetter(ch)) { if (cur.length) runs.push(cur); cur = []; prevJoin = false; runs.push([cl]); continue; }
      if (!prevJoin && cur.length) { runs.push(cur); cur = []; }
      cur.push(cl); prevJoin = LQ.joinsLeft(ch);
    }
    if (cur.length) runs.push(cur);
    return runs;
  };

  /* ---------- text layout + geometry ---------- */
  /* Text object fields: text, font, size, wght, features, ls (letter spacing, em/1000), lh (line height factor),
     align: 'right'|'center'|'left', path: {type:'none'|'arcTop'|'arcBottom'|'wave', r, start, amp, len},
     ov: {glyphIndex: {dx,dy,rot,s,st,sp,gid,hide,color,parts:{k:{dx,dy,s,rot,hide}}}} */
  LQ.layoutText = function (o) {
    const rec = fonts[o.font];
    if (!rec) return null;
    const k = o.size / rec.upm;
    const lines = String(o.text || '').split('\n');
    const lh = rec.upm * (o.lh || 1.6);
    const ls = (o.ls || 0) * rec.upm / 1000;
    const ws = (o.ws || 0) * rec.upm / 1000;
    const ov = o.ov || {};
    const glyphs = []; const lineInfo = [];
    let gi = 0, maxPen = 0;
    const akash = (o.akash || 0) * rec.upm / 1000;
    lines.forEach((line, li) => {
      const sh = line.length ? LQ.shapeLine(rec, o.wght, line, o.features, o.dir) : [];
      let pen = 0; const lg = [];
      for (let j = 0; j < sh.length; j++) {
        const s = sh[j]; const ovr = ov[gi] || null;
        const gid = (ovr && ovr.gid != null) ? ovr.gid : s.gid;
        const gl0 = (ovr && ovr.gid != null && ovr.gid !== s.gid) ? LQ.glyph(rec, o.wght, gid) : null;
        const adv = gl0 ? gl0.adv : s.ax;
        const ch = line.charCodeAt(s.cl);
        const g = { i: gi, line: li, gid, gid0: s.gid, cl: s.cl, ch: line.slice(s.cl, s.cl + (ch >= 0xd800 && ch < 0xdc00 ? 2 : 1)), x: pen + s.dx, y: s.dy, adv, st: (ovr && ovr.st) || 0, ast: 0, sp: ovr && ovr.sp != null ? ovr.sp : null };
        lg.push(g);
        pen += adv;
        const next = sh[j + 1];
        if (!next || next.cl !== s.cl) { pen += ls; if (ch === 32) pen += ws; }
        gi++;
      }
      let manual = 0; for (const g of lg) manual += g.st;
      lineInfo.push({ pen, glyphs: lg, text: line, manual });
      maxPen = Math.max(maxPen, pen + manual);
    });
    // automatic kashida: a fixed amount per word, and/or stretch shorter lines to the longest one
    if (akash > 0 || o.just) {
      let target = 0;
      if (o.just) for (const L of lineInfo) target = Math.max(target, L.pen + L.manual + (akash > 0 ? akash * LQ.kashidaPoints(L.text).length : 0));
      for (const L of lineInfo) {
        if (!L.text.trim()) continue;
        const pts = LQ.kashidaPoints(L.text);
        if (!pts.length) continue;
        let per = akash;
        if (o.just) { const extra = target - (L.pen + L.manual); per = Math.max(0, extra / pts.length); }
        if (per <= 0) continue;
        for (const p of pts) {
          // the base glyph of that letter (not a mark), last glyph of the cluster in visual order
          const cands = L.glyphs.filter(g => g.cl === p.cl && !LQ.glyph(rec, o.wght, g.gid).mark);
          const g = cands[0]; if (!g || g.st) continue;
          g.ast = per; if (g.sp == null) g.sp = 0.12;
        }
      }
    }
    let maxW = 0;
    for (const L of lineInfo) {
      const lg = L.glyphs;
      for (const g of lg) g.st = g.st + g.ast;
      // kashida stretch: glyphs left of a stretched glyph shift left
      let acc = 0;
      for (let j = lg.length - 1; j >= 0; j--) { const g = lg[j]; g.shift = -acc; if (g.st) acc += g.st; }
      // glyphs in same cluster as a stretched base keep its shift
      for (let j = lg.length - 1; j >= 0; j--) { const g = lg[j]; if (j + 1 < lg.length && lg[j + 1].cl === g.cl && lg[j + 1].st && !g.st) g.shift = lg[j + 1].shift; }
      for (const g of lg) g.shift += acc;
      L.stretch = acc; L.w = L.pen + acc;
      maxW = Math.max(maxW, L.w);
      glyphs.push(...lg);
    }
    const n = lines.length;
    const H = rec.asc - rec.desc + (n - 1) * lh;
    lineInfo.forEach((L, li) => {
      const off = o.align === 'left' ? 0 : o.align === 'center' ? (maxW - L.w) / 2 : (maxW - L.w);
      L.off = off;
      L.base = rec.asc + li * lh;
      for (const g of L.glyphs) { g.px = (g.x + g.shift + off - maxW / 2) * k; g.py = (L.base - H / 2) * k - g.y * k; }
    });
    return { rec, k, glyphs, lines: lineInfo, W: maxW, H, frame: [-maxW / 2 * k, -H / 2 * k, maxW / 2 * k, H / 2 * k] };
  };

  LQ.objMatrix = function (o) {
    return M.mul(M.mul(M.tr(o.x || 0, o.y || 0), M.rot(o.rot || 0)), M.sc((o.sx || 1) * (o.fx ? -1 : 1), (o.sy || 1) * (o.fy ? -1 : 1)));
  };

  /* returns {pieces:[{cmds,gi,part,color,hidden}], frame:[x0,y0,x1,y1] local, m: object matrix, glyphs: [{theta, cx, cy}]} */
  LQ.textGeometry = function (o) {
    const L = LQ.layoutText(o);
    if (!L) return null;
    const { rec, k } = L; const ov = o.ov || {};
    const path = o.path || { type: 'none' };
    const pieces = []; const ginfo = [];
    // group centers per cluster (for path mapping)
    const centers = {};
    for (const g of L.glyphs) {
      const key = g.line + ':' + g.cl; const gl = LQ.glyph(rec, o.wght, g.gid);
      if (!centers[key] || (!gl.mark && !centers[key].base)) centers[key] = { cx: g.px + g.adv * k / 2 - (g.st || 0) * k / 2, base: !gl.mark };
    }
    const R = Math.max(1, (path.r || 300));
    const st = (path.start || 0) * Math.PI / 180;
    /* continuous warp (keeps cursive joins intact): text's vertical centre runs along the path */
    const ptype = path.type && path.type !== 'none' ? path.type : null;
    let warp = null;
    if (ptype === 'arcTop') warp = (X, Y) => { const th = X / R + st, r = R - Y; return [r * Math.sin(th), -r * Math.cos(th)]; };
    else if (ptype === 'arcBottom') warp = (X, Y) => { const th = -X / R + st, r = R + Y; return [-r * Math.sin(th), r * Math.cos(th)]; };
    else if (ptype === 'wave') { const A = path.amp || 40, lam = Math.max(10, path.len || 400), w = 2 * Math.PI / lam; warp = (X, Y) => [X, Y + A * Math.sin(w * X + st)]; }
    const maxSeg = Math.max(2, (ptype === 'wave' ? Math.max(10, path.len || 400) : R) * 0.04);
    function mapper(g) {
      if (!warp) return null;
      const c = centers[g.line + ':' + g.cl].cx;
      if (ptype === 'arcTop') return { th: (c / R + st) * 180 / Math.PI };
      if (ptype === 'arcBottom') return { th: (-c / R + st) * 180 / Math.PI };
      const A = path.amp || 40, lam = Math.max(10, path.len || 400), w = 2 * Math.PI / lam;
      return { th: Math.atan(A * w * Math.cos(w * c + st)) * 180 / Math.PI };
    }
    for (const g of L.glyphs) {
      const gl = LQ.glyph(rec, o.wght, g.gid);
      const ovr = ov[g.i] || {};
      const mp = mapper(g);
      ginfo[g.i] = { th: mp ? mp.th : 0, ch: g.ch, gid: g.gid, gid0: g.gid0, cl: g.cl, line: g.line, mark: gl.mark, parts: gl.parts.length, empty: gl.empty };
      if (gl.empty || ovr.hide) continue;
      // glyph-local transform in font units (y up)
      const bb = gl.bbox;
      const stv = g.st || 0, split = stv ? (ovr.sp == null ? LQ.kashidaSplit(gl, g.ast ? (g.sp == null ? 0.12 : g.sp) : 0.2) : bb[0] + ovr.sp * (bb[2] - bb[0])) : 0;
      const gcx = (bb[0] + bb[2]) / 2 - stv / 2, gcy = (bb[1] + bb[3]) / 2;
      const gs = ovr.s || 1, gw = ovr.w || 1, gh = ovr.h || 1, gr = -(ovr.rot || 0) * Math.PI / 180, gcs = Math.cos(gr), gsn = Math.sin(gr);
      const dot = o.dot || null; const upm = rec.upm;
      const kz = upm * 0.07, kb = stv > 0 ? Math.min(stv, upm * 3) * 0.13 * (ovr.kb != null ? ovr.kb : (o.kbow != null ? o.kbow : 1)) : 0;
      const gdx = ovr.dx || 0, gdy = -(ovr.dy || 0);
      gl.parts.forEach((part, pi) => {
        const pov = (ovr.parts && ovr.parts[pi]) || {};
        if (pov.hide || (ovr.nodots && pi > 0)) return;
        if (gl.mark && o.hideMarks) return;
        const pb = part.bbox; const pcx = (pb[0] + pb[2]) / 2, pcy = (pb[1] + pb[3]) / 2;
        let ps = pov.s || 1; const pr = -(pov.rot || 0) * Math.PI / 180, pcs = Math.cos(pr), psn = Math.sin(pr);
        const pdx = pov.dx || 0, pdy = -(pov.dy || 0);
        // dots: global shape / size / colour (calligrapher's rhombic nuqta etc.)
        const pw = pb[2] - pb[0], ph = pb[3] - pb[1];
        const isDot = !gl.mark && pi > 0 && Math.max(pw, ph) < 0.2 * upm && Math.min(pw, ph) > 0.02 * upm;
        let src = (stv && pi === 0) ? P.subdiv(part.cmds, upm * 0.015) : part.cmds;
        if (isDot && dot) {
          if (dot.shape && dot.shape !== 'font' && pw / ph > 0.55 && pw / ph < 1.8) src = LQ.dotShape(dot.shape, pcx, pcy, Math.max(pw, ph));
          if (dot.s && dot.s !== 1) ps *= dot.s;
        }
        const cm = P.map(src, (x, y) => {
          if (stv) {
            /* curved kashida: the cut is eased over a zone and the drawn-out stroke bows down like a pen stroke */
            if (x < split - kz) x -= stv;
            else if (x < split + kz) {
              const tt = (split + kz - x) / (2 * kz), ss = tt * tt * (3 - 2 * tt);
              x -= stv * ss; if (pi === 0) y -= kb * Math.sin(Math.PI * ss);
            }
          }
          if (pi > 0 || pov.dx || pov.dy || pov.s || pov.rot || ps !== 1) {
            let ux = (x - pcx) * ps, uy = (y - pcy) * ps;
            x = pcx + ux * pcs - uy * psn + pdx; y = pcy + ux * psn + uy * pcs + pdy;
          }
          let ux = (x - gcx) * gs * gw, uy = (y - gcy) * gs * gh;
          x = gcx + ux * gcs - uy * gsn + gdx; y = gcy + ux * gsn + uy * gcs + gdy;
          // to local px (y down)
          return [g.px + x * k, g.py - y * k];
        });
        const autoC = isDot && dot && dot.c ? dot.c : (gl.mark && o.mcol ? o.mcol : null);
        pieces.push({ cmds: warp ? P.map(P.subdiv(cm, maxSeg), warp) : cm, gi: g.i, part: pi, color: (pov.color || (pov.fill ? null : ovr.color || (ovr.fill ? null : autoC)) || null), fill: pov.color ? null : (pov.fill || (ovr.color ? null : ovr.fill) || null) });
      });
    }
    let frame = L.frame.slice();
    if (path.type && path.type !== 'none') {
      const bb = [Infinity, Infinity, -Infinity, -Infinity];
      for (const p of pieces) P.bbox(p.cmds, bb);
      frame = isFinite(bb[0]) ? bb : [-10, -10, 10, 10];
    } else {
      // include stretched extents
      const extra = Math.max(0, ...L.lines.map(l => l.stretch)) * k;
      if (extra) frame[0] -= 0;
    }
    return { pieces, frame, layout: L, ginfo };
  };

  /* replacement dot outlines in font units (y up), centred on (cx,cy), size d */
  LQ.dotShape = function (shape, cx, cy, d) {
    if (shape === 'circle') { const r = d * 0.46, c = r * 0.5523; return [['M', cx + r, cy], ['C', cx + r, cy + c, cx + c, cy + r, cx, cy + r], ['C', cx - c, cy + r, cx - r, cy + c, cx - r, cy], ['C', cx - r, cy - c, cx - c, cy - r, cx, cy - r], ['C', cx + c, cy - r, cx + r, cy - c, cx + r, cy], ['Z']]; }
    if (shape === 'square') { const h = d * 0.38; return [['M', cx - h, cy - h], ['L', cx + h, cy - h], ['L', cx + h, cy + h], ['L', cx - h, cy + h], ['Z']]; }
    // rhombus: the reed-pen nuqta, a square stood on its corner and leaned slightly
    const h = d * 0.5, a = -12 * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const pts = [[0, h], [h * 0.92, 0], [0, -h], [-h * 0.92, 0]].map(p => [cx + p[0] * ca - p[1] * sa, cy + p[0] * sa + p[1] * ca]);
    return [['M', pts[0][0], pts[0][1]], ['L', pts[1][0], pts[1][1]], ['L', pts[2][0], pts[2][1]], ['L', pts[3][0], pts[3][1]], ['Z']];
  };

  /* stretch value units = font units; helper to report glyph pixel box in local coords */
  LQ.piecesBBox = function (pieces, filter) {
    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of pieces) if (!filter || filter(p)) P.bbox(p.cmds, bb);
    return isFinite(bb[0]) ? bb : null;
  };

  /* alternates for glyph gi of text object */
  LQ.alternates = function (o, gi) {
    const L = LQ.layoutText(o); if (!L) return [];
    const g = L.glyphs.find(x => x.i === gi); if (!g) return [];
    const rec = L.rec; const line = L.lines[g.line].text;
    const cur = g.gid0;
    const seen = new Map();
    const add = (gid, label) => {
      if (gid == null || seen.has(gid)) return;
      const gl = LQ.glyph(rec, o.wght, gid); if (gl.empty || gl.mark) return;
      seen.set(gid, label);
    };
    add(cur, 'default');
    const base = Object.assign({}, o.features || {});
    const pick = (sh, cl) => { let best = null; for (const s of sh) if (s.cl === cl) { const gl = LQ.glyph(rec, o.wght, s.gid); if (!gl.mark && !gl.empty) { if (!best || gl.adv > best.adv) best = { gid: s.gid, adv: gl.adv }; } } return best && best.gid; };
    const tags = rec.gsub.filter(t => /^(salt|ss\d\d|cv\d\d|swsh|jalt|aalt|dlig|calt|hist|titl|rclt|clig)$/.test(t));
    const variants = [];
    for (const t of tags) {
      const max = /^(salt|aalt|cv\d\d|swsh|jalt)$/.test(t) ? 8 : 1;
      for (let v = 1; v <= max; v++) variants.push([t, v]);
    }
    variants.push(['calt', 0], ['liga', 0], ['rlig', 0]);
    const tryText = (txt, cl, label) => {
      let prev = null;
      add(pick(LQ.shapeLine(rec, o.wght, txt, base), cl), label);
      for (const [t, v] of variants) {
        const f = Object.assign({}, base); f[t] = v;
        const r = pick(LQ.shapeLine(rec, o.wght, txt, f), cl);
        if (v > 1 && r === prev) break; prev = r;
        add(r, t + (v > 1 ? '=' + v : ''));
      }
    };
    tryText(line, g.cl, 'ctx');
    const ch = g.ch; const ZWJ = '\u200d';
    if (ch && ch.trim()) {
      tryText(ch, 0, 'isol');
      tryText(ZWJ + ch, 1, 'fina');
      tryText(ch + ZWJ, 0, 'init');
      tryText(ZWJ + ch + ZWJ, 1, 'medi');
    }
    return Array.from(seen.entries()).map(([gid, label]) => ({ gid, label, cmds: LQ.glyph(rec, o.wght, gid).cmds, adv: LQ.glyph(rec, o.wght, gid).adv }));
  };

  /* ---------- reed pen (qalam): broad-nib stroke = the line swept by a slanted flat nib ---------- */
  function rdp(pts, tol) {
    if (pts.length < 3) return pts.slice();
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const st = [[0, pts.length - 1]];
    while (st.length) {
      const [a, b] = st.pop(); const A = pts[a], B = pts[b];
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-9;
      let md = -1, mi = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - A[0]) * dy - (pts[i][1] - A[1]) * dx) / L; if (d > md) { md = d; mi = i; } }
      if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }
  function chaikin(pts, n) {
    for (let k = 0; k < n && pts.length > 2; k++) {
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; out.push(a.map((v, j) => v * 0.75 + b[j] * 0.25), a.map((v, j) => v * 0.25 + b[j] * 0.75)); }
      out.push(pts[pts.length - 1]); pts = out;
    }
    return pts;
  }
  function resample(pts, step) {
    const out = [pts[0]]; let carry = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue;
      let d = step - carry;
      while (d <= L) { out.push(a.map((v, j) => v + (b[j] - v) * d / L)); d += step; }
      carry = L - (d - step);
    }
    const last = pts[pts.length - 1], pl = out[out.length - 1];
    if (Math.hypot(last[0] - pl[0], last[1] - pl[1]) > step * 0.2) out.push(last);
    return out;
  }
  const polyCmds = (pts) => { const c = [['M', pts[0][0], pts[0][1]]]; for (let i = 1; i < pts.length; i++) c.push(['L', pts[i][0], pts[i][1]]); c.push(['Z']); return c; };
  /* pen = { pts:[[x,y]...] local, w: nib width, a: nib angle (deg), ts/te: taper share at start/end, sm: smoothing 0..3 } */
  LQ.penOutline = function (pen) {
    const w = Math.max(0.5, pen.w || 20), a = (pen.a == null ? 70 : pen.a) * Math.PI / 180;
    const nx = Math.cos(a) * w / 2, ny = -Math.sin(a) * w / 2; // y down: positive angle leans up-right like a reed nib
    let pts = (pen.pts || []).filter(p => isFinite(p[0]) && isFinite(p[1]));
    if (!pts.length) return [];
    let span = 0; for (let i = 1; i < pts.length; i++) span += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (pts.length < 2 || span < w * 0.25) {
      // a press without travel = the calligrapher's nuqta: the nib pulled one nib-width across its own edge
      const p = pts[0], vx = -ny * 2, vy = nx * 2; // perpendicular to the nib edge, length w
      const q = [[p[0] - nx, p[1] - ny], [p[0] + nx, p[1] + ny], [p[0] + nx + vx, p[1] + ny + vy], [p[0] - nx + vx, p[1] - ny + vy]];
      return polyCmds(P.area(q) < 0 ? q.reverse() : q);
    }
    const sm = pen.sm == null ? 2 : pen.sm;
    pts = chaikin(rdp(pts, Math.max(0.2, w * 0.02)), Math.round(sm));
    pts = resample(pts, Math.max(0.4, w / 10));
    const n = pts.length; if (n < 2) return [];
    const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const tot = cum[n - 1] || 1, ts = Math.max(0, Math.min(0.5, pen.ts || 0)), te = Math.max(0, Math.min(0.5, pen.te || 0));
    const wf = cum.map((c, i) => { const u = c / tot; let f = pts[i].length > 2 ? 0.25 + 0.75 * Math.max(0, Math.min(1, pts[i][2])) : 1; if (ts && u < ts) f = Math.min(f, 0.12 + 0.88 * Math.sin(Math.PI / 2 * u / ts)); if (te && u > 1 - te) f = Math.min(f, 0.12 + 0.88 * Math.sin(Math.PI / 2 * (1 - u) / te)); return f; });
    // split where the stroke direction crosses the nib edge (the ribbon flips side there)
    const side = [];
    for (let i = 0; i < n - 1; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1]; side.push(dx * ny - dy * nx >= 0 ? 1 : -1); }
    const out = []; let s0 = 0;
    const flush = (i0, i1) => {
      if (i1 <= i0) return;
      const L = [], R = [];
      for (let i = i0; i <= i1; i++) { const f = wf[i]; L.push([pts[i][0] + nx * f, pts[i][1] + ny * f]); R.push([pts[i][0] - nx * f, pts[i][1] - ny * f]); }
      let poly = rdp(L, Math.max(0.15, w * 0.006)).concat(rdp(R.reverse(), Math.max(0.15, w * 0.006)));
      if (Math.abs(P.area(poly)) < 1e-3) return;
      if (P.area(poly) < 0) poly.reverse();
      out.push(...polyCmds(poly));
    };
    for (let i = 1; i < n - 1; i++) if (side[i] !== side[i - 1]) { flush(s0, i); s0 = i; }
    flush(s0, n - 1);
    return out;
  };

  /* ---------- generic object geometry (local coords, before object matrix) ---------- */
  LQ.geometry = function (o) {
    if (o.type === 'text') return LQ.textGeometry(o);
    if (o.type === 'shape') {
      const cm = LQ.Shapes.build(o);
      const w = o.w || 100, h = o.h || 100;
      return { pieces: cm.map((c, i) => ({ cmds: c, gi: -1, part: i })), frame: [-w / 2, -h / 2, w / 2, h / 2] };
    }
    if (o.type === 'path') {
      const cmds = o.pen ? LQ.penOutline(o.pen) : o.sp ? LQ.brushOutline(o.sp) : (o.cmds || []);
      const bb = P.bbox(cmds); const fr = isFinite(bb[0]) ? bb : [-10, -10, 10, 10];
      return { pieces: [{ cmds, gi: -1, part: 0 }], frame: fr };
    }
    if (o.type === 'image') { const w = o.w || 100, h = o.h || 100; return { pieces: [], frame: [-w / 2, -h / 2, w / 2, h / 2] }; }
    return { pieces: [], frame: [0, 0, 0, 0] };
  };

  /* fully transformed (document coords) geometry, cached by object JSON */
  const gcache = new Map();
  LQ.docGeometry = function (o) {
    const key = JSON.stringify(o, (k, v) => (k === 'style' || k === 'name' || k === 'locked' || k === 'visible' || k === 'src') ? undefined : v);
    const c = gcache.get(o.id);
    if (c && c.key === key) return c.val;
    const g = LQ.geometry(o);
    if (!g) return null;
    const m = LQ.objMatrix(o);
    const pieces = g.pieces.map(p => Object.assign({}, p, { cmds: P.mat(p.cmds, m) }));
    const bb = LQ.piecesBBox(pieces);
    const f = g.frame;
    const corners = [[f[0], f[1]], [f[2], f[1]], [f[2], f[3]], [f[0], f[3]]].map(p => M.ap(m, p[0], p[1]));
    const val = { pieces, bbox: bb, frame: f, corners, m, ginfo: g.ginfo || [], layout: g.layout || null };
    gcache.set(o.id, { key, val });
    if (gcache.size > 500) gcache.clear();
    return val;
  };
  LQ.clearGeomCache = () => gcache.clear();
})();
