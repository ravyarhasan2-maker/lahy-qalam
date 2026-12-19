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

  LQ.defaultStyle = () => ({ fill: { t: 'solid', c: '#111111', c2: '#FF7A1A', a: 90 }, stroke: { on: false, c: '#FF7A1A', w: 4 }, shadow: { on: false, c: '#000000', b: 8, x: 4, y: 6, o: 0.35 }, extrude: { on: false, c: '#FF7A1A', d: 24, a: 45 }, outline2: { on: false, c: '#FF7A1A', w: 24 }, op: 1 });
  LQ.style = (o) => {
    const d = LQ.defaultStyle(); const s = o.style || {};
    return { fill: Object.assign(d.fill, s.fill), stroke: Object.assign(d.stroke, s.stroke), shadow: Object.assign(d.shadow, s.shadow), extrude: Object.assign(d.extrude, s.extrude), outline2: Object.assign(d.outline2, s.outline2), op: s.op == null ? 1 : s.op };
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
      if (o.visible === false) continue;
      if (opts.ids && opts.ids.length && opts.ids.indexOf(o.id) < 0) continue;
      if (o.type === 'image') { if (opts.includeImages) items.push({ o, image: true, g: LQ.docGeometry(o) }); continue; }
      const g = LQ.docGeometry(o); if (!g || !g.bbox) continue;
      P.bbox([['M', g.bbox[0], g.bbox[1]], ['L', g.bbox[2], g.bbox[3]]], all);
      const st = LQ.style(o);
      if (!opts.mono) for (const fx of LQ.effectItems(o, g, st)) { if (fx.g.bbox) P.bbox([['M', fx.g.bbox[0] - (fx.st.stroke.on ? fx.st.stroke.w / 2 : 0), fx.g.bbox[1] - (fx.st.stroke.on ? fx.st.stroke.w / 2 : 0)], ['L', fx.g.bbox[2] + (fx.st.stroke.on ? fx.st.stroke.w / 2 : 0), fx.g.bbox[3] + (fx.st.stroke.on ? fx.st.stroke.w / 2 : 0)]], all); items.push(fx); }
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
    if (p.color) return { t: 'solid', c: p.color };
    return it.st.fill;
  }

  /* ---------- SVG ---------- */
  function svg(doc, opts) {
    opts = opts || {};
    const C = collect(doc, opts); const [ax, ay] = C.area;
    const sh = (cmds) => P.d(P.map(cmds, (x, y) => [x - ax, y - ay]));
    let defs = '', body = '';
    if (opts.background && doc.bg && doc.bg.on) body += `<rect x="0" y="0" width="${n3(C.W)}" height="${n3(C.H)}" fill="${doc.bg.c}"/>`;
    C.items.forEach((it, idx) => {
      const o = it.o;
      if (it.image) {
        const f = it.g.frame; const m = it.g.m;
        body += `<image href="${o.src}" x="${f[0]}" y="${f[1]}" width="${f[2] - f[0]}" height="${f[3] - f[1]}" opacity="${o.op == null ? 1 : o.op}" transform="translate(${n3(-ax)} ${n3(-ay)}) matrix(${m.map(n3).join(' ')})" preserveAspectRatio="none"/>`;
        return;
      }
      const st = it.st; const id = 'o' + (idx + 1);
      let gradRef = null;
      if (!opts.mono && st.fill.t === 'grad') {
        const gl = LQ.gradLine(it.g.bbox, st.fill.a);
        defs += `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${n3(gl[0] - ax)}" y1="${n3(gl[1] - ay)}" x2="${n3(gl[2] - ax)}" y2="${n3(gl[3] - ay)}"><stop offset="0" stop-color="${st.fill.c}"/><stop offset="1" stop-color="${st.fill.c2}"/></linearGradient>`;
        gradRef = `url(#${id}g)`;
      }
      let filt = '';
      if (!opts.mono && st.shadow.on) {
        defs += `<filter id="${id}s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="${n3(st.shadow.x)}" dy="${n3(st.shadow.y)}" stdDeviation="${n3(st.shadow.b / 2)}" flood-color="${st.shadow.c}" flood-opacity="${n3(st.shadow.o)}"/></filter>`;
        filt = ` filter="url(#${id}s)"`;
      }
      const stroke = (!opts.mono && st.stroke.on) ? ` stroke="${st.stroke.c}" stroke-width="${n3(st.stroke.w)}" stroke-linejoin="round" paint-order="stroke"` : '';
      const nm = esc((o.name || (o.type + '-' + (idx + 1))) + (it.fx ? '-' + it.fx : ''));
      body += `<g id="${id}" data-name="${nm}"${st.op < 1 ? ` opacity="${n3(st.op)}"` : ''}${filt}>`;
      if (opts.merge) {
        const groups = {};
        for (const p of it.g.pieces) { const f = pieceFill(it, p, opts); const key = f.t === 'solid' ? f.c : 'grad'; (groups[key] = groups[key] || []).push(sh(p.cmds)); }
        for (const k in groups) body += `<path d="${groups[k].join('')}" fill="${k === 'grad' ? gradRef : k}"${stroke}/>`;
      } else {
        for (const p of it.g.pieces) { const f = pieceFill(it, p, opts); body += `<path d="${sh(p.cmds)}" fill="${f.t === 'solid' ? f.c : gradRef}"${stroke}/>`; }
      }
      body += '</g>';
    });
    const w = n3(C.W), h = n3(C.H);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Created with Lahy Qalam · Lahy Space (lahygroup.com) -->\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` + (defs ? `<defs>${defs}</defs>` : '') + body + '</svg>\n';
  }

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
  function pdf(doc, opts) {
    opts = opts || {};
    const C = collect(doc, opts); const [ax, ay] = C.area;
    const s = 0.75; const Wpt = C.W * s, Hpt = C.H * s;
    const shadings = [], gstates = [];
    let cs = `q\n${n3(s)} 0 0 ${n3(-s)} 0 ${n3(Hpt)} cm\n`;
    if (opts.background && doc.bg && doc.bg.on) { const c = hex(doc.bg.c); cs += `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} rg\n0 0 ${n3(C.W)} ${n3(C.H)} re f\n`; }
    const ops = { m: 'm', l: 'l', c: 'c', h: 'h' };
    for (const it of C.items) {
      if (it.image) continue;
      const st = it.st;
      cs += 'q\n';
      if (st.op < 1) { gstates.push(st.op); cs += `/GS${gstates.length} gs\n`; }
      let shName = null;
      if (!opts.mono && st.fill.t === 'grad') {
        const gl = LQ.gradLine(it.g.bbox, st.fill.a);
        shadings.push({ c: [gl[0] - ax, gl[1] - ay, gl[2] - ax, gl[3] - ay], c0: hex(st.fill.c), c1: hex(st.fill.c2) });
        shName = '/Sh' + shadings.length;
      }
      for (const p of it.g.pieces) {
        const f = pieceFill(it, p, opts);
        const path = psPath(p.cmds, ax, ay, ops);
        // stroke first, fill on top: same look as SVG paint-order="stroke"
        if (!opts.mono && st.stroke.on) { const c = hex(st.stroke.c); cs += `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} RG ${n3(st.stroke.w)} w 1 j\n` + path + 'S\n'; }
        if (f.t === 'solid' || !shName) {
          const c = hex(f.c);
          cs += `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} rg\n` + path + 'f\n';
        } else {
          cs += 'q\n' + path + 'W n\n' + shName + ' sh\nQ\n';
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
    if (shadings.length) res += ' /Shading << ' + shadings.map((sd, i) => `/Sh${i + 1} << /ShadingType 2 /ColorSpace /DeviceRGB /Coords [${sd.c.map(n3).join(' ')}] /Function << /FunctionType 2 /Domain [0 1] /C0 [${sd.c0.map(n3).join(' ')}] /C1 [${sd.c1.map(n3).join(' ')}] /N 1 >> /Extend [true true] >>`).join(' ') + ' >>';
    res += ' >>';
    objs.push(res);
    objs.push('<< /Producer (Lahy Qalam - Lahy Space) /Creator (Lahy Qalam) >>');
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
    if (opts.background && doc.bg && doc.bg.on) { const c = hex(doc.bg.c); o += `newpath 0 0 m ${n3(C.W)} 0 l ${n3(C.W)} ${n3(C.H)} l 0 ${n3(C.H)} l h ${n3(c[0])} ${n3(c[1])} ${n3(c[2])} setrgbcolor fill\n`; }
    const ops = { m: 'm', l: 'l', c: 'c', h: 'h' };
    for (const it of C.items) {
      if (it.image) continue;
      const st = it.st;
      let grad = null;
      if (!opts.mono && st.fill.t === 'grad') { const gl = LQ.gradLine(it.g.bbox, st.fill.a); grad = { c: [gl[0] - ax, gl[1] - ay, gl[2] - ax, gl[3] - ay], c0: hex(st.fill.c), c1: hex(st.fill.c2) }; }
      for (const p of it.g.pieces) {
        const f = pieceFill(it, p, opts);
        const path = 'newpath\n' + psPath(p.cmds, ax, ay, ops);
        if (!opts.mono && st.stroke.on) { const c = hex(st.stroke.c); o += path + `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} setrgbcolor ${n3(st.stroke.w)} setlinewidth 1 setlinejoin stroke\n`; }
        if (f.t === 'solid' || !grad) { const c = hex(f.c); o += path + `${n3(c[0])} ${n3(c[1])} ${n3(c[2])} setrgbcolor fill\n`; }
        else o += 'gsave\n' + path + `clip newpath\n<< /ShadingType 2 /ColorSpace /DeviceRGB /Coords [${grad.c.map(n3).join(' ')}] /Function << /FunctionType 2 /Domain [0 1] /C0 [${grad.c0.map(n3).join(' ')}] /C1 [${grad.c1.map(n3).join(' ')}] /N 1 >> /Extend [true true] >> shfill\ngrestore\n`;
      }
    }
    o += 'grestore\nshowpage\n%%EOF\n';
    return o;
  }

  /* ---------- PNG / JPG ---------- */
  function raster(doc, opts) {
    opts = opts || {};
    const C = collect(doc, Object.assign({}, opts, { includeImages: opts.includeImages !== false }));
    const [ax, ay] = C.area; const sc = opts.scale || 2;
    const cw = Math.max(1, Math.round(C.W * sc)), ch = Math.max(1, Math.round(C.H * sc));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const ctx = cv.getContext('2d');
    if (opts.jpg) { ctx.fillStyle = (doc.bg && doc.bg.on) ? doc.bg.c : '#ffffff'; ctx.fillRect(0, 0, cw, ch); }
    else if (opts.background && doc.bg && doc.bg.on) { ctx.fillStyle = doc.bg.c; ctx.fillRect(0, 0, cw, ch); }
    ctx.setTransform(sc, 0, 0, sc, -ax * sc, -ay * sc);
    const imgs = C.items.filter(i => i.image);
    return Promise.all(imgs.map(it => new Promise(res => { const im = new Image(); im.onload = () => { it.img = im; res(); }; im.onerror = res; im.src = it.o.src; }))).then(() => {
      for (const it of C.items) {
        if (it.image) {
          if (!it.img) continue; const f = it.g.frame, m = it.g.m;
          ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); ctx.globalAlpha = it.o.op == null ? 1 : it.o.op; ctx.drawImage(it.img, f[0], f[1], f[2] - f[0], f[3] - f[1]); ctx.restore();
          continue;
        }
        const st = it.st;
        ctx.save();
        ctx.globalAlpha = st.op;
        let grad = null;
        if (!opts.mono && st.fill.t === 'grad') { const gl = LQ.gradLine(it.g.bbox, st.fill.a); grad = ctx.createLinearGradient(gl[0], gl[1], gl[2], gl[3]); grad.addColorStop(0, st.fill.c); grad.addColorStop(1, st.fill.c2); }
        if (!opts.mono && st.shadow.on) { ctx.shadowColor = hexA(st.shadow.c, st.shadow.o); ctx.shadowBlur = st.shadow.b * sc; ctx.shadowOffsetX = st.shadow.x * sc; ctx.shadowOffsetY = st.shadow.y * sc; }
        // draw all pieces as one path per fill for clean shadows
        const groups = new Map();
        for (const p of it.g.pieces) { const f = pieceFill(it, p, opts); const key = f.t === 'solid' ? f.c : '__grad'; if (!groups.has(key)) groups.set(key, new Path2D()); groups.get(key).addPath(new Path2D(P.d(p.cmds))); }
        if (!opts.mono && st.stroke.on) {
          ctx.lineJoin = 'round'; ctx.lineWidth = st.stroke.w; ctx.strokeStyle = st.stroke.c;
          for (const [, path] of groups) ctx.stroke(path);
          ctx.shadowColor = 'transparent';
        }
        for (const [key, path] of groups) { ctx.fillStyle = key === '__grad' ? grad : key; ctx.fill(path); }
        ctx.restore();
      }
      return cv;
    });
  }
  function hexA(c, a) { const h = hex(c); return `rgba(${Math.round(h[0] * 255)},${Math.round(h[1] * 255)},${Math.round(h[2] * 255)},${a == null ? 1 : a})`; }

  LQ.Export = { collect, svg, pdf, eps, raster, hex };
})();
