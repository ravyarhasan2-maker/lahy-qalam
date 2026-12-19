/* Lahy Qalam — vector shapes and ornaments (all original, generated geometry). */
(function () {
  'use strict';
  const LQ = window.LQ;
  const K = 0.5522847498;
  function circle(cx, cy, r, rev) {
    const c = [['M', cx + r, cy], ['C', cx + r, cy + r * K, cx + r * K, cy + r, cx, cy + r], ['C', cx - r * K, cy + r, cx - r, cy + r * K, cx - r, cy], ['C', cx - r, cy - r * K, cx - r * K, cy - r, cx, cy - r], ['C', cx + r * K, cy - r, cx + r, cy - r * K, cx + r, cy], ['Z']];
    return rev ? reverse(c) : c;
  }
  function poly(pts, rev) {
    if (rev) pts = pts.slice().reverse();
    const c = [['M', pts[0][0], pts[0][1]]];
    for (let i = 1; i < pts.length; i++) c.push(['L', pts[i][0], pts[i][1]]);
    c.push(['Z']); return c;
  }
  /* reverse one closed contour made of M/L/Q/C */
  function reverse(c) {
    const segs = []; let x = c[0][1], y = c[0][2];
    for (let i = 1; i < c.length; i++) { const s = c[i]; if (s[0] === 'Z') continue; segs.push({ s, x0: x, y0: y }); x = s[s.length - 2]; y = s[s.length - 1]; }
    const out = [['M', x, y]];
    for (let i = segs.length - 1; i >= 0; i--) {
      const { s, x0, y0 } = segs[i];
      if (s[0] === 'L') out.push(['L', x0, y0]);
      else if (s[0] === 'Q') out.push(['Q', s[1], s[2], x0, y0]);
      else if (s[0] === 'C') out.push(['C', s[3], s[4], s[1], s[2], x0, y0]);
    }
    out.push(['Z']); return out;
  }
  function starPts(n, outer, inner, rot) {
    const pts = []; rot = rot == null ? -Math.PI / 2 : rot;
    for (let i = 0; i < n * 2; i++) { const r = i % 2 ? inner : outer; const a = rot + i * Math.PI / n; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
    return pts;
  }
  function ngon(n, r, rot) { const pts = []; rot = rot == null ? -Math.PI / 2 : rot; for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; pts.push([r * Math.cos(a), r * Math.sin(a)]); } return pts; }
  function roundRect(w, h, r, rev) {
    r = Math.min(r, w / 2, h / 2);
    const x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2;
    if (r <= 0) return poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], rev);
    const c = [['M', x0 + r, y0], ['L', x1 - r, y0], ['C', x1 - r + r * K, y0, x1, y0 + r - r * K, x1, y0 + r], ['L', x1, y1 - r], ['C', x1, y1 - r + r * K, x1 - r + r * K, y1, x1 - r, y1], ['L', x0 + r, y1], ['C', x0 + r - r * K, y1, x0, y1 - r + r * K, x0, y1 - r], ['L', x0, y0 + r], ['C', x0, y0 + r - r * K, x0 + r - r * K, y0, x0 + r, y0], ['Z']];
    return rev ? reverse(c) : c;
  }
  const scale = (cmds, sx, sy) => LQ.P.map(cmds, (x, y) => [x * sx, y * sy]);

  /* each kind: params with defaults; build returns list of pieces (each a cmds list) in unit box [-0.5,0.5] */
  const kinds = {
    circle: { p: {}, b: () => [circle(0, 0, 0.5)] },
    ring: { p: { t: 0.12 }, b: (p) => [circle(0, 0, 0.5).concat(circle(0, 0, 0.5 - p.t, true))] },
    doubleRing: { p: { t: 0.03, gap: 0.05 }, b: (p) => [circle(0, 0, 0.5).concat(circle(0, 0, 0.5 - p.t, true)), circle(0, 0, 0.5 - p.t - p.gap).concat(circle(0, 0, 0.5 - 2 * p.t - p.gap, true))] },
    beadRing: { p: { n: 36, d: 0.035 }, b: (p) => { const out = []; for (let i = 0; i < p.n; i++) { const a = i * 2 * Math.PI / p.n; out.push(circle(0.46 * Math.cos(a), 0.46 * Math.sin(a), p.d)); } return out; } },
    rect: { p: { r: 0 }, b: (p) => [roundRect(1, 1, p.r)] },
    frame: { p: { t: 0.06, r: 0 }, b: (p) => [roundRect(1, 1, p.r).concat(roundRect(1 - 2 * p.t, 1 - 2 * p.t, Math.max(0, p.r - p.t), true))] },
    doubleFrame: { p: { t: 0.025, gap: 0.04 }, b: (p) => { const a = 1, b = 1 - 2 * p.t, c = b - 2 * p.gap, d = c - 2 * p.t; return [roundRect(a, a, 0).concat(roundRect(b, b, 0, true)), roundRect(c, c, 0).concat(roundRect(d, d, 0, true))]; } },
    nuqta: { p: {}, b: () => [poly([[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]])] },
    star: { p: { n: 5, inner: 0.45 }, b: (p) => [poly(starPts(Math.round(p.n), 0.5, 0.5 * p.inner))] },
    khatam: { p: { hollow: 0 }, b: (p) => { const s = starPts(8, 0.5, 0.5 * 0.7654, -Math.PI / 2); const out = poly(s); return [p.hollow ? out.concat(poly(starPts(8, 0.5 - p.hollow, (0.5 - p.hollow) * 0.7654, -Math.PI / 2), true)) : out]; } },
    polygon: { p: { n: 6 }, b: (p) => [poly(ngon(Math.round(p.n), 0.5))] },
    shamsa: {
      p: { n: 16, depth: 0.18 }, b: (p) => {
        const n = Math.round(p.n), R = 0.5, r = 0.5 - p.depth; const c = [];
        for (let i = 0; i < n; i++) {
          const a0 = -Math.PI / 2 + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n, am = (a0 + a1) / 2;
          const p0 = [r * Math.cos(a0), r * Math.sin(a0)], p1 = [r * Math.cos(a1), r * Math.sin(a1)], tip = [R * Math.cos(am), R * Math.sin(am)];
          const c1 = [(r + (R - r) * 0.55) * Math.cos(a0 + 0.1), (r + (R - r) * 0.55) * Math.sin(a0 + 0.1)];
          const c2 = [(r + (R - r) * 0.55) * Math.cos(a1 - 0.1), (r + (R - r) * 0.55) * Math.sin(a1 - 0.1)];
          if (i === 0) c.push(['M', p0[0], p0[1]]);
          c.push(['Q', c1[0], c1[1], tip[0], tip[1]], ['Q', c2[0], c2[1], p1[0], p1[1]]);
        }
        c.push(['Z']);
        return [c.concat(circle(0, 0, r * 0.72, true)), circle(0, 0, r * 0.62)];
      }
    },
    flower: { p: { n: 8, pr: 0.17 }, b: (p) => { const out = []; const n = Math.round(p.n); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; out.push(circle((0.5 - p.pr) * Math.cos(a), (0.5 - p.pr) * Math.sin(a), p.pr)); } out.push(circle(0, 0, 0.5 - 2 * p.pr + 0.02)); return out; } },
    crescent: { p: { o: 0.25 }, b: (p) => { const r = 0.5, r2 = 0.42, o = p.o; return [circle(0, 0, r).concat(circle(o, -0.04, r2, true))]; } },
    arch: {
      p: { t: 0 }, b: () => {
        const c = [['M', -0.5, 0.5], ['L', -0.5, -0.05], ['C', -0.5, -0.3, -0.25, -0.38, 0, -0.5], ['C', 0.25, -0.38, 0.5, -0.3, 0.5, -0.05], ['L', 0.5, 0.5], ['Z']];
        return [c];
      }
    },
    archFrame: {
      p: { t: 0.06 }, b: (p) => {
        const t = p.t; const o = [['M', -0.5, 0.5], ['L', -0.5, -0.05], ['C', -0.5, -0.3, -0.25, -0.38, 0, -0.5], ['C', 0.25, -0.38, 0.5, -0.3, 0.5, -0.05], ['L', 0.5, 0.5], ['Z']];
        const a = 0.5 - t; const i = [['M', -a, 0.5 - t], ['L', -a, -0.05], ['C', -a, -0.27, -0.22, -0.34, 0, -0.5 + t * 1.6], ['C', 0.22, -0.34, a, -0.27, a, -0.05], ['L', a, 0.5 - t], ['Z']];
        return [o.concat(reverse(i))];
      }
    },
    drop: { p: {}, b: () => [[['M', 0, -0.5], ['C', 0.12, -0.25, 0.42, -0.02, 0.42, 0.18], ['C', 0.42, 0.38, 0.22, 0.5, 0, 0.5], ['C', -0.22, 0.5, -0.42, 0.38, -0.42, 0.18], ['C', -0.42, -0.02, -0.12, -0.25, 0, -0.5], ['Z']]] },
    leaf: { p: {}, b: () => [[['M', 0, -0.5], ['C', 0.45, -0.2, 0.45, 0.2, 0, 0.5], ['C', -0.45, 0.2, -0.45, -0.2, 0, -0.5], ['Z']]] },
    heart: { p: {}, b: () => [[['M', 0, 0.5], ['C', -0.35, 0.22, -0.5, 0.02, -0.5, -0.18], ['C', -0.5, -0.38, -0.36, -0.5, -0.24, -0.5], ['C', -0.12, -0.5, -0.03, -0.42, 0, -0.32], ['C', 0.03, -0.42, 0.12, -0.5, 0.24, -0.5], ['C', 0.36, -0.5, 0.5, -0.38, 0.5, -0.18], ['C', 0.5, 0.02, 0.35, 0.22, 0, 0.5], ['Z']]] },
    line: { p: { t: 0.08 }, b: (p) => [poly([[-0.5, -p.t / 2], [0.5, -p.t / 2], [0.5, p.t / 2], [-0.5, p.t / 2]])] },
    decoLine: {
      p: { t: 0.05 }, b: (p) => {
        const t = p.t;
        return [poly([[-0.5, 0], [-0.12, -t / 2], [-0.12, t / 2]]), poly([[0.5, 0], [0.12, t / 2], [0.12, -t / 2]]), poly([[0, -0.09], [0.08, 0], [0, 0.09], [-0.08, 0]]), circle(-0.17, 0, 0.022), circle(0.17, 0, 0.022)];
      }
    },
    swirl: {
      p: {}, b: () => {
        const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * Math.PI * 3; const r = 0.06 + 0.13 * t / Math.PI; pts.push([r * Math.cos(t) * 0.9, r * Math.sin(t) * 0.9]); }
        const w = 0.035; const outer = pts.map(([x, y], i) => { const r = Math.hypot(x, y) || 1; const ww = w * (0.3 + 0.7 * i / 60); return [x + x / r * ww, y + y / r * ww]; });
        const inner = pts.map(([x, y], i) => { const r = Math.hypot(x, y) || 1; const ww = w * (0.3 + 0.7 * i / 60); return [x - x / r * ww, y - y / r * ww]; }).reverse();
        return [poly(outer.concat(inner)), circle(pts[60][0], pts[60][1], 0.05)];
      }
    },
    corner: {
      p: {}, b: () => {
        const c = [['M', -0.5, 0.5], ['L', -0.5, -0.5], ['L', 0.5, -0.5], ['L', 0.5, -0.42], ['C', 0.1, -0.42, -0.1, -0.35, -0.2, -0.2], ['C', -0.35, -0.1, -0.42, 0.1, -0.42, 0.5], ['Z']];
        return [c, circle(-0.12, -0.12, 0.07)];
      }
    },
  };
  LQ.Shapes = {
    kinds,
    list: Object.keys(kinds),
    defaults: (kind) => Object.assign({}, kinds[kind].p),
    build(o) {
      const k = kinds[o.kind] || kinds.circle;
      const p = Object.assign({}, k.p, o.p || {});
      return k.b(p).map(c => scale(c, o.w || 100, o.h || 100));
    },
    circle, poly, reverse,
  };
})();
