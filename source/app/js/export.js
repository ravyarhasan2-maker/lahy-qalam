/* Lahy Qalam — export: SVG, PDF, EPS (outlines), PNG/JPG. All writers are original code. */
(function () {
  'use strict';
  const LQ = window.LQ;
  const P = LQ.P;

  function hex(c) {
    c = String(c || '#000000').trim();
    if (/^#[0-9a-f]{3}$/i.test(c)) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c);
    return m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255] : [0, 0, 0];
  }
  const n3 = (v) => { const r = Math.round(v * 1000) / 1000; return (Object.is(r, -0) ? 0 : r).toString(); };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  LQ.defaultStyle = () => ({
    fill: { t: 'solid', c: '#111111', c2: '#FF7A1A', a: 90, stops: null, l: null, scope: 'object' },
    stroke: { on: false, c: '#FF7A1A', w: 4, dash: 0, m: '' }, shadow: { on: false, c: '#000000', b: 8, x: 4, y: 6, o: 0.35 },
    extrude: { on: false, c: '#FF7A1A', d: 24, a: 45 }, outline2: { on: false, c: '#FF7A1A', w: 24 },
    bevel: { on: false, k: 'round', d: 14, h: 1, soft: 0.25, a: -125, el: 42, hi: 0.7, lo: 0.6, g: 0.5, hc: '#ffffff', lc: '#2a1400' },
    inner: { on: false, c: '#000000', b: 10, x: 0, y: 0, o: 0.5 }, glow: { on: false, c: '#FFC84A', b: 14, o: 0.7 },
    reflect: { on: false, gap: 6, o: 0.45, len: 0.7 }, blur: 0, blend: 'normal', op: 1 });
  LQ.style = (o) => {
    const d = LQ.defaultStyle(); const s = o.style || {};
    for (const k in d) { if (d[k] && typeof d[k] === 'object') { if (s[k] && typeof s[k] === 'object') Object.assign(d[k], s[k]); } else if (s[k] != null) d[k] = s[k]; }
    return d;
  };
  /* vector effects drawn under an object (same in canvas and every export):
     extrude = stacked offset copies merged per piece (3D / long shadow), outline2 = wide halo (double outline) */
  LQ.effectItems = function (o, g, st) {
    const out = []; if (!g || !g.pieces || !g.pieces.length) return out;
    const off = { on: false, c: '#000000', b: 0, x: 0, y: 0, o: 0 };
    if (st.extrude && st.extrude.on && st.extrude.d > 0) {
      const d = st.extrude.d, a = (st.extrude.a || 0) * Math.PI / 180, ex = Math.cos(a) * d, ey = Math.sin(a) * d;
      const n = Math.max(1, Math.min(80, Math.ceil(d / 1.5)));
      const pieces = g.pieces.map(p => { let cm = []; for (let k = n; k >= 1; k--) { const fx = ex * k / n, fy = ey * k / n; cm = cm.concat(P.map(p.cmds, (x, y) => [x + fx, y + fy])); } return { cmds: cm, gi: p.gi, part: p.part }; });
      const bb = g.bbox ? [Math.min(g.bbox[0], g.bbox[0] + ex), Math.min(g.bbox[1], g.bbox[1] + ey), Math.max(g.bbox[2], g.bbox[2] + ex), Math.max(g.bbox[3], g.bbox[3] + ey)] : null;
      out.push({ o, fx: 'extrude', flat: true, g: { pieces, bbox: bb }, st: { fill: { t: 'solid', c: st.extrude.c }, stroke: st.stroke.on ? { on: true, c: st.extrude.c, w: st.stroke.w } : { on: false }, shadow: st.shadow, op: st.op } });
    }
    if (st.outline2 && st.outline2.on && st.outline2.w > 0) {
      const w = st.outline2.w + (st.stroke.on ? st.stroke.w : 0);
      out.push({ o, fx: 'outline2', flat: true, g: { pieces: g.pieces, bbox: g.bbox }, st: { fill: { t: 'solid', c: st.outline2.c }, stroke: { on: true, c: st.outline2.c, w }, shadow: (st.extrude && st.extrude.on) ? off : st.shadow, op: st.op } });
    }
    return out;
  };
  /* gradient endpoints in doc coords for bbox & angle (deg, 0 = left->right, 90 = top->bottom) */
  LQ.gradLine = function (bb, ang) {
    const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, w = bb[2] - bb[0], h = bb[3] - bb[1];
    const a = (ang || 0) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
    const L = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
    return [cx - dx * L, cy - dy * L, cx + dx * L, cy + dy * L];
  };

  /* Collect everything to draw. opts: {area:'page'|'content'|'selection', margin, ids, mono, includeImages} */
  function collect(doc, opts) {
    opts = opts || {};
    const items = [];
    const all = [Infinity, Infinity, -Infinity, -Infinity];
    for (const o of doc.objects) {
      if (o.visible === false || o.guide) continue;
      if (opts.ids && opts.ids.length && opts.ids.indexOf(o.id) < 0) continue;
      if (o.type === 'image') { if (opts.includeImages !== false && !opts.mono) { const g = LQ.docGeometry(o); items.push({ o, image: true, g }); if (g && g.corners && !o.bgimg) P.bbox(g.corners.map((c, i) => [i ? 'L' : 'M', c[0], c[1]]), all); } continue; }
      const g = LQ.docGeometry(o); if (!g || !g.bbox) continue;
      P.bbox([['M', g.bbox[0], g.bbox[1]], ['L', g.bbox[2], g.bbox[3]]], all);
      const st = LQ.style(o);
      if (!opts.mono) for (const fx of LQ.effectItems(o, g, st)) { if (fx.g.bbox) P.bbox([['M', fx.g.bbox[0] - (fx.st.stroke.on ? fx.st.stroke.w / 2 : 0), fx.g.bbox[1] - (fx.st.stroke.on ? fx.st.stroke.w / 2 : 0)], ['L', fx.g.bbox[2] + (fx.st.stroke.on ? fx.st.stroke.w / 2 : 0), fx.g.bbox[3] + (fx.st.stroke.on ? fx.st.stroke.w / 2 : 0)]], all); items.push(fx); }
      if (!opts.mono) {
        const pad = (st.stroke.on ? st.stroke.w / 2 : 0) + (st.glow.on ? st.glow.b * 2 : 0) + st.blur * 2, sd = st.shadow, bb = g.bbox;
        let x0 = bb[0] - pad, y0 = bb[1] - pad, x1 = bb[2] + pad, y1 = bb[3] + pad;
        if (sd.on) { x0 = Math.min(x0, bb[0] + sd.x - sd.b); y0 = Math.min(y0, bb[1] + sd.y - sd.b); x1 = Math.max(x1, bb[2] + sd.x + sd.b); y1 = Math.max(y1, bb[3] + sd.y + sd.b); }
        if (st.reflect.on) { const r = st.reflect; y1 = Math.max(y1, o.y + (r.y == null ? bb[3] - o.y : r.y) + r.gap + r.len * (r.h || bb[3] - bb[1])); }
        P.bbox([['M', x0, y0], ['L', x1, y1]], all);
      }
      items.push({ o, g, st });
    }
    let area;
    if (opts.area === 'page' || !isFinite(all[0])) area = [0, 0, doc.w, doc.h];
    else { const m = opts.margin == null ? 20 : +opts.margin; area = [all[0] - m, all[1] - m, all[2] + m, all[3] + m]; }
    return { items, area, W: area[2] - area[0], H: area[3] - area[1] };
  }

  function pieceFill(it, p, opts) {
    if (opts.mono) return { t: 'solid', c: opts.monoColor || '#000000' };
    if (it.flat) return it.st.fill;
    if (p.fill) return p.fill;
    if (p.color) return { t: 'solid', c: p.color };
    return it.st.fill;
  }

  /* ---------- SVG ---------- */
  function svg(doc, opts) {
    opts = opts || {};
    const C = collect(doc, opts); const [ax, ay] = C.area;
    const sh = (x, y) => [x - ax, y - ay];
    let defs = '', body = '';
    if (opts.background && doc.bg && doc.bg.on) { const b = LQ.bgSVG(doc, { id: 'p', sh, area: C.area }); defs += b.defs; body += b.body; }
    C.items.forEach((it, idx) => {
      const o = it.o, id = 'o' + (idx + 1);
      if (it.image) {
        const im = LQ.imageSVG(o, it.g.m, id); defs += im.defs; body += `<g transform="translate(${n3(-ax)} ${n3(-ay)})">${im.body}</g>`; return;
      }
      const nm = esc((o.name || (o.type + '-' + (idx + 1))) + (it.fx ? '-' + it.fx : ''));
      const r = LQ.paint(it, { id, sh, scale: opts.scale && opts.scale > 0 ? Math.max(2, opts.scale) : 3, mono: opts.mono, monoColor: opts.monoColor, merge: opts.merge, gattr: ` id="${id}" data-name="${nm}"`, key: o.id + ':x' });
      defs += r.defs; body += r.body;
    });
    const w = n3(C.W), h = n3(C.H);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Created with Lahy Qalam · Lahy Space (lahygroup.com) -->\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` + (defs ? `<defs>${defs}</defs>` : '') + body + '</svg>\n';
  }

  /* PDF / PostScript shading for any gradient: many colour stops, straight or round */
  function shading(f, bb, ax, ay) {
    const st = LQ.stops(f).map(s => [s[0], hex(s[1])]), g = LQ.fillLine(f, bb), c3 = (c) => c.map(n3).join(' ');
    if (st[0][0] > 0) st.unshift([0, st[0][1]]); if (st[st.length - 1][0] < 1) st.push([1, st[st.length - 1][1]]);
    const f2 = (a, b) => `<< /FunctionType 2 /Domain [0 1] /C0 [${c3(a)}] /C1 [${c3(b)}] /N 1 >>`;
    const segs = []; for (let i = 1; i < st.length; i++) if (st[i][0] - st[i - 1][0] > 1e-4) segs.push([st[i][0], f2(st[i - 1][1], st[i][1])]);
    const fn = segs.length === 1 ? segs[0][1] : `<< /FunctionType 3 /Domain [0 1] /Functions [${segs.map(x => x[1]).join(' ')}] /Bounds [${segs.slice(0, -1).map(x => n3(x[0])).join(' ')}] /Encode [${segs.map(() => '0 1').join(' ')}] >>`;
    const a = [g[0] - ax, g[1] - ay], b = [g[2] - ax, g[3] - ay];
    return f.t === 'radial' ? `<< /ShadingType 3 /ColorSpace /DeviceRGB /Coords [${n3(a[0])} ${n3(a[1])} 0 ${n3(a[0])} ${n3(a[1])} ${n3(Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)}] /Function ${fn} /Extend [true true] >>`
      : `<< /ShadingType 2 /ColorSpace /DeviceRGB /Coords [${n3(a[0])} ${n3(a[1])} ${n3(b[0])} ${n3(b[1])}] /Function ${fn} /Extend [true true] >>`;
  }
  const isGrad = (f) => f.t === 'grad' || f.t === 'radial';
  const gradBox = (it, p, f) => (p.fill === f || f.scope === 'letter') ? P.bbox(p.cmds) : it.g.bbox;
  const strokeHex = (s) => hex(s.m && LQ.METALS[s.m] ? LQ.METALS[s.m].s[1][1] : s.c);
  const midHex = (f) => { const s = LQ.stops(f); return s[Math.floor(s.length / 2)][1]; };

  /* shared path writer for PDF/EPS: y already flipped by caller's transform */
  function psPath(cmds, ax, ay, ops) {
    let s = '';
    for (const c of P.toCubic(cmds)) {
      if (c[0] === 'M') s += n3(c[1] - ax) + ' ' + n3(c[2] - ay) + ' ' + ops.m + '\n';
      else if (c[0] === 'L') s += n3(c[1] - ax) + ' ' + n3(c[2] - ay) + ' ' + ops.l + '\n';
      else if (c[0] === 'C') s += n3(c[1] - ax) + ' ' + n3(c[2] - ay) + ' ' + n3(c[3] - ax) + ' ' + n3(c[4] - ay) + ' ' + n3(c[5] - ax) + ' ' + n3(c[6] - ay) + ' ' + ops.c + '\n';
      else if (c[0] === 'Z') s += ops.h + '\n';
    }
    return s;
  }

  /* ---------- PDF ---------- */
  /* lights and soft shadows fade to nothing; plain vector files cannot, and would print them as solid blobs */
  const seeThrough = (st) => !!st && isGrad(st.fill) && LQ.stops(st.fill).some(x => x[2] < 1);
  function pdf(doc, opts) {
    opts = opts || {};
    const C = collect(doc, opts); const [ax, ay] = C.area;
    const s = 0.75; const Wpt = C.W * s, Hpt = C.H * s;
    const shadings = [], gstates = [];
    let cs = `q\n${n3(s)} 0 0 ${n3(-s)} 0 ${n3(Hpt)} cm\n`;
    if (opts.background && doc.bg && doc.bg.on) { const c = hex(isGrad(doc.bg) ? midHex(doc.bg) : doc.bg.c); cs += `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} rg\n0 0 ${n3(C.W)} ${n3(C.H)} re f\n`; }
    const ops = { m: 'm', l: 'l', c: 'c', h: 'h' };
    for (const it of C.items) {
      if (it.image || seeThrough(it.st)) continue;
      const st = it.st;
      cs += 'q\n';
      if (st.op < 1) { gstates.push(st.op); cs += `/GS${gstates.length} gs\n`; }
      const named = new Map();
      for (const p of it.g.pieces) {
        const f = pieceFill(it, p, opts);
        const path = psPath(p.cmds, ax, ay, ops);
        // stroke first, fill on top: same look as SVG paint-order="stroke"
        if (st.stroke.on && (!opts.mono || f.t === 'none')) { const c = opts.mono ? hex(opts.monoColor) : strokeHex(st.stroke); cs += `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} RG ${n3(st.stroke.w)} w 1 j ${st.stroke.dash ? `[${n3(st.stroke.dash)} ${n3(st.stroke.dash * 0.8)}] 0 d ` : ''}\n` + path + 'S\n'; }
        if (f.t === 'none') continue;
        if (!isGrad(f)) {
          const c = hex(f.c);
          cs += `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} rg\n` + path + 'f\n';
        } else {
          const sd = shading(f, gradBox(it, p, f), ax, ay); let nmS = named.get(sd);
          if (!nmS) { shadings.push(sd); nmS = '/Sh' + shadings.length; named.set(sd, nmS); }
          cs += 'q\n' + path + 'W n\n' + nmS + ' sh\nQ\n';
        }
      }
      cs += 'Q\n';
    }
    cs += 'Q\n';
    const objs = [];
    objs.push('<< /Type /Catalog /Pages 2 0 R >>');
    objs.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n3(Wpt)} ${n3(Hpt)}] /Resources 5 0 R /Contents 4 0 R >>`);
    objs.push(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
    let res = '<< /ProcSet [/PDF]';
    if (gstates.length) res += ' /ExtGState << ' + gstates.map((a, i) => `/GS${i + 1} << /Type /ExtGState /ca ${n3(a)} /CA ${n3(a)} >>`).join(' ') + ' >>';
    if (shadings.length) res += ' /Shading << ' + shadings.map((sd, i) => `/Sh${i + 1} ${sd}`).join(' ') + ' >>';
    res += ' >>';
    objs.push(res);
    objs.push('<< /Producer (Lahy Qalam - Lahy Space) /Creator (Lahy Qalam) >>');
    return pdfFile(objs);
  }
  function pdfFile(objs) {
    let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const u = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) u[i] = out.charCodeAt(i) & 255;
    return u;
  }

  /* ---------- EPS ---------- */
  function eps(doc, opts) {
    opts = opts || {};
    const C = collect(doc, opts); const [ax, ay] = C.area;
    const s = 0.75; const Wpt = C.W * s, Hpt = C.H * s;
    let o = '%!PS-Adobe-3.0 EPSF-3.0\n';
    o += `%%BoundingBox: 0 0 ${Math.ceil(Wpt)} ${Math.ceil(Hpt)}\n%%HiResBoundingBox: 0 0 ${n3(Wpt)} ${n3(Hpt)}\n%%Creator: Lahy Qalam (Lahy Space)\n%%Title: ${(doc.name || 'design').replace(/[^\x20-\x7e]/g, '_')}\n%%LanguageLevel: 3\n%%Pages: 1\n%%EndComments\n`;
    o += '%%BeginProlog\n/m {moveto} bind def /l {lineto} bind def /c {curveto} bind def /h {closepath} bind def\n%%EndProlog\n%%Page: 1 1\n';
    o += `gsave\n0 ${n3(Hpt)} translate ${n3(s)} ${n3(-s)} scale\n`;
    if (opts.background && doc.bg && doc.bg.on) { const c = hex(isGrad(doc.bg) ? midHex(doc.bg) : doc.bg.c); o += `newpath 0 0 m ${n3(C.W)} 0 l ${n3(C.W)} ${n3(C.H)} l 0 ${n3(C.H)} l h ${n3(c[0])} ${n3(c[1])} ${n3(c[2])} setrgbcolor fill\n`; }
    const ops = { m: 'm', l: 'l', c: 'c', h: 'h' };
    for (const it of C.items) {
      if (it.image || seeThrough(it.st)) continue;
      const st = it.st;
      for (const p of it.g.pieces) {
        const f = pieceFill(it, p, opts);
        const path = 'newpath\n' + psPath(p.cmds, ax, ay, ops);
        if (st.stroke.on && (!opts.mono || f.t === 'none')) { const c = opts.mono ? hex(opts.monoColor) : strokeHex(st.stroke); o += path + `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} setrgbcolor ${n3(st.stroke.w)} setlinewidth 1 setlinejoin [${st.stroke.dash ? n3(st.stroke.dash) + ' ' + n3(st.stroke.dash * 0.8) : ''}] 0 setdash stroke\n`; }
        if (f.t === 'none') continue;
        if (!isGrad(f)) { const c = hex(f.c); o += path + `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} setrgbcolor fill\n`; }
        else o += 'gsave\n' + path + 'clip newpath\n' + shading(f, gradBox(it, p, f), ax, ay) + ' shfill\ngrestore\n';
      }
    }
    o += 'grestore\nshowpage\n%%EOF\n';
    return o;
  }

  /* ---------- PNG / JPG ---------- */
  /* the picture is the SVG itself, drawn large: PNG/JPG always match the screen */
  async function raster(doc, opts) {
    opts = opts || {};
    const C = collect(doc, opts); let sc = opts.scale || 2;
    const lim = 12000; if (Math.max(C.W, C.H) * sc > lim) sc = lim / Math.max(C.W, C.H);
    const cw = Math.max(1, Math.round(C.W * sc)), ch = Math.max(1, Math.round(C.H * sc));
    const src = svg(doc, Object.assign({}, opts, { scale: sc })).replace(/width="[^"]*" height="[^"]*" viewBox/, `width="${cw}" height="${ch}" viewBox`);
    const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' }));
    try {
      const im = new Image(); im.src = url; await im.decode();
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const ctx = cv.getContext('2d');
      if (opts.jpg && !(opts.background && doc.bg && doc.bg.on)) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch); }
      ctx.drawImage(im, 0, 0, cw, ch);
      return cv;
    } finally { URL.revokeObjectURL(url); }
  }
  /* a PDF page that holds the finished picture: every glow, light and texture exactly as on the screen */
  async function pdfPicture(doc, opts) {
    const C = collect(doc, opts), sc = Math.max(2, Math.min(6, 3600 / Math.max(C.W, C.H)));
    const cv = await raster(doc, Object.assign({}, opts, { scale: sc, jpg: true })), jpg = atob(cv.toDataURL('image/jpeg', 0.94).split(',')[1]);
    const W = n3(C.W * 0.75), H = n3(C.H * 0.75), cs = `q ${W} 0 0 ${H} 0 0 cm /Im1 Do Q`;
    return pdfFile(['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>`,
      `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`, `<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n${jpg}\nendstream`, '<< /Producer (Lahy Qalam - Lahy Space) /Creator (Lahy Qalam) >>']);
  }

  LQ.Export = { collect, svg, pdf, pdfPicture, eps, raster, hex };
})();
