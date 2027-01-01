/* Lahy Qalam — application UI. (c) Lahy Space — lahygroup.com */
(function () {
  'use strict';
  const LQ = window.LQ, M = LQ.M, P = LQ.P, t = LQ.t;
  const VERSION = '2.6.0';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const r2 = (v) => Math.round(v * 100) / 100;
  const LAHY = ['#111111', '#FF7A1A', '#ffffff', '#B9420A', '#f5c451', '#8a5a14', '#0f1b2d', '#1f7a5a', '#2c5bd6', '#c0265e', '#6b6b6b', '#d9d9d9'];

  /* ---------- tiny DOM builder ---------- */
  function h(tag, a, ...kids) {
    const el = document.createElement(tag);
    if (a) for (const k in a) {
      const v = a[k];
      if (v == null || v === false) continue;
      if (k === 'on') { for (const e in v) el.addEventListener(e, v[e]); }
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k === 'value') el.value = v;
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    return el;
  }
  const ic = (n) => h('i', { class: 'ic ic-' + n });

  /* studio tools (studio.js), set just before start */
  let X = null;
  /* ---------- state ---------- */
  let uid = 0;
  const newId = () => 'o' + Date.now().toString(36) + (uid++).toString(36);
  const S = {
    doc: null, sel: [], level: 'object', gsel: null /* {id, gis:[]} */, psel: null /* {id, gi, part} */,
    tool: 'select', view: { z: 1, x: 0, y: 0 }, grid: false, guides: false, tab: 'props',
    undo: [], redo: [], snap: true, nudge: 1, clip: null, styleClip: null, kbd: false,
  };

  function blankDoc() { return { v: 1, name: t('untitled'), w: 1000, h: 1000, bg: { on: true, c: '#ffffff' }, objects: [] }; }
  function textObj(o) {
    return Object.assign({ id: newId(), type: 'text', text: t('defaultText'), font: 'amiri', size: 140, wght: null, features: {}, ls: 0, ws: 0, lh: 1.6, align: 'center', path: { type: 'none', r: 300, start: 0, amp: 40, len: 400 }, ov: {}, x: 0, y: 0, rot: 0, sx: 1, sy: 1, style: autoInk(LQ.defaultStyle()), visible: true, locked: false }, o);
  }
  // pick a text colour that shows on the current page background
  function autoInk(st) {
    const bg = S.doc && S.doc.bg && S.doc.bg.on ? (S.doc.objects.some(o => o.bgimg && o.visible !== false) ? '#000000' : S.doc.bg.t && S.doc.bg.t !== 'solid' ? LQ.stops(S.doc.bg)[Math.floor(LQ.stops(S.doc.bg).length / 2)][1] : S.doc.bg.c) : '#ffffff';
    const m = /^#?([0-9a-f]{6})$/i.exec(bg || '');
    if (S.inkPref && S.inkPref !== 'auto' && String(S.inkPref).toLowerCase() !== String(bg).toLowerCase()) { st.fill.c = S.inkPref; return st; }
    if (m) { const n = parseInt(m[1], 16), lum = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; if (lum < 0.45) st.fill.c = '#ffffff'; }
    return st;
  }
  function fixObj(o) {
    if (!o.id) o.id = newId();
    if (o.visible == null) o.visible = true;
    if (o.type === 'text') { o.ov = o.ov || {}; o.features = o.features || {}; o.path = Object.assign({ type: 'none', r: 300, start: 0, amp: 40, len: 400 }, o.path || {}); }
    if (o.type === 'shape') o.p = Object.assign(LQ.Shapes.defaults(o.kind), o.p || {});
    if (!o.style && o.type !== 'image') o.style = LQ.defaultStyle();
    ['rot'].forEach(k => { if (o[k] == null) o[k] = 0; });
    ['sx', 'sy'].forEach(k => { if (o[k] == null) o[k] = 1; });
    return o;
  }
  const obj = (id) => S.doc.objects.find(o => o.id === id);
  const selObjs = () => S.sel.map(obj).filter(Boolean);
  const one = () => { const a = selObjs(); return a.length === 1 ? a[0] : null; };
  const activeText = () => { const id = S.gsel ? S.gsel.id : S.psel ? S.psel.id : null; const o = id && obj(id); return o && o.type === 'text' ? o : null; };

  /* ---------- undo ---------- */
  function pushUndo() {
    S.undo.push(JSON.stringify(S.doc)); if (S.undo.length > 100) S.undo.shift();
    S.redo.length = 0; updateUndoBtns();
  }
  function undo() { if (!S.undo.length) return; S.redo.push(JSON.stringify(S.doc)); S.doc = JSON.parse(S.undo.pop()); afterHistory(); }
  function redo() { if (!S.redo.length) return; S.undo.push(JSON.stringify(S.doc)); S.doc = JSON.parse(S.redo.pop()); afterHistory(); }
  function afterHistory() {
    S.sel = S.sel.filter(id => obj(id));
    if (S.gsel && !obj(S.gsel.id)) S.gsel = null;
    if (S.psel && !obj(S.psel.id)) S.psel = null;
    changed(true); updateUndoBtns();
  }
  function updateUndoBtns() {
    const u = $('[data-act=undo]'), r = $('[data-act=redo]');
    if (u) u.disabled = !S.undo.length; if (r) r.disabled = !S.redo.length;
  }

  /* ---------- autosave ---------- */
  let saveTimer = 0, saveWarned = false;
  /* the working copy lives in IndexedDB (room for photos); small designs are mirrored in localStorage for a quick start */
  function saveNow() {
    if (!S.doc) return; clearTimeout(saveTimer); const j = JSON.stringify(S.doc), at = Date.now();
    let ls = false; try { if (j.length < 1500000) { localStorage.setItem('lq.doc', j); localStorage.setItem('lq.docAt', String(at)); ls = true; } else { localStorage.removeItem('lq.doc'); } } catch (e) { try { localStorage.removeItem('lq.doc'); } catch (e2) { /* ignore */ } }
    return DB.put('kv', { id: 'work', at, j }).then(ok => { if (!ok && !ls && !saveWarned) { saveWarned = true; toast(t('saveFail')); } });
  }
  function autosave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 700); }

  /* ---------- native bridges ---------- */
  function toB64(data) {
    if (typeof data === 'string') return LQ.bufToB64(new TextEncoder().encode(data));
    return LQ.bufToB64(data);
  }
  const Native = {
    kind: window.lahyNative ? 'electron' : window.LahyAndroid ? 'android' : 'web',
    async save(name, mime, data) {
      try {
        if (window.lahyNative && window.lahyNative.saveFile) {
          const r = await window.lahyNative.saveFile(name, typeof data === 'string' && data.startsWith('data:') ? data.split(',')[1] : toB64(data));
          if (r) toast(t('exported') + ' · ' + r); return !!r;
        }
        if (window.LahyAndroid && window.LahyAndroid.saveFile) {
          window.LahyAndroid.saveFile(name, mime, typeof data === 'string' && data.startsWith('data:') ? data.split(',')[1] : toB64(data));
          return true;
        }
      } catch (e) { console.error(e); }
      let blob;
      if (typeof data === 'string' && data.startsWith('data:')) blob = new Blob([LQ.b64ToBuf(data.split(',')[1])], { type: mime });
      else blob = new Blob([data], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = h('a', { href: url, download: name }); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast(t('exported'));
      return true;
    },
    open(url) {
      if (window.lahyNative && window.lahyNative.openExternal) return window.lahyNative.openExternal(url);
      if (window.LahyAndroid && window.LahyAndroid.openUrl) return window.LahyAndroid.openUrl(url);
      window.open(url, '_blank', 'noopener');
    },
  };
  LQ.onNativeSaved = (ok) => toast(ok ? t('exported') : t('cancel'));

  /* ---------- IndexedDB: gallery + custom fonts ---------- */
  const DB = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res) => {
        try {
          const rq = indexedDB.open('lahy-qalam', 2);
          rq.onupgradeneeded = () => { const d = rq.result; for (const n of ['designs', 'fonts', 'kv']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: 'id' }); };
          rq.onsuccess = () => { this.db = rq.result; res(this.db); };
          rq.onerror = () => res(null);
        } catch (e) { res(null); }
      });
    },
    async all(store) { const d = await this.open(); if (!d) return []; return new Promise(res => { const r = d.transaction(store).objectStore(store).getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); }); },
    async get(store, id) { const d = await this.open(); if (!d) return null; return new Promise(res => { const r = d.transaction(store).objectStore(store).get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); },
    async put(store, v) { const d = await this.open(); if (!d) return false; return new Promise(res => { const tx = d.transaction(store, 'readwrite'); tx.objectStore(store).put(v); tx.oncomplete = () => res(true); tx.onerror = () => res(false); }); },
    async del(store, id) { const d = await this.open(); if (!d) return; return new Promise(res => { const tx = d.transaction(store, 'readwrite'); tx.objectStore(store).delete(id); tx.oncomplete = res; tx.onerror = res; }); },
  };

  /* ---------- fonts ---------- */
  const loadingFonts = new Set();
  function ensureFont(id) {
    if (LQ.fontReady(id)) return true;
    if (!loadingFonts.has(id)) {
      loadingFonts.add(id);
      LQ.loadFont(id).then(() => { loadingFonts.delete(id); LQ.clearGeomCache(); render(); renderPanel(); })
        .catch(() => { loadingFonts.delete(id); toast(t('fontLoadErr')); });
    }
    return false;
  }
  function ensureDocFonts(doc) { return Promise.all(doc.objects.filter(o => o.type === 'text').map(o => LQ.loadFont(o.font).catch(() => { o.font = 'amiri'; return LQ.loadFont('amiri'); }))); }
  async function loadCustomFonts() {
    const list = await DB.all('fonts');
    for (const f of list) {
      try { LQ.registerCustomFont(f.id, f.name, LQ.b64ToBuf(f.b64)); const m = LQ.fontMeta(f.id); if (m) { m.script = f.script || 'custom'; m.custom = true; m.kurdish = f.kurdish !== false; } } catch (e) { /* skip broken */ }
    }
  }
  function previewSVG(fontId, text, opts) {
    opts = opts || {};
    if (!LQ.fontReady(fontId)) return '';
    const o = { id: 'pv', type: 'text', text, font: fontId, size: 100, wght: opts.wght || null, features: opts.features || {}, ls: 0, lh: 1.5, align: 'center', path: { type: 'none' }, ov: {}, x: 0, y: 0 };
    const g = LQ.textGeometry(o); if (!g) return '';
    const bb = LQ.piecesBBox(g.pieces) || [-10, -10, 10, 10];
    const pad = 8;
    const d = g.pieces.map(p => P.d(p.cmds)).join('');
    return `<svg viewBox="${r2(bb[0] - pad)} ${r2(bb[1] - pad)} ${r2(bb[2] - bb[0] + pad * 2)} ${r2(bb[3] - bb[1] + pad * 2)}" preserveAspectRatio="xMidYMid meet"><path d="${d}" fill="currentColor"/></svg>`;
  }

  /* ---------- override remap after text edits ---------- */
  function glyphCharKeys(o) {
    const L = LQ.layoutText(o); if (!L) return null;
    const starts = []; let acc = 0;
    for (const ln of String(o.text).split('\n')) { starts.push(acc); acc += ln.length + 1; }
    const keys = []; const cnt = {};
    for (const g of L.glyphs) { const c = starts[g.line] + g.cl; const n = cnt[c] = (cnt[c] || 0) + 1; keys[g.i] = { c, n }; }
    return keys;
  }
  function setText(o, text) {
    const old = o.text;
    if (old === text) return;
    const hasOv = o.ov && Object.keys(o.ov).length;
    if (!hasOv || !LQ.fontReady(o.font)) { o.text = text; return; }
    const before = glyphCharKeys(o);
    let p = 0; while (p < old.length && p < text.length && old[p] === text[p]) p++;
    let s = 0; while (s < old.length - p && s < text.length - p && old[old.length - 1 - s] === text[text.length - 1 - s]) s++;
    const moved = {};
    for (const gi in o.ov) {
      const k = before[gi]; if (!k) continue;
      let c = k.c;
      if (c < p) { /* keep */ } else if (c >= old.length - s) c += text.length - old.length; else continue;
      const ov = Object.assign({}, o.ov[gi]); delete ov.gid; // shapes may change with neighbours
      moved[c + '#' + k.n] = ov;
    }
    o.text = text; o.ov = {};
    const after = glyphCharKeys(o) || [];
    after.forEach((k, gi) => { const v = moved[k.c + '#' + k.n]; if (v) o.ov[gi] = v; });
  }

  /* ---------- view ---------- */
  const stage = () => $('#stage');
  function stageRect() { return stage().getBoundingClientRect(); }
  function fit() {
    const r = stageRect(); const pad = Math.min(60, r.width * 0.06);
    const z = Math.max(0.05, Math.min((r.width - pad * 2) / S.doc.w, (r.height - pad * 2) / S.doc.h));
    S.view = { z, x: (r.width - S.doc.w * z) / 2, y: (r.height - S.doc.h * z) / 2 };
    S.fitted = true; S.lastStage = [r.width, r.height];
    render();
  }
  function onStageResize() {
    const r = stageRect(); if (!r.width || !r.height) return;
    if (S.fitted) return fit();
    const ls = S.lastStage || [r.width, r.height];
    S.view.x += (r.width - ls[0]) / 2; S.view.y += (r.height - ls[1]) / 2; S.lastStage = [r.width, r.height];
    render();
  }
  let zoomT = 0;
  function zoomAt(f, sx, sy) {
    const r = stageRect(); if (sx == null) { sx = r.width / 2; sy = r.height / 2; }
    const z = Math.max(0.03, Math.min(40, S.view.z * f)); const k = z / S.view.z;
    S.view.x = sx - (sx - S.view.x) * k; S.view.y = sy - (sy - S.view.y) * k; S.view.z = z; S.fitted = false;
    renderView(); clearTimeout(zoomT); zoomT = setTimeout(render, 160);
  }
  const toScreen = (p) => [p[0] * S.view.z + S.view.x, p[1] * S.view.z + S.view.y];
  const toDoc = (sx, sy) => [(sx - S.view.x) / S.view.z, (sy - S.view.y) / S.view.z];
  function evDoc(e) { const r = stageRect(); return toDoc(e.clientX - r.left, e.clientY - r.top); }
  function evScr(e) { const r = stageRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  /* ---------- rendering ---------- */
  let rafId = 0, drag = null;
  function render() { if (rafId) return; rafId = requestAnimationFrame(() => { rafId = 0; doRender(); }); }
  function changed(panelToo) { render(); if (panelToo) renderPanel(); autosave(); }

  /* moving around the page only changes the view, not the drawing */
  let viewRaf = 0;
  function renderView() {
    if (rafId || viewRaf) return;
    viewRaf = requestAnimationFrame(() => { viewRaf = 0; $('#vp').setAttribute('transform', `translate(${r2(S.view.x)} ${r2(S.view.y)}) scale(${S.view.z})`); renderOverlay(); $('#zoomVal').textContent = Math.round(S.view.z * 100) + '%'; });
  }
  /* photos are shown from memory (blob) so a big picture is not decoded again on every frame */
  const blobs = new Map();
  function imgURL(src) {
    if (!/^data:/.test(src)) return src; let u = blobs.get(src);
    if (!u) { try { const m = /^data:([^;,]*)[^,]*,/.exec(src); u = URL.createObjectURL(new Blob([LQ.b64ToBuf(src.slice(m[0].length))], { type: m[1] })); } catch (e) { u = src; } blobs.set(src, u); }
    return u;
  }

  function doRender() {
    const doc = S.doc, z = S.view.z;
    $('#vp').setAttribute('transform', `translate(${r2(S.view.x)} ${r2(S.view.y)}) scale(${z})`);
    const defs = [];
    let out = '';
    // page
    defs.push('<pattern id="chk" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#fff"/><rect width="10" height="10" fill="#e8e8ec"/><rect x="10" y="10" width="10" height="10" fill="#e8e8ec"/></pattern>');
    defs.push('<filter id="pgsh" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="6" stdDeviation="14" flood-color="#000" flood-opacity=".35"/></filter>');
    out += `<rect x="0" y="0" width="${doc.w}" height="${doc.h}" fill="url(#chk)" filter="url(#pgsh)"/>`;
    const same = (x, y) => [x, y], bg = LQ.bgSVG(doc, { id: 'p', sh: same }); defs.push(bg.defs); out += bg.body;
    // picture-over-page blends need the page and the art in one group
    const pv = Math.max(0.5, Math.min(2, Math.pow(2, Math.ceil(Math.log2(z * (window.devicePixelRatio || 1))))));
    const busy = !!drag && drag.kind !== 'pan';
    if (S.grid) {
      const step = S.gridStep || (doc.w >= 1500 ? 100 : 50); let gp = '';
      for (let x = step; x < doc.w; x += step) gp += `M${x} 0V${doc.h}`;
      for (let y = step; y < doc.h; y += step) gp += `M0 ${y}H${doc.w}`;
      out += `<path d="${gp}" stroke="#7f8cff" stroke-opacity=".28" stroke-width="1" vector-effect="non-scaling-stroke" fill="none" pointer-events="none"/>`;
    }
    const glyphLvl = S.level !== 'object';
    for (const o of doc.objects) {
      if (o.visible === false) continue;
      if (o.type === 'text' && !ensureFont(o.font)) continue;
      const lockA = o.locked ? ' data-locked="1"' : '';
      if (o.type === 'image') {
        const im = LQ.imageSVG(o, LQ.objMatrix(o), 'im_' + o.id, ` class="pc" data-id="${o.id}"${lockA}`, imgURL(o.src)); defs.push(im.defs); out += im.body;
        continue;
      }
      let g; try { g = LQ.docGeometry(o); } catch (e) { console.error(e); continue; }
      if (!g || !g.pieces.length) continue;
      const st = LQ.style(o), pe = st.fill.t === 'none' ? ' pointer-events="all"' : '';
      try {
        for (const fx of LQ.effectItems(o, g, st)) { const r = LQ.paint(fx, { id: 'x_' + o.id + fx.fx, sh: same, gattr: ' pointer-events="none"' }); defs.push(r.defs); out += r.body; }
        const r = LQ.paint({ o, g, st }, { id: 'o_' + o.id, sh: same, scale: pv, fast: busy, key: o.id, attr: (p) => ` class="pc" data-id="${o.id}" data-gi="${p.gi}" data-part="${p.part}"${pe}${lockA}` });
        defs.push(r.defs); out += r.body;
      } catch (e) { console.error(e); }
    }
    // hit layer for small letters/dots at letter/dot levels
    if (glyphLvl) {
      let hit = '';
      for (const o of doc.objects) {
        if (o.type !== 'text' || o.visible === false || o.locked || !LQ.fontReady(o.font)) continue;
        const g = LQ.docGeometry(o); if (!g) continue;
        for (const p of g.pieces) hit += `<path d="${P.d(p.cmds)}" data-id="${o.id}" data-gi="${p.gi}" data-part="${p.part}"/>`;
      }
      out += `<g class="hit" fill="transparent" stroke="transparent" stroke-width="${S.level === 'part' ? 16 : 8}" vector-effect="non-scaling-stroke" pointer-events="all" style="cursor:pointer">${hit.replace(/<path /g, '<path class="pc" vector-effect="non-scaling-stroke" ')}</g>`;
    }
    $('#defs').innerHTML = defs.join('');
    $('#content').innerHTML = out;
    renderOverlay();
    $('#zoomVal').textContent = Math.round(z * 100) + '%';
  }

  /* overlay: doc-space guides (ovd) + screen-space handles (ov) */
  let snapLines = [], marquee = null;
  function glyphLocalBox(o, gis) {
    const g = LQ.textGeometry(o); if (!g) return null;
    return LQ.piecesBBox(g.pieces, p => gis.indexOf(p.gi) >= 0);
  }
  function renderOverlay() {
    const doc = S.doc; let od = '', os = '';
    const NS = ' vector-effect="non-scaling-stroke"';
    if (S.guides) {
      od += `<path d="M${doc.w / 2} 0V${doc.h}M0 ${doc.h / 2}H${doc.w}" class="dguide"${NS} pointer-events="none" stroke-dasharray="2 6"/>`;
      for (const o of doc.objects) {
        if (o.type !== 'text' || o.visible === false || !LQ.fontReady(o.font) || (o.path && o.path.type !== 'none')) continue;
        const g = LQ.docGeometry(o); if (!g || !g.layout) continue;
        const L = g.layout, k = L.k, f = g.frame;
        const rec = L.rec;
        for (const ln of L.lines) {
          const y = (ln.base - L.H / 2) * k;
          const a = M.ap(g.m, f[0] - 20, y), b = M.ap(g.m, f[2] + 20, y);
          od += `<path d="M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}" class="bl"${NS} pointer-events="none"/>`;
          const xh = y - (rec.asc * 0.55) * k; const a2 = M.ap(g.m, f[0] - 20, xh), b2 = M.ap(g.m, f[2] + 20, xh);
          od += `<path d="M${r2(a2[0])} ${r2(a2[1])}L${r2(b2[0])} ${r2(b2[1])}" class="bl"${NS} opacity=".35" pointer-events="none"/>`;
        }
        // rhombic nuqta scale (pen width ~ 1/8 em), 5 dots high, left of the text
        const nq = o.size * 0.13; const y0 = (L.lines[0].base - L.H / 2) * k; let d = '';
        for (let i = 0; i < 5; i++) {
          const cx = f[0] - 40 - (i % 2) * nq * 0.35, cy = y0 - nq / 2 - i * nq;
          const pts = [[cx, cy - nq / 2], [cx + nq / 2, cy], [cx, cy + nq / 2], [cx - nq / 2, cy]].map(p => M.ap(g.m, p[0], p[1]));
          d += 'M' + pts.map(p => r2(p[0]) + ' ' + r2(p[1])).join('L') + 'Z';
        }
        od += `<path d="${d}" fill="#2ea8ff" opacity=".45" pointer-events="none"/>`;
      }
    }
    if (doc.guides && doc.guides.length && S.showGL !== false) for (const gd of doc.guides) od += `<path d="${guidePath(gd, doc.w, doc.h)}" class="uguide" fill="none"${NS} pointer-events="none"/>`;
    for (const sl of snapLines) od += `<path d="${sl}" class="snapline"${NS} pointer-events="none"/>`;
    const S2 = (p) => { const q = toScreen(p); return r2(q[0]) + ' ' + r2(q[1]); };
    const handle = (p, kind, cls, r) => { const q = toScreen(p); return `<circle cx="${r2(q[0])}" cy="${r2(q[1])}" r="${r || 6}" class="${cls || 'h'}" data-h="${kind}"/><circle cx="${r2(q[0])}" cy="${r2(q[1])}" r="16" class="hhit" data-h="${kind}"/>`; };

    const nodeObj = S.nodes && S.level === 'object' && obj(S.nodes.id);
    if (nodeObj && nodeObj.type === 'path' && NC(nodeObj)) {
      os += nodeOverlay(nodeObj, toScreen);
    } else if (S.level === 'object') {
      const objs = selObjs().filter(o => o.visible !== false);
      if (objs.length === 1) {
        const o = objs[0];
        const g = o.type === 'text' && !LQ.fontReady(o.font) ? null : LQ.docGeometry(o);
        if (g) {
          const c = g.corners;
          os += `<path d="M${c.map(S2).join('L')}Z" class="selbox" pointer-events="none"/>`;
          if (!o.locked) {
            const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            c.forEach((p, i) => { os += handle(p, 'sc' + i); });
            os += handle(mid(c[1], c[2]), 'sx', 'h', 5) + handle(mid(c[3], c[0]), 'sx', 'h', 5);
            os += handle(mid(c[0], c[1]), 'sy', 'h', 5) + handle(mid(c[2], c[3]), 'sy', 'h', 5);
            const top = toScreen(mid(c[0], c[1])), ctr = toScreen([o.x, o.y]);
            let nx = top[0] - ctr[0], ny = top[1] - ctr[1]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
            const rp = [top[0] + nx * 30, top[1] + ny * 30];
            os += `<path d="M${r2(top[0])} ${r2(top[1])}L${r2(rp[0])} ${r2(rp[1])}" class="selbox" pointer-events="none"/>`;
            os += `<circle cx="${r2(rp[0])}" cy="${r2(rp[1])}" r="7" class="hrot" data-h="rot"/><circle cx="${r2(rp[0])}" cy="${r2(rp[1])}" r="18" class="hhit" data-h="rot"/>`;
          }
        }
      } else if (objs.length > 1) {
        const bb = selBBox();
        if (bb) os += `<path d="M${S2([bb[0], bb[1]])}L${S2([bb[2], bb[1]])}L${S2([bb[2], bb[3]])}L${S2([bb[0], bb[3]])}Z" class="selbox" pointer-events="none"/>`;
        for (const o of objs) { const g = LQ.docGeometry(o); if (g) os += `<path d="M${g.corners.map(S2).join('L')}Z" class="selbox2" pointer-events="none"/>`; }
        if (bb && objs.some(o => !o.locked)) {
          [[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]]].forEach((p, i) => { os += handle(p, 'msc' + i); });
          const tp = toScreen([(bb[0] + bb[2]) / 2, bb[1]]); os += `<path d="M${r2(tp[0])} ${r2(tp[1])}V${r2(tp[1] - 30)}" class="selbox" pointer-events="none"/><circle cx="${r2(tp[0])}" cy="${r2(tp[1] - 30)}" r="7" class="hrot" data-h="mrot"/><circle cx="${r2(tp[0])}" cy="${r2(tp[1] - 30)}" r="18" class="hhit" data-h="mrot"/>`;
        }
      }
      // aim a gradient with two dots on the page
      const go = S.tab === 'style' && objs.length === 1 && !objs[0].locked && objs[0].type !== 'image' && objs[0], gs = go && LQ.style(go).fill, gg = gs && (gs.t === 'grad' || gs.t === 'radial') && gs.scope !== 'letter' && (go.type !== 'text' || LQ.fontReady(go.font)) && LQ.docGeometry(go);
      if (gg && gg.bbox) { const l = LQ.fillLine(gs, gg.bbox), a = toScreen([l[0], l[1]]).map(r2), b = toScreen([l[2], l[3]]).map(r2); os += `<path d="M${a.join(' ')}L${b.join(' ')}" class="gline" pointer-events="none"/>` + [a, b].map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="7" class="gdot" data-h="grad${i}"/><circle cx="${q[0]}" cy="${q[1]}" r="16" class="hhit" data-h="grad${i}"/>`).join(''); }
    } else {
      const o = activeText();
      if (o && LQ.fontReady(o.font)) {
        const g = LQ.docGeometry(o);
        if (g) os += `<path d="M${g.corners.map(S2).join('L')}Z" class="selbox2" pointer-events="none"/>`;
        if (S.level === 'glyph' && S.gsel && S.gsel.gis.length) {
          const gis = S.gsel.gis;
          const hp = g.pieces.filter(p => gis.indexOf(p.gi) >= 0).map(p => P.d(p.cmds)).join('');
          od += `<path d="${hp}" class="hl2" pointer-events="none"/><path d="${hp}" class="hl"${NS} pointer-events="none"/>`;
          if (gis.length === 1) {
            const lb = glyphLocalBox(o, gis);
            if (lb) {
              const m = g.m; const cy = (lb[1] + lb[3]) / 2;
              const corners = [[lb[0], lb[1]], [lb[2], lb[1]], [lb[2], lb[3]], [lb[0], lb[3]]].map(p => M.ap(m, p[0], p[1]));
              os += `<path d="M${corners.map(S2).join('L')}Z" class="selbox" stroke-dasharray="3 3" pointer-events="none"/>`;
              os += handle(M.ap(m, lb[0], cy), 'st', 'hst', 7);
              os += handle(corners[1], 'gsc', 'h', 5);
              const tp = toScreen(M.ap(m, (lb[0] + lb[2]) / 2, lb[1]));
              os += `<circle cx="${r2(tp[0])}" cy="${r2(tp[1] - 22)}" r="6" class="hrot" data-h="grot"/><circle cx="${r2(tp[0])}" cy="${r2(tp[1] - 22)}" r="16" class="hhit" data-h="grot"/>`;
            }
          }
        }
        if (S.level === 'part' && S.psel) {
          const hp = g.pieces.filter(p => p.gi === S.psel.gi && p.part === S.psel.part).map(p => P.d(p.cmds)).join('');
          od += `<path d="${hp}" class="hl2" pointer-events="none"/><path d="${hp}" class="hl"${NS} pointer-events="none"/>`;
        }
      }
    }
    if (penLive && penLive.length) {
      const pw = penWidth();
      od += `<path d="${P.d(LQ.penOutline(Object.assign({}, S.pen, { w: pw, pts: penLive })))}" fill="${esc(autoInk(LQ.defaultStyle()).fill.c)}" opacity=".85" pointer-events="none"/>`;
    }
    if (X) { const x = X.overlay(); od += x.od; os += x.os; }
    if (marquee) { const a = marquee; od += `<rect x="${Math.min(a[0], a[2])}" y="${Math.min(a[1], a[3])}" width="${Math.abs(a[2] - a[0])}" height="${Math.abs(a[3] - a[1])}" class="marq"${NS}/>`; }
    $('#ovd').innerHTML = od;
    $('#ov').innerHTML = os;
    renderQuickbar();
  }
  function selBBox() {
    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const o of selObjs()) { const g = (o.type !== 'text' || LQ.fontReady(o.font)) && LQ.docGeometry(o); if (g) P.bbox([['M', ...g.corners[0]], ['L', ...g.corners[1]], ['L', ...g.corners[2]], ['L', ...g.corners[3]]], bb); }
    return isFinite(bb[0]) ? bb : null;
  }

  /* quick floating bar */
  function qb(icon, title, fn, text) { return h('button', { class: 'btn sm', title, dir: 'ltr', on: { click: fn } }, icon ? ic(icon) : null, text || null); }
  function renderQuickbar() {
    const q = $('#quickbar'); q.innerHTML = '';
    if (S.nodes && obj(S.nodes.id)) {
      q.append(qb(null, t('delNode'), delNode, t('delNode')), qb(null, t('smoothNode'), smoothNode, t('smoothNode')), qb(null, t('cornerNode'), cornerNode, t('cornerNode')), qb(null, t('done'), () => { S.nodes = null; render(); renderPanel(); }, '✓ ' + t('done')));
    } else if (S.level === 'object' && S.sel.length) {
      q.append(qb('copy', t('duplicate'), duplicate), qb('mirror', t('mirrorCopy'), mirrorCopy), qb('up', t('toFront'), () => reorder(1)), qb('down', t('toBack'), () => reorder(-1)));
      const o = one(); if (o && o.type === 'text') q.append(qb(null, t('lvlGlyphTip'), () => { setLevel('glyph'); }, t('lvlGlyph')));
      q.append(qb('trash', t('del'), delSel));
    } else if (S.level === 'glyph' && S.gsel && S.gsel.gis.length) {
      q.append(qb(null, t('prev'), () => stepGlyph(-1), '›'), qb(null, t('next'), () => stepGlyph(1), '‹'),
        qb(null, t('kashida') + ' −', () => kashida(-60), 'ـ−'), qb(null, t('kashida') + ' +', () => kashida(60), 'ـ+'), qb('reset', t('resetLetter'), resetLetter));
    } else if (S.level === 'part' && S.psel) {
      q.append(qb('reset', t('resetLetter'), resetPart), qb('eyeoff', t('hide'), () => { editPart(pv => { pv.hide = true; }); S.psel = null; changed(true); }));
    }
  }

  /* ---------- selection helpers ---------- */
  function select(ids, add) {
    if (add) { for (const id of ids) { const grp = withGroups([id]); if (S.sel.indexOf(id) >= 0) S.sel = S.sel.filter(x => grp.indexOf(x) < 0); else for (const x of grp) if (S.sel.indexOf(x) < 0) S.sel.push(x); } }
    else S.sel = withGroups(ids);
    render(); renderPanel();
  }
  function setLevel(l) {
    if (S.level === l) return;
    const o1 = one(); const cur = (l !== 'object' && o1 && o1.type !== 'text' ? null : o1) || activeText() || (l !== 'object' ? S.doc.objects.slice().reverse().find(o => o.type === 'text' && !o.locked && o.visible !== false) : null);
    S.level = l;
    if (l === 'object') { if (cur) S.sel = [cur.id]; S.gsel = null; S.psel = null; }
    else if (cur && cur.type === 'text') { S.gsel = S.gsel && S.gsel.id === cur.id ? S.gsel : { id: cur.id, gis: [] }; S.psel = l === 'part' ? (S.psel && S.psel.id === cur.id ? S.psel : null) : null; S.sel = [cur.id]; }
    else { S.gsel = null; S.psel = null; }
    document.querySelectorAll('#levelSeg button').forEach(b => b.classList.toggle('on', b.dataset.level === l));
    const st = stage(); st.classList.toggle('lvl-glyph', l === 'glyph'); st.classList.toggle('lvl-part', l === 'part');
    if (l === 'glyph') hint(t('hintGlyph')); else if (l === 'part') hint(t('hintPart'));
    if (l === 'glyph' && S.tab === 'layers') S.tab = 'props';
    render(); renderPanel();
  }
  function setTool(tl) { window.LQStats && LQStats.feature('tool_'+tl);
    S.tool = tl;
    document.querySelectorAll('#toolbar [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tl));
    stage().classList.toggle('tool-hand', tl === 'hand');
    if (tl !== 'bez' && X && X.bezActive()) X.bezFinish(false);
    stage().classList.toggle('tool-pen', tl === 'pen' || tl === 'bez' || tl === 'cut' || tl === 'fold');
    if (tl === 'hand') hint(t('hintHand'));
    if (!S.doc) return;
    if (tl === 'bez' || tl === 'cut' || tl === 'fold') { if (S.level !== 'object') setLevel('object'); if (tl === 'bez') S.sel = []; S.nodes = null; S.tab = 'props'; hint(t(tl === 'bez' ? 'hintBez' : tl === 'cut' ? 'hintCut' : 'hintFold')); render(); renderPanel(); }
    else if (tl === 'pen') { if (S.level !== 'object') setLevel('object'); S.nodes = null; hint(t('hintPen')); render(); renderPanel(); }
    else renderPanel();
  }

  /* ---------- glyph/part edits ---------- */
  function glyphCount(o) { const L = LQ.layoutText(o); return L ? L.glyphs.length : 0; }
  function editGlyphs(fn) {
    const o = activeText(); if (!o || !S.gsel) return;
    for (const gi of S.gsel.gis) { const v = o.ov[gi] = o.ov[gi] || {}; fn(v, gi, o); cleanOv(o, gi); }
  }
  function cleanOv(o, gi) {
    const v = o.ov[gi]; if (!v) return;
    for (const k in v) { if (v[k] === 0 && k !== 'gid' && k !== 'kb' || v[k] == null || v[k] === false || (k === 's' && v[k] === 1)) delete v[k]; }
    if (v.parts) { for (const pk in v.parts) { const pv = v.parts[pk]; for (const k in pv) if (pv[k] === 0 || pv[k] == null || pv[k] === false || (k === 's' && pv[k] === 1)) delete pv[k]; if (!Object.keys(pv).length) delete v.parts[pk]; } if (!Object.keys(v.parts).length) delete v.parts; }
    if (!Object.keys(v).length) delete o.ov[gi];
  }
  function editPart(fn) {
    const o = activeText(); if (!o || !S.psel) return;
    const v = o.ov[S.psel.gi] = o.ov[S.psel.gi] || {}; v.parts = v.parts || {};
    const pv = v.parts[S.psel.part] = v.parts[S.psel.part] || {};
    fn(pv); cleanOv(o, S.psel.gi);
  }
  function stepGlyph(d) {
    const o = activeText(); if (!o) return;
    const n = glyphCount(o); if (!n) return;
    const g = LQ.docGeometry(o); const info = g ? g.ginfo : [];
    let cur = S.gsel && S.gsel.gis.length ? S.gsel.gis[S.gsel.gis.length - 1] : -1;
    for (let i = 0; i < n; i++) { cur = (cur + d + n) % n; if (info[cur] && !info[cur].empty && !info[cur].mark) break; }
    S.gsel = { id: o.id, gis: [cur] }; render(); renderPanel();
  }
  function kashida(d) { const o = activeText(); if (!o || !S.gsel || !S.gsel.gis.length) return; pushUndo(); editGlyphs(v => { v.st = Math.max(0, (v.st || 0) + d); }); changed(true); }
  function resetLetter() { const o = activeText(); if (!o || !S.gsel) return; pushUndo(); for (const gi of S.gsel.gis) delete o.ov[gi]; changed(true); }
  function resetPart() { const o = activeText(); if (!o || !S.psel) return; pushUndo(); const v = o.ov[S.psel.gi]; if (v && v.parts) { delete v.parts[S.psel.part]; cleanOv(o, S.psel.gi); } changed(true); }

  /* ---------- object actions ---------- */
  function addObject(o, keepSel) { fixObj(o); S.doc.objects.push(o); if (!keepSel) { S.sel = [o.id]; if (S.level !== 'object') setLevel('object'); } return o; }
  function addText() { window.LQStats && LQStats.feature('add_text');
    pushUndo();
    const last = S.doc.objects.slice().reverse().find(o => o.type === 'text');
    const size = Math.round(Math.min(S.doc.w, S.doc.h) / 7);
    // find a free spot so a new text never lands on top of an existing one
    let y = S.doc.h / 2;
    const boxes = S.doc.objects.map(q => { let g = null; try { g = (q.type !== 'text' || LQ.fontReady(q.font)) && LQ.docGeometry(q); } catch (e) { g = null; }
      if (g && g.corners) { const xs = g.corners.map(c => c[0]), ys = g.corners.map(c => c[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
      const r = (q.size || size) * 0.8 * Math.abs(q.sy || 1); return q.y != null ? [(q.x || 0) - r * 2, q.y - r, (q.x || 0) + r * 2, q.y + r] : null; }).filter(b => b && b.every(isFinite));
    const busy = (yy) => boxes.some(b => b[1] < yy + size * 0.7 && b[3] > yy - size * 0.7 && b[0] < S.doc.w * 0.85 && b[2] > S.doc.w * 0.15);
    for (let k = 1, step = size * 1.25; busy(y) && k < 12; k++) { const c = S.doc.h / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step; if (c > size * 0.6 && c < S.doc.h - size * 0.6) y = c; }
    let x = S.doc.w / 2;
    if (busy(y)) { const k = (S.doc.objects.length % 6) + 1; y = S.doc.h / 2 + k * size * 0.35; x = S.doc.w / 2 + k * size * 0.35; }
    const o = addObject(textObj({ x, y, font: S.defFont && LQ.catalog().some(f => f.id === S.defFont) ? S.defFont : last ? last.font : 'amiri', size }));
    ensureFont(o.font);
    changed(true); S.tab = 'props'; renderPanel(); openPanel();
    setTimeout(() => { const ta = $('#tabBody textarea'); if (ta) { ta.focus(); ta.select(); } }, 50);
    return o;
  }
  function duplicate() {
    const objs = selObjs(); if (!objs.length) return toast(t('nothingSel'));
    pushUndo(); const ids = [];
    const copies = objs.map(o => { const c = clone(o); c.id = newId(); c.x += 30; c.y += 30; c.locked = false; return c; }); regroupIds(copies);
    for (const c of copies) { S.doc.objects.push(c); ids.push(c.id); }
    S.sel = ids; changed(true); toast(t('dupDone'));
  }
  function delSel() {
    if (S.level === 'part' && S.psel) { pushUndo(); editPart(pv => { pv.hide = true; }); S.psel = null; return changed(true); }
    if (S.level === 'glyph' && S.gsel && S.gsel.gis.length) { pushUndo(); editGlyphs(v => { v.hide = true; }); S.gsel.gis = []; return changed(true); }
    const ids = S.sel.filter(id => { const o = obj(id); return o && !o.locked; }); if (!ids.length) return;
    pushUndo(); S.doc.objects = S.doc.objects.filter(o => ids.indexOf(o.id) < 0); S.sel = []; changed(true); toast(t('deleted'));
  }
  function mirrorCopy() {
    const o = one(); if (!o) return toast(t('nothingSel'));
    pushUndo(); const g = LQ.docGeometry(o); const w = g && g.bbox ? g.bbox[2] - g.bbox[0] : 200;
    const c = clone(o); c.id = newId(); c.fx = !o.fx; c.x = o.x - w - 10; c.locked = false; S.doc.objects.push(c); S.sel = [o.id, c.id]; changed(true);
  }
  function reorder(d) {
    const ids = S.sel; if (!ids.length) return; pushUndo();
    const a = S.doc.objects, picked = a.filter(o => ids.indexOf(o.id) >= 0), rest = a.filter(o => ids.indexOf(o.id) < 0);
    S.doc.objects = d > 0 ? rest.concat(picked) : picked.concat(rest); changed(true);
  }
  function moveLayer(id, d) {
    const a = S.doc.objects, i = a.findIndex(o => o.id === id), j = i + d; if (i < 0 || j < 0 || j >= a.length) return;
    pushUndo(); [a[i], a[j]] = [a[j], a[i]]; changed(true);
  }
  function centerSel() {
    const bb = selBBox(); if (!bb) return; pushUndo();
    const dx = S.doc.w / 2 - (bb[0] + bb[2]) / 2, dy = S.doc.h / 2 - (bb[1] + bb[3]) / 2;
    for (const o of selObjs()) { o.x += dx; o.y += dy; } changed(true);
  }
  function toPath() {
    const objs = selObjs().filter(o => o.type === 'text' || o.type === 'shape'); if (!objs.length) return toast(t('nothingSel'));
    pushUndo(); const ids = [];
    for (const o of objs) {
      const g = LQ.docGeometry(o); if (!g || !g.bbox) continue;
      const by = new Map(); for (const p of g.pieces) { const k = JSON.stringify(p.fill || p.color || 0); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
      const gid = o.group || (by.size > 1 ? newId() : null), news = [];
      for (const ps of by.values()) {
        const bb = LQ.piecesBBox(ps), cx = r2((bb[0] + bb[2]) / 2), cy = r2((bb[1] + bb[3]) / 2), st = clone(o.style || LQ.defaultStyle());
        if (ps[0].fill) st.fill = Object.assign(LQ.defaultStyle().fill, clone(ps[0].fill)); else if (ps[0].color) st.fill = Object.assign(LQ.style(o).fill, { t: 'solid', c: ps[0].color });
        const n = { id: newId(), type: 'path', name: (o.type === 'text' ? o.text.slice(0, 18) : t('tShape')) + ' ✦', cmds: [].concat(...ps.map(p => P.map(p.cmds, (x, y) => [x - cx, y - cy]))), x: cx, y: cy, rot: 0, sx: 1, sy: 1, style: st, visible: true };
        if (gid) n.group = gid; news.push(n); ids.push(n.id);
      }
      S.doc.objects.splice(S.doc.objects.indexOf(o), 1, ...news);
    }
    S.sel = ids; changed(true); toast(t('convertDone'));
  }
  function splitWords() {
    const o = one(); if (!o || o.type !== 'text') return toast(t('nothingSel'));
    const g = LQ.textGeometry(o); if (!g) return;
    const L = g.layout; const m = LQ.objMatrix(o); const lines = String(o.text).split('\n');
    const parts = [];
    lines.forEach((ln, li) => {
      let i = 0;
      for (const w of ln.split(' ')) {
        const a = i, b = i + w.length; i = b + 1; if (!w.trim()) continue;
        const gis = L.glyphs.filter(x => x.line === li && x.cl >= a && x.cl < b).map(x => x.i);
        const bb = LQ.piecesBBox(g.pieces, p => gis.indexOf(p.gi) >= 0); if (!bb) continue;
        const c = M.ap(m, (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2);
        parts.push({ w, c });
      }
    });
    if (parts.length < 2) return;
    pushUndo(); const idx = S.doc.objects.indexOf(o); const ids = [];
    const news = parts.map(p => { const n = clone(o); n.id = newId(); n.text = p.w; n.ov = {}; n.x = p.c[0]; n.y = p.c[1]; n.path = { type: 'none', r: 300, start: 0, amp: 40, len: 400 }; ids.push(n.id); return n; });
    S.doc.objects.splice(idx, 1, ...news); S.sel = ids; changed(true); toast(t('splitDone'));
  }
  function copySel() { const objs = selObjs(); if (objs.length) S.clip = clone(objs); }
  function pasteClip() {
    if (!S.clip) return; pushUndo(); const ids = [];
    const copies = S.clip.map(c0 => { const c = clone(c0); c.id = newId(); c.x += 24; c.y += 24; return c; }); regroupIds(copies);
    for (const c of copies) { S.doc.objects.push(c); ids.push(c.id); }
    S.clip = S.clip.map(c => Object.assign(clone(c), { x: c.x + 24, y: c.y + 24 }));
    S.sel = ids; if (S.level !== 'object') setLevel('object'); changed(true);
  }

  /* ---------- groups ---------- */
  function withGroups(ids) {
    const out = ids.slice();
    for (const id of ids) { const o = obj(id); if (o && o.group) for (const x of S.doc.objects) if (x.group === o.group && out.indexOf(x.id) < 0) out.push(x.id); }
    return out;
  }
  function regroupIds(list) { const map = {}; for (const c of list) if (c.group) c.group = map[c.group] = map[c.group] || newId(); }
  function groupSel() {
    const objs = selObjs(); if (objs.length < 2) return toast(t('groupNeed2'));
    pushUndo(); const gid = newId(); for (const o of objs) o.group = gid;
    // keep the group's members next to each other in the stack, at the top-most member's place
    const idx = objs.map(o => S.doc.objects.indexOf(o)); const top = Math.max(...idx);
    const rest = S.doc.objects.filter(o => objs.indexOf(o) < 0); const at = rest.indexOf(S.doc.objects[top + 1] || null);
    const ordered = objs.slice().sort((a, b) => S.doc.objects.indexOf(a) - S.doc.objects.indexOf(b));
    rest.splice(at < 0 ? rest.length : at, 0, ...ordered); S.doc.objects = rest;
    changed(true); toast(t('grouped'));
  }
  function ungroupSel() {
    const objs = selObjs().filter(o => o.group); if (!objs.length) return toast(t('noGroup'));
    pushUndo(); for (const o of objs) delete o.group; changed(true); toast(t('ungrouped'));
  }

  /* ---------- boolean operations and offset path (Paper.js, MIT) ---------- */
  let paperReady = null;
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); }); }
  function ensurePaper() {
    if (!paperReady) paperReady = loadScript('js/vendor/paper-core.min.js').then(() => loadScript('js/vendor/paperjs-offset.min.js')).then(() => {
      const c = document.createElement('canvas'); c.width = c.height = 1; window.paper.setup(c); return window.paper;
    });
    return paperReady;
  }
  function objToPaper(pp, o) {
    const g = LQ.docGeometry(o); if (!g) return null;
    const d = g.pieces.map(p => P.d(p.cmds)).join(' '); if (!d.trim()) return null;
    const item = pp.PathItem.create(d); item.fillRule = 'nonzero';
    // resolve self-overlaps first (letters that touch, dots over bodies), so every operation sees one clean shape
    return item.unite ? item.unite(new pp.Path(), { insert: false }) || item : item;
  }
  function paperToObj(pp, item, src, name) {
    const cmds = P.parse(item.pathData || ''); if (!cmds.length) return null;
    const bb = P.bbox(cmds); const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
    return { id: newId(), type: 'path', name, cmds: P.map(cmds, (x, y) => [r2(x - cx), r2(y - cy)]), x: r2(cx), y: r2(cy), rot: 0, sx: 1, sy: 1, style: clone(src.style || LQ.defaultStyle()), visible: true };
  }
  async function booleanOp(kind) { window.LQStats && LQStats.feature('bool_'+kind);
    const objs = selObjs().filter(o => o.type !== 'image').sort((a, b) => S.doc.objects.indexOf(a) - S.doc.objects.indexOf(b));
    if (objs.length < (kind === 'unite' ? 1 : 2)) return toast(t('boolNeed2'));
    let pp; try { pp = await ensurePaper(); } catch (e) { return toast(t('boolFail')); }
    const items = objs.map(o => objToPaper(pp, o)).filter(Boolean); if (items.length !== objs.length) return toast(t('boolFail'));
    let res = items[0];
    try {
      if (kind === 'unite') for (let i = 1; i < items.length; i++) res = res.unite(items[i], { insert: false });
      else if (kind === 'subtract') { let front = items[1]; for (let i = 2; i < items.length; i++) front = front.unite(items[i], { insert: false }); res = res.subtract(front, { insert: false }); }
      else if (kind === 'intersect') for (let i = 1; i < items.length; i++) res = res.intersect(items[i], { insert: false });
      else if (kind === 'exclude') for (let i = 1; i < items.length; i++) res = res.exclude(items[i], { insert: false });
    } catch (e) { console.error(e); return toast(t('boolFail')); }
    const n = paperToObj(pp, res, objs[0], t('bool_' + kind));
    if (!n) { toast(t('boolEmpty')); return; }
    pushUndo();
    const at = S.doc.objects.indexOf(objs[objs.length - 1]);
    S.doc.objects.splice(at + 1, 0, n); fixObj(n);
    S.doc.objects = S.doc.objects.filter(o => objs.indexOf(o) < 0);
    S.sel = [n.id]; changed(true); toast(t('boolDone'));
  }
  async function offsetPath(dist) { window.LQStats && LQStats.feature('offset');
    const objs = selObjs().filter(o => o.type !== 'image'); if (!objs.length) return toast(t('nothingSel'));
    let pp; try { pp = await ensurePaper(); } catch (e) { return toast(t('boolFail')); }
    const off = window.paperjsOffset; const ids = []; const news = [];
    for (const o of objs) {
      const it = objToPaper(pp, o); if (!it) continue;
      let r = null; try { r = off.offset(it, dist, { join: 'round', insert: false }); } catch (e) { console.error(e); }
      if (!r) continue;
      const n = paperToObj(pp, r, o, objLabel(o) + ' ⧉'); if (!n) continue;
      if (dist > 0) n.style = Object.assign(clone(n.style), { fill: Object.assign(LQ.defaultStyle().fill, { c: S.offColor || '#e8772e' }) });
      news.push([o, n]);
    }
    if (!news.length) return toast(t('boolFail'));
    pushUndo();
    for (const [o, n] of news) { const i = S.doc.objects.indexOf(o); S.doc.objects.splice(dist > 0 ? i : i + 1, 0, n); fixObj(n); ids.push(n.id); }
    S.sel = ids; changed(true); toast(t('offsetDone'));
  }
  function vectorSection(objs) {
    const n = objs.filter(o => o.type !== 'image').length; if (!n) return null;
    if (S.offD == null) S.offD = 12;
    return sec(t('vecSec'), h('div', { class: 'note', text: n > 1 ? t('boolHint') : t('offsetHint') }),
      n > 1 ? h('div', { class: 'btns' },
        btn(t('bool_unite'), () => booleanOp('unite'), 'sm'), btn(t('bool_subtract'), () => booleanOp('subtract'), 'sm'),
        btn(t('bool_intersect'), () => booleanOp('intersect'), 'sm'), btn(t('bool_exclude'), () => booleanOp('exclude'), 'sm')) :
        h('div', { class: 'btns' }, btn(t('bool_unite1'), () => booleanOp('unite'), 'sm')),
      slider2(t('offsetDist'), S.offD, -60, 120, 1, v => { S.offD = v; }),
      h('div', { class: 'btns' }, btn(t('offsetPath'), () => offsetPath(S.offD || 0), 'sm or')), X.shapeOps(n),
      n > 1 ? h('div', { class: 'btns' }, objs.some(o => o.kufi) ? btn(t('kfEdit'), () => X.openKufi(objs.find(o => o.kufi)), 'sm or', 'grid') : null, btn(t('group'), groupSel, 'sm'), objs.some(o => o.group) ? btn(t('ungroup'), ungroupSel, 'sm') : null) :
        (objs[0].group ? h('div', { class: 'btns' }, btn(t('ungroup'), ungroupSel, 'sm')) : null));
  }

  /* ---------- reed pen (qalam) ---------- */
  let penLive = null;
  /* a stylus adds its pressure as a third value (thinner when pressed lightly) */
  function penPt(e, pd) { return e.pointerType === 'pen' && e.pressure > 0 ? [pd[0], pd[1], Math.round(e.pressure * 100) / 100] : pd; }
  function penWidth() { return S.pen.w || Math.max(2, Math.round(Math.min(S.doc.w, S.doc.h) * 0.025)); }
  function savePen() { try { localStorage.setItem('lq.pen', JSON.stringify(S.pen)); } catch (e) { /* ignore */ } }
  function finishPen(pts) {
    if (!pts || !pts.length) return render();
    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of pts) { bb[0] = Math.min(bb[0], p[0]); bb[1] = Math.min(bb[1], p[1]); bb[2] = Math.max(bb[2], p[0]); bb[3] = Math.max(bb[3], p[1]); }
    const cx = r2((bb[0] + bb[2]) / 2), cy = r2((bb[1] + bb[3]) / 2);
    const pen = { pts: pts.map(p => p.length > 2 ? [r2(p[0] - cx), r2(p[1] - cy), p[2]] : [r2(p[0] - cx), r2(p[1] - cy)]), w: penWidth(), a: S.pen.a, ts: S.pen.ts, te: S.pen.te, sm: S.pen.sm };
    pushUndo();
    const n = { id: newId(), type: 'path', name: t(pts.length < 3 ? 'penDot' : 'penStroke'), pen, x: cx, y: cy, rot: 0, sx: 1, sy: 1, style: autoInk(LQ.defaultStyle()), visible: true };
    S.doc.objects.push(n); fixObj(n); S.sel = [n.id];
    changed(true);
  }
  function penSection(o) {
    const pen = o ? o.pen : S.pen;
    const sl = (label, val, a, b, st, fn) => o ? slider(label, val, a, b, st, v => { fn(o.pen, v); fn(S.pen, v); savePen(); })
      : slider2(label, val, a, b, st, v => { fn(S.pen, v); savePen(); });
    return sec(t('penSec'), h('div', { class: 'note', text: t('penHint') }),
      sl(t('nibWidth'), o ? pen.w : penWidth(), 1, 400, 1, (p, v) => { p.w = v; }),
      sl(t('nibAngle'), pen.a == null ? 70 : pen.a, -90, 90, 1, (p, v) => { p.a = v; }),
      sl(t('taperStart'), pen.ts || 0, 0, 0.5, 0.01, (p, v) => { p.ts = v; }),
      sl(t('taperEnd'), pen.te || 0, 0, 0.5, 0.01, (p, v) => { p.te = v; }),
      sl(t('smoothing'), pen.sm == null ? 2 : pen.sm, 0, 3, 1, (p, v) => { p.sm = v; }),
      h('div', { class: 'row' }, h('label', { text: t('nibPreset') }), chips([['45', '45°'], ['60', '60°'], ['70', '70°'], ['80', '80°']], String(pen.a == null ? 70 : pen.a), (v) => { if (o) { pushUndo(); o.pen.a = +v; } S.pen.a = +v; savePen(); changed(true); })),
      o ? null : h('div', { class: 'btns' }, btn(t('penDone'), () => setTool('select'), 'sm', 'cursor')));
  }
  function pathProps(o) {
    const out = [];
    if (o.pen) out.push(penSection(o));
    if (o.sp) out.push(X.brushSection(o));
    if (o.kufi) out.push(h('div', { class: 'btns' }, btn(t('kfEdit'), () => X.openKufi(o), 'sm or', 'grid')));
    out.push(sec(t('nodesSec'), h('div', { class: 'note', text: t('nodesHint') }), h('div', { class: 'btns' },
      btn(S.nodes && S.nodes.id === o.id ? t('done') : t('editNodes'), () => { if (S.nodes && S.nodes.id === o.id) S.nodes = null; else startNodes(o); render(); renderPanel(); }, 'sm' + (S.nodes && S.nodes.id === o.id ? ' on' : '')))));
    if (S.nodes && S.nodes.id === o.id && !o.sp) out.push(X.nodeSection());
    return out;
  }
  /* ---------- Bézier node editing for outline (path) objects ---------- */
  const NC = (o) => o.sp ? o.sp.cmds : o.cmds;
  function startNodes(o) {
    if (o.pen) { pushUndo(); o.cmds = LQ.penOutline(o.pen).map(c => c.map((v, i) => i ? r2(v) : v)); delete o.pen; delete o.sp; }
    if (S.tool === 'pen') setTool('select');
    S.nodes = { id: o.id, ci: 0, k: -1 }; S.sel = [o.id]; hint(t('hintNodes'));
  }
  function contourOf(cmds, k) { let s = 0; for (let i = 0; i <= k && i < cmds.length; i++) if (cmds[i][0] === 'M') s = i; let e = s; for (let i = s + 1; i < cmds.length && cmds[i][0] !== 'M'; i++) if (cmds[i][0] !== 'Z') e = i; return [s, e]; }
  const anchorOf = (c) => c.length >= 3 ? [c[c.length - 2], c[c.length - 1]] : null;
  function pickNode(o, pd) {
    const l = M.ap(M.inv(LQ.objMatrix(o)), pd[0], pd[1]); let best = -1, bd = Infinity;
    NC(o).forEach((c, i) => { const a = anchorOf(c); if (!a) return; const d = Math.hypot(a[0] - l[0], a[1] - l[1]); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { S.nodes.k = best; S.nodes.ci = contourOf(NC(o), best)[0]; }
  }
  function moveNode(cmds, k, j, dx, dy, brk) {
    const c = cmds[k]; if (!c) return cmds;
    const sh = (cc, i) => { if (cc && cc.length > i + 1) { cc[i] += dx; cc[i + 1] += dy; } };
    const [s, e] = contourOf(cmds, k), z0 = anchorOf(cmds[s]), z1 = anchorOf(cmds[e]), loop = e > s && Math.hypot(z0[0] - z1[0], z0[1] - z1[1]) < 1e-6;
    if (j === 1 || j === 2) { // the partner handle turns with it when the point is smooth (Alt breaks the pair)
      const ai = j === 1 ? k - 1 : k, a = anchorOf(cmds[ai]), oi = j === 1 ? (ai === s ? (loop ? e : -1) : ai) : (k === e ? (loop ? s + 1 : -1) : k + 1), oc = cmds[oi], p = j === 1 ? 1 : 3, op = j === 1 ? 3 : 1;
      const v0 = [c[p] - a[0], c[p + 1] - a[1]]; sh(c, p); if (brk || !oc || oc[0] !== 'C') return cmds;
      const w0 = [oc[op] - a[0], oc[op + 1] - a[1]], lv = Math.hypot(...v0), lw = Math.hypot(...w0); if (lv < 0.5 || lw < 0.5 || (v0[0] * w0[0] + v0[1] * w0[1]) / (lv * lw) > -0.995) return cmds;
      const v1 = [c[p] - a[0], c[p + 1] - a[1]], l1 = Math.hypot(...v1); if (l1 > 0.5) { oc[op] = a[0] - v1[0] / l1 * lw; oc[op + 1] = a[1] - v1[1] / l1 * lw; } return cmds;
    }
    const moveA = (i) => { const cc = cmds[i]; sh(cc, cc.length - 2); if (cc[0] === 'C') sh(cc, 3); const nx = cmds[i + 1]; if (nx && nx[0] === 'C') sh(nx, 1); };
    const a0 = anchorOf(cmds[s]), ae = anchorOf(cmds[e]);
    const closed = a0 && ae && e > s && Math.hypot(a0[0] - ae[0], a0[1] - ae[1]) < 1e-6;
    moveA(k);
    if (closed && k === s) moveA(e); else if (closed && k === e) moveA(s);
    return cmds;
  }
  function delNode() {
    const o = S.nodes && obj(S.nodes.id); if (!o || S.nodes.k < 0) return toast(t('pickNode'));
    const k = S.nodes.k, c = NC(o)[k]; if (!c || c[0] === 'M' || c[0] === 'Z') return toast(t('pickNode'));
    pushUndo(); NC(o).splice(k, 1); if (o.sp && o.sp.ws) { const w = {}; for (const q in o.sp.ws) if (+q !== k) w[+q > k ? q - 1 : q] = o.sp.ws[q]; o.sp.ws = w; }
    const [s, e] = contourOf(NC(o), Math.min(k, NC(o).length - 1));
    if (e - s < 2) { let z = e + 1; while (z < NC(o).length && NC(o)[z][0] === 'Z') z++; NC(o).splice(s, z - s); }
    S.nodes.k = -1; changed(true);
  }
  /* click on the line itself: a new point there, without changing the shape */
  function addNodeAt(o, pd) {
    const l = M.ap(M.inv(LQ.objMatrix(o)), pd[0], pd[1]), cm = NC(o); let best = null, x = 0, y = 0, sx = 0, sy = 0;
    cm.forEach((c, i) => {
      if (c[0] === 'M') { x = sx = c[1]; y = sy = c[2]; return; } const e = c[0] === 'Z' ? [sx, sy] : anchorOf(c);
      const q = c[0] === 'C' ? c.slice(1) : c[0] === 'Q' ? [x + (c[1] - x) * 2 / 3, y + (c[2] - y) * 2 / 3, e[0] + (c[1] - e[0]) * 2 / 3, e[1] + (c[2] - e[1]) * 2 / 3, ...e] : [x + (e[0] - x) / 3, y + (e[1] - y) / 3, x + (e[0] - x) * 2 / 3, y + (e[1] - y) * 2 / 3, ...e];
      if (Math.hypot(e[0] - x, e[1] - y) > 1e-6) for (let n = 1; n < 40; n++) { const t1 = n / 40, s1 = 1 - t1, px = s1 ** 3 * x + 3 * s1 * s1 * t1 * q[0] + 3 * s1 * t1 * t1 * q[2] + t1 ** 3 * q[4], py = s1 ** 3 * y + 3 * s1 * s1 * t1 * q[1] + 3 * s1 * t1 * t1 * q[3] + t1 ** 3 * q[5], d = Math.hypot(px - l[0], py - l[1]); if (!best || d < best.d) best = { d, i, t: t1, p: [x, y], q, line: c[0] === 'L' || c[0] === 'Z', z: c[0] === 'Z' }; }
      x = e[0]; y = e[1];
    });
    if (!best) return false; const { i, t: u, p, q, line, z } = best, mix = (a, b) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const A = mix(p, [q[0], q[1]]), B = mix([q[0], q[1]], [q[2], q[3]]), C = mix([q[2], q[3]], [q[4], q[5]]), D = mix(A, B), E = mix(B, C), F = mix(D, E);
    pushUndo(); if (line) cm.splice(i, 0, ['L', ...mix(p, [q[4], q[5]])]); else cm.splice(i, 1, ['C', ...A, ...D, ...F], ['C', ...E, ...C, q[4], q[5]]);
    if (o.sp && o.sp.ws) { const w = {}; for (const k in o.sp.ws) w[+k >= i ? +k + 1 : k] = o.sp.ws[k]; o.sp.ws = w; }
    S.nodes.k = i; S.nodes.ci = contourOf(cm, i)[0]; changed(true); return true;
  }
  function cornerNode() {
    const o = S.nodes && obj(S.nodes.id); if (!o || S.nodes.k < 0) return toast(t('pickNode')); const cm = NC(o), k = S.nodes.k, a = anchorOf(cm[k]); if (!a) return; const [s0, e0] = contourOf(cm, k); pushUndo();
    if (cm[k][0] === 'C') { cm[k][3] = a[0]; cm[k][4] = a[1]; } const nk = k === e0 ? s0 + 1 : k + 1, nx = cm[nk]; if (nx && nx[0] === 'C') { nx[1] = a[0]; nx[2] = a[1]; } if (k === s0 && cm[e0][0] === 'C') { const z = anchorOf(cm[e0]); if (Math.hypot(z[0] - a[0], z[1] - a[1]) < 1e-6) { cm[e0][3] = a[0]; cm[e0][4] = a[1]; } }
    changed(true);
  }
  /* make the curve through the selected node smooth: line up its two handles */
  function smoothNode() {
    const o = S.nodes && obj(S.nodes.id); if (!o || S.nodes.k < 0) return toast(t('pickNode'));
    const k = S.nodes.k, c = NC(o)[k], a = anchorOf(c); if (!a) return;
    const [s, e] = contourOf(NC(o), k);
    const prevA = anchorOf(NC(o)[k === s ? e - 1 : k - 1] || NC(o)[s]), nk = k === e ? s + 1 : k + 1, next = NC(o)[nk], nextA = next && anchorOf(next);
    if (!prevA || !nextA) return;
    pushUndo();
    const tx = nextA[0] - prevA[0], ty = nextA[1] - prevA[1], tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl;
    const l1 = Math.hypot(a[0] - prevA[0], a[1] - prevA[1]) / 3, l2 = Math.hypot(nextA[0] - a[0], nextA[1] - a[1]) / 3;
    const toC = (i, p0) => { const cc = NC(o)[i]; if (cc[0] === 'L') { const q = anchorOf(cc); NC(o)[i] = ['C', p0[0] + (q[0] - p0[0]) / 3, p0[1] + (q[1] - p0[1]) / 3, p0[0] + (q[0] - p0[0]) * 2 / 3, p0[1] + (q[1] - p0[1]) * 2 / 3, q[0], q[1]]; } else if (cc[0] === 'Q') { const q = anchorOf(cc); NC(o)[i] = ['C', p0[0] + (cc[1] - p0[0]) * 2 / 3, p0[1] + (cc[2] - p0[1]) * 2 / 3, q[0] + (cc[1] - q[0]) * 2 / 3, q[1] + (cc[2] - q[1]) * 2 / 3, q[0], q[1]]; } };
    const kk = k === s ? e : k;
    if (NC(o)[kk][0] !== 'M') toC(kk, prevA);
    toC(nk, a);
    const ci = NC(o)[kk], cn = NC(o)[nk];
    if (ci[0] === 'C') { ci[3] = a[0] - ux * l1; ci[4] = a[1] - uy * l1; }
    if (cn[0] === 'C') { cn[1] = a[0] + ux * l2; cn[2] = a[1] + uy * l2; }
    changed(true);
  }
  function nodeOverlay(o, toScreen) {
    const m = LQ.objMatrix(o), cm = NC(o); let s = '';
    const scr = (x, y) => toScreen(M.ap(m, x, y));
    const ci = S.nodes.ci, [cs, ce] = contourOf(cm, ci);
    let total = 0; for (const c of cm) if (c.length >= 3) total++;
    // faint anchors on the other contours (tap a contour to edit it)
    if (total < 1500) cm.forEach((c, i) => { if (i >= cs && i <= ce) return; const a = anchorOf(c); if (!a) return; const q = scr(a[0], a[1]); s += `<circle cx="${r2(q[0])}" cy="${r2(q[1])}" r="2.2" class="hn0" pointer-events="none"/>`; });
    const sel = S.nodes.k;
    const ctl = (i, j, ax, ay) => { const c = cm[i]; const q = scr(c[j], c[j + 1]), p = scr(ax, ay); return `<path d="M${r2(p[0])} ${r2(p[1])}L${r2(q[0])} ${r2(q[1])}" class="hcl" pointer-events="none"/><circle cx="${r2(q[0])}" cy="${r2(q[1])}" r="4" class="hc" data-h="nd:${i}:${j === 1 ? 1 : 2}"/><circle cx="${r2(q[0])}" cy="${r2(q[1])}" r="11" class="hhit" data-h="nd:${i}:${j === 1 ? 1 : 2}"/>`; };
    if (sel >= cs && sel <= ce && cm[sel]) {
      const a = anchorOf(cm[sel]); const c = cm[sel];
      if (c[0] === 'C') s += ctl(sel, 3, a[0], a[1]);
      if (c[0] === 'Q') s += ctl(sel, 1, a[0], a[1]);
      const nx = cm[sel + 1] && cm[sel + 1][0] !== 'M' ? sel + 1 : (sel === ce ? cs + 1 : -1);
      if (nx > 0 && cm[nx] && cm[nx][0] === 'C') s += ctl(nx, 1, a[0], a[1]);
      if (sel === cs && cm[ce] && cm[ce][0] === 'C') { const ae = anchorOf(cm[ce]); if (Math.hypot(ae[0] - a[0], ae[1] - a[1]) < 1e-6) s += ctl(ce, 3, a[0], a[1]); }
    }
    for (let i = cs; i <= ce; i++) {
      const a = anchorOf(cm[i]); if (!a) continue;
      if (i === ce && i > cs) { const a0 = anchorOf(cm[cs]); if (Math.hypot(a0[0] - a[0], a0[1] - a[1]) < 1e-6) continue; }
      const q = scr(a[0], a[1]);
      s += `<rect x="${r2(q[0] - 4.5)}" y="${r2(q[1] - 4.5)}" width="9" height="9" class="hn${i === sel ? ' on' : ''}" data-h="nd:${i}:0"/><circle cx="${r2(q[0])}" cy="${r2(q[1])}" r="12" class="hhit" data-h="nd:${i}:0"/>`;
    }
    return s;
  }
  /* turn the selected letters into a free outline you can reshape node by node; the rest of the text stays live */
  function glyphToPath() {
    const o = activeText(); if (!o || !S.gsel || !S.gsel.gis.length) return toast(t('pickLetter'));
    const gis = S.gsel.gis.slice(); const g = LQ.docGeometry(o); if (!g) return;
    const ps = g.pieces.filter(p => gis.indexOf(p.gi) >= 0); if (!ps.length) return toast(t('pickLetter'));
    const bb = LQ.piecesBBox(ps); const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
    const cmds = [].concat(...ps.map(p => P.map(p.cmds, (x, y) => [r2(x - cx), r2(y - cy)])));
    pushUndo();
    const st = clone(o.style || LQ.defaultStyle()); const v0 = o.ov[gis[0]]; if (v0 && v0.color) st.fill = Object.assign({}, st.fill, { t: 'solid', c: v0.color });
    for (const gi of gis) { const v = o.ov[gi] = o.ov[gi] || {}; v.hide = true; }
    const ch = gis.map(gi => (g.ginfo[gi] || {}).ch || '').join('').trim();
    const n = { id: newId(), type: 'path', name: (ch || t('letter')) + ' ✎', cmds, x: r2(cx), y: r2(cy), rot: 0, sx: 1, sy: 1, style: st, visible: true };
    const i = S.doc.objects.indexOf(o); S.doc.objects.splice(i + 1, 0, n); fixObj(n);
    S.level = 'glyph'; setLevel('object'); S.sel = [n.id]; startNodes(n); S.nodes.k = -1;
    changed(true); toast(t('glyphToPathDone'));
  }

  /* ---------- letter-form library: generated forms, the same letter in every open font, and "my glyphs" ---------- */
  const VARIANTS = [
    ['vKashS', { st: 350, kb: 1 }], ['vKashM', { st: 800, kb: 1 }], ['vKashL', { st: 1500, kb: 1.2 }], ['vKashXL', { st: 2400, kb: 1.5 }],
    ['vKashFlat', { st: 1000, kb: 0 }], ['vKashDeep', { st: 1200, kb: 2.6 }], ['vSwash', { st: 1300, kb: 1.6, rot: -8 }], ['vSwash2', { st: 900, kb: 2, w: 1.15, rot: -14 }],
    ['vRaise', { rot: -10 }], ['vRaise2', { rot: -20, w: 1.1 }], ['vDrop', { rot: 9 }],
    ['vWide', { w: 1.35 }], ['vWider', { w: 1.7 }], ['vTall', { h: 1.25 }], ['vShort', { h: 0.8 }], ['vBig', { s: 1.3 }], ['vSmall', { s: 0.78 }],
  ];
  const VKEYS = ['st', 'kb', 'rot', 'w', 'h', 's', 'sp'];
  function svgOf(cmds, yUp, pad) {
    const bb = P.bbox(cmds); if (!isFinite(bb[0])) return '<svg viewBox="0 0 10 10"></svg>';
    const p = pad == null ? Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.08 : pad;
    if (yUp) return `<svg viewBox="${r2(bb[0] - p)} ${r2(-bb[3] - p)} ${r2(bb[2] - bb[0] + 2 * p)} ${r2(bb[3] - bb[1] + 2 * p)}"><path transform="scale(1,-1)" d="${P.d(cmds)}"/></svg>`;
    return `<svg viewBox="${r2(bb[0] - p)} ${r2(bb[1] - p)} ${r2(bb[2] - bb[0] + 2 * p)} ${r2(bb[3] - bb[1] + 2 * p)}"><path d="${P.d(cmds)}"/></svg>`;
  }
  function clusterGis(o, gi) { const L = LQ.layoutText(o); const g = L && L.glyphs.find(x => x.i === gi); if (!g) return [gi]; return L.glyphs.filter(x => x.line === g.line && x.cl === g.cl).map(x => x.i); }
  function variantSection(o, gi) {
    const base = o.ov[gi] || {};
    const grid = h('div', { class: 'alts' });
    const cg = clusterGis(o, gi);
    for (const [key, pv] of VARIANTS) {
      const nv = Object.assign({}, base); for (const k of VKEYS) delete nv[k]; Object.assign(nv, pv);
      const tmp = Object.assign({}, o, { id: 'pv', ov: Object.assign({}, o.ov, { [gi]: nv }), path: { type: 'none' } });
      let cmds = [];
      try { const g = LQ.textGeometry(tmp); cmds = [].concat(...g.pieces.filter(p => cg.indexOf(p.gi) >= 0).map(p => p.cmds)); } catch (e) { /* ignore */ }
      const b = h('button', { class: 'alt', title: t(key), on: { click: () => { pushUndo(); editGlyphs(v => { for (const k of VKEYS) delete v[k]; Object.assign(v, pv); }); changed(true); } } });
      b.innerHTML = svgOf(cmds, false) + `<small>${esc(t(key))}</small>`;
      grid.append(b);
    }
    return sec(t('variantsTitle'), h('div', { class: 'note', text: t('variantsHint') }), grid);
  }
  function clusterForm(rec, line, cl) {
    const sh = LQ.shapeLine(rec, null, line, {}); let pen = 0; const out = [];
    for (const s of sh) { if (s.cl === cl) { const gl = LQ.glyph(rec, null, s.gid); if (!gl.empty) out.push(...P.map(gl.cmds, (x, y) => [x + pen + s.dx, y + s.dy])); } pen += s.ax; }
    return out;
  }
  function fontFormsSection(o, gi) {
    const g = LQ.docGeometry(o); const info = g && g.ginfo[gi]; if (!info || !info.ch || !info.ch.trim()) return null;
    const line = String(o.text).split('\n')[info.line] || '';
    const grid = h('div', { class: 'alts' }); let missing = 0;
    for (const f of LQ.catalog()) {
      if (f.id === o.font) continue;
      if (!LQ.fontReady(f.id)) { missing++; continue; }
      if (LQ.hasChars(f.id, info.ch).length) continue;
      const rec = LQ.fonts[f.id]; let cmds;
      try { cmds = clusterForm(rec, line, info.cl); } catch (e) { continue; }
      if (!cmds.length) continue;
      const b = h('button', { class: 'alt', title: f.name, on: { click: () => useFontForm(o, gi, rec, cmds, f) } });
      b.innerHTML = svgOf(cmds, true) + `<small>${esc(LQ.lang() === 'en' ? f.name : f.ku)}</small>`;
      grid.append(b);
    }
    return sec(t('fontFormsTitle'), h('div', { class: 'note', text: t('fontFormsHint') }), grid,
      missing ? btn(t('loadAllFonts') + ' (' + missing + ')', async (e) => { e.target.disabled = true; await Promise.all(LQ.catalog().map(f => LQ.loadFont(f.id).catch(() => null))); renderPanel(); }, 'sm block') : null);
  }
  function placeForLetter(o, gi, localCmds, name, style) {
    const cg = clusterGis(o, gi); const m = LQ.objMatrix(o);
    const doc = P.mat(localCmds, m); const bb = P.bbox(doc); const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
    for (const k of cg) { const v = o.ov[k] = o.ov[k] || {}; v.hide = true; }
    const n = { id: newId(), type: 'path', name, cmds: P.map(doc, (x, y) => [r2(x - cx), r2(y - cy)]), x: r2(cx), y: r2(cy), rot: 0, sx: 1, sy: 1, style: style || clone(o.style || LQ.defaultStyle()), visible: true };
    S.doc.objects.splice(S.doc.objects.indexOf(o) + 1, 0, n); fixObj(n);
    setLevel('object'); S.sel = [n.id]; changed(true); toast(t('formPlaced'));
  }
  function useFontForm(o, gi, rec, cmds, f) {
    const tg = LQ.textGeometry(o); const L = tg.layout; const cg = clusterGis(o, gi);
    const ob = LQ.piecesBBox(tg.pieces, p => cg.indexOf(p.gi) >= 0); if (!ob) return;
    const g = L.glyphs.find(x => x.i === gi); const kk = o.size / rec.upm; const fb = P.bbox(cmds);
    const local = P.map(cmds, (x, y) => [ob[2] + (x - fb[2]) * kk, g.py - y * kk]);
    const ch = (LQ.docGeometry(o).ginfo[gi] || {}).ch || '';
    pushUndo(); placeForLetter(o, gi, local, ch + ' · ' + f.name);
  }
  function myGlyphs() { try { return JSON.parse(localStorage.getItem('lq.myglyphs') || '[]'); } catch (e) { return []; } }
  function setMyGlyphs(list) { try { localStorage.setItem('lq.myglyphs', JSON.stringify(list)); return true; } catch (e) { toast(t('libFull')); return false; } }
  function normGlyph(cmds) {
    const bb = P.bbox(cmds); if (!isFinite(bb[0])) return null;
    const k = 1000 / Math.max(1, bb[2] - bb[0], bb[3] - bb[1]); const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
    return cmds.map(c => c.length < 3 ? c.slice() : [c[0]].concat(c.slice(1).map((v, i) => Math.round((i % 2 ? v - cy : v - cx) * k * 10) / 10)));
  }
  function addToMyGlyphs(cmds, name) {
    const n = normGlyph(cmds); if (!n || !n.length) return toast(t('nothingSel'));
    const list = myGlyphs(); list.unshift({ id: newId(), name: String(name || t('myGlyph')).slice(0, 40), cmds: n, at: Date.now() });
    if (setMyGlyphs(list)) toast(t('savedToLib'));
  }
  function saveSelToLib() {
    if (S.level !== 'object' && activeText() && S.gsel && S.gsel.gis.length) {
      const o = activeText(); const g = LQ.docGeometry(o); const gis = S.gsel.gis.length === 1 ? clusterGis(o, S.gsel.gis[0]) : S.gsel.gis;
      const ch = gis.map(k => (g.ginfo[k] || {}).ch || '').filter((c, i, a) => a.indexOf(c) === i).join('');
      return addToMyGlyphs([].concat(...g.pieces.filter(p => gis.indexOf(p.gi) >= 0).map(p => p.cmds)), ch);
    }
    const objs = selObjs().filter(o => o.type !== 'image'); if (!objs.length) return toast(t('nothingSel'));
    const cm = []; for (const o of objs) { const g = LQ.docGeometry(o); if (g) for (const p of g.pieces) cm.push(...p.cmds); }
    addToMyGlyphs(cm, objs.map(objLabel).join(' '));
  }
  function insertLibGlyph(it) {
    const tgt = S.level !== 'object' && activeText() && S.gsel && S.gsel.gis.length === 1 ? { o: activeText(), gi: S.gsel.gis[0] } : null;
    pushUndo();
    if (tgt) {
      const o = tgt.o, tg = LQ.textGeometry(o), cg = clusterGis(o, tgt.gi);
      const ob = LQ.piecesBBox(tg.pieces, p => cg.indexOf(p.gi) >= 0);
      if (ob) { const k = Math.max(ob[3] - ob[1], (ob[2] - ob[0]) * 0.6) / 1000; const cx = (ob[0] + ob[2]) / 2, cy = (ob[1] + ob[3]) / 2; closeModal(); return placeForLetter(o, tgt.gi, P.map(it.cmds, (x, y) => [cx + x * k, cy + y * k]), it.name, null); }
    }
    const k = Math.min(S.doc.w, S.doc.h) * 0.3 / 1000;
    addObject({ id: newId(), type: 'path', name: it.name, cmds: P.map(it.cmds, (x, y) => [r2(x * k), r2(y * k)]), x: S.doc.w / 2, y: S.doc.h / 2, rot: 0, sx: 1, sy: 1, style: autoInk(LQ.defaultStyle()), visible: true });
    closeModal(); changed(true);
  }
  function svgToCmds(text) {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml'); const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== 'svg') return [];
    root.querySelectorAll('script,foreignObject').forEach(e => e.remove());
    for (const el of root.querySelectorAll('*')) for (const a of Array.from(el.attributes)) if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name);
    const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:10px;height:10px;overflow:hidden;visibility:hidden';
    const svg = document.importNode(root, true); host.appendChild(svg); document.body.appendChild(host);
    const out = [];
    try {
      const base = svg.getScreenCTM(); const inv = base ? base.inverse() : null;
      for (const el of svg.querySelectorAll('path,rect,circle,ellipse,polygon,polyline')) {
        if (el.closest('defs,clipPath,mask,pattern,symbol')) continue;
        const fill = getComputedStyle(el).fill; if (fill === 'none') continue;
        let c = []; const n = (a) => +(el.getAttribute(a) || 0); const tag = el.nodeName.toLowerCase();
        if (tag === 'path') c = P.parse(el.getAttribute('d') || '');
        else if (tag === 'rect') { const x = n('x'), y = n('y'), w = n('width'), hh = n('height'); c = [['M', x, y], ['L', x + w, y], ['L', x + w, y + hh], ['L', x, y + hh], ['Z']]; }
        else if (tag === 'circle' || tag === 'ellipse') { const cx = n('cx'), cy = n('cy'), rx = tag === 'circle' ? n('r') : n('rx'), ry = tag === 'circle' ? n('r') : n('ry'); c = P.parse(`M${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}Z`); }
        else { const pts = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number); for (let i = 0; i + 1 < pts.length; i += 2) c.push([i ? 'L' : 'M', pts[i], pts[i + 1]]); if (c.length) c.push(['Z']); }
        const sc = el.getScreenCTM(); const mm = sc && inv ? inv.multiply(sc) : null;
        out.push(...(mm ? P.map(c, (x, y) => [mm.a * x + mm.c * y + mm.e, mm.b * x + mm.d * y + mm.f]) : c));
      }
    } finally { host.remove(); }
    return out;
  }
  function importSvgObject(file) {
    file.text().then(tx => {
      const cm = svgToCmds(tx); if (!cm.length) return toast(t('svgEmpty'));
      const n = normGlyph(cm); const k = Math.min(S.doc.w, S.doc.h) * 0.5 / 1000; pushUndo();
      addObject({ id: newId(), type: 'path', name: file.name.replace(/\.svg$/i, ''), cmds: P.map(n, (x, y) => [r2(x * k), r2(y * k)]), x: S.doc.w / 2, y: S.doc.h / 2, rot: 0, sx: 1, sy: 1, style: autoInk(LQ.defaultStyle()), visible: true });
      changed(true);
    });
  }
  function importGlyphPack(tx) { window.LQStats && LQStats.feature('glyph_pack_import');
    const j = JSON.parse(tx); if (!j || j.app !== 'lahy-qalam-glyphs' || !Array.isArray(j.glyphs)) throw new Error('bad');
    const cur = myGlyphs(); let k = 0;
    for (const g of j.glyphs) {
      if (!g || !Array.isArray(g.cmds)) continue;
      const cm = g.cmds.filter(c => Array.isArray(c) && /^[MLQCZ]$/.test(c[0]) && c.slice(1).every(v => typeof v === 'number' && isFinite(v)));
      if (!cm.length) continue;
      cur.push({ id: newId(), name: String(g.name || '').slice(0, 40), cmds: cm, at: Date.now() }); k++;
    }
    if (setMyGlyphs(cur)) toast(k + ' ' + t('libImported'));
    return k;
  }
  function openMyGlyphs() { window.LQStats && LQStats.feature('my_glyphs');
    const body = h('div');
    const draw = () => {
      body.innerHTML = ''; const list = myGlyphs();
      const tgt = S.level !== 'object' && activeText() && S.gsel && S.gsel.gis.length === 1;
      body.append(h('div', { class: 'note', text: tgt ? t('libReplace') : t('libHint') }),
        h('div', { class: 'btns', style: 'margin:8px 0' },
          btn(t('libSaveSel'), () => { saveSelToLib(); draw(); }, 'sm or'),
          btn(t('libPen'), () => { closeModal(); setTool('pen'); }, 'sm'),
          btn(t('libImportSvg'), () => pickFile('.svg,image/svg+xml', (f) => f.text().then(tx => { const cm = svgToCmds(tx); if (!cm.length) return toast(t('svgEmpty')); addToMyGlyphs(cm, f.name.replace(/\.svg$/i, '')); draw(); })), 'sm'),
          btn(t('libImportPack'), () => pickFile('.lahyglyphs,.json,application/json', (f) => f.text().then(tx => { try { importGlyphPack(tx); } catch (e) { toast(t('badFile')); } draw(); })), 'sm'),
          list.length ? btn(t('libExportPack'), () => Native.save('my-glyphs.lahyglyphs', 'application/json', JSON.stringify({ app: 'lahy-qalam-glyphs', v: 1, glyphs: list.map(g => ({ name: g.name, cmds: g.cmds })) })), 'sm') : null));
      if (!list.length) { body.append(h('div', { class: 'empty', text: t('libEmpty') })); return; }
      const grid = h('div', { class: 'gbrowse mylib' });
      for (const it of list) {
        const b = h('button', { title: it.name, on: { click: () => insertLibGlyph(it) } });
        b.innerHTML = svgOf(it.cmds, false) + `<small>${esc(it.name)}</small>`;
        b.append(h('span', { class: 'x', text: '×', title: t('del'), on: { click: (e) => { e.stopPropagation(); setMyGlyphs(myGlyphs().filter(g => g.id !== it.id)); draw(); } } }));
        grid.append(b);
      }
      body.append(grid, h('div', { class: 'note', text: list.length + ' ' + t('glyphsN') }));
    };
    openModal(t('libTitle'), body, null); draw();
  }

  /* ---------- pointer interaction ---------- */
  const pointers = new Map(); let spaceDown = false;
  function onDown(e) {
    if (e.button === 2) return;
    // a new gesture starts: forget any finger whose 'up' was lost (stops pinch from getting stuck)
    if (e.isPrimary) { pointers.clear(); if (drag && drag.kind === 'pinch') drag = null; }
    try { stage().setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    pointers.set(e.pointerId, evScr(e));
    if (pointers.size === 2) { startPinch(); return; }
    if (pointers.size > 2) return;
    const tgt = e.target, ds = tgt.dataset || {};
    const pd = evDoc(e), ps = evScr(e);
    if (S.tool === 'hand' || spaceDown || e.button === 1) { drag = { kind: 'pan', s0: ps, v0: Object.assign({}, S.view) }; return; }
    if (S.tool === 'pen' && !ds.h) { if (S.level !== 'object') setLevel('object'); drag = { kind: 'pen', pts: [penPt(e, pd)] }; penLive = drag.pts; renderOverlay(); return; }
    if (S.tool === 'bez' || S.tool === 'cut' || S.tool === 'fold') { if (S.level !== 'object') setLevel('object'); drag = X.down(e, pd); return; }
    if (ds.h) return startHandle(ds.h, e, pd, ps);
    const id = ds.id; const o = id && obj(id);
    const locked = o && o.locked;
    if (S.nodes) {
      const no = obj(S.nodes.id);
      if (no && o === no && S.level === 'object') { pickNode(no, pd); render(); renderPanel(); return; }
      S.nodes = null; renderPanel();
    }
    if (S.level === 'object') {
      if (o && !locked) {
        if (e.shiftKey || e.ctrlKey || e.metaKey) { select([id], true); if (S.sel.indexOf(id) < 0) return; }
        else if (S.sel.indexOf(id) < 0) select([id]);
        drag = { kind: 'move', p0: pd, start: selObjs().map(x => ({ o: x, x: x.x, y: x.y })), pushed: false };
      } else {
        if (!e.shiftKey) { S.sel = []; renderPanel(); }
        drag = { kind: 'marq', p0: pd, add: e.shiftKey }; marquee = [pd[0], pd[1], pd[0], pd[1]]; render();
      }
      return;
    }
    // letter / dot levels
    if (!o || o.type !== 'text' || locked) { S.gsel = S.gsel ? { id: S.gsel.id, gis: [] } : null; S.psel = null; render(); renderPanel(); drag = { kind: 'pan', s0: ps, v0: Object.assign({}, S.view) }; return; }
    const gi = +ds.gi, part = +ds.part;
    S.sel = [o.id];
    if (S.level === 'glyph') {
      if (!S.gsel || S.gsel.id !== o.id) S.gsel = { id: o.id, gis: [] };
      if (e.shiftKey || e.ctrlKey || e.metaKey) { const i = S.gsel.gis.indexOf(gi); if (i >= 0) S.gsel.gis.splice(i, 1); else S.gsel.gis.push(gi); }
      else if (S.gsel.gis.indexOf(gi) < 0) S.gsel.gis = [gi];
      const L = LQ.layoutText(o);
      drag = { kind: 'gmove', o, p0: pd, k: L.k, start: clone(o.ov), m: LQ.objMatrix(o), pushed: false };
    } else {
      S.psel = { id: o.id, gi, part };
      S.gsel = { id: o.id, gis: [gi] };
      const L = LQ.layoutText(o); const v = o.ov[gi] || {};
      drag = { kind: 'pmove', o, p0: pd, k: L.k * (v.s || 1), start: clone(o.ov), m: LQ.objMatrix(o), pushed: false };
    }
    render(); renderPanel();
  }
  function startHandle(hk, e, pd, ps) {
    if (hk.startsWith('nd:')) {
      const o = S.nodes && obj(S.nodes.id); if (!o) return;
      const [, k, j] = hk.split(':').map(Number);
      if (S.nodes.k !== k) { S.nodes.k = k; if (o.sp) renderPanel(); } S.nodes.ci = contourOf(NC(o), k)[0]; drag = { kind: 'node', o, k, j, inv: M.inv(LQ.objMatrix(o)), start: clone(NC(o)), p0: pd, pushed: false };
      render(); return;
    }
    if (S.level === 'object') {
      if (hk[0] === 'm') { const bb = selBBox(), i = +hk.slice(3); if (!bb) return; const cs = [[bb[2], bb[3]], [bb[0], bb[3]], [bb[0], bb[1]], [bb[2], bb[1]]]; drag = { kind: hk === 'mrot' ? 'mrot' : 'mscale', p0: pd, ctr: [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2], opp: cs[i], start: selObjs().filter(x => !x.locked).map(x => ({ o: x, o0: clone(x) })), pushed: false }; return; }
      const o = one(); if (!o) return;
      if (hk.startsWith('grad')) { drag = { kind: 'grad', i: +hk[4], o, bb: LQ.docGeometry(o).bbox, l: LQ.fillLine(LQ.style(o).fill, LQ.docGeometry(o).bbox), p0: pd, pushed: false }; return; }
      const g0 = LQ.docGeometry(o), ci = /^sc(\d)$/.exec(hk);
      drag = { kind: 'h-' + hk.replace(/\d/, ''), o, o0: clone(o), p0: pd, c: [o.x, o.y], opp: ci && g0 ? g0.corners[(+ci[1] + 2) % 4] : null, pushed: false };
    } else {
      const o = activeText(); if (!o || !S.gsel) return;
      const L = LQ.layoutText(o); const lb = glyphLocalBox(o, S.gsel.gis);
      const m = LQ.objMatrix(o);
      drag = { kind: 'h-' + hk, o, p0: pd, k: L.k, m, inv: M.inv(m), start: clone(o.ov), lb, gc: lb ? M.ap(m, (lb[0] + lb[2]) / 2, (lb[1] + lb[3]) / 2) : [o.x, o.y], pushed: false };
    }
  }
  function startPinch() {
    const [a, b] = Array.from(pointers.values());
    drag = { kind: 'pinch', d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m0: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v0: Object.assign({}, S.view) };
    marquee = null;
  }
  /* scale an object about a fixed point; outlines, shadows and bevels grow with it */
  function scaleObj(o, o0, k, c) {
    o.x = r2(c[0] + (o0.x - c[0]) * k); o.y = r2(c[1] + (o0.y - c[1]) * k); o.sx = Math.round(o0.sx * k * 1e4) / 1e4; o.sy = Math.round(o0.sy * k * 1e4) / 1e4;
    if (o.type === 'image' || !o0.style) return; const s = o.style = LQ.style(o0), m = (a, ...ks) => { for (const q of ks) if (a[q]) a[q] = Math.round(a[q] * k * 100) / 100; };
    m(s.stroke, 'w', 'dash'); m(s.shadow, 'b', 'x', 'y'); m(s.extrude, 'd'); m(s.outline2, 'w'); m(s.bevel, 'd'); m(s.inner, 'b', 'x', 'y'); m(s.glow, 'b'); m(s.reflect, 'gap', 'y', 'h'); m(s, 'blur');
  }
  function ensurePushed() { if (!drag.pushed) { pushUndo(); drag.pushed = true; } }
  function onMove(e) {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, evScr(e));
    if (!drag) { if (S.tool === 'bez') X.hover(evDoc(e)); return; }
    const pd = evDoc(e), ps = evScr(e);
    const d = drag;
    if (d.kind === 'pinch') {
      const [a, b] = Array.from(pointers.values()); if (!b) return;
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1]); const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const z = Math.max(0.03, Math.min(40, d.v0.z * dist / d.d0));
      const dx = (d.m0[0] - d.v0.x) / d.v0.z, dy = (d.m0[1] - d.v0.y) / d.v0.z;
      S.view = { z, x: mid[0] - dx * z, y: mid[1] - dy * z }; S.fitted = false; renderView(); return;
    }
    if (d.kind === 'pan') { S.view.x = d.v0.x + ps[0] - d.s0[0]; S.view.y = d.v0.y + ps[1] - d.s0[1]; S.fitted = false; renderView(); return; }
    if (d.kind === 'marq') { marquee = [d.p0[0], d.p0[1], pd[0], pd[1]]; render(); return; }
    if (d.kind === 'pen') {
      const q = d.pts[d.pts.length - 1];
      if (Math.hypot(pd[0] - q[0], pd[1] - q[1]) * S.view.z >= 1.2) { d.pts.push(penPt(e, pd)); penLive = d.pts; renderOverlay(); }
      return;
    }
    if (d.kind === 'bez' || d.kind === 'cut') return X.move(e, pd, d);
    const dx = pd[0] - d.p0[0], dy = pd[1] - d.p0[1];
    if (!d.pushed && Math.hypot(dx, dy) * S.view.z < 2) return;
    if (d.kind === 'grad') {
      ensurePushed(); const l = d.l.slice(), w = d.bb[2] - d.bb[0] || 1, hh = d.bb[3] - d.bb[1] || 1; l[d.i * 2] = pd[0]; l[d.i * 2 + 1] = pd[1];
      if (d.i === 0 && LQ.style(d.o).fill.t === 'radial') { l[2] = d.l[2] + dx; l[3] = d.l[3] + dy; }
      d.o.style = LQ.style(d.o); d.o.style.fill.l = [(l[0] - d.bb[0]) / w, (l[1] - d.bb[1]) / hh, (l[2] - d.bb[0]) / w, (l[3] - d.bb[1]) / hh].map(v => Math.round(v * 1000) / 1000); render(); return;
    }
    if (d.kind === 'mscale') {
      ensurePushed(); const c = e.altKey ? d.ctr : d.opp, u = [d.p0[0] - c[0], d.p0[1] - c[1]], r = Math.max(0.02, ((pd[0] - c[0]) * u[0] + (pd[1] - c[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1] || 1));
      for (const q of d.start) scaleObj(q.o, q.o0, r, c); render(); return;
    }
    if (d.kind === 'mrot') {
      ensurePushed(); const c = d.ctr; let a = (Math.atan2(pd[1] - c[1], pd[0] - c[0]) - Math.atan2(d.p0[1] - c[1], d.p0[0] - c[0])) * 180 / Math.PI; if (e.shiftKey) a = Math.round(a / 15) * 15;
      const m = M.mul(M.mul(M.tr(c[0], c[1]), M.rot(a)), M.tr(-c[0], -c[1]));
      for (const q of d.start) { const p = M.ap(m, q.o0.x, q.o0.y); q.o.x = r2(p[0]); q.o.y = r2(p[1]); q.o.rot = r2((((q.o0.rot || 0) + a) % 360 + 540) % 360 - 180); } render(); return;
    }
    if (d.kind === 'move') {
      ensurePushed();
      let mx = dx, my = dy; snapLines = [];
      if (S.snap && !e.altKey) {
        const bb0 = d.bb0 || (d.bb0 = selBBox());
        if (bb0) {
          const tol = 7 / S.view.z, W = S.doc.w, H = S.doc.h;
          const cx = (bb0[0] + bb0[2]) / 2 + dx, cy = (bb0[1] + bb0[3]) / 2 + dy;
          if (Math.abs(cx - W / 2) < tol) { mx += W / 2 - cx; snapLines.push(`M${W / 2} -9999V9999`); }
          if (Math.abs(cy - H / 2) < tol) { my += H / 2 - cy; snapLines.push(`M-9999 ${H / 2}H9999`); }
          for (const gd of (S.doc.guides || [])) {
            const tx = gd.k === 'v' ? [gd.v] : (gd.k === 'circle' || gd.k === 'ellipse') ? [gd.cx == null ? W / 2 : gd.cx] : [];
            const ty = gd.k === 'h' ? [gd.v] : (gd.k === 'circle' || gd.k === 'ellipse') ? [gd.cy == null ? H / 2 : gd.cy] : [];
            for (const v of tx) { if (mx === dx && Math.abs(cx - v) < tol) { mx += v - cx; snapLines.push(`M${v} -9999V9999`); } else if (mx === dx && Math.abs(bb0[0] + dx - v) < tol) { mx += v - bb0[0] - dx; snapLines.push(`M${v} -9999V9999`); } else if (mx === dx && Math.abs(bb0[2] + dx - v) < tol) { mx += v - bb0[2] - dx; snapLines.push(`M${v} -9999V9999`); } }
            for (const v of ty) { if (my === dy && Math.abs(cy - v) < tol) { my += v - cy; snapLines.push(`M-9999 ${v}H9999`); } else if (my === dy && Math.abs(bb0[3] + dy - v) < tol) { my += v - bb0[3] - dy; snapLines.push(`M-9999 ${v}H9999`); } else if (my === dy && Math.abs(bb0[1] + dy - v) < tol) { my += v - bb0[1] - dy; snapLines.push(`M-9999 ${v}H9999`); } }
          }
        }
      }
      for (const s of d.start) { s.o.x = r2(s.x + mx); s.o.y = r2(s.y + my); }
      render(); return;
    }
    if (d.kind === 'node') {
      ensurePushed();
      const v = M.vec(d.inv, dx, dy);
      const nc = moveNode(clone(d.start), d.k, d.j, v[0], v[1], e.altKey); if (d.o.sp) d.o.sp.cmds = nc; else d.o.cmds = nc;
      render(); return;
    }
    if (d.kind === 'gmove' || d.kind === 'pmove') {
      ensurePushed();
      const v = M.vec(M.inv(d.m), dx, dy); const fx = v[0] / d.k, fy = v[1] / d.k;
      const o = d.o; o.ov = clone(d.start);
      if (d.kind === 'gmove') editGlyphs(ov => { ov.dx = Math.round((ov.dx || 0) + fx); ov.dy = Math.round((ov.dy || 0) + fy); });
      else editPart(pv => { pv.dx = Math.round((pv.dx || 0) + fx); pv.dy = Math.round((pv.dy || 0) + fy); });
      render(); return;
    }
    if (d.kind.startsWith('h-')) {
      ensurePushed();
      const hk = d.kind.slice(2), o = d.o;
      if (S.level === 'object') {
        const c = d.c, o0 = d.o0;
        if (hk === 'sc' && d.opp && !e.altKey) { // the opposite corner stays where it is; Alt scales from the middle
          const u = [d.p0[0] - d.opp[0], d.p0[1] - d.opp[1]], r = Math.max(0.02, ((pd[0] - d.opp[0]) * u[0] + (pd[1] - d.opp[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1] || 1));
          scaleObj(o, o0, r, d.opp);
        } else if (hk === 'sc') { const r = Math.hypot(pd[0] - c[0], pd[1] - c[1]) / (Math.hypot(d.p0[0] - c[0], d.p0[1] - c[1]) || 1); o.sx = r2(Math.max(0.02, o0.sx * r) * 1000) / 1000; o.sy = r2(Math.max(0.02, o0.sy * r) * 1000) / 1000; }
        else if (hk === 'sx' || hk === 'sy') {
          const a = (o0.rot || 0) * Math.PI / 180; const ax = hk === 'sx' ? [Math.cos(a), Math.sin(a)] : [-Math.sin(a), Math.cos(a)];
          const p1 = (pd[0] - c[0]) * ax[0] + (pd[1] - c[1]) * ax[1], p0 = (d.p0[0] - c[0]) * ax[0] + (d.p0[1] - c[1]) * ax[1];
          const r = Math.abs(p0) > 1e-6 ? p1 / p0 : 1; o[hk] = Math.round(Math.max(0.02, Math.abs(o0[hk] * r)) * 1000) / 1000;
        } else if (hk === 'rot') {
          let a = o0.rot + (Math.atan2(pd[1] - c[1], pd[0] - c[0]) - Math.atan2(d.p0[1] - c[1], d.p0[0] - c[0])) * 180 / Math.PI;
          if (e.shiftKey) a = Math.round(a / 15) * 15; a = ((a % 360) + 540) % 360 - 180; o.rot = r2(a);
        }
        render(); return;
      }
      o.ov = clone(d.start);
      if (hk === 'st') { const v = M.vec(d.inv, dx, dy); editGlyphs(ov => { ov.st = Math.max(0, Math.round((ov.st || 0) - v[0] / d.k)); }); }
      else if (hk === 'gsc') { const c = d.gc; const r = Math.hypot(pd[0] - c[0], pd[1] - c[1]) / (Math.hypot(d.p0[0] - c[0], d.p0[1] - c[1]) || 1); editGlyphs(ov => { ov.s = Math.round(Math.max(0.1, (ov.s || 1) * r) * 100) / 100; }); }
      else if (hk === 'grot') { const c = d.gc; let a = (Math.atan2(pd[1] - c[1], pd[0] - c[0]) - Math.atan2(d.p0[1] - c[1], d.p0[0] - c[0])) * 180 / Math.PI; if (e.shiftKey) a = Math.round(a / 15) * 15; editGlyphs(ov => { ov.rot = Math.round((ov.rot || 0) + a); }); }
      render();
    }
  }
  function onUp(e) {
    pointers.delete(e.pointerId);
    if (!drag) return;
    const d = drag;
    if (d.kind === 'pinch') { if (pointers.size < 2) drag = null; return; }
    if (d.kind === 'bez' || d.kind === 'cut') { drag = null; X.up(d); return; }
    if (d.kind === 'pen') { drag = null; penLive = null; finishPen(d.pts); return; }
    if (d.kind === 'marq') {
      const a = marquee; marquee = null;
      if (a && Math.abs(a[2] - a[0]) * S.view.z > 4) {
        const x0 = Math.min(a[0], a[2]), x1 = Math.max(a[0], a[2]), y0 = Math.min(a[1], a[3]), y1 = Math.max(a[1], a[3]);
        const ids = S.doc.objects.filter(o => { if (o.locked || o.visible === false) return false; const g = (o.type !== 'text' || LQ.fontReady(o.font)) && LQ.docGeometry(o); if (!g) return false; const c = g.corners; const bx = [Math.min(...c.map(p => p[0])), Math.min(...c.map(p => p[1])), Math.max(...c.map(p => p[0])), Math.max(...c.map(p => p[1]))]; return bx[0] < x1 && bx[2] > x0 && bx[1] < y1 && bx[3] > y0; }).map(o => o.id);
        select(ids, d.add);
      } else render();
    }
    snapLines = [];
    drag = null;
    if (d.pushed) changed(true); else render();
  }
  function onWheel(e) {
    e.preventDefault();
    const s = evScr(e);
    if (e.ctrlKey || e.metaKey || !e.shiftKey) {
      const f = Math.exp(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * (e.ctrlKey ? 0.01 : 0.0018));
      if (e.shiftKey) { S.view.x -= e.deltaY; S.fitted = false; renderView(); } else zoomAt(f, s[0], s[1]);
    } else { S.view.x -= e.deltaY; S.fitted = false; renderView(); }
  }
  function onDbl(e) {
    if (S.tool === 'bez' || S.tool === 'cut' || S.tool === 'fold') return;
    // the stage captures the pointer, so ask what is really under it
    const hit = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset && x.dataset.id), id = hit && hit.dataset.id; const o = id && obj(id);
    if (o && o.type === 'path' && S.level === 'object' && S.tool !== 'pen' && !o.locked) { if (!S.nodes || S.nodes.id !== o.id) { S.sel = [o.id]; startNodes(o); pickNode(o, evDoc(e)); render(); renderPanel(); } else addNodeAt(o, evDoc(e)); return; }
    if (!o || o.type !== 'text') return;
    if (S.level === 'object') { S.sel = [o.id]; S.tab = 'props'; renderPanel(); openPanel(); setTimeout(() => { const ta = $('#tabBody textarea'); if (ta) ta.focus(); }, 30); }
  }

  /* ---------- keyboard ---------- */
  function onKey(e) {
    const tg = e.target; const typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT');
    const mod = e.ctrlKey || e.metaKey; const k = e.key;
    if (k === 'Escape') { if (!$('#modal').classList.contains('hidden')) return closeModal(); if (typing) return tg.blur(); if (X.bezActive()) return X.bezFinish(false); if (S.nodes) { S.nodes = null; render(); renderPanel(); return; } if (S.tool !== 'select' && S.tool !== 'hand') return setTool('select'); if (S.level !== 'object') return setLevel('object'); S.sel = []; render(); renderPanel(); return; }
    if (mod && (k === 'z' || k === 'Z')) { if (typing) return; e.preventDefault(); if (X.bezActive()) return X.bezBack(); return e.shiftKey ? redo() : undo(); }
    if (mod && (k === 'y' || k === 'Y')) { if (typing) return; e.preventDefault(); return redo(); }
    if (mod && (k === 's' || k === 'S')) { e.preventDefault(); return saveProject(); }
    if (mod && (k === 'n' || k === 'N')) { e.preventDefault(); return newDoc(); }
    if (mod && (k === 'e' || k === 'E')) { e.preventDefault(); return openExport(); }
    if (mod && (k === 'o' || k === 'O')) { e.preventDefault(); return openFile(); }
    if (typing) return;
    if (X.bezActive() && (k === 'Enter' || k === 'Backspace')) { e.preventDefault(); return k === 'Enter' ? X.bezFinish(false) : X.bezBack(); }
    if (!mod && (k === 'b' || k === 'B')) return setTool(S.tool === 'bez' ? 'select' : 'bez');
    if (!mod && (k === 'f' || k === 'F')) return setTool(S.tool === 'fold' ? 'select' : 'fold');
    if (!mod && (k === 'k' || k === 'K')) return setTool(S.tool === 'cut' ? 'select' : 'cut');
    if (mod && (k === 'd' || k === 'D')) { e.preventDefault(); return duplicate(); }
    if (mod && (k === 'g' || k === 'G')) { e.preventDefault(); return e.shiftKey ? ungroupSel() : groupSel(); }
    if (mod && (k === 'x' || k === 'X')) { if (!S.sel.length || S.level !== 'object') return; e.preventDefault(); copySel(); return delSel(); }
    if (mod && (k === 'c' || k === 'C')) return copySel();
    if (mod && (k === 'v' || k === 'V')) return pasteClip();
    if (mod && (k === 'a' || k === 'A')) { e.preventDefault(); if (S.level === 'glyph' && activeText()) { S.gsel.gis = Array.from({ length: glyphCount(activeText()) }, (_, i) => i); render(); renderPanel(); } else select(S.doc.objects.filter(o => !o.locked && o.visible !== false).map(o => o.id)); return; }
    if (mod && k === '0') { e.preventDefault(); return fit(); }
    if (mod && (k === '=' || k === '+')) { e.preventDefault(); return zoomAt(1.25); }
    if (mod && k === '-') { e.preventDefault(); return zoomAt(0.8); }
    if (k === ' ') { spaceDown = true; stage().classList.add('tool-hand'); e.preventDefault(); return; }
    if ((k === 'Delete' || k === 'Backspace') && S.nodes) { e.preventDefault(); return delNode(); }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); return delSel(); }
    if (k === 'p' || k === 'P') return setTool(S.tool === 'pen' ? 'select' : 'pen');
    if (k === 'v' || k === 'V') return setTool('select');
    if (k === 'h' || k === 'H') return setTool('hand');
    if (k === 't' || k === 'T') return addText();
    if (k === '1') return setLevel('object'); if (k === '2') return setLevel('glyph'); if (k === '3') return setLevel('part');
    if (k === 'Tab' && S.level !== 'object') { e.preventDefault(); return stepGlyph(e.shiftKey ? -1 : 1); }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[k]) {
      e.preventDefault(); const st = (e.shiftKey ? 10 : 1) * S.nudge; const [ax, ay] = arrows[k];
      if (S.level === 'object') { if (!S.sel.length) return; if (!e.repeat) pushUndo(); for (const o of selObjs()) if (!o.locked) { o.x += ax * st; o.y += ay * st; } return changed(false); }
      if (S.level === 'glyph' && S.gsel && S.gsel.gis.length) {
        if (!e.repeat) pushUndo();
        if (e.altKey && ax) editGlyphs(v => { v.st = Math.max(0, (v.st || 0) - ax * 20 * (e.shiftKey ? 5 : 1)); });
        else editGlyphs(v => { v.dx = (v.dx || 0) + ax * st * 10; v.dy = (v.dy || 0) + ay * st * 10; });
        return changed(false);
      }
      if (S.level === 'part' && S.psel) { if (!e.repeat) pushUndo(); editPart(v => { v.dx = (v.dx || 0) + ax * st * 10; v.dy = (v.dy || 0) + ay * st * 10; }); return changed(false); }
    }
  }
  function onKeyUp(e) { if (e.key === ' ') { spaceDown = false; stage().classList.toggle('tool-hand', S.tool === 'hand'); } if (/^Arrow/.test(e.key)) renderPanel(); }

  /* ---------- panel widgets ---------- */
  function sec(title, ...kids) { return h('div', { class: 'sec' }, title ? h('div', { class: 'sec-h' }, title) : null, ...kids); }
  /* slider with live preview; one undo step per drag */
  function slider(label, val, min, max, step, set, opts) {
    opts = opts || {}; let pushed = false;
    const apply = (v) => { if (!pushed) { pushUndo(); pushed = true; } set(+v); render(); autosave(); };
    const num = h('input', { type: 'number', value: r2(val), step, on: { input: (e) => { if (e.target.value === '') return; range.value = e.target.value; apply(e.target.value); }, change: () => { pushed = false; if (opts.refresh) renderPanel(); } } });
    const range = h('input', { type: 'range', min, max, step, value: val, on: { input: (e) => { num.value = e.target.value; apply(e.target.value); }, change: () => { pushed = false; if (opts.refresh) renderPanel(); } } });
    return h('div', { class: 'slider' }, h('label', { text: label }), range, num);
  }
  function chips(items, cur, set) {
    return h('div', { class: 'chips' }, items.map(([v, label]) => h('button', { class: 'chip' + (v === cur ? ' on' : ''), text: label, on: { click: () => set(v) } })));
  }
  function colorRow(label, val, set) {
    let pushed = false;
    const inp = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(val) ? val : '#111111', on: { input: (e) => { if (!pushed) { pushUndo(); pushed = true; } set(e.target.value); render(); autosave(); }, change: () => { pushed = false; renderPanel(); } } });
    const swb = (c, extra) => h('button', { class: 'sw' + (extra || '') + (String(val).toLowerCase() === c.toLowerCase() ? ' on' : ''), style: 'background:' + c, title: c, on: { click: () => { pushUndo(); set(c); noteColor(c); changed(true); } } });
    const sw = h('div', { class: 'swatches' }, LAHY.map(c => swb(c)), recentColors.map(c => swb(c, ' recent')));
    const eye = window.EyeDropper ? h('button', { class: 'btn sm ghost eyed', title: t('eyedrop'), on: { click: async () => { try { const r = await new window.EyeDropper().open(); if (r && r.sRGBHex) { pushUndo(); set(r.sRGBHex); noteColor(r.sRGBHex); changed(true); } } catch (e) { /* cancelled */ } } } }, ic('drop')) : null;
    inp.addEventListener('change', () => noteColor(inp.value));
    return h('div', { class: 'sec' }, h('div', { class: 'row' }, h('label', { text: label }), eye, inp), sw);
  }
  function check(label, val, set) {
    return h('label', { class: 'row', style: 'cursor:pointer' }, h('input', { type: 'checkbox', checked: !!val, on: { change: (e) => { pushUndo(); set(e.target.checked); changed(true); } } }), h('span', { text: label }));
  }
  function btn(label, fn, cls, icon) { return h('button', { class: 'btn ' + (cls || ''), on: { click: fn } }, icon ? ic(icon) : null, label); }
  const act = (fn) => () => { pushUndo(); fn(); changed(true); };

  /* ---------- panel ---------- */
  function renderPanel() {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
    const body = $('#tabBody'); const st = body.scrollTop;
    const ae = document.activeElement; const focusTA = ae && ae.tagName === 'TEXTAREA' && body.contains(ae) ? { s: ae.selectionStart, e: ae.selectionEnd } : null;
    body.innerHTML = '';
    let c;
    try {
      if (S.tab === 'props') c = S.level === 'object' ? propsObject() : S.level === 'glyph' ? propsGlyph() : propsPart();
      else if (S.tab === 'alts') c = altsTab();
      else if (S.tab === 'style') c = styleTab();
      else c = layersTab();
    } catch (err) { console.error(err); c = h('div', { class: 'empty', text: String(err.message || err) }); }
    body.appendChild(c);
    body.scrollTop = st;
    if (focusTA) { const ta = body.querySelector('textarea'); if (ta) { ta.focus(); ta.setSelectionRange(focusTA.s, focusTA.e); } }
    updateUndoBtns();
  }

  function pageSection() {
    const d = S.doc;
    return h('div', null,
      sec(t('designName'), h('input', { type: 'text', value: d.name || '', on: { change: (e) => { pushUndo(); d.name = e.target.value || t('untitled'); autosave(); } } })),
      sec(t('pageSize'),
        h('div', { class: 'kv' },
          h('div', { class: 'field' }, h('span', { text: t('width') }), h('input', { type: 'number', value: d.w, min: 50, max: 10000, on: { change: (e) => { pushUndo(); d.w = Math.max(50, +e.target.value || d.w); changed(); fit(); } } })),
          h('div', { class: 'field' }, h('span', { text: t('height') }), h('input', { type: 'number', value: d.h, min: 50, max: 10000, on: { change: (e) => { pushUndo(); d.h = Math.max(50, +e.target.value || d.h); changed(); fit(); } } }))),
        h('div', { class: 'chips', style: 'margin-top:8px' }, LQ.PageSizes.map(p => h('button', { class: 'chip' + (p.w === d.w && p.h === d.h ? ' on' : ''), on: { click: () => resizePage(p.w, p.h) } }, LQ.lang() === 'en' ? p.en : p.ku, h('small', { text: ' ' + p.w + '×' + p.h }))))),
      sec(t('bg'), check(t('on'), d.bg.on, (v) => { d.bg.on = v; }), d.bg.on ? colorRow(t('color'), d.bg.c, (v) => { d.bg.c = v; }) : h('div', { class: 'note', text: t('transparent') })), X.bgSection() || '', X.lightSection());
  }
  function resizePage(w, h2) {
    pushUndo(); const dx = (w - S.doc.w) / 2, dy = (h2 - S.doc.h) / 2;
    for (const o of S.doc.objects) { o.x += dx; o.y += dy; }
    S.doc.w = w; S.doc.h = h2; changed(true); fit();
  }

  function propsObject() {
    const objs = selObjs();
    if (S.tool === 'bez' || S.tool === 'cut' || S.tool === 'fold') return X.toolPanel();
    if (!objs.length) {
      if (S.tool === 'pen') return h('div', null, penSection(null), h('hr', { class: 'sep' }), pageSection());
      return h('div', null,
        h('div', { class: 'bigadd' }, btn(t('ideas'), () => openIdeas(), 'or block', 'idea'), btn(t('toolText'), addText, 'block', 'text'), h('div', { class: 'btns' }, btn(t('toolOrnS'), openOrnaments, '', 'orn'), btn(t('toolTplS'), openTemplates, '', 'tpl'))),
        h('div', { class: 'note', text: t('pickObj') }), h('hr', { class: 'sep' }), pageSection());
    }
    if (objs.length > 1) {
      return h('div', null, sec(objs.length + ' ' + t('nObjects'),
        h('div', { class: 'btns' }, btn(t('center'), centerSel, '', null), btn(t('duplicate'), duplicate, '', 'copy'), btn(t('toPath'), toPath), btn(t('toFront'), () => reorder(1), '', 'up'), btn(t('toBack'), () => reorder(-1), '', 'down'), btn(t('del'), delSel, 'danger', 'trash'))), alignSection(true), vectorSection(objs) || '');
    }
    const o = objs[0];
    const wrap = h('div');
    if (o.type === 'text') wrap.append(...textProps(o));
    else if (o.type === 'shape') wrap.append(...shapeProps(o));
    else if (o.type === 'path') wrap.append(...pathProps(o));
    else if (o.type === 'image') wrap.append(X.imageProps(o));
    wrap.append(posSection(o), alignSection(false), actionsSection(o)); { const vs = vectorSection([o]); if (vs) wrap.append(vs); }
    return wrap;
  }

  function fontButton(o) {
    const meta = LQ.fontMeta(o.font) || { name: o.font, ku: o.font, script: '' };
    const b = h('button', { class: 'fontbtn', on: { click: () => openFontDialog(o) } });
    b.innerHTML = previewSVG(o.font, 'خەت', { wght: o.wght });
    b.append(h('div', { class: 'fn' }, h('b', { text: LQ.lang() === 'en' ? meta.name : meta.ku }), h('small', { text: t('sc_' + meta.script) + ' · ' + meta.name })));
    return b;
  }
  function textProps(o) {
    const rec = LQ.fonts[o.font];
    const ta = h('textarea', { class: 'big', dir: 'rtl', placeholder: t('textPh'), value: o.text, rows: 3 });
    let typingPushed = false;
    ta.addEventListener('input', () => { if (!typingPushed) { pushUndo(); typingPushed = true; } setText(o, ta.value); render(); autosave(); updateMissing(); });
    ta.addEventListener('blur', () => { typingPushed = false; });
    const miss = h('div', { class: 'note warn hidden' });
    function updateMissing() { const m = LQ.hasChars(o.font, o.text); miss.classList.toggle('hidden', !m.length); miss.textContent = t('missingChars') + ' ' + m.join(' '); }
    updateMissing();
    const insert = (s) => { const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value; ta.value = v.slice(0, a) + s + v.slice(b); ta.setSelectionRange(a + s.length, a + s.length); ta.dispatchEvent(new Event('input')); ta.focus(); };
    const kbdBox = h('div', { class: S.kbd ? '' : 'hidden' }, kurdishKeyboard(insert, () => { const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value; if (a !== b) { ta.value = v.slice(0, a) + v.slice(b); ta.setSelectionRange(a, a); } else if (a > 0) { const cut = /[\uDC00-\uDFFF]/.test(v[a - 1]) ? 2 : 1; ta.value = v.slice(0, a - cut) + v.slice(a); ta.setSelectionRange(a - cut, a - cut); } ta.dispatchEvent(new Event('input')); ta.focus(); }));
    const out = [
      sec(t('text'), ta, miss, h('div', { class: 'btns', style: 'margin-top:6px' },
        btn(t('tatweel'), () => insert('ـ'), 'sm'), btn(t('kbd'), () => { S.kbd = !S.kbd; kbdBox.classList.toggle('hidden', !S.kbd); }, 'sm' + (S.kbd ? ' on' : ''), 'kbd')), kbdBox),
      sec(t('font'), fontButton(o), (LQ.fontMeta(o.font) || {}).kurdish === false ? h('div', { class: 'note warn', text: t('noKurdish') }) : null),
      sec(null,
        slider(t('size'), o.size, 10, 800, 1, v => { o.size = v; }),
        rec && rec.wght ? slider(t('weight'), o.wght || rec.wght.default, rec.wght.min, rec.wght.max, 1, v => { o.wght = v; }) : null,
        slider(t('letterSp'), o.ls || 0, -200, 1000, 5, v => { o.ls = v; }),
        slider(t('wordSp'), o.ws || 0, -300, 1500, 10, v => { o.ws = v; }),
        o.text.indexOf('\n') >= 0 ? slider(t('lineH'), o.lh || 1.6, 0.6, 3.5, 0.05, v => { o.lh = v; }) : null,
        h('div', { class: 'row' }, h('label', { text: t('align') }), chips([['right', t('alRight')], ['center', t('alCenter')], ['left', t('alLeft')]], o.align || 'center', act2(v => { o.align = v; }))),
        h('div', { class: 'row' }, h('label', { text: t('textDir') }), chips([['auto', t('dirAuto')], ['rtl', t('dirRtl')], ['ltr', t('dirLtr')]], o.dir || 'auto', act2(v => { if (v === 'auto') delete o.dir; else o.dir = v; })))),
      sec(t('kashSec'), h('div', { class: 'note', text: t('kashHint') }),
        slider(t('autoKash'), o.akash || 0, 0, 800, 5, v => { o.akash = v; }),
        slider(t('kashBow'), o.kbow == null ? 1 : o.kbow, 0, 3, 0.05, v => { o.kbow = v; }),
        o.text.indexOf('\n') >= 0 ? check(t('justify'), o.just, v => { o.just = v; }) : null),
      sec(t('dotsSec'),
        h('div', { class: 'row' }, h('label', { text: t('dotShape') }), chips([['font', t('dsFont')], ['rhombus', t('dsRhombus')], ['circle', t('dsCircle')], ['square', t('dsSquare')]], (o.dot && o.dot.shape) || 'font', act2(v => { o.dot = Object.assign({}, o.dot, { shape: v }); }))),
        slider(t('dotSize'), (o.dot && o.dot.s) || 1, 0.4, 2.5, 0.05, v => { o.dot = Object.assign({}, o.dot, { s: v }); }),
        check(t('dotColorOn'), !!(o.dot && o.dot.c), v => { o.dot = Object.assign({}, o.dot, { c: v ? '#FF7A1A' : null }); }),
        o.dot && o.dot.c ? colorRow(t('dotColor'), o.dot.c, v => { o.dot = Object.assign({}, o.dot, { c: v }); }) : null,
        check(t('markColorOn'), !!o.mcol, v => { o.mcol = v ? '#1A73E8' : null; }),
        o.mcol ? colorRow(t('markColor'), o.mcol, v => { o.mcol = v; }) : null,
        check(t('hideMarks'), o.hideMarks, v => { o.hideMarks = v; })),
      sec(t('pathT'), chips([['none', t('pNone')], ['arcTop', t('pArcTop')], ['arcBottom', t('pArcBottom')], ['wave', t('pWave')]], o.path.type, act2(v => { o.path.type = v; if (v !== 'none' && !o.path.r) o.path.r = 300; })),
        o.path.type === 'arcTop' || o.path.type === 'arcBottom' ? h('div', { style: 'margin-top:8px' }, slider(t('radius'), o.path.r, 40, 3000, 1, v => { o.path.r = v; }), slider(t('startAng'), o.path.start || 0, -180, 180, 1, v => { o.path.start = v; })) : null,
        o.path.type === 'wave' ? h('div', { style: 'margin-top:8px' }, slider(t('amp'), o.path.amp || 40, 0, 400, 1, v => { o.path.amp = v; }), slider(t('wlen'), o.path.len || 400, 40, 4000, 10, v => { o.path.len = v; }), slider(t('startAng'), o.path.start || 0, -180, 180, 1, v => { o.path.start = v; })) : null),
    ];
    if (rec) {
      const tags = rec.gsub.filter(x => /^(salt|ss\d\d|swsh|cv\d\d|dlig|hist|titl)$/.test(x)).sort();
      const f = o.features || (o.features = {});
      const items = tags.map(tag => h('button', { class: 'chip' + (f[tag] ? ' on' : ''), text: tag, on: { click: act(() => { if (f[tag]) delete f[tag]; else f[tag] = 1; }) } }));
      ['calt', 'liga'].forEach(tag => { if (rec.gsub.indexOf(tag) >= 0) items.push(h('button', { class: 'chip' + (f[tag] === 0 ? ' on' : ''), text: tag + ' ✕', on: { click: act(() => { if (f[tag] === 0) delete f[tag]; else f[tag] = 0; }) } })); });
      if (items.length) out.push(sec(t('features'), h('div', { class: 'note', text: t('featHint') }), h('div', { class: 'chips' }, items)));
    }
    return out;
  }
  function act2(fn) { return (v) => { pushUndo(); fn(v); changed(true); }; }
  function shapeProps(o) {
    const k = LQ.Shapes.kinds[o.kind]; const p = o.p = Object.assign(LQ.Shapes.defaults(o.kind), o.p || {});
    const labels = { t: t('thick'), gap: t('gap'), n: t('count'), d: t('size'), r: t('round'), inner: t('inner'), pr: t('size'), o: t('inner'), hollow: t('inner') };
    const ranges = { t: [0.005, 0.45, 0.005], gap: [0, 0.3, 0.005], n: [3, 72, 1], d: [0.005, 0.15, 0.001], r: [0, 0.5, 0.01], inner: [0.1, 0.95, 0.01], pr: [0.05, 0.4, 0.01], o: [0.05, 0.6, 0.01], hollow: [0, 1, 1] };
    const sel = h('select', { on: { change: (e) => { pushUndo(); o.kind = e.target.value; o.p = LQ.Shapes.defaults(o.kind); changed(true); } } }, LQ.Shapes.list.map(kd => h('option', { value: kd, selected: kd === o.kind, text: ornName(kd) })));
    return [sec(t('shapeKind'), sel), Object.keys(k.p).length ? sec(t('params'), Object.keys(k.p).map(pk => { const r = ranges[pk] || [0, 1, 0.01]; return slider(labels[pk] || pk, p[pk], r[0], r[1], r[2], v => { p[pk] = v; }); })) : null,
      sec(null, slider(t('width'), o.w, 4, 4000, 1, v => { o.w = v; }), slider(t('height'), o.h, 4, 4000, 1, v => { o.h = v; }))];
  }
  function posSection(o) {
    return sec(t('position'),
      h('div', { class: 'kv', style: 'margin-bottom:8px' },
        h('div', { class: 'field' }, h('span', { text: 'X' }), h('input', { type: 'number', value: r2(o.x), on: { change: (e) => { pushUndo(); o.x = +e.target.value; changed(); } } })),
        h('div', { class: 'field' }, h('span', { text: 'Y' }), h('input', { type: 'number', value: r2(o.y), on: { change: (e) => { pushUndo(); o.y = +e.target.value; changed(); } } }))),
      slider(t('rotate'), o.rot || 0, -180, 180, 1, v => { o.rot = v; }),
      slider(t('scale'), o.sx || 1, 0.05, 6, 0.01, v => { const r = v / (o.sx || 1); o.sx = v; o.sy = (o.sy || 1) * r; }),
      h('div', { class: 'btns' }, btn(t('flipH'), act(() => { o.fx = !o.fx; }), 'sm' + (o.fx ? ' on' : ''), 'mirror'), btn(t('flipV'), act(() => { o.fy = !o.fy; }), 'sm' + (o.fy ? ' on' : '')), btn(t('center'), centerSel, 'sm')));
  }
  function actionsSection(o) {
    return sec(t('actions'), h('div', { class: 'btns' },
      btn(t('duplicate'), duplicate, 'sm', 'copy'), btn(t('mirrorCopy'), mirrorCopy, 'sm', 'mirror'),
      o.type === 'text' ? btn(t('splitWords'), splitWords, 'sm') : null,
      o.type === 'text' && Object.keys(o.ov || {}).length ? btn(t('resetLetters'), act(() => { o.ov = {}; }), 'sm', 'reset') : null,
      o.type !== 'image' && o.type !== 'path' ? btn(t('toPath'), toPath, 'sm') : null,
      o.type !== 'image' ? btn(t('libSaveSel'), saveSelToLib, 'sm') : null,
      btn(t('toFront'), () => reorder(1), 'sm', 'up'), btn(t('toBack'), () => reorder(-1), 'sm', 'down'),
      btn(o.locked ? t('unlock') : t('lock'), act(() => { o.locked = !o.locked; }), 'sm', o.locked ? 'unlock' : 'lock'),
      btn(t('del'), delSel, 'sm danger', 'trash')));
  }

  function glyphNav(o, gi, info) {
    const ch = info && info.ch ? info.ch : '';
    return h('div', { class: 'glyphnav' }, btn('›', () => stepGlyph(-1), 'sm ghost'), h('div', { class: 'gch' }, ch.trim() ? ch : '·', h('small', { text: t('letter') + ' ' + (gi + 1) + ' / ' + glyphCount(o) + (info && info.mark ? ' · ' + t('dot') : '') })), btn('‹', () => stepGlyph(1), 'sm ghost'));
  }
  /* select every letter of the connected piece / word that holds glyph gi */
  function lineGlyphs(o, gi) {
    const g = LQ.docGeometry(o); const info = g && g.ginfo[gi]; if (!info) return null;
    const all = []; for (const k in g.ginfo) { const x = g.ginfo[k]; if (x && x.line === info.line) all.push([+k, x]); }
    return { info, all, text: String(o.text).split('\n')[info.line] || '' };
  }
  function selectPiece(o, gi) {
    const L = lineGlyphs(o, gi); if (!L) return;
    const run = LQ.joinRuns(L.text).find(r => r.indexOf(L.info.cl) >= 0) || [L.info.cl];
    S.gsel = { id: o.id, gis: L.all.filter(([, x]) => run.indexOf(x.cl) >= 0).map(([k]) => k) }; render(); renderPanel();
  }
  function selectWord(o, gi) {
    const L = lineGlyphs(o, gi); if (!L) return;
    const tx = L.text; let a = L.info.cl, b = L.info.cl;
    while (a > 0 && !/\s/.test(tx[a - 1])) a--; while (b < tx.length && !/\s/.test(tx[b])) b++;
    S.gsel = { id: o.id, gis: L.all.filter(([, x]) => x.cl >= a && x.cl < b).map(([k]) => k) }; render(); renderPanel();
  }
  function propsGlyph() {
    const o = activeText();
    if (!o || !S.gsel || !S.gsel.gis.length) return h('div', null, h('div', { class: 'empty', text: t('pickLetter') }), o ? btn(t('next'), () => stepGlyph(1), 'block') : null);
    const gis = S.gsel.gis; const gi = gis[gis.length - 1];
    const g = LQ.docGeometry(o); const info = g && g.ginfo[gi];
    const v = o.ov[gi] || {};
    const set = (fn) => (val) => editGlyphs(ov => fn(ov, val));
    const wrap = h('div', null,
      gis.length === 1 ? glyphNav(o, gi, info) : h('div', { class: 'note', text: gis.length + ' ' + t('nLetters') }),
      sec(null,
        slider(t('moveX'), v.dx || 0, -2000, 2000, 1, set((ov, x) => { ov.dx = x; })),
        slider(t('moveY'), v.dy || 0, -2000, 2000, 1, set((ov, x) => { ov.dy = x; })),
        slider(t('scale'), v.s || 1, 0.1, 4, 0.01, set((ov, x) => { ov.s = x; })),
        slider(t('rotate'), v.rot || 0, -180, 180, 1, set((ov, x) => { ov.rot = x; })),
        slider(t('gWidth'), v.w || 1, 0.3, 3, 0.01, set((ov, x) => { ov.w = x; })),
        slider(t('gHeight'), v.h || 1, 0.3, 3, 0.01, set((ov, x) => { ov.h = x; })),
        slider(t('kashida'), v.st || 0, 0, 4000, 5, set((ov, x) => { ov.st = x; })),
        slider(t('kashPos'), v.sp == null ? 0.5 : v.sp, 0, 1, 0.01, set((ov, x) => { ov.sp = x; })),
        slider(t('kashBow'), v.kb == null ? (o.kbow == null ? 1 : o.kbow) : v.kb, 0, 3, 0.05, set((ov, x) => { ov.kb = x; }))),
      sec(t('metals'), X.metalRow(k => { pushUndo(); editGlyphs(ov => { ov.fill = LQ.metalFill(k); delete ov.color; }); changed(true); })),
      colorRow(t('letterColor'), v.color || LQ.style(o).fill.c, (c) => editGlyphs(ov => { ov.color = c; delete ov.fill; })),
      sec(null, h('div', { class: 'btns' },
        btn(t('hideDots'), act(() => editGlyphs(ov => { ov.nodots = !ov.nodots; })), 'sm' + (v.nodots ? ' on' : '')),
        btn(t('hideLetter'), act(() => editGlyphs(ov => { ov.hide = true; })), 'sm', 'eyeoff'),
        btn(t('tabAlts'), () => { S.tab = 'alts'; renderPanel(); }, 'sm'),
        btn(t('selPiece'), () => selectPiece(o, gi), 'sm'),
        btn(t('selWord'), () => selectWord(o, gi), 'sm'),
        btn(t('glyphToPath'), glyphToPath, 'sm'),
        btn(t('libSaveSel'), saveSelToLib, 'sm'),
        btn(t('resetLetter'), resetLetter, 'sm', 'reset'))),
    );
    if (info && info.parts > 1 && gis.length === 1) {
      wrap.append(sec(t('dotsOf'), h('div', { class: 'chips' }, Array.from({ length: info.parts }, (_, i) => h('button', { class: 'chip', text: i === 0 ? t('body') : t('dot') + ' ' + i, on: { click: () => { S.psel = { id: o.id, gi, part: i }; setLevel('part'); } } })))));
    }
    const hidden = Object.keys(o.ov).filter(k => o.ov[k].hide);
    if (hidden.length) wrap.append(btn(t('show') + ' (' + hidden.length + ')', act(() => { hidden.forEach(k => { delete o.ov[k].hide; cleanOv(o, k); }); }), 'sm ghost', 'eye'));
    return wrap;
  }
  function propsPart() {
    const o = activeText();
    if (!o || !S.psel) return h('div', { class: 'empty', text: t('pickPart') });
    const g = LQ.docGeometry(o); const info = g && g.ginfo[S.psel.gi];
    const v = ((o.ov[S.psel.gi] || {}).parts || {})[S.psel.part] || {};
    const set = (fn) => (val) => editPart(pv => fn(pv, val));
    const wrap = h('div', null, glyphNav(o, S.psel.gi, info),
      h('div', { class: 'note', text: (S.psel.part === 0 ? t('body') : t('dot') + ' ' + S.psel.part) }),
      sec(null,
        slider(t('moveX'), v.dx || 0, -1500, 1500, 1, set((pv, x) => { pv.dx = x; })),
        slider(t('moveY'), v.dy || 0, -1500, 1500, 1, set((pv, x) => { pv.dy = x; })),
        slider(t('scale'), v.s || 1, 0.1, 5, 0.01, set((pv, x) => { pv.s = x; })),
        slider(t('rotate'), v.rot || 0, -180, 180, 1, set((pv, x) => { pv.rot = x; }))),
      sec(t('metals'), X.metalRow(k => { pushUndo(); editPart(pv => { pv.fill = LQ.metalFill(k); delete pv.color; }); changed(true); })),
      colorRow(t('color'), v.color || LQ.style(o).fill.c, (c) => editPart(pv => { pv.color = c; delete pv.fill; })),
      h('div', { class: 'btns' }, btn(t('hide'), act(() => editPart(pv => { pv.hide = true; })), 'sm', 'eyeoff'), btn(t('resetLetter'), resetPart, 'sm', 'reset')));
    if (info && info.parts > 1) wrap.append(sec(t('dotsOf'), h('div', { class: 'chips' }, Array.from({ length: info.parts }, (_, i) => h('button', { class: 'chip' + (i === S.psel.part ? ' on' : ''), text: i === 0 ? t('body') : t('dot') + ' ' + i, on: { click: () => { S.psel.part = i; render(); renderPanel(); } } })))));
    return wrap;
  }

  /* alternates tab */
  function altsTab() {
    const o = activeText() || (one() && one().type === 'text' ? one() : null);
    const wrap = h('div');
    if (o && S.gsel && S.gsel.gis.length === 1 && S.level !== 'object') {
      const gi = S.gsel.gis[0]; const g = LQ.docGeometry(o); const info = g && g.ginfo[gi];
      wrap.append(glyphNav(o, gi, info));
      const alts = LQ.alternates(o, gi);
      const cur = (o.ov[gi] && o.ov[gi].gid != null) ? o.ov[gi].gid : (info ? info.gid0 : -1);
      if (alts.length <= 1) wrap.append(h('div', { class: 'note', text: t('altsNone') }));
      const grid = h('div', { class: 'alts' });
      for (const a of alts) {
        const bb = P.bbox(a.cmds); const pad = 40;
        const vb = isFinite(bb[0]) ? [bb[0] - pad, -bb[3] - pad, bb[2] - bb[0] + pad * 2, bb[3] - bb[1] + pad * 2] : [0, 0, 10, 10];
        const b = h('button', { class: 'alt' + (a.gid === cur ? ' on' : ''), title: a.label, on: { click: () => { pushUndo(); const v = o.ov[gi] = o.ov[gi] || {}; if (info && a.gid === info.gid0) delete v.gid; else v.gid = a.gid; cleanOv(o, gi); changed(true); } } });
        b.innerHTML = `<svg viewBox="${vb.map(r2).join(' ')}"><path transform="scale(1,-1)" d="${P.d(a.cmds)}"/></svg><small>${esc(a.label)}</small>`;
        grid.append(b);
      }
      wrap.append(sec(t('altsTitle'), grid));
      wrap.append(variantSection(o, gi));
      const ff = fontFormsSection(o, gi); if (ff) wrap.append(ff);
      wrap.append(sec(t('libTitle'), h('div', { class: 'btns' }, btn(t('libOpen'), openMyGlyphs, 'sm'), btn(t('libSaveSel'), saveSelToLib, 'sm'))));
    } else wrap.append(h('div', { class: 'note', text: t('altsPick') }), o ? btn(t('lvlGlyph'), () => { if (S.level === 'object') setLevel('glyph'); stepGlyph(1); S.tab = 'alts'; renderPanel(); }, 'block') : '');
    if (o) {
      const txt = o.text.split('\n')[0].slice(0, 24) || 'خەت';
      const grid = h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fill,minmax(130px,1fr))' });
      for (const f of LQ.catalog()) {
        const card = h('button', { class: 'card' + (f.id === o.font ? ' on' : ''), on: { click: () => { pushUndo(); o.font = f.id; o.ov = {}; o.wght = null; changed(true); } } });
        const th = h('div', { class: 'th', style: 'aspect-ratio:2.2;color:#111' });
        card.append(th, h('small', { text: (LQ.lang() === 'en' ? f.name : f.ku) }));
        const fill = () => { th.innerHTML = previewSVG(f.id, txt); };
        if (LQ.fontReady(f.id)) fill(); else { th.textContent = '…'; LQ.loadFont(f.id).then(fill).catch(() => { th.textContent = '✕'; }); }
        grid.append(card);
      }
      wrap.append(sec(t('altsFont'), grid));
    }
    return wrap;
  }

  /* style tab */
  const FX_PRESETS = [
    { k: 'fxNone', f: (s) => { s.stroke.on = false; s.shadow.on = false; s.extrude.on = false; s.outline2.on = false; s.fill.t = 'solid'; } },
    { k: 'fxGold', f: (s) => { s.fill.t = 'grad'; s.fill.c = '#F7D774'; s.fill.c2 = '#A8741A'; s.fill.a = 90; s.stroke.on = false; s.shadow.on = true; s.shadow.c = '#000000'; s.shadow.b = 6; s.shadow.x = 2; s.shadow.y = 4; s.shadow.o = 0.35; } },
    { k: 'fx3d', f: (s) => { s.extrude.on = true; s.extrude.d = 18; s.extrude.a = 45; s.extrude.c = '#7A3A08'; s.shadow.on = false; } },
    { k: 'fxLong', f: (s) => { s.extrude.on = true; s.extrude.d = 120; s.extrude.a = 45; s.extrude.c = '#2B2B33'; s.shadow.on = false; } },
    { k: 'fxSticker', f: (s) => { s.outline2.on = true; s.outline2.c = '#FFFFFF'; s.outline2.w = 28; s.shadow.on = true; s.shadow.c = '#000000'; s.shadow.b = 10; s.shadow.x = 0; s.shadow.y = 6; s.shadow.o = 0.3; } },
    { k: 'fxNeon', f: (s) => { s.fill.t = 'solid'; s.fill.c = '#FFFFFF'; s.stroke.on = true; s.stroke.c = '#FF7A1A'; s.stroke.w = 6; s.shadow.on = true; s.shadow.c = '#FF7A1A'; s.shadow.b = 30; s.shadow.x = 0; s.shadow.y = 0; s.shadow.o = 0.9; } },
    { k: 'fxDouble', f: (s) => { s.stroke.on = true; s.stroke.c = '#FFFFFF'; s.stroke.w = 8; s.outline2.on = true; s.outline2.c = '#111111'; s.outline2.w = 10; } },
  ];
  const off = (s) => { for (const k of ['stroke', 'shadow', 'extrude', 'outline2', 'bevel', 'inner', 'glow', 'reflect']) s[k].on = false; s.blur = 0; };
  const setFill = (s, m) => { Object.assign(s.fill, LQ.metalFill(m)); };
  FX_PRESETS[0].f = (s) => { off(s); s.fill.t = 'solid'; };
  FX_PRESETS[1].f = (s) => { off(s); setFill(s, 'gold'); };
  FX_PRESETS.splice(2, 0,
    { k: 'fxGold3', f: (s, z) => { off(s); setFill(s, 'goldLemon'); Object.assign(s.bevel, { on: true, k: 'round', d: z * 0.026, h: 1, soft: 0.45, a: -110, el: 66, hi: 0.7, lo: 1, g: 0.18, hc: '#fffbd0', lc: '#6e4300' }); Object.assign(s.shadow, { on: true, c: '#000000', b: z * 0.02, x: 0, y: z * 0.01, o: 0.55 }); } },
    { k: 'fxSilver3', f: (s, z) => { off(s); setFill(s, 'silverSoft'); Object.assign(s.bevel, { on: true, k: 'round', d: z * 0.026, h: 1, soft: 0.45, a: -110, el: 66, hi: 0.8, lo: 0.95, g: 0.2, hc: '#ffffff', lc: '#33363d' }); Object.assign(s.shadow, { on: true, c: '#000000', b: z * 0.02, x: 0, y: z * 0.01, o: 0.5 }); } },
    { k: 'fxGoldCut', f: (s, z) => { off(s); setFill(s, 'goldSoft'); Object.assign(s.bevel, { on: true, k: 'chisel', d: z * 0.05, h: 0.9, soft: 0.06, a: -120, hi: 0.75, lo: 0.75, g: 0.35, hc: '#fff3c0', lc: '#4a2600' }); Object.assign(s.shadow, { on: true, c: '#000000', b: z * 0.02, x: 0, y: z * 0.01, o: 0.55 }); } },
    { k: 'fxEmboss', f: (s, z) => { Object.assign(s.bevel, { on: true, k: 'round', d: z * 0.01, h: 0.8, soft: 0.4, a: -125, hi: 0.5, lo: 0.5, g: 0.2, hc: '#ffffff', lc: '#000000' }); } },
    { k: 'fxLine', f: (s, z) => { off(s); s.stroke.on = true; s.stroke.c = s.fill.t === 'none' ? s.stroke.c : s.fill.c; s.stroke.w = Math.max(1, r2(z * 0.003)); s.fill.t = 'none'; } });
  function styleTab() {
    const objs = selObjs().filter(o => o.type !== 'image');
    if (!objs.length) return h('div', null, h('div', { class: 'note', text: t('pickObj') }), pageSection());
    const o = objs[0]; const st = LQ.style(o), f = st.fill, grad = f.t === 'grad' || f.t === 'radial', D = Math.max(S.doc.w, S.doc.h), mx = Math.round(D / 12);
    const setAll = (fn) => { for (const x of objs) { x.style = LQ.style(x); fn(x.style, x); } };
    const live = (fn) => (v) => setAll(s => fn(s, v));
    const sl = (label, a, k, lo, hi, step) => slider(t(label), st[a][k], lo, hi, step, live((s, v) => { s[a][k] = v; }));
    const block = (a, title, note, ...kids) => sec(t(title), note ? h('div', { class: 'note', text: t(note) }) : null, check(t('on'), st[a].on, v => setAll((s, x) => { s[a].on = v; if (v && a === 'reflect') reflectAxis(objs); })), st[a].on ? h('div', null, ...kids) : null);
    const col = (label, a, k) => colorRow(t(label), st[a][k], live((s, v) => { s[a][k] = v; }));
    const curMetal = Object.keys(LQ.METALS).find(k => JSON.stringify(LQ.METALS[k].s) === JSON.stringify(f.stops));
    return h('div', null, objs.length === 1 ? X.foldSection() : null,
      sec(t('fxPresets'), h('div', { class: 'chips' }, FX_PRESETS.map(pr => h('button', { class: 'chip', text: t(pr.k), on: { click: act(() => { const bb = selBBox(), z = bb ? Math.max(bb[2] - bb[0], bb[3] - bb[1]) : 300; setAll(s => pr.f(s, z)); }) } })))),
      sec(t('metals'), X.metalRow(k => { pushUndo(); setAll(s => { const sc = s.fill.scope; setFill(s, k); s.fill.scope = sc; }); changed(true); }, grad ? curMetal : null)),
      sec(t('fill'), chips([['solid', t('solid')], ['grad', t('gradient')], ['radial', t('radial')], ['none', t('noFill')]], f.t, act2(v => setAll(s => { s.fill.t = v; s.fill.l = null; if (v === 'none' && !s.stroke.on) { s.stroke.on = true; s.stroke.c = s.fill.c; } })))),
      f.t === 'solid' ? colorRow(t('color'), f.c, live((s, v) => { s.fill.c = v; })) : null,
      grad ? X.gradEditor(f, (fn) => setAll(s => fn(s.fill))) : null,
      grad ? sec(null, chips([['object', t('scopeObj')], ['letter', t('scopeLetter')]], f.scope, act2(v => setAll(s => { s.fill.scope = v; })))) : null,
      f.t === 'grad' ? sec(null, slider(t('angle'), f.a, -180, 180, 1, live((s, v) => { s.fill.a = v; s.fill.l = null; }))) : null,
      grad && f.scope !== 'letter' && objs.length === 1 ? sec(null, h('div', { class: 'note', text: t('gradHint') }), f.l ? btn(t('gradReset'), act(() => setAll(s => { s.fill.l = null; })), 'sm', 'reset') : null) : null,
      h('hr', { class: 'sep' }),
      block('bevel', 'bevel', null, chips([['round', t('bvRound')], ['chisel', t('bvChisel')]], st.bevel.k, act2(v => setAll(s => { s.bevel.k = v; }))), h('div', { style: 'height:8px' }),
        sl('bvSize', 'bevel', 'd', 1, mx, 0.5), sl('bvDepth', 'bevel', 'h', 0.1, 3, 0.05), sl('bvSoft', 'bevel', 'soft', 0, 1, 0.01), sl('bvAngle', 'bevel', 'a', -180, 180, 1), sl('bvEl', 'bevel', 'el', 10, 85, 1), sl('bvHi', 'bevel', 'hi', 0, 1.5, 0.05), sl('bvLo', 'bevel', 'lo', 0, 1.5, 0.05), sl('bvGloss', 'bevel', 'g', 0, 1.5, 0.05), col('bvHi', 'bevel', 'hc'), col('bvLc', 'bevel', 'lc')),
      block('stroke', 'stroke', null, sl('strokeW', 'stroke', 'w', 0.5, 60, 0.5), sl('dash', 'stroke', 'dash', 0, 60, 1), sec(t('strokeMetal'), X.metalRow(k => { pushUndo(); setAll(s => { s.stroke.m = k; }); changed(true); }, st.stroke.m)), colorRow(t('color'), st.stroke.c, live((s, v) => { s.stroke.c = v; s.stroke.m = ''; }))),
      block('shadow', 'shadow', null, sl('blur', 'shadow', 'b', 0, 80, 1), slider('X', st.shadow.x, -100, 100, 1, live((s, v) => { s.shadow.x = v; })), slider('Y', st.shadow.y, -100, 100, 1, live((s, v) => { s.shadow.y = v; })), sl('opacity', 'shadow', 'o', 0, 1, 0.05), col('color', 'shadow', 'c')),
      block('inner', 'innerSh', null, sl('blur', 'inner', 'b', 0, 80, 1), slider('X', st.inner.x, -60, 60, 1, live((s, v) => { s.inner.x = v; })), slider('Y', st.inner.y, -60, 60, 1, live((s, v) => { s.inner.y = v; })), sl('opacity', 'inner', 'o', 0, 1, 0.05), col('color', 'inner', 'c')),
      block('glow', 'glow', null, sl('blur', 'glow', 'b', 1, 80, 1), sl('opacity', 'glow', 'o', 0, 1, 0.05), col('color', 'glow', 'c')),
      block('reflect', 'reflect', null, sl('opacity', 'reflect', 'o', 0, 1, 0.05), sl('rfLen', 'reflect', 'len', 0.1, 1, 0.05), sl('rfGap', 'reflect', 'gap', 0, 200, 1)),
      block('extrude', 'extrude', 'extrudeHint', sl('depth', 'extrude', 'd', 1, 200, 1), sl('angle', 'extrude', 'a', -180, 180, 1), col('color', 'extrude', 'c')),
      block('outline2', 'outline2', null, sl('strokeW', 'outline2', 'w', 1, 120, 1), col('color', 'outline2', 'c')),
      sec(null, slider(t('opacity'), st.op, 0.05, 1, 0.05, live((s, v) => { s.op = v; })), slider(t('objBlur'), st.blur, 0, 80, 0.5, live((s, v) => { s.blur = v; }))),
      sec(t('blend'), chips(['normal', 'screen', 'multiply', 'overlay', 'soft-light'].map(k => [k, t('bm_' + k)]), st.blend, act2(v => setAll(s => { s.blend = v; })))),
      h('div', { class: 'btns' }, btn(t('copyStyle'), () => { S.styleClip = clone(LQ.style(o)); toast(t('copied')); }, 'sm', 'copy'), S.styleClip ? btn(t('pasteStyle'), act(() => setAll(s => Object.assign(s, clone(S.styleClip)))), 'sm') : null));
  }
  /* one floor line for everything that is mirrored together */
  function reflectAxis(objs) {
    const bb = selBBox(); if (!bb) return; let y1 = -Infinity, y0 = Infinity; for (const o of objs) { const g = LQ.docGeometry(o); if (g && g.bbox) { y1 = Math.max(y1, g.bbox[3]); y0 = Math.min(y0, g.bbox[1]); } }
    for (const o of objs) { o.style = LQ.style(o); if (isFinite(y1)) { o.style.reflect.y = r2(y1 - o.y); o.style.reflect.h = r2(y1 - y0); } }
  }

  /* layers tab */
  function objLabel(o) { return o.name || (o.type === 'text' ? (o.text.replace(/\n/g, ' ').slice(0, 26) || t('tText')) : o.type === 'shape' ? ornName(o.kind) : o.type === 'image' ? t('tImage') : t('tPath')); }
  function layersTab() {
    const list = S.doc.objects.slice().reverse();
    if (!list.length) return h('div', { class: 'empty', text: t('layersEmpty') });
    return h('div', null, list.map(o => h('div', { class: 'layer' + (S.sel.indexOf(o.id) >= 0 ? ' on' : ''), on: { click: (e) => { if (e.target.closest('button')) return; if (S.level !== 'object') setLevel('object'); select([o.id], e.shiftKey); } } },
      h('div', { class: 'lt', text: { text: t('tText'), shape: t('tShape'), image: t('tImage'), path: t('tPath') }[o.type] }),
      h('div', { class: 'ln', text: (o.group ? '⛓ ' : '') + objLabel(o), title: t('rename'), on: { dblclick: () => openRename(o) } }),
      h('button', { title: t('rename'), on: { click: () => openRename(o) } }, ic('pen')),
      h('button', { title: o.visible === false ? t('show') : t('hide'), on: { click: act(() => { o.visible = o.visible === false; }) } }, ic(o.visible === false ? 'eyeoff' : 'eye')),
      h('button', { title: o.locked ? t('unlock') : t('lock'), on: { click: act(() => { o.locked = !o.locked; }) } }, ic(o.locked ? 'lock' : 'unlock')),
      h('button', { title: t('toFront'), on: { click: () => moveLayer(o.id, 1) } }, ic('up')),
      h('button', { title: t('toBack'), on: { click: () => moveLayer(o.id, -1) } }, ic('down')))));
  }

  /* Kurdish keyboard */
  function kurdishKeyboard(insert, back) {
    const rows = ['ق و ە ر ت ی ێ ئ ۆ پ', 'ا س د ف گ ه ژ ک ل ڵ', 'ز خ ج ڤ ب ن م ڕ چ ش', 'ع غ ح ص ض ط ظ ث ذ ة', 'ي ك ء أ إ آ ـ ﷲ ، ؟', 'َ ِ ُ ّ ْ ً ٍ ٌ ٰ ٓ'];
    const wrap = h('div', { class: 'kbd' });
    rows.forEach(r => r.split(' ').forEach(ch => wrap.append(h('button', { text: ch, on: { mousedown: (e) => e.preventDefault(), click: () => insert(ch) } }))));
    wrap.append(h('button', { class: 'w', text: '⌫', on: { mousedown: (e) => e.preventDefault(), click: back } }), h('button', { class: 'w', text: '␣', on: { mousedown: (e) => e.preventDefault(), click: () => insert(' ') } }), h('button', { class: 'w', text: '↵', on: { mousedown: (e) => e.preventDefault(), click: () => insert('\n') } }));
    return wrap;
  }

  /* ---------- modal ---------- */
  function openModal(title, body, foot, small) {
    delete $('#modal').dataset.keep;
    const card = $('#modalCard'); card.className = 'modal-card' + (small ? ' sm' : ''); card.innerHTML = '';
    card.append(h('div', { class: 'mh' }, h('h3', { text: title }), h('button', { class: 'x', title: t('close'), on: { click: closeModal } }, ic('close'))), h('div', { class: 'mb' }, body));
    if (foot) card.append(h('div', { class: 'mf' }, foot));
    $('#modal').classList.remove('hidden');
  }
  function closeModal() { $('#modal').classList.add('hidden'); $('#modalCard').innerHTML = ''; }
  function alertBox(title, msg) {
    openModal(title, h('p', { text: msg, style: 'line-height:1.8;white-space:pre-line' }), [btn(t('ok'), closeModal, 'or')], true);
  }
  function confirmBox(msg, yes) {
    openModal(t('ok'), h('p', { text: msg, style: 'line-height:1.8' }), [btn(t('cancel'), closeModal, 'ghost'), btn(t('ok'), () => { closeModal(); yes(); }, 'or')], true);
  }

  /* font dialog */
  const SCRIPTS = ['all', 'fav', 'naskh', 'nastaliq', 'ruqaa', 'kufi', 'thuluth', 'diwani', 'shikasta', 'display', 'custom'];
  let fontTab = 'all', fontQuery = '';
  function favFonts() { try { return JSON.parse(localStorage.getItem('lq.favfonts') || '[]'); } catch (e) { return []; } }
  function toggleFav(id) { const a = favFonts(); const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.push(id); try { localStorage.setItem('lq.favfonts', JSON.stringify(a)); } catch (e) {} }
  /* ---- installed (system) fonts: Windows/Linux via Electron, Android via the WebView bridge ---- */
  function sysFontsAvailable() { return !!((window.lahyNative && window.lahyNative.listFonts) || (window.LahyAndroid && window.LahyAndroid.listFonts)); }
  async function listSysFonts() {
    if (window.lahyNative && window.lahyNative.listFonts) return await window.lahyNative.listFonts();
    if (window.LahyAndroid && window.LahyAndroid.listFonts) { try { return JSON.parse(window.LahyAndroid.listFonts() || '[]'); } catch (e) { return []; } }
    return [];
  }
  async function readSysFont(p) {
    let b64 = null;
    if (window.lahyNative && window.lahyNative.readFont) b64 = await window.lahyNative.readFont(p);
    else if (window.LahyAndroid && window.LahyAndroid.readFont) b64 = window.LahyAndroid.readFont(p);
    if (!b64) throw new Error('read');
    const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  const sysCache = {};
  async function openSysFonts(o, script, back) {
    const body = h('div');
    body.append(h('div', { class: 'note', text: t('loading') }));
    openModal(t('sysFonts'), body);
    let fonts = [];
    try { fonts = await listSysFonts(); } catch (e) { console.error(e); }
    let q = '', onlyAr = false, shown = 60;
    const draw = () => {
      body.innerHTML = '';
      const inp = h('input', { type: 'search', placeholder: t('fontSearch'), value: q, style: 'width:100%;margin-bottom:8px', on: { input: (e) => { q = e.target.value; shown = 60; const pos = e.target.selectionStart; draw(); const n = body.querySelector('input[type=search]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} } } } });
      body.append(inp, h('div', { class: 'note', text: t('sysFontsHint').replace('{n}', fonts.length) }));
      const ql = q.trim().toLowerCase();
      const list = fonts.filter(f => !ql || f.name.toLowerCase().indexOf(ql) >= 0);
      if (!list.length) body.append(h('div', { class: 'empty', text: fonts.length ? t('noResults') : t('sysFontsNone') }));
      const grid = h('div', { style: 'display:flex;flex-direction:column;gap:6px' });
      for (const f of list.slice(0, shown)) {
        const pv = h('div', { style: 'width:150px;height:40px;flex:none;color:var(--tx);font-size:11px;opacity:.7', text: t('sysPreview') });
        const useB = h('span', { class: 'btn sm or', text: t('sysUse') });
        const row = h('div', { class: 'fontbtn sysfont', style: 'cursor:pointer' }, pv, h('div', { class: 'fn' }, h('b', { text: f.name }), h('small', { text: f.size ? Math.round(f.size / 1024) + ' KB' : '' })), useB);
        const preview = async () => {
          try {
            pv.textContent = t('loading');
            let id = sysCache[f.path];
            if (!id) {
              const bytes = await readSysFont(f.path); await LQ.init();
              id = 'sysp_' + Object.keys(sysCache).length; const rec = LQ.registerCustomFont(id, f.name, bytes);
              LQ.customFonts = LQ.customFonts.filter(x => x.id !== id); // preview only, not in the catalogue until added
              sysCache[f.path] = id; sysCache[id] = bytes; if (!rec.unis || rec.unis.size < 10) throw new Error('bad');
            }
            const txt = (o && o.text ? o.text.split('\n')[0] : '').slice(0, 22) || 'لاهی سپەیس';
            const miss = LQ.hasChars(id, txt);
            pv.innerHTML = previewSVG(id, txt); const s = pv.querySelector('svg'); if (s) s.style.cssText = 'width:100%;height:100%';
            pv.title = miss.length ? t('sysMissing') + ' ' + miss.join(' ') : '';
            if (miss.length) pv.style.outline = '1px dashed var(--or)';
          } catch (e) { console.error(e); pv.textContent = '✕'; }
        };
        row.addEventListener('click', preview);
        useB.addEventListener('click', async (e) => {
          e.stopPropagation();
          try { let bytes = sysCache[sysCache[f.path]]; if (!bytes) bytes = await readSysFont(f.path); const id = await importFontBytes(bytes, f.name, script || 'display', o, null, true); if (id) { closeModal(); } }
          catch (er) { console.error(er); toast(t('fontBad')); }
        });
        grid.append(row);
      }
      body.append(grid);
      if (list.length > shown) body.append(btn(t('showMore') + ' (' + (list.length - shown) + ')', () => { shown += 60; draw(); }, 'ghost block'));
      if (back) body.append(h('hr', { class: 'sep' }), btn(t('back'), () => { closeModal(); openFontDialog(o); }, 'ghost block'));
    };
    draw();
  }
  function openFontDialog(o) { window.LQStats && LQStats.feature('fonts');
    const body = h('div');
    const copyBtn = btn(t('expCopy'), copySVG, 'ghost', 'copy');
    const draw = () => {
      body.innerHTML = ''; copyBtn.style.display = EX.fmt === 'lahy' ? 'none' : '';
      body.append(h('div', { class: 'chips', style: 'margin-bottom:12px' }, SCRIPTS.map(s => h('button', { class: 'chip' + (s === fontTab ? ' on' : ''), text: t('sc_' + s), on: { click: () => { fontTab = s; draw(); } } }))));
      const favs = favFonts();
      const q = (fontQuery || '').trim().toLowerCase();
      const search = h('input', { type: 'search', placeholder: t('fontSearch'), value: fontQuery, style: 'width:100%;margin-bottom:10px', on: { input: (e) => { fontQuery = e.target.value; const pos = e.target.selectionStart; draw(); const n = body.querySelector('input[type=search]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} } } } });
      body.append(search);
      const list = LQ.catalog().filter(f => (fontTab === 'all' || f.script === fontTab || (fontTab === 'custom' && f.custom) || (fontTab === 'fav' && favs.indexOf(f.id) >= 0)) && (!q || (f.name + ' ' + (f.ku || '')).toLowerCase().indexOf(q) >= 0));
      if (['thuluth', 'diwani', 'shikasta'].indexOf(fontTab) >= 0) body.append(h('div', { class: 'note warn', text: t('missingScript') }), h('div', { class: 'note', text: t('missingSuggest') }));
      const txt = (o.text.split('\n')[0] || '').slice(0, 22) || 'لاهی سپەیس';
      const grid = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
      for (const f of list) {
        const b = h('button', { class: 'fontbtn' + (f.id === o.font ? ' on' : ''), style: f.id === o.font ? 'border-color:var(--or)' : '', on: { click: () => { pushUndo(); const prevFont = o.font; o.font = f.id; if (prevFont !== f.id) { o.ov = {}; o.wght = null; o.features = {}; } closeModal(); changed(true); } } });
        const pv = h('div', { style: 'width:150px;height:46px;flex:none;color:var(--tx)' });
        b.append(pv, h('div', { class: 'fn' }, h('b', { text: LQ.lang() === 'en' ? f.name : f.ku }), h('small', { text: t('sc_' + f.script) + (f.kurdish === false ? ' · ⚠ ' + t('noKurdish') : '') })));
        const star = h('span', { class: 'btn sm ghost fav' + (favs.indexOf(f.id) >= 0 ? ' on' : ''), title: t('fontFav'), text: favs.indexOf(f.id) >= 0 ? '★' : '☆', on: { click: (e) => { e.stopPropagation(); toggleFav(f.id); draw(); } } });
        b.append(star);
        if (f.custom) { const rm = h('span', { class: 'btn sm ghost', title: t('removeFont'), on: { click: async (e) => { e.stopPropagation(); await DB.del('fonts', f.id); LQ.customFonts = LQ.customFonts.filter(x => x.id !== f.id); draw(); } } }, ic('trash')); b.append(rm); }
        const fill = () => { pv.innerHTML = previewSVG(f.id, txt); const s = pv.querySelector('svg'); if (s) s.style.cssText = 'width:100%;height:100%'; const m = LQ.missingChars(f.id, o.text), sm = b.querySelector('small'); if (m.length && sm) { sm.textContent = t('sc_' + f.script) + ' · ⚠ ' + t('fontLacks') + ' ' + m.join(' '); b.style.opacity = '.6'; } };
        if (LQ.fontReady(f.id)) fill(); else { pv.textContent = t('loading'); LQ.loadFont(f.id).then(fill).catch(() => { pv.textContent = '✕'; }); }
        grid.append(b);
      }
      if (!list.length && fontTab === 'custom') grid.append(h('div', { class: 'empty', text: t('importFont') }));
      body.append(grid);
      const scSel = h('select', null, ['thuluth', 'diwani', 'shikasta', 'naskh', 'nastaliq', 'ruqaa', 'kufi', 'display'].map(s => h('option', { value: s, text: t('sc_' + s), selected: s === fontTab })));
      body.append(h('hr', { class: 'sep' }), sec(t('importFont'), h('div', { class: 'row' }, h('label', { text: t('importAs') }), h('div', { class: 'grow' }, scSel)),
        btn(t('importFont'), () => pickFile('.ttf,.otf,font/ttf,font/otf', (file) => importFont(file, scSel.value, o, draw)), 'or block', 'open'),
        sysFontsAvailable() ? btn(t('sysFonts'), () => openSysFonts(o, scSel.value, draw), 'ghost block', 'open') : h('div', { class: 'note', text: t('sysFontsWeb') })));
    };
    draw();
    openModal(t('chooseFont'), body);
  }
  async function importFont(file, script, o, redraw) {
    try { return await importFontBytes(new Uint8Array(await file.arrayBuffer()), file.name, script, o, redraw); }
    catch (e) { console.error(e); toast(t('fontBad')); }
  }
  async function importFontBytes(bytes, fname, script, o, redraw, apply) {
    try {
      const sig = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
      if (!(sig === '\0\x01\0\0' || sig === 'OTTO' || sig === 'true')) throw new Error('bad');
      await LQ.init();
      const id = 'c_' + Date.now().toString(36);
      const name = fname.replace(/^.*[\\/]/, '').replace(/\.(ttf|otf)$/i, '');
      const rec = LQ.registerCustomFont(id, name, bytes);
      if (!rec.unis || rec.unis.size < 10) throw new Error('bad');
      const kurdish = ['ڕ', 'ۆ', 'ێ', 'ڵ'].every(ch => rec.unis.has(ch.codePointAt(0)));
      const meta = LQ.fontMeta(id); meta.script = script; meta.custom = true; meta.kurdish = kurdish;
      await DB.put('fonts', { id, name, script, kurdish, b64: LQ.bufToB64(bytes) });
      toast(t('fontImported') + (kurdish ? '' : ' · ' + t('noKurdish')));
      if (apply && o) { pushUndo(); o.font = id; o.ov = {}; o.wght = null; o.features = {}; changed(true); }
      fontTab = script; if (redraw) redraw();
      return id;
    } catch (e) { console.error(e); toast(t('fontBad')); }
  }

  /* ornaments dialog */
  const ORN_NAMES = { circle: ['بازنە', 'Circle'], ring: ['ئەڵقە', 'Ring'], doubleRing: ['دوو ئەڵقە', 'Double ring'], beadRing: ['ئەڵقەی خاڵ', 'Bead ring'], rect: ['چوارگۆشە', 'Rectangle'], frame: ['چوارچێوە', 'Frame'], doubleFrame: ['چوارچێوەی دووانە', 'Double frame'], nuqta: ['خاڵی قەڵەم', 'Pen nuqta'], star: ['ئەستێرە', 'Star'], khatam: ['خاتەم (٨ لا)', 'Khatam star'], polygon: ['فرەلا', 'Polygon'], shamsa: ['شەمسە', 'Shamsa'], flower: ['گوڵ', 'Flower'], crescent: ['مانگی یەکشەوە', 'Crescent'], arch: ['کەوانە (میحراب)', 'Arch'], archFrame: ['چوارچێوەی کەوانە', 'Arch frame'], drop: ['دڵۆپ', 'Drop'], leaf: ['گەڵا', 'Leaf'], heart: ['دڵ', 'Heart'], line: ['هێڵ', 'Line'], decoLine: ['هێڵی ڕازاوە', 'Deco line'], swirl: ['پێچ', 'Swirl'], corner: ['گۆشەی ڕازاوە', 'Corner'] };
  function ornName(k) { const n = ORN_NAMES[k] || LQ.Shapes.names[k]; return n ? (LQ.lang() === 'en' ? n[1] : n[0]) : k; }
  function openOrnaments() { window.LQStats && LQStats.feature('ornaments');
    const body = h('div');
    const grid = h('div', { class: 'ornGrid' });
    for (const kd of LQ.Shapes.list) {
      const pcs = LQ.Shapes.build({ kind: kd, w: 100, h: 100 });
      const b = h('button', { class: 'orn', title: ornName(kd), on: { click: () => { addShape(kd); closeModal(); } } });
      b.innerHTML = `<svg viewBox="-56 -56 112 112"><path d="${pcs.map(P.d).join('')}"/></svg>`;
      grid.append(b);
    }
    body.append(sec(t('ornShapes'), grid), X.lightSection());
    const marks = ['﴾', '﴿', '۞', '۩', '۝', '✦', '❁', '❀', '٭', '۔', '؛', '«', '»', 'ﷲ', 'ﷺ', '﷽'];
    const mg = h('div', { class: 'ornGrid' }, marks.map(m => h('button', { class: 'orn', text: m, on: { click: () => { addMark(m); closeModal(); } } })));
    body.append(sec(t('ornMarks'), mg));
    const har = ['َ', 'ِ', 'ُ', 'ّ', 'ْ', 'ً', 'ٍ', 'ٌ', 'ٰ', 'ٓ', 'ٔ', 'ٕ'];
    const hg = h('div', { class: 'ornGrid' }, har.map(m => h('button', { class: 'orn', text: 'ـ' + m + 'ـ', on: { click: () => { addHaraka(m); closeModal(); } } })));
    body.append(sec(t('ornHarakat'), h('div', { class: 'note', text: t('harakatHint') }), hg));
    openModal(t('ornTitle'), body);
  }
  function addShape(kind) { window.LQStats && LQStats.feature('shape_'+kind);
    pushUndo();
    const s = Math.min(S.doc.w, S.doc.h) * (kind === 'line' || kind === 'decoLine' ? 0.6 : 0.3);
    const wide = kind === 'line' || kind === 'decoLine';
    const o = addObject({ id: newId(), type: 'shape', kind, p: LQ.Shapes.defaults(kind), w: s, h: wide ? s * 0.1 : (kind === 'arch' || kind === 'archFrame' ? s * 1.3 : s), x: S.doc.w / 2, y: S.doc.h / 2, rot: 0, sx: 1, sy: 1, style: Object.assign(LQ.defaultStyle(), { fill: { t: 'solid', c: kind === 'nuqta' ? '#FF7A1A' : '#111111', c2: '#FF7A1A', a: 90 } }) });
    changed(true); return o;
  }
  function addMark(m) {
    pushUndo(); addObject(textObj({ text: m, font: m === '﷽' || m === 'ﷲ' || m === 'ﷺ' ? 'amiri' : 'amiri', size: Math.round(Math.min(S.doc.w, S.doc.h) / 6), x: S.doc.w / 2, y: S.doc.h / 2 })); changed(true);
  }
  function addHaraka(m) {
    const o = one() || activeText();
    if (!o || o.type !== 'text') { pushUndo(); addObject(textObj({ text: 'ـ' + m, x: S.doc.w / 2, y: S.doc.h / 2 })); return changed(true); }
    pushUndo();
    let pos = o.text.length;
    if (S.gsel && S.gsel.gis.length && S.gsel.id === o.id) {
      const L = LQ.layoutText(o); const g = L.glyphs.find(x => x.i === S.gsel.gis[0]);
      if (g) { const starts = []; let acc = 0; for (const ln of o.text.split('\n')) { starts.push(acc); acc += ln.length + 1; } pos = starts[g.line] + g.cl + 1; }
    }
    setText(o, o.text.slice(0, pos) + m + o.text.slice(pos)); changed(true);
  }

  /* templates dialog */
  /* ---------- v2: Quran ayah picker (Tanzil text, verbatim) ---------- */
  let quranP = null;
  function loadQuran() {
    if (window.LQ_QURAN) return Promise.resolve(window.LQ_QURAN);
    if (!quranP) quranP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/quran-data.js'; s.onload = () => res(window.LQ_QURAN); s.onerror = () => { quranP = null; rej(new Error('quran')); }; document.head.appendChild(s); });
    return quranP;
  }
  const AR_DIG = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  async function openQuran() { window.LQStats && LQStats.feature('quran');
    const body = h('div', { class: 'qpick' }, h('div', { class: 'note', text: '…' }));
    openModal(t('quranTitle'), body, null);
    let Q; try { Q = await loadQuran(); } catch (e) { body.innerHTML = ''; body.append(h('div', { class: 'note warn', text: t('quranFail') })); return; }
    if (!Q._idx) { Q._idx = {}; for (const ln of Q.t.split('\n')) { const a = ln.indexOf('|'), b = ln.indexOf('|', a + 1); const su = +ln.slice(0, a), ay = +ln.slice(a + 1, b); (Q._idx[su] = Q._idx[su] || [])[ay] = ln.slice(b + 1); } }
    const st = S.qp || (S.qp = { su: 1, a: 1, b: 7, nums: true, perLine: false });
    body.innerHTML = '';
    const suSel = h('select', null, Q.s.map((x, i) => h('option', { value: i + 1, text: AR_DIG(i + 1) + ' · ' + x[0] + ' · ' + x[1] })));
    suSel.value = st.su;
    const aIn = h('input', { type: 'number', min: 1, value: st.a }), bIn = h('input', { type: 'number', min: 1, value: st.b });
    const prev = h('div', { class: 'qprev', dir: 'rtl' });
    const nums = h('input', { type: 'checkbox', checked: st.nums }), perLine = h('input', { type: 'checkbox', checked: st.perLine });
    const build = () => {
      const su = +suSel.value, n = Q.s[su - 1][2];
      let a = Math.max(1, Math.min(n, +aIn.value || 1)), b = Math.max(a, Math.min(n, +bIn.value || a));
      if (b - a > 49) b = a + 49;
      Object.assign(st, { su, a, b, nums: nums.checked, perLine: perLine.checked });
      const parts = []; for (let i = a; i <= b; i++) parts.push(Q._idx[su][i] + (st.nums ? ' \u06DD' + AR_DIG(i) : ''));
      if (st.perLine) return parts.join('\n');
      // wrap into balanced lines of about 7 words (ayah number marks stay with their word)
      const words = parts.join(' ').split(' '); const nl = Math.max(1, Math.round(words.length / 7)); const per = Math.ceil(words.length / nl); const lines = [];
      for (let i = 0; i < words.length; i += per) lines.push(words.slice(i, i + per).join(' '));
      return lines.join('\n');
    };
    const upd = () => { prev.textContent = build().replace(/\u06DD([\u0660-\u0669]+)/g, '﴿$1﴾'); };
    suSel.addEventListener('change', () => { const n = Q.s[+suSel.value - 1][2]; aIn.value = 1; bIn.value = Math.min(n, 7); aIn.max = bIn.max = n; upd(); });
    [aIn, bIn, nums, perLine].forEach(x => x.addEventListener('input', upd));
    body.append(
      h('div', { class: 'row' }, h('label', { text: t('surah') }), h('div', { class: 'grow' }, suSel)),
      h('div', { class: 'row' }, h('label', { text: t('ayahFrom') }), aIn, h('label', { text: t('ayahTo') }), bIn),
      h('label', { class: 'row', style: 'cursor:pointer' }, nums, h('span', { text: t('ayahNums') })),
      h('label', { class: 'row', style: 'cursor:pointer' }, perLine, h('span', { text: t('ayahPerLine') })),
      prev,
      h('div', { class: 'note', text: t('quranCredit') }),
      h('div', { class: 'btns' }, btn(t('insert'), async () => {
        const txt = build(); await LQ.loadFont('amiri'); pushUndo();
        const o = addObject(textObj({ text: txt, font: 'amiri', size: txt.length > 120 ? 60 : 110, x: S.doc.w / 2, y: S.doc.h / 2, name: Q.s[st.su - 1][0] + ' ' + AR_DIG(st.a) + (st.b > st.a ? '–' + AR_DIG(st.b) : '') }));
        o.align = 'center';
        const L = LQ.layoutText(o); if (L && L.W) { const w = L.W * L.k; if (w > 0) { let f = S.doc.w * 0.86 / w; const hh = L.H * L.k; if (hh > 0) f = Math.min(f, S.doc.h * 0.8 / hh); o.size = Math.max(16, Math.min(220, Math.round(o.size * f))); } }
        closeModal(); changed(true);
      }, 'or')));
    upd();
  }

  /* ---------- v2: every glyph of a font (ornaments, ligatures, swashes) ---------- */
  function openGlyphs() { window.LQStats && LQStats.feature('glyph_browser');
    const o0 = activeText() || (one() && one().type === 'text' ? one() : null);
    const st = S.gb || (S.gb = { font: o0 ? o0.font : 'amiri', page: 0 });
    if (o0) st.font = o0.font;
    const body = h('div');
    openModal(t('glyphsTitle'), body, null);
    const target = (o0 && S.level !== 'object' && S.gsel && S.gsel.gis.length === 1) ? { o: o0, gi: S.gsel.gis[0] } : null;
    const draw = async () => {
      body.innerHTML = '';
      const fsel = h('select', null, LQ.catalog().map(f => h('option', { value: f.id, text: LQ.lang() === 'en' ? f.name : f.ku })));
      fsel.value = st.font; fsel.addEventListener('change', () => { st.font = fsel.value; st.page = 0; draw(); });
      body.append(h('div', { class: 'row' }, h('label', { text: t('font') }), h('div', { class: 'grow' }, fsel)),
        h('div', { class: 'note', text: target ? t('glyphsReplace') : t('glyphsAdd') }), btn(t('libOpen'), () => { closeModal(); openMyGlyphs(); }, 'sm'));
      try { await LQ.loadFont(st.font); } catch (e) { body.append(h('div', { class: 'note warn', text: '✕' })); return; }
      const rec = LQ.fonts[st.font]; const mx = rec.face.referenceTable('maxp');
      const total = mx && mx.length > 5 ? (mx[4] << 8 | mx[5]) : 0; const per = 80;
      const pages = Math.max(1, Math.ceil(total / per)); st.page = Math.min(st.page, pages - 1);
      const grid = h('div', { class: 'gbrowse' });
      for (let gid = st.page * per; gid < Math.min(total, (st.page + 1) * per); gid++) {
        const gl = LQ.glyph(rec, null, gid); if (gl.empty) continue;
        const bb = gl.bbox, pad = rec.upm * 0.06;
        const b = h('button', { title: 'glyph ' + gid, on: { click: () => pickGlyph(rec, gid) } });
        b.innerHTML = `<svg viewBox="${r2(bb[0] - pad)} ${r2(-bb[3] - pad)} ${r2(bb[2] - bb[0] + 2 * pad)} ${r2(bb[3] - bb[1] + 2 * pad)}"><path transform="scale(1,-1)" d="${P.d(gl.cmds)}"/></svg><small>${gid}</small>`;
        grid.append(b);
      }
      body.append(grid, h('div', { class: 'pager' }, btn('›', () => { if (st.page > 0) { st.page--; draw(); } }, 'sm ghost'), h('span', { text: (st.page + 1) + ' / ' + pages + ' · ' + total + ' ' + t('glyphsN') }), btn('‹', () => { if (st.page < pages - 1) { st.page++; draw(); } }, 'sm ghost')));
    };
    function pickGlyph(rec, gid) {
      pushUndo();
      if (target && target.o.font === st.font) {
        const v = target.o.ov[target.gi] = target.o.ov[target.gi] || {}; v.gid = gid; cleanOv(target.o, target.gi);
      } else {
        const gl = LQ.glyph(rec, null, gid); const bb = gl.bbox; const k = 300 / Math.max(1, Math.max(bb[2] - bb[0], bb[3] - bb[1]));
        const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
        const cmds = P.map(gl.cmds, (x, y) => [(x - cx) * k, -(y - cy) * k]);
        addObject({ id: newId(), type: 'path', name: (LQ.fontMeta(st.font) || {}).ku + ' #' + gid, cmds, x: S.doc.w / 2, y: S.doc.h / 2, rot: 0, sx: 1, sy: 1, style: LQ.defaultStyle(), visible: true });
      }
      closeModal(); changed(true);
    }
    draw();
  }

  /* ---------- v2: non-printing guide lines (never exported) ---------- */
  const GUIDE_KINDS = [['h', 'gH'], ['v', 'gV'], ['d1', 'gD1'], ['d2', 'gD2'], ['circle', 'gCircle'], ['ellipse', 'gEllipse']];
  function guidePath(gd, W, H) {
    const cx = gd.cx == null ? W / 2 : gd.cx, cy = gd.cy == null ? H / 2 : gd.cy;
    if (gd.k === 'h') return `M-99999 ${gd.v}H99999`;
    if (gd.k === 'v') return `M${gd.v} -99999V99999`;
    if (gd.k === 'd1' || gd.k === 'd2') { const a = (gd.a == null ? 45 : gd.a) * Math.PI / 180 * (gd.k === 'd2' ? -1 : 1), L = 99999; return `M${cx - Math.cos(a) * L} ${cy - Math.sin(a) * L}L${cx + Math.cos(a) * L} ${cy + Math.sin(a) * L}`; }
    const rx = gd.r || 300, ry = gd.k === 'ellipse' ? (gd.ry || 180) : rx;
    return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  }
  LQ.guidePath = guidePath;
  function openGuideLines() { window.LQStats && LQStats.feature('guides');
    const doc = S.doc; doc.guides = doc.guides || [];
    const body = h('div');
    const copyBtn = btn(t('expCopy'), copySVG, 'ghost', 'copy');
    const draw = () => {
      body.innerHTML = ''; copyBtn.style.display = EX.fmt === 'lahy' ? 'none' : '';
      body.append(h('div', { class: 'note', text: t('gHint') }),
        h('div', { class: 'chips' }, GUIDE_KINDS.map(([k, lk]) => h('button', { class: 'chip', text: '+ ' + t(lk), on: { click: () => { pushUndo(); const g = { k }; if (k === 'h') g.v = Math.round(doc.h / 2); else if (k === 'v') g.v = Math.round(doc.w / 2); else if (k === 'circle') g.r = Math.round(Math.min(doc.w, doc.h) * 0.35); else if (k === 'ellipse') { g.r = Math.round(doc.w * 0.4); g.ry = Math.round(doc.h * 0.25); } else g.a = 45; doc.guides.push(g); changed(); draw(); } } }))));
      doc.guides.forEach((g, i) => {
        const row = h('div', { class: 'guide-row' }, h('b', { text: t((GUIDE_KINDS.find(x => x[0] === g.k) || [0, 'gH'])[1]) }));
        const ctl = h('div', { class: 'grow' });
        if (g.k === 'h' || g.k === 'v') ctl.append(slider(t('pos'), g.v, 0, g.k === 'h' ? doc.h : doc.w, 1, v => { g.v = v; }));
        else if (g.k === 'd1' || g.k === 'd2') ctl.append(slider(t('angle'), g.a == null ? 45 : g.a, 1, 89, 1, v => { g.a = v; }));
        else { ctl.append(slider(t('radius'), g.r, 10, 3000, 1, v => { g.r = v; })); if (g.k === 'ellipse') ctl.append(slider(t('radius') + ' 2', g.ry, 10, 3000, 1, v => { g.ry = v; })); }
        row.append(ctl, btn('', () => { pushUndo(); doc.guides.splice(i, 1); changed(); draw(); }, 'sm ghost', 'trash'));
        body.append(row);
      });
      if (doc.guides.length) body.append(h('div', { class: 'btns', style: 'margin-top:8px' }, btn(t('gClear'), () => { pushUndo(); doc.guides = []; changed(); draw(); }, 'sm danger', 'trash'), check(t('gShow'), S.showGL !== false, v => { S.showGL = v; })));
    };
    openModal(t('toolGuideLines'), body, null);
    draw();
  }

  /* ---------- v2: align / distribute ---------- */
  function alignSel(mode) {
    const objs = selObjs().filter(o => !o.locked); if (!objs.length) return;
    const boxes = objs.map(o => { const g = LQ.docGeometry(o); return g && g.bbox ? { o, b: g.bbox } : null; }).filter(Boolean);
    if (!boxes.length) return;
    pushUndo();
    let R = boxes.length === 1 ? [0, 0, S.doc.w, S.doc.h] : [Math.min(...boxes.map(x => x.b[0])), Math.min(...boxes.map(x => x.b[1])), Math.max(...boxes.map(x => x.b[2])), Math.max(...boxes.map(x => x.b[3]))];
    if (mode === 'dh' || mode === 'dv') {
      const ax = mode === 'dh' ? 0 : 1; const s = boxes.slice().sort((p, q) => (p.b[ax] + p.b[ax + 2]) - (q.b[ax] + q.b[ax + 2]));
      if (s.length > 2) { const total = s.reduce((n, x) => n + x.b[ax + 2] - x.b[ax], 0); const gap = (R[ax + 2] - R[ax] - total) / (s.length - 1); let pos = R[ax]; for (const x of s) { const d = pos - x.b[ax]; if (ax === 0) x.o.x = r2(x.o.x + d); else x.o.y = r2(x.o.y + d); pos += x.b[ax + 2] - x.b[ax] + gap; } }
    } else for (const x of boxes) {
      const b = x.b; let dx = 0, dy = 0;
      if (mode === 'l') dx = R[0] - b[0]; if (mode === 'r') dx = R[2] - b[2]; if (mode === 'ch') dx = (R[0] + R[2]) / 2 - (b[0] + b[2]) / 2;
      if (mode === 't') dy = R[1] - b[1]; if (mode === 'b') dy = R[3] - b[3]; if (mode === 'cv') dy = (R[1] + R[3]) / 2 - (b[1] + b[3]) / 2;
      x.o.x = r2(x.o.x + dx); x.o.y = r2(x.o.y + dy);
    }
    changed(true);
  }
  function alignSection(multi) {
    const items = [['r', 'aRight'], ['ch', 'aCenterH'], ['l', 'aLeft'], ['t', 'aTop'], ['cv', 'aMiddle'], ['b', 'aBottom']];
    if (multi) items.push(['dh', 'aDistH'], ['dv', 'aDistV']);
    return sec(multi ? t('alignSel') : t('alignPage'), h('div', { class: 'chips' }, items.map(([m, k]) => h('button', { class: 'chip', text: t(k), on: { click: () => alignSel(m) } }))));
  }

  /* ---------- v2: quick guide (4 steps, learned from how calligraphers work) ---------- */
  function openHelp() { window.LQStats && LQStats.feature('help');
    try { localStorage.setItem('lq.tour', '2'); } catch (e) { /* ignore */ }
    const steps = [['help1t', 'help1'], ['help2t', 'help2'], ['help3t', 'help3'], ['help4t', 'help4'], ['help5t', 'help5']];
    const body = h('div', { class: 'tour' }, steps.map(([a, b], i) => h('div', { class: 'tour-step' }, h('b', { class: 'n', text: LQ.lang() === 'en' ? String(i + 1) : AR_DIG(i + 1) }), h('div', null, h('b', { text: t(a) }), h('p', { text: t(b) })))),
      h('div', { class: 'note', text: t('helpKeys') }));
    openModal(t('toolHelp'), body, h('div', { class: 'btns' }, btn(({ ckb: 'گەشتی فێرکاری بکەرەوە ▶', ar: 'ابدأ الجولة التفاعلية ▶', fa: 'شروع تور آموزشی ▶', en: 'Start interactive tour ▶' })[LQ.lang()] || 'Tour', () => { closeModal(); LQ.tour.start(); }, 'sm'), btn(t('helpStart'), () => { try { localStorage.setItem('lq.tour', '2'); } catch (e) { /* ignore */ } closeModal(); }, 'or')));
  }

  /* ---------- v2: recent colours + eyedropper ---------- */
  let recentColors = []; try { recentColors = JSON.parse(localStorage.getItem('lq.recent') || '[]'); } catch (e) { recentColors = []; }
  function noteColor(c) {
    if (!/^#[0-9a-f]{6}$/i.test(c)) return; c = c.toUpperCase();
    if (LAHY.some(x => x.toUpperCase() === c)) return;
    recentColors = [c].concat(recentColors.filter(x => x !== c)).slice(0, 8);
    try { localStorage.setItem('lq.recent', JSON.stringify(recentColors)); } catch (e) { /* ignore */ }
  }
  function openTemplates() { window.LQStats && LQStats.feature('templates');
    const body = h('div');
    body.append(sec(t('tplSizes'), h('div', { class: 'chips' }, LQ.PageSizes.map(p => h('button', { class: 'chip' + (p.w === S.doc.w && p.h === S.doc.h ? ' on' : ''), on: { click: () => { resizePage(p.w, p.h); closeModal(); } } }, LQ.lang() === 'en' ? p.en : p.ku, h('small', { text: ' ' + p.w + '×' + p.h }))))));
    const grid = h('div', { class: 'grid' });
    const name = (one() && one().type === 'text' && one().text.length <= 40 && one().text.indexOf('\n') < 0) ? one().text : '';
    for (const tp of LQ.LogoTemplates) {
      const th = h('div', { class: 'th', text: '…' });
      grid.append(h('button', { class: 'card', on: { click: () => { const go = () => { applyTemplate(tp, name); closeModal(); }; if (S.doc.objects.length) confirmBox(t('tplReplace'), go); else go(); } } }, th, h('b', { text: LQ.lang() === 'en' ? tp.en : tp.ku })));
      tp.make(name).then(d => { th.innerHTML = LQ.Export.svg(d, { area: 'page', background: true, scale: 0.4 }).replace(/<\?xml[^>]*>|<!--[^>]*-->/g, '').replace(/ id="/g, ' id="T' + tp.id + '_').replace(/url\(#/g, 'url(#T' + tp.id + '_'); }).catch(() => { th.textContent = '✕'; });
    }
    for (const tp of LQ.Templates) {
      const d = tp.build(name); d.objects.forEach((o, i) => { o.id = 'tpl_' + tp.id + '_' + i; fixObj(o); });
      const th = h('div', { class: 'th' + (d.bg.c === '#111111' || d.bg.c === '#0f1b2d' ? ' dark' : '') , text: '…' });
      const card = h('button', { class: 'card', on: { click: () => { const go = () => { applyTemplate(tp, name); closeModal(); }; if (S.doc.objects.length) confirmBox(t('tplReplace'), go); else go(); } } }, th, h('b', { text: LQ.lang() === 'en' ? tp.en : tp.ku }));
      grid.append(card);
      ensureDocFonts(d).then(() => { th.innerHTML = LQ.Export.svg(d, { area: 'page', background: true }).replace(/<\?xml[^>]*>|<!--[^>]*-->/g, '').replace(/id="/g, 'id="T' + tp.id + '_').replace(/url\(#/g, 'url(#T' + tp.id + '_'); }).catch(() => { th.textContent = '✕'; });
    }
    body.append(sec(t('tplDesigns'), grid));
    openModal(t('tplTitle'), body);
  }
  async function applyTemplate(tp, name) { window.LQStats && LQStats.feature('template_apply');
    const d = tp.make ? await tp.make(name) : tp.build(name);
    pushUndo();
    d.objects.forEach(o => { o.id = newId(); fixObj(o); });
    await ensureDocFonts(d);
    S.doc = { v: 1, name: (LQ.lang() === 'en' ? tp.en : tp.ku), w: d.w, h: d.h, bg: d.bg, objects: d.objects };
    S.sel = []; S.gsel = null; S.psel = null; if (S.level !== 'object') setLevel('object');
    changed(true); fit();
  }

  /* gallery */
  async function openGallery() { window.LQStats && LQStats.feature('gallery');
    const body = h('div');
    body.append(btn(t('galSave'), async () => { await saveToGallery(); openGallery(); }, 'or block', 'save'), h('div', { style: 'height:12px' }));
    const list = (await DB.all('designs')).sort((a, b) => b.date - a.date);
    if (!list.length) body.append(h('div', { class: 'empty', text: t('galEmpty') }));
    const grid = h('div', { class: 'grid' });
    for (const it of list) {
      const th = h('div', { class: 'th', html: (it.thumb || '').replace(/id="/g, 'id="G' + it.id + '_').replace(/url\(#/g, 'url(#G' + it.id + '_') });
      const card = h('div', { class: 'card', style: 'cursor:pointer', on: { click: async (e) => { if (e.target.closest('.del')) return; pushUndo(); const d = clone(it.doc); d.objects.forEach(fixObj); await ensureDocFonts(d); S.doc = d; S.sel = []; S.gsel = null; S.psel = null; closeModal(); changed(true); fit(); toast(t('opened')); } } },
        th, h('b', { text: it.name }), h('small', { text: new Date(it.date).toLocaleString() }),
        h('button', { class: 'btn sm ghost del', on: { click: () => confirmBox(t('galDel'), async () => { await DB.del('designs', it.id); openGallery(); }) } }, ic('trash')));
      grid.append(card);
    }
    body.append(grid);
    openModal(t('galTitle'), body);
  }
  async function saveToGallery() {
    const thumb = LQ.Export.svg(S.doc, { area: 'page', background: true }).replace(/<\?xml[^>]*>|<!--[^>]*-->/g, '');
    const id = S.doc.gid || (S.doc.gid = 'd' + Date.now().toString(36));
    const ok = await DB.put('designs', { id, name: S.doc.name || t('untitled'), date: Date.now(), doc: clone(S.doc), thumb });
    toast(ok ? t('galSaved') : t('openBad'));
  }

  /* export dialog */
  const EX = { fmt: 'svg', area: 'content', bg: false, mono: false, monoColor: '#000000', merge: false, scale: 2, margin: 20 };
  function fileBase() { return (S.doc.name || 'lahy-qalam').replace(/[\\/:*?"<>|]+/g, '').trim() || 'lahy-qalam'; }
  function openExport() { window.LQStats && LQStats.feature('export_dialog');
    const body = h('div');
    const copyBtn = btn(t('expCopy'), copySVG, 'ghost', 'copy');
    const draw = () => {
      body.innerHTML = ''; copyBtn.style.display = EX.fmt === 'lahy' ? 'none' : '';
      const fmts = [['svg', 'SVG', t('f_svg')], ['pdf', 'PDF', t('f_pdf')], ['eps', 'EPS', t('f_eps')], ['png', 'PNG', t('f_png')], ['jpg', 'JPG', t('f_jpg')], ['tif', 'TIFF', t('f_tif')], ['lahy', '.lahy', t('f_lahy')]];
      body.append(h('div', { class: 'fmt' }, fmts.map(([k, b, s]) => h('button', { class: EX.fmt === k ? 'on' : '', on: { click: () => { EX.fmt = k; draw(); } } }, h('b', { text: b }), h('small', { text: s })))));
      if (EX.fmt !== 'lahy') {
        body.append(sec(t('expArea'), chips([['content', t('expContent')], ['page', t('expPage')], ['sel', t('expSel')]], EX.area, (v) => { EX.area = v; draw(); })));
        if (EX.area !== 'page') body.append(sec(null, slider2(t('expMargin'), EX.margin, 0, 300, 1, v => { EX.margin = v; })));
        const ck = (label, key) => h('label', { class: 'row', style: 'cursor:pointer' }, h('input', { type: 'checkbox', checked: EX[key], on: { change: (e) => { EX[key] = e.target.checked; draw(); } } }), h('span', { text: label }));
        if (EX.fmt !== 'jpg') body.append(ck(t('expBg'), 'bg'));
        body.append(ck(t('expMono'), 'mono'));
        if (EX.mono) body.append(h('div', { class: 'row' }, h('label', { text: t('color') }), h('input', { type: 'color', value: EX.monoColor, on: { input: (e) => { EX.monoColor = e.target.value; } } })));
        if (EX.fmt === 'svg') body.append(ck(t('expMerge'), 'merge'));
        if (EX.fmt === 'png' || EX.fmt === 'jpg' || EX.fmt === 'tif') {
          body.append(sec(t('expScale'), chips([[1, '1× · 72 DPI'], [2, '2× · 144 DPI'], [4, '4× · 288 DPI'], [8, '8× · 576 DPI']], EX.scale, (v) => { EX.scale = v; draw(); })));
          try { const C0 = LQ.Export.collect(S.doc, exportOpts()); const bw = C0.W, bh = C0.H; if (bw && bh) body.append(h('div', { class: 'note', text: '≈ ' + Math.round(bw * EX.scale) + ' × ' + Math.round(bh * EX.scale) + ' px' })); } catch (e) { /* size hint only */ }
        }
        if (EX.fmt === 'pdf') body.append(sec(t('expLook'), chips([['vec', t('expVec')], ['pic', t('expPic')]], EX.look || 'vec', (v) => { EX.look = v; draw(); })));
        if (EX.fmt === 'svg' || (EX.fmt === 'pdf' && EX.look !== 'pic') || EX.fmt === 'eps') body.append(h('div', { class: 'note', text: t('expNote') }));
        if (((EX.fmt === 'pdf' && EX.look !== 'pic') || EX.fmt === 'eps') && !EX.mono && LQ.needsRaster(S.doc)) body.append(h('div', { class: 'note warn', text: t('lookWarn') }));
      }
    };
    draw();
    const foot = [copyBtn, btn(t('expDo'), doExport, 'or', 'export')];
    openModal(t('expTitle'), body, foot);
  }
  function slider2(label, val, min, max, step, set) {
    const num = h('input', { type: 'number', value: val, step, on: { input: (e) => { range.value = e.target.value; set(+e.target.value); } } });
    const range = h('input', { type: 'range', min, max, step, value: val, on: { input: (e) => { num.value = e.target.value; set(+e.target.value); } } });
    return h('div', { class: 'slider' }, h('label', { text: label }), range, num);
  }
  function exportOpts() {
    const ids = EX.area === 'sel' ? (S.sel.length ? S.sel : (activeText() ? [activeText().id] : [])) : null;
    return { area: EX.area === 'page' ? 'page' : 'content', margin: EX.margin, ids, background: EX.bg, mono: EX.mono, monoColor: EX.monoColor, merge: EX.merge, scale: EX.scale };
  }
  async function doExport() {
    const base = fileBase(); const o = exportOpts();
    setPref('export', EX);
    if (EX.fmt === 'lahy') { closeModal(); return saveProject(); }
    const C = LQ.Export.collect(S.doc, o);
    if (!C.items.length) return toast(t('exportEmpty'));
    try { if (window.LQStats) { LQStats.feature('export_' + EX.fmt); const fu = {}; S.doc.objects.forEach(o => { if (o.type === 'text' && o.font) fu[o.font] = 1; }); Object.keys(fu).slice(0, 12).forEach(f => LQStats.feature('font:' + f)); } } catch (e) { }
    try {
      if (EX.fmt === 'svg') await Native.save(base + '.svg', 'image/svg+xml', LQ.Export.svg(S.doc, o));
      else if (EX.fmt === 'pdf') await Native.save(base + '.pdf', 'application/pdf', EX.look === 'pic' && !o.mono ? await LQ.Export.pdfPicture(S.doc, o) : LQ.Export.pdf(S.doc, o));
      else if (EX.fmt === 'eps') await Native.save(base + '.eps', 'application/postscript', LQ.Export.eps(S.doc, o));
      else {
        const cv = await LQ.Export.raster(S.doc, Object.assign({}, o, { jpg: EX.fmt === 'jpg' }));
        const dpi = Math.round(72 * (EX.scale || 1));
        if (EX.fmt === 'tif') await Native.save(base + '.tif', 'image/tiff', tiffOf(cv, dpi));
        else if (EX.fmt === 'png') await Native.save(base + '.png', 'image/png', pngWithDpi(LQ.b64ToBuf(cv.toDataURL('image/png').split(',')[1]), dpi));
        else await Native.save(base + '.jpg', 'image/jpeg', cv.toDataURL('image/jpeg', 0.95));
      }
      closeModal();
    } catch (e) { console.error(e); toast('✕ ' + (e.message || e)); }
  }
  /* raster helpers: PNG resolution (pHYs) and uncompressed RGBA TIFF, so print shops get the DPI they expect */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u, a, b) { let c = 0xffffffff; for (let i = a; i < b; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function pngWithDpi(png, dpi) {
    const u = png instanceof Uint8Array ? png : new Uint8Array(png);
    const ppm = Math.round(dpi / 0.0254);
    const ch = new Uint8Array(21); const dv = new DataView(ch.buffer);
    dv.setUint32(0, 9); ch.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); ch[16] = 1; dv.setUint32(17, crc32(ch, 4, 17));
    const at = 8 + 25; // after signature + IHDR chunk
    const out = new Uint8Array(u.length + 21); out.set(u.subarray(0, at)); out.set(ch, at); out.set(u.subarray(at), at + 21);
    return out;
  }
  function tiffOf(cv, dpi) {
    const w = cv.width, h_ = cv.height; const px = cv.getContext('2d').getImageData(0, 0, w, h_).data;
    const nTags = 13, ifd = 8, ifdLen = 2 + nTags * 12 + 4, bpsOff = ifd + ifdLen, resOff = bpsOff + 8, dataOff = resOff + 16;
    const len = dataOff + w * h_ * 4; const buf = new ArrayBuffer(len); const dv = new DataView(buf); const u = new Uint8Array(buf);
    u[0] = 0x49; u[1] = 0x49; dv.setUint16(2, 42, true); dv.setUint32(4, ifd, true);
    dv.setUint16(ifd, nTags, true); let p = ifd + 2;
    const tag = (id, type, count, val) => { dv.setUint16(p, id, true); dv.setUint16(p + 2, type, true); dv.setUint32(p + 4, count, true); if (type === 3 && count === 1) dv.setUint16(p + 8, val, true); else dv.setUint32(p + 8, val, true); p += 12; };
    tag(256, 4, 1, w); tag(257, 4, 1, h_); tag(258, 3, 4, bpsOff); tag(259, 3, 1, 1); tag(262, 3, 1, 2);
    tag(273, 4, 1, dataOff); tag(277, 3, 1, 4); tag(278, 4, 1, h_); tag(279, 4, 1, w * h_ * 4);
    tag(282, 5, 1, resOff); tag(283, 5, 1, resOff + 8); tag(296, 3, 1, 2); tag(338, 3, 1, 2);
    dv.setUint32(p, 0, true);
    for (let i = 0; i < 4; i++) dv.setUint16(bpsOff + i * 2, 8, true);
    dv.setUint32(resOff, dpi, true); dv.setUint32(resOff + 4, 1, true); dv.setUint32(resOff + 8, dpi, true); dv.setUint32(resOff + 12, 1, true);
    // TIFF ExtraSamples=2 means unassociated alpha, which is what canvas gives
    u.set(px, dataOff);
    return u;
  }
  async function copySVG() {
    const s = LQ.Export.svg(S.doc, exportOpts());
    try { await navigator.clipboard.writeText(s); toast(t('copied')); }
    catch (e) { const ta = h('textarea', { value: s, style: 'position:fixed;opacity:0' }); document.body.append(ta); ta.select(); try { document.execCommand('copy'); toast(t('copied')); } catch (e2) { toast('✕'); } ta.remove(); }
  }

  /* project files */
  function projectJSON() {
    const used = new Set(S.doc.objects.filter(o => o.type === 'text').map(o => o.font));
    const fonts = {};
    for (const f of LQ.customFonts) if (used.has(f.id) && window.LQ_FONTDATA[f.id]) fonts[f.id] = { name: f.name, script: f.script, b64: window.LQ_FONTDATA[f.id] };
    const manifest = { appVersion: VERSION, saved: new Date().toISOString(), objects: S.doc.objects.length, size: [S.doc.w, S.doc.h], fontsUsed: Array.from(used).map(id => { const m = LQ.fontMeta(id); return { id, name: m ? m.name : id, embedded: !!fonts[id] }; }) };
    return JSON.stringify({ app: 'lahy-qalam', v: 2, manifest, doc: S.doc, fonts });
  }
  function saveProject() { window.LQStats && LQStats.feature('save_project'); Native.save(fileBase() + '.lahy', 'application/json', projectJSON()); }
  function pickFile(accept, cb) {
    const fi = $('#fileIn'); fi.value = ''; fi.accept = accept;
    fi.onchange = () => { const f = fi.files && fi.files[0]; if (f) cb(f); };
    fi.click();
  }
  function openFile() { pickFile('.lahy,.json,application/json', (file) => loadProjectText(file.text())); }
  async function loadProjectText(textP) { window.LQStats && LQStats.feature('open_project');
    {
      try {
        const j = JSON.parse(await textP);
        if (!j || j.app !== 'lahy-qalam' || !j.doc) throw new Error('bad');
        const d = j.doc;
        if (!Array.isArray(d.objects) || !(d.w > 0) || !(d.h > 0) || d.w > 20000 || d.h > 20000) throw new Error('bad');
        const newer = (j.v || 1) > 2;
        await LQ.init();
        for (const id in (j.fonts || {})) {
          const f = j.fonts[id];
          try { if (!LQ.fontMeta(id) && f && typeof f.b64 === 'string') { LQ.registerCustomFont(id, f.name, LQ.b64ToBuf(f.b64)); const m = LQ.fontMeta(id); m.script = f.script || 'custom'; m.custom = true; await DB.put('fonts', { id, name: f.name, script: m.script, b64: f.b64 }); } } catch (er) { console.error(er); }
        }
        const before = d.objects.length;
        d.objects = d.objects.filter(o => o && typeof o === 'object' && ['text', 'shape', 'path', 'image'].indexOf(o.type) >= 0);
        d.objects.forEach(fixObj);
        const missing = new Set();
        for (const o of d.objects) if (o.type === 'text' && !LQ.fontMeta(o.font)) {
          const fu = j.manifest && (j.manifest.fontsUsed || []).find(x => x.id === o.font);
          missing.add(fu && fu.name ? fu.name : o.font); o.missingFont = o.font; o.font = 'amiri';
        }
        await ensureDocFonts(d);
        pushUndo(); S.doc = d; S.sel = []; S.gsel = null; S.psel = null; if (S.level !== 'object') setLevel('object');
        changed(true); fit();
        const warns = [];
        if (missing.size) warns.push(t('missingFonts') + ' ' + Array.from(missing).join('، '));
        if (before !== d.objects.length) warns.push(t('skippedObjs').replace('{n}', before - d.objects.length));
        if (newer) warns.push(t('newerFile'));
        if (warns.length) alertBox(t('openedWarn'), warns.join('\n')); else toast(t('opened'));
      } catch (e) { console.error(e); toast(t('openBad')); }
    }
  }
  function addImage() { pickFile('image/*', addImageFile); }
  function addImageFile(file) {
    {
      const rd = new FileReader();
      rd.onload = () => {
        const im = new Image();
        im.onload = () => {
          // downscale big photos so autosave stays small
          let w = im.naturalWidth, hh = im.naturalHeight; let src = rd.result;
          const maxD = 2400;
          if (Math.max(w, hh) > maxD) { const k = maxD / Math.max(w, hh); const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(hh * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); src = /png|webp|svg|gif/i.test(file.type) ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.9); w = cv.width; hh = cv.height; }
          const fitK = Math.min(S.doc.w * 0.8 / w, S.doc.h * 0.8 / hh, 1);
          X.askImage({ id: newId(), type: 'image', src, w: Math.round(w * fitK), h: Math.round(hh * fitK), x: S.doc.w / 2, y: S.doc.h / 2, rot: 0, sx: 1, sy: 1, op: 1, name: file.name, visible: true });
        };
        im.src = rd.result;
      };
      rd.readAsDataURL(file);
    }
  }
  function newDoc() { window.LQStats && LQStats.feature('new_doc');
    const go = () => { pushUndo(); S.doc = blankDoc(); S.sel = []; S.gsel = null; S.psel = null; if (S.level !== 'object') setLevel('object'); changed(true); fit(); };
    if (S.doc.objects.length) confirmBox(t('newConfirm'), go); else go();
  }

  /* settings + about */
  function setPref(k, v) { try { localStorage.setItem('lq.' + k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { /* ignore */ } }
  function openSettings() { window.LQStats && LQStats.feature('settings');
    const fonts = LQ.catalog().filter(f => !f.ui);
    const fontSel = h('select', { on: { change: (e) => { S.defFont = e.target.value; setPref('defFont', S.defFont); } } },
      h('option', { value: '', text: t('defFontLast') }), fonts.map(f => h('option', { value: f.id, text: (LQ.lang() === 'en' ? (f.name || f.id) : (f.ku || f.name || f.id)) })));
    fontSel.value = S.defFont || '';
    const body = h('div',
      null,
      sec(t('language'), chips([['ckb', 'کوردی'], ['ar', 'العربية'], ['fa', 'فارسی'], ['en', 'English']], LQ.lang(), (v) => { LQ.setLang(v); LQ.applyI18n(); renderPanel(); openSettings(); })),
      sec(t('theme'), chips([['dark', t('dark')], ['light', t('light')]], document.body.classList.contains('light') ? 'light' : 'dark', (v) => { document.body.classList.toggle('light', v === 'light'); document.body.classList.toggle('dark', v !== 'light'); setPref('theme', v); openSettings(); })),
      sec(t('uiSize'), chips([['s', t('uiS')], ['m', t('uiM')], ['l', t('uiL')]], S.uiSize, (v) => { S.uiSize = v; setPref('ui', v); applyUiSize(); openSettings(); })),
      sec(t('defFont'), fontSel),
      sec(t('newTextColor'), chips([['auto', t('autoInk')], ['#111111', t('black')], ['#FF7A1A', t('orange')], ['#ffffff', t('white')]], S.inkPref, (v) => { S.inkPref = v; setPref('ink', v); openSettings(); })),
      sec(t('canvasSec'),
        h('label', { class: 'row', style: 'cursor:pointer' }, h('input', { type: 'checkbox', checked: S.snap, on: { change: (e) => { S.snap = e.target.checked; setPref('snap', S.snap ? '1' : '0'); } } }), h('span', { text: t('snapping') })),
        h('div', { class: 'row' }, h('label', { text: t('nudge') }), chips([[1, '1'], [2, '2'], [5, '5'], [10, '10']], S.nudge, (v) => { S.nudge = v; setPref('nudge', String(v)); openSettings(); })),
        h('div', { class: 'row' }, h('label', { text: t('gridStep') }), chips([[0, t('autoInk')], [25, '25'], [50, '50'], [100, '100']], S.gridStep, (v) => { S.gridStep = v; setPref('grid', String(v)); render(); openSettings(); }))),
      sec(t('shortcuts'), h('div', { class: 'note', text: t('shortcutsList'), style: 'line-height:1.9' })),
      sec(null, h('div', { class: 'btns', style: 'flex-wrap:wrap' },
        btn(t('toolHelp'), () => { closeModal(); openHelp(); }, 'sm', 'help'),
        btn('Lahy Space', () => { closeModal(); openLahyCard(); }, 'sm'),
        btn(t('resetPrefs'), () => { confirmBox(t('resetPrefsQ'), () => { ['defFont', 'ink', 'ui', 'grid', 'snap', 'nudge', 'export', 'recent'].forEach(k => { try { localStorage.removeItem('lq.' + k); } catch (e) { /* ignore */ } }); loadPrefs(); applyUiSize(); recentColors = []; toast(t('done')); }); }, 'sm ghost', 'reset'),
        btn(t('resetApp'), () => { closeModal(); newDoc(); }, 'danger sm', 'trash'))),
      h('div', { class: 'note', text: t('version') + ' ' + VERSION + ' · ' + Native.kind }), btn(({ ckb: 'پشکنینی نوێکاری', ar: 'التحقق من التحديثات', fa: 'بررسی به‌روزرسانی', en: 'Check for updates' })[LQ.lang()] || 'Check for updates', () => LQ.checkUpdate(true), 'sm ghost'),
    );
    openModal(t('setTitle'), body, null, true);
  }
  function loadPrefs() {
    const g = (k, d) => { try { const v = localStorage.getItem('lq.' + k); return v == null ? d : v; } catch (e) { return d; } };
    S.snap = g('snap', '1') !== '0'; S.nudge = +g('nudge', 1) || 1; S.defFont = g('defFont', ''); S.inkPref = g('ink', 'auto');
    S.uiSize = g('ui', 'm'); S.gridStep = +g('grid', 0) || 0;
    S.pen = { w: 0, a: 70, ts: 0.12, te: 0.22, sm: 2 }; try { const pp = JSON.parse(g('pen', 'null')); if (pp) Object.assign(S.pen, pp); } catch (e) { /* ignore */ }
    try { const ex = JSON.parse(g('export', 'null')); if (ex) for (const k of ['fmt', 'area', 'bg', 'mono', 'monoColor', 'merge', 'scale', 'margin']) if (ex[k] != null) EX[k] = ex[k]; } catch (e) { /* ignore */ }
  }
  function applyUiSize() { document.documentElement.classList.remove('ui-s', 'ui-l'); if (S.uiSize === 's' || S.uiSize === 'l') document.documentElement.classList.add('ui-' + S.uiSize); }
  /* ---------- Lahy Space: links, info card (every 7th start), about ---------- */
  const LAHY_LINKS = [
    ['https://lahygroup.com', '', 'lahygroup.com', '#FF7A1A', 'W'],
    ['https://www.instagram.com/lahyspace', 'Instagram', '@lahyspace', '#c13584', 'IG'],
    ['https://www.tiktok.com/@lahyspace', 'TikTok', '@lahyspace', '#111111', 'TT'],
    ['https://www.facebook.com/share/1HwExiziph/', 'Facebook', 'Lahy Space', '#1877f2', 'f'],
    ['https://wa.me/9647706882915', 'WhatsApp', '+964 770 688 2915', '#25d366', 'WA'],
  ];
  function lahyLinks() {
    return h('div', { class: 'links' }, LAHY_LINKS.map(([u, name, sub, col, l]) => h('a', { href: u, on: { click: (e) => { e.preventDefault(); Native.open(u); } } }, h('i', { text: l, style: 'background:' + col }), h('div', null, h('b', { text: name || t('website') }), h('small', { text: sub })))));
  }
  const svcChips = () => h('div', { class: 'svc' }, ['svc1', 'svc2', 'svc3', 'svc4', 'svc5', 'svc6'].map(k => h('span', { text: t(k) })));
  function openLahyCard() {
    const body = h('div', { class: 'lahy-card' },
      h('div', { class: 'lc-hero' }, h('img', { src: 'img/logo.svg', alt: '' }), h('div', null, h('h2', { text: 'Lahy Space' }), h('p', { text: t('lahyTag') }))),
      h('p', { text: t('aboutWho'), style: 'line-height:1.8;margin:12px 0 4px' }),
      svcChips(),
      lahyLinks());
    openModal(t('lahyCardTitle'), body, h('div', { class: 'btns' }, btn(t('lahyWa'), () => Native.open('https://wa.me/9647706882915'), 'or'), btn(t('close'), closeModal, 'ghost')));
  }
  function openAbout() { window.LQStats && LQStats.feature('about');
    const body = h('div', null,
      h('div', { class: 'about-hero' }, h('img', { src: 'img/logo.svg', alt: '' }), h('h2', { text: t('appName') }), h('p', { text: t('aboutLead') })),
      h('p', { text: t('aboutWho'), style: 'line-height:1.8' }),
      svcChips(),
      sec(t('contactUs'), lahyLinks()),
      sec(t('credits'), h('div', { class: 'note', text: t('creditsText') })),
      h('div', { class: 'note', text: t('version') + ' ' + VERSION + ' · © Lahy Space' }));
    openModal(t('aboutTitle'), body);
  }
  function openRename(o) {
    const inp = h('input', { type: 'text', value: objLabel(o) });
    const ok = () => { pushUndo(); o.name = inp.value.trim() || undefined; if (!o.name) delete o.name; closeModal(); changed(true); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
    openModal(t('rename'), h('div', null, inp), h('div', { class: 'btns' }, btn(t('ok'), ok, 'or'), btn(t('cancel'), closeModal, 'ghost')), true);
    setTimeout(() => { inp.focus(); inp.select(); }, 30);
  }

  /* ---------- misc UI ---------- */
  let toastT = 0;
  function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }
  let hintT = 0;
  function hint(msg) { const el = $('#hint'); el.textContent = msg; el.classList.add('show'); clearTimeout(hintT); hintT = setTimeout(() => el.classList.remove('show'), 2400); }
  const isMobile = () => window.matchMedia('(max-width: 860px)').matches;
  function openPanel() { if (isMobile()) $('#panel').classList.add('open'); }
  LQ.onBack = function () {
    if (!$('#modal').classList.contains('hidden')) { closeModal(); return true; }
    if ($('#panel').classList.contains('open')) { $('#panel').classList.remove('open', 'tall'); return true; }
    if (S.level !== 'object') { setLevel('object'); return true; }
    if (S.sel.length) { S.sel = []; render(); renderPanel(); return true; }
    return false;
  };

  const ACTIONS = {
    new: newDoc, open: openFile, save: saveProject, undo, redo, zoomIn: () => zoomAt(1.25), zoomOut: () => zoomAt(0.8), zoomFit: fit,
    settings: openSettings, export: openExport, addText, ornaments: openOrnaments, templates: openTemplates, image: addImage, gallery: openGallery,
    toggleGrid: () => { S.grid = !S.grid; $('[data-act=toggleGrid]').classList.toggle('on', S.grid); render(); },
    quran: () => openQuran(),
    glyphs: () => openGlyphs(),
    myGlyphs: () => openMyGlyphs(),
    kufi: () => X.openKufi(), ideas: () => openIdeas(),
    guideLines: () => openGuideLines(),
    help: () => openHelp(),
    lahy: () => openLahyCard(),
    saveGal: () => saveToGallery(),
    toggleGuides: () => { S.guides = !S.guides; $('[data-act=toggleGuides]').classList.toggle('on', S.guides); render(); },
    panel: () => { const p = $('#panel'); p.classList.toggle('open'); },
    moreTools: () => {
      const g = h('div', { class: 'more-grid' });
      for (const b of document.querySelectorAll('#toolbar .m-more[data-act]')) {
        const act = b.dataset.act, ic = b.querySelector('.ic');
        g.append(h('button', { class: b.classList.contains('on') ? 'on' : '', on: { click: () => { closeModal(); ACTIONS[act](); } } }, h('i', { class: ic ? ic.className : 'ic' }), h('span', { text: t(b.dataset.tt) })));
      }
      const f = h('div', { class: 'more-grid' });
      for (const [act, icn, key] of [['new', 'new', 'new'], ['open', 'open', 'open'], ['save', 'save', 'save'], ['saveGal', 'gallery', 'galSave'], ['export', 'export', 'export'], ['settings', 'gear', 'settings']]) f.append(h('button', { on: { click: () => { closeModal(); ACTIONS[act](); } } }, ic(icn), h('span', { text: t(key) })));
      openModal(t('moreTools'), h('div', null, sec(t('fileSec'), f), sec(t('toolsSec'), g)));
    },
  };

  X = LQ.studio({ S, h, t, btn, sec, chips, slider, slider2, check, colorRow, changed, render, renderPanel, renderOverlay, pushUndo, newId, fixObj, clone, obj, selObjs, one, toast, hint, toDoc, toScreen, toolColor: () => autoInk(LQ.defaultStyle()).fill.c, autoInk, ensurePaper, paperToObj, objToPaper, setLevel, setTool, selBBox, objLabel, openModal, closeModal, fit });
  const openIdeas = LQ.ideas({ S, h, t, btn, sec, chips, pushUndo, newId, fixObj, one, changed, toast, setLevel, openModal, closeModal, fit });

  function wire() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]'); if (a && ACTIONS[a.dataset.act]) { ACTIONS[a.dataset.act](); return; }
      const tl = e.target.closest('[data-tool]'); if (tl) return setTool(tl.dataset.tool);
      const lv = e.target.closest('[data-level]'); if (lv) return setLevel(lv.dataset.level);
      const tb = e.target.closest('[data-tab]'); if (tb) { S.tab = tb.dataset.tab; renderPanel(); }
    });
    $('#btnAbout').addEventListener('click', openAbout);
    $('#modal').addEventListener('pointerdown', (e) => { if (e.target.id === 'modal' && !e.target.dataset.keep) closeModal(); });
    $('#sheetGrip').addEventListener('click', () => { const p = $('#panel'); if (!p.classList.contains('open')) p.classList.add('open'); else p.classList.toggle('tall'); });
    const st = stage();
    st.addEventListener('pointerdown', onDown);
    st.addEventListener('pointermove', onMove);
    st.addEventListener('pointerup', onUp);
    st.addEventListener('pointercancel', onUp);
    st.addEventListener('lostpointercapture', (e) => { if (pointers.has(e.pointerId)) onUp(e); });
    st.addEventListener('wheel', onWheel, { passive: false });
    st.addEventListener('dblclick', onDbl);
    st.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKeyUp);
    // leaving or hiding the app: keep the last strokes too
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
    window.addEventListener('pagehide', () => saveNow());
    let rT = 0; window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(onStageResize, 80); });
    // drop files (.lahy, fonts, images)
    document.addEventListener('dragover', (e) => e.preventDefault());
    document.addEventListener('drop', async (e) => {
      e.preventDefault(); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return;
      if (/\.(ttf|otf)$/i.test(f.name)) return importFont(f, 'custom', one(), null);
      if (/\.(lahy|json)$/i.test(f.name)) return loadProjectText(f.text());
      if (/\.lahyglyphs$/i.test(f.name)) return f.text().then(tx => { try { importGlyphPack(tx); openMyGlyphs(); } catch (e) { toast(t('badFile')); } });
      if (/\.svg$/i.test(f.name) || f.type === 'image/svg+xml') return importSvgObject(f);
      if (/^image\//.test(f.type)) return addImageFile(f);
    });
  }

  /* ---------- start ---------- */
  async function start() {
    try { const th = localStorage.getItem('lq.theme'); if (th === 'light') { document.body.classList.add('light'); document.body.classList.remove('dark'); } } catch (e) { /* ignore */ }
    loadPrefs(); applyUiSize();
    LQ.applyI18n();
    wire(); setTool('select');
    document.querySelectorAll('#levelSeg button').forEach(b => b.classList.toggle('on', b.dataset.level === 'object'));
    await LQ.init();
    await loadCustomFonts();
    let restored = false;
    try { let s = localStorage.getItem('lq.doc'); const w = await DB.get('kv', 'work'); if (w && w.j && (!s || w.at >= (+localStorage.getItem('lq.docAt') || 0))) s = w.j; if (s) { const d = JSON.parse(s); if (d && d.objects) { d.objects.forEach(fixObj); S.doc = d; restored = d.objects.length > 0; } } } catch (e) { /* ignore */ }
    if (!S.doc) {
      S.doc = blankDoc();
      await LQ.loadFont('noto-nastaliq').catch(() => null);
      S.doc.objects.push(fixObj(textObj({ text: 'لاهی سپەیس', font: LQ.fontReady('noto-nastaliq') ? 'noto-nastaliq' : 'amiri', size: 170, x: 500, y: 470 })));
      S.doc.objects.push(fixObj({ id: newId(), type: 'shape', kind: 'nuqta', p: {}, w: 46, h: 46, x: 500, y: 680, rot: 0, sx: 1, sy: 1, style: Object.assign(LQ.defaultStyle(), { fill: { t: 'solid', c: '#FF7A1A', c2: '#111111', a: 90 } }) }));
    }
    await ensureDocFonts(S.doc);
    renderPanel(); fit(); updateUndoBtns();
    const sp = $('#splash'); if (sp) { sp.classList.add('out'); setTimeout(() => sp.remove(), 500); }
    if (window.lahyNative && window.lahyNative.onOpenFile) window.lahyNative.onOpenFile((txt) => loadProjectText(Promise.resolve(txt)));
    // first start: quick guide. Every 7th start: Lahy Space card.
    let opens = 1; try { opens = (+localStorage.getItem('lq.opens') || 0) + 1; localStorage.setItem('lq.opens', String(opens)); } catch (e) { /* ignore */ }
    let tourDue = false; try { tourDue = localStorage.getItem('lq.tour') !== '3'; } catch (e) { /* ignore */ }
    if (!window.__noTour) { if (tourDue) setTimeout(() => (LQ.tour ? LQ.tour.start() : openHelp()), 700); else if (opens % 7 === 0) setTimeout(openLahyCard, 900); }
    if (restored) toast(t('restore'));
    // warm up the most-used fonts in the background
    setTimeout(() => ['amiri', 'noto-nastaliq', 'aref-ruqaa', 'reem-kufi'].forEach(id => LQ.loadFont(id).catch(() => null)), 1500);
  }
  LQ.openProjectText = (txt) => loadProjectText(Promise.resolve(txt));
  LQ.app = { X, saveNow, selBBox, closeModal, S, projectJSON, loadProjectText, groupSel, ungroupSel, booleanOp, offsetPath, ensurePaper, openMyGlyphs, saveSelToLib, svgToCmds, insertLibGlyph, importGlyphPack, myGlyphs, splitWords, glyphToPath, setTool, addShape, applyTemplate, render, renderPanel, fit, setLevel, stepGlyph, addText, openQuran, openGlyphs, openGuideLines, openHelp, alignSel, selectPiece, selectWord, changed, pushUndo, openExport, openFontDialog, openTemplates, openOrnaments, openAbout, openSettings, openGallery, toast, doExport, EX };
  window.addEventListener('DOMContentLoaded', () => { start().catch(e => { console.error(e); const sp = $('#splash'); if (sp) sp.remove(); toast('✕ ' + e.message); }); });
})();
