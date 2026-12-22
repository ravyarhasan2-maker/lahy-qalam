/* Lahy Qalam — idea maker: a name becomes many finished, fully editable logo designs. Also the ready-made logo parts. */
(function () {
  'use strict';
  const LQ = window.LQ, P = LQ.P;

  /* ---------- ready parts, drawn on a 100 x 100 grid (all original) ---------- */
  const PARTS = {
    swash: [['کەوانەی قەڵەم', 'Pen swash'], 'M2 60C20 30 44 34 58 50C70 64 86 62 98 36C92 78 70 84 52 66C38 52 20 48 2 60Z'],
    underline: [['ژێرهێڵی کەوانەیی', 'Curved underline'], 'M0 56C25 26 62 24 100 44C62 38 28 46 0 56Z'],
    sweep: [['کلکی پیت', 'Letter tail'], 'M96 6C100 60 70 98 36 94C12 90 2 70 4 46C12 70 26 80 42 80C68 80 86 50 96 6Z'],
    crescent: [['مانگ', 'Crescent'], 'M66 4C30 4 6 26 6 52C6 78 30 98 60 96C78 95 90 86 96 74C62 86 36 72 36 48C36 28 48 12 66 4Z'],
    leaf: [['گەڵا', 'Leaf'], 'M48 4C12 30 12 68 48 96Z', 'M52 10C86 34 86 66 52 90Z'],
    drop: [['دڵۆپ', 'Drop'], 'M50 2C60 26 86 44 86 66C86 86 70 98 50 98C30 98 14 86 14 66C14 44 40 26 50 2Z'],
    flame: [['بڵێسە', 'Flame'], 'M52 2C58 24 84 36 84 64C84 86 68 98 50 98C32 98 16 86 16 66C16 50 26 42 30 30C36 38 38 42 40 48C48 36 52 20 52 2Z'],
    crown: [['تاج', 'Crown'], 'M8 80L2 26L27 48L50 12L73 48L98 26L92 80Z', 'M10 87L90 87L90 96L10 96Z'],
    mountains: [['شاخ', 'Mountains'], 'M0 92L38 14L76 92Z', 'M58 44L66 30L100 92L82 92Z'],
    minaret: [['منارە', 'Minaret'], 'M50 2C52 10 66 16 66 28L34 28C34 16 48 10 50 2Z', 'M30 32L70 32L66 38L34 38Z', 'M37 42L63 42L63 70L37 70Z', 'M30 73L70 73L66 79L34 79Z', 'M35 83L65 83L65 98L35 98Z'],
    mosque: [['گومەز', 'Dome'], 'M50 4C54 18 88 28 88 58L12 58C12 28 46 18 50 4Z', 'M6 63L94 63L94 72L6 72Z', 'M12 77L88 77L88 98L62 98C62 84 56 80 50 80C44 80 38 84 38 98L12 98Z'],
    penNib: [['نووکی قەڵەم', 'Pen nib'], 'M48 94L22 50C24 30 32 14 36 2L48 2L48 42C41 44 41 55 48 57Z', 'M52 94L78 50C76 30 68 14 64 2L52 2L52 42C59 44 59 55 52 57Z'],
    house: [['خانوو', 'House'], 'M50 4L98 46L88 46L88 96L60 96L60 64L40 64L40 96L12 96L12 46L2 46Z'],
    bars: [['ستوونی پۆڵا', 'Steel bars'], 'M6 40L27 50L27 98L6 98Z', 'M37 21L58 31L58 98L37 98Z', 'M68 2L89 12L89 98L68 98Z'],
    cup: [['فنجان', 'Cup'], 'M12 32L76 32C76 66 66 86 44 86C22 86 12 66 12 32Z', 'M80 37C99 37 99 65 74 67L76 59C89 57 89 45 80 45Z', 'M8 91L80 91L74 97L14 97Z', 'M42 4C34 12 50 16 42 25C56 18 42 12 42 4Z'],
    book: [['کتێب', 'Book'], 'M48 20C36 10 18 10 4 16L4 86C18 80 36 80 48 90Z', 'M52 20C64 10 82 10 96 16L96 86C82 80 64 80 52 90Z'],
    heart: [['دڵ', 'Heart'], 'M50 92C10 62 2 44 2 30C2 12 16 6 28 6C38 6 46 12 50 22C54 12 62 6 72 6C84 6 98 12 98 30C98 44 90 62 50 92Z'],
  };
  const NAMES = LQ.Shapes.names = {};
  for (const k in PARTS) {
    const d = PARTS[k]; NAMES[k] = d[0];
    LQ.Shapes.kinds[k] = { p: {}, b: () => d.slice(1).map(s => P.map(P.parse(s), (x, y) => [x / 100 - 0.5, y / 100 - 0.5])) };
  }
  LQ.Shapes.list = Object.keys(LQ.Shapes.kinds);

  /* ---------- the recipe book ---------- */
  const FONTS = { classic: ['noto-nastaliq', 'aref-ruqaa-bold', 'amiri-bold', 'aref-ruqaa', 'scheherazade', 'mirza'], modern: ['reem-kufi', 'noto-kufi', 'marhey', 'jomhuria', 'katibeh'] };
  const met = (k, a) => Object.assign(LQ.defaultStyle().fill, LQ.metalFill(k), a == null ? {} : { a });
  const flat = (c) => Object.assign(LQ.defaultStyle().fill, { t: 'solid', c });
  const sty = (fill, more) => Object.assign(LQ.defaultStyle(), { fill }, more || {});
  const bev = (z, kind, lc, hc) => Object.assign(LQ.defaultStyle().bevel, kind === 'chisel' ? { on: true, k: 'chisel', d: z * 0.05, h: 0.9, soft: 0.06, a: -120, hi: 0.75, lo: 0.75, g: 0.3 } : { on: true, k: 'round', d: z * 0.026, h: 1, soft: 0.45, a: -110, el: 66, hi: 0.7, lo: 1, g: 0.18 }, { lc: lc || '#6e4300', hc: hc || '#fffbd0' });
  const shd = (z, o) => Object.assign(LQ.defaultStyle().shadow, { on: true, c: '#000000', b: z * 0.02, x: 0, y: z * 0.01, o: o || 0.5 });
  const bg = (k) => Object.assign({ on: true }, JSON.parse(JSON.stringify(LQ.BG_LOOKS[k])));
  /* m = main letters, s = second metal or colour, c = caption colour; both get the size z of the piece they paint */
  const LOOKS = [
    { id: 'gold3', g: 'lux', bg: 'leather', m: z => sty(met('goldLemon'), { bevel: bev(z), shadow: shd(z) }), s: z => sty(met('silverSoft'), { bevel: bev(z, 'round', '#33363d', '#ffffff'), shadow: shd(z) }), c: '#C9CCD1' },
    { id: 'goldFlat', g: 'lux', bg: 'darkGold', m: () => sty(met('gold', 20)), s: () => sty(met('silver', 30)), c: '#D8C48C' },
    { id: 'goldCut', g: 'lux', bg: 'navy', m: z => sty(met('goldSoft'), { bevel: bev(z, 'chisel', '#4a2600', '#fff3c0'), shadow: shd(z) }), s: () => sty(met('silverSoft')), c: '#AFC0D2' },
    { id: 'silver3', g: 'lux', bg: 'black', m: z => sty(met('silverSoft'), { bevel: bev(z, 'round', '#33363d', '#ffffff') }), s: z => sty(met('goldLemon'), { bevel: bev(z) }), c: '#9A9DA3' },
    { id: 'rose', g: 'lux', bg: 'black', m: () => sty(met('rose', 25)), s: () => sty(met('silver', 30)), c: '#D9A797' },
    { id: 'bronze', g: 'lux', bg: 'studio', m: () => sty(met('bronze', 20)), s: () => sty(met('onyx', 40)), c: '#7A6A58' },
    { id: 'emerald', g: 'lux', bg: 'paper', m: () => sty(met('emerald', 25)), s: () => sty(met('bronze', 20)), c: '#4B5F52' },
    { id: 'emboss', g: 'plain', bg: 'paper', m: z => sty(flat('#EFE6D3'), { bevel: Object.assign(bev(z, 'round', '#3a2c12', '#ffffff'), { hi: 0.9, lo: 0.75, el: 45 }), shadow: Object.assign(shd(z, 0.28), { c: '#4a3a1c' }) }), s: () => sty(met('goldSoft')), c: '#8A7A58' },
    { id: 'ink', g: 'plain', bg: 'studio', m: () => sty(flat('#15171A')), s: () => sty(flat('#C0392B')), c: '#6B7076' },
    { id: 'white', g: 'plain', bg: 'black', m: () => sty(flat('#FFFFFF')), s: () => sty(flat('#FF7A1A')), c: '#9A9DA3' },
  ];
  /* flat colour families: page, main, second, caption */
  const PAL = [['#F4F6F6', '#2F5D73', '#7A4B38', '#8D9498'], ['#0F3D3E', '#F4EBD9', '#E2A23B', '#B9C9BF'], ['#FFF5EC', '#C4461F', '#2B2B2B', '#8B6F60'], ['#1E2A4A', '#FFFFFF', '#F2B632', '#A9B4CF'], ['#F3F7EE', '#2F6B3C', '#A7562A', '#78877A'], ['#5A1833', '#F9E7DC', '#E7A24B', '#D3AEB6'], ['#FDF9F0', '#5B3A8C', '#E0772B', '#877C97'], ['#E9F3F8', '#0E5E8C', '#E05A33', '#6F8796']];
  for (const p of PAL) LOOKS.push({ id: 'c' + p[1], g: 'color', page: p[0], m: () => sty(flat(p[1])), s: () => sty(flat(p[2])), c: p[3] });
  const LAYOUTS = ['lines', 'ring', 'reflect', 'watermark', 'underline', 'dots', 'frame', 'stack', 'clean', 'badge'];
  const rnd = (seed) => { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  let uid = 0;
  const ob = (o) => Object.assign({ id: 'idea' + (++uid), rot: 0, sx: 1, sy: 1, visible: true }, o);
  const text = (s, font, size, x, y, style) => ob({ type: 'text', text: s, font, size, wght: null, features: {}, ls: 0, ws: 0, lh: 1.4, align: 'center', path: { type: 'none', r: 300, start: 0, amp: 40, len: 400 }, ov: {}, x, y, style });
  const shape = (kind, w, h, x, y, style, p) => ob({ type: 'shape', kind, p: Object.assign(LQ.Shapes.defaults(kind), p || {}), w, h, x, y, style });
  const box = (o) => { const b = LQ.docGeometry(o).bbox; return b || [o.x, o.y, o.x, o.y]; };
  /* make a text fill a box exactly, whatever the font's own proportions are */
  const fit = (o, cx, cy, w, h) => { let b = box(o); o.size = Math.max(4, Math.round(o.size * Math.min(w / Math.max(1, b[2] - b[0]), h / Math.max(1, b[3] - b[1])) * 10) / 10); b = box(o); o.x = Math.round((o.x + cx - (b[0] + b[2]) / 2) * 100) / 100; o.y = Math.round((o.y + cy - (b[1] + b[3]) / 2) * 100) / 100; return box(o); };

  /* spec = { look, layout, font, icon } */
  LQ.makeIdea = async function (name, sub, spec) {
    const L = LOOKS.find(l => l.id === spec.look), W = 1000, objs = [], words = name.trim().split(/\s+/), z = 560;
    await LQ.loadFont(spec.font); const capFont = 'noto-kufi'; if (sub) await LQ.loadFont(capFont);
    let lay = spec.layout; if (lay === 'stack' && words.length !== 2) lay = 'dots';
    const icon = spec.icon, ring = lay === 'ring' || lay === 'badge', top = icon ? 90 : 0;
    const area = ring ? [500, 470, 500, 330] : lay === 'frame' ? [500, 470, 520, 340] : lay === 'reflect' ? [500, 380, 660, 300] : [500, 440, 720, 380];
    if (icon) { area[1] += 60; area[3] -= 90; if (ring) { area[2] -= 40; area[3] -= 40; } }
    let bb;
    if (lay === 'stack') {
      const a = text(words[0], spec.font, 200, 500, 400, L.m(z)), b = text(words[1], spec.font, 200, 500, 600, L.s(z)); const h = area[3] / 2;
      const b1 = fit(a, 500, area[1] - h / 2 - 6, area[2] * 0.86, h * 1.04), b2 = fit(b, 500, area[1] + h / 2 + 26, area[2] * 0.86, h * 0.86); objs.push(a, b); bb = [Math.min(b1[0], b2[0]), b1[1], Math.max(b1[2], b2[2]), b2[3]];
    } else { const a = text(name.trim(), spec.font, 200, 500, 450, L.m(z)); bb = fit(a, area[0], area[1], area[2], area[3]); objs.push(a); }
    const w = bb[2] - bb[0]; let capY = Math.max(bb[3] + 85, 690);
    if (icon) { const k = icon === 'minaret' ? 0.5 : 1, s = ring ? 105 : 130; objs.push(shape(icon, s * k, s, 500, bb[1] - (ring ? 34 : 46) - s / 2, L.s(260))); bb[1] -= s + 46; }
    if (lay === 'ring') { objs.unshift(shape('ring', 720, 720, 500, 480, L.s(720), { t: 0.016 })); capY = 905; }
    if (lay === 'badge') { objs.unshift(shape('doubleRing', 720, 720, 500, 480, L.s(720), { t: 0.02, gap: 0.018 })); objs.push(shape('nuqta', 30, 30, 500, 838, L.m(120))); capY = 915; }
    if (lay === 'frame') { objs.unshift(shape('frame', 700, 560, 500, 470, L.s(700), { t: 0.012, r: 0.06 })); capY = 840; }
    if (lay === 'reflect') { for (const o of objs) o.style.reflect = Object.assign({}, o.style.reflect, { on: true }); for (const o of objs) { o.style.reflect.y = Math.round((bb[3] - o.y) * 100) / 100; o.style.reflect.h = Math.round((bb[3] - bb[1]) * 100) / 100; } capY = 880; }
    if (lay === 'underline') { objs.push(shape('underline', Math.max(360, w * 0.86), 96, 500, bb[3] + 46, L.s(w))); capY = bb[3] + 150; }
    if (lay === 'dots') { const y = bb[3] + 54; for (const d of [-1, 0, 1]) objs.push(shape('nuqta', 26, 26, 500 + d * 46, y, d ? L.s(90) : L.m(90))); capY = y + 80; }
    if (lay === 'watermark') { const dark = LQ.Export.hex(L.page || LQ.BG_LOOKS[L.bg].stops && LQ.BG_LOOKS[L.bg].stops.slice(-1)[0][1] || LQ.BG_LOOKS[L.bg].c); const lum = dark[0] * .3 + dark[1] * .59 + dark[2] * .11; const wm = objs.map(o => { const c = JSON.parse(JSON.stringify(o)); c.id = 'idea' + (++uid); const k = 1.7; c.x = 500 + (o.x - 500) * k; c.y = 500 + (o.y - area[1]) * k; c.sx = c.sy = k; c.style = Object.assign(LQ.defaultStyle(), { op: 0.2, fill: Object.assign(LQ.defaultStyle().fill, { t: 'none' }) }); Object.assign(c.style.stroke, { on: true, c: lum < 0.6 ? '#ffffff' : '#000000', w: 0.9, dash: 6 }); return c; }); objs.unshift(...wm); }
    if (sub) {
      const c = text(sub.trim(), capFont, 36, 500, capY, sty(flat(L.c))); const cb = fit(c, 500, capY, lay === 'lines' ? 420 : 560, 40); objs.push(c);
      if (lay === 'lines') { const ln = (s) => { const x = s < 0 ? cb[0] - 26 - 60 : cb[2] + 26 + 60; return shape('nuqta', 120, 5, x, capY, sty(flat(L.c))); }; objs.push(ln(-1), ln(1)); }
    }
    return { w: W, h: W, bg: L.bg ? bg(L.bg) : { on: true, c: L.page, t: 'solid', tex: '', vig: 0 }, objects: objs };
  };
  LQ.IDEA_LOOKS = LOOKS;
  /* a varied hand: no two neighbours share a look or a layout */
  LQ.ideaSpecs = async function (name, n, seed, opt) {
    const R = rnd(seed), mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let fonts = opt.fonts === 'classic' ? FONTS.classic : opt.fonts === 'modern' ? FONTS.modern : FONTS.classic.concat(FONTS.modern);
    await Promise.all(fonts.map(f => LQ.loadFont(f).catch(() => 0))); const ok = fonts.filter(f => LQ.fontReady(f) && !LQ.missingChars(f, name).length); fonts = ok.length ? ok : ['noto-naskh'];
    const looks = mix(LOOKS.filter(l => !opt.look || l.g === opt.look)), lays = mix(LAYOUTS.filter(l => l !== 'stack' || name.trim().split(/\s+/).length === 2)), fs = mix(fonts), out = [];
    for (let i = 0; i < n; i++) out.push({ look: looks[i % looks.length].id, layout: lays[(i + Math.floor(i / looks.length)) % lays.length], font: fs[(i + Math.floor(i / fs.length)) % fs.length], icon: opt.icon || null });
    return out;
  };

  /* ready logo templates made from the same recipes; the user's own text goes in */
  LQ.LogoTemplates = [
    ['زێڕی سەر چەرم', 'Gold on leather', { look: 'gold3', layout: 'lines', font: 'noto-nastaliq' }], ['زێڕ لە بازنەدا', 'Gold in a ring', { look: 'goldFlat', layout: 'ring', font: 'aref-ruqaa-bold' }],
    ['ڕەنگدانەوەی ئاوێنە', 'Mirror reflection', { look: 'goldCut', layout: 'reflect', font: 'reem-kufi' }], ['مزگەوت', 'Mosque', { look: 'rose', layout: 'underline', font: 'noto-kufi', icon: 'mosque' }],
    ['برۆنز و مانگ', 'Bronze crescent', { look: 'bronze', layout: 'dots', font: 'amiri-bold', icon: 'crescent' }], ['دەرپەڕیوی کاغەز', 'Paper emboss', { look: 'emboss', layout: 'clean', font: 'marhey', icon: 'penNib' }],
    ['مۆری چێشتخانە', 'Restaurant badge', { look: 'ink', layout: 'badge', font: 'jomhuria', icon: 'flame' }], ['پۆڵا و بیناسازی', 'Steel & building', { look: 'silver3', layout: 'lines', font: 'noto-kufi', icon: 'bars' }],
  ].map((r, i) => ({ id: 'logo' + i, ku: r[0], en: r[1], make: (n) => LQ.makeIdea(n || 'ناوی لۆگۆ', 'دێڕی ژێرەوە', r[2]) }));

  LQ.addI18n({
    ideas: ['بیرۆکەی لۆگۆ', 'أفكار شعارات', 'Logo ideas'], ideasS: ['بیرۆکە', 'أفكار', 'Ideas'],
    idHint: ['ناوەکە بنووسە و یەکێک هەڵبژێرە. دوای ئەوە هەموو بەشێکی دەستکاری دەکرێت.', 'اكتب الاسم واختر تصميمًا. بعدها يمكنك تعديل كل جزء.', 'Type the name and pick a design. Every part stays editable.'],
    idName: ['ناوی لۆگۆ', 'اسم الشعار', 'Logo name'], idSub: ['دێڕی ژێرەوە (ئارەزوومەندانە)', 'السطر السفلي (اختياري)', 'Line below (optional)'],
    idMore: ['بیرۆکەی تر', 'أفكار أخرى', 'More ideas'], idLook: ['شێواز', 'الأسلوب', 'Style'], idFont: ['خەت', 'الخط', 'Lettering'], idIcon: ['نیشانە', 'الرمز', 'Symbol'],
    idAll: ['هەموو', 'الكل', 'All'], idLux: ['زێڕ و زیو', 'ذهب وفضة', 'Gold & silver'], idColor: ['ڕەنگاوڕەنگ', 'ملوّن', 'Colourful'], idPlain: ['سادە', 'بسيط', 'Simple'],
    idClassic: ['خۆشنووسی', 'خط تقليدي', 'Calligraphy'], idModern: ['نوێ', 'حديث', 'Modern'], idNone: ['بێ نیشانە', 'بلا رمز', 'None'], idUsed: ['بیرۆکەکە لەسەر پەڕەیە. ئێستا دەستکاری بکە.', 'التصميم على الصفحة. عدّله الآن.', 'The design is on the page. Edit it now.'],
  });

  LQ.ideas = function (A) {
    const { S, h, t, btn, sec, chips, pushUndo, newId, fixObj, one, changed, toast } = A;
    const K = { name: '', sub: '', seed: 1, look: '', fonts: '', icon: '', n: 12 }; let run = 0, tm = 0;
    return function open() {
      const o = one(); if (o && o.type === 'text' && o.text.length <= 40) K.name = o.text.replace(/\n/g, ' '); if (!K.name) K.name = LQ.lang() === 'en' ? 'Lahy Space' : 'لاهی سپەیس';
      const body = h('div'), grid = h('div', { class: 'grid ideas' });
      const fill = async () => {
        const me = ++run, nm = K.name.trim(); grid.innerHTML = ''; if (!nm) return;
        const specs = await LQ.ideaSpecs(nm, K.n, K.seed, { look: K.look, fonts: K.fonts, icon: K.icon }); if (me !== run) return;
        const cards = specs.map(() => { const th = h('div', { class: 'th', text: '…' }), c = h('button', { class: 'card' }, th); grid.append(c); return [c, th]; });
        for (let i = 0; i < specs.length; i++) {
          if (me !== run) return; const [card, th] = cards[i];
          try {
            const d = await LQ.makeIdea(nm, K.sub, specs[i]); if (me !== run) return; const pre = 'I' + run + '_' + i + '_';
            th.innerHTML = LQ.Export.svg(d, { area: 'page', background: true, scale: 0.4 }).replace(/<\?xml[^>]*>|<!--[^>]*-->/g, '').replace(/ id="/g, ' id="' + pre).replace(/url\(#/g, 'url(#' + pre);
            card.addEventListener('click', () => { pushUndo(); d.objects.forEach(x => { x.id = newId(); fixObj(x); }); S.doc = { v: 1, name: nm, w: d.w, h: d.h, bg: d.bg, objects: d.objects }; S.sel = []; S.gsel = null; S.psel = null; run++; if (S.level !== 'object') A.setLevel('object'); A.closeModal(); changed(true); A.fit(); toast(t('idUsed')); });
          } catch (e) { th.textContent = '✕'; console.error(e); }
          await new Promise(r => setTimeout(r, 0));
        }
      };
      const later = () => { clearTimeout(tm); tm = setTimeout(fill, 450); };
      const inp = (k) => h('input', { type: 'text', value: K[k], maxlength: 60, on: { input: (e) => { K[k] = e.target.value; later(); } } });
      const icons = ['', 'mountains', 'mosque', 'minaret', 'crescent', 'penNib', 'book', 'leaf', 'drop', 'flame', 'cup', 'house', 'bars', 'crown', 'heart'];
      const draw = () => {
        body.innerHTML = '';
        body.append(h('div', { class: 'note', text: t('idHint') }), h('div', { class: 'idrow' }, h('label', null, h('span', { text: t('idName') }), inp('name')), h('label', null, h('span', { text: t('idSub') }), inp('sub'))),
          sec(t('idLook'), chips([['', t('idAll')], ['lux', t('idLux')], ['color', t('idColor')], ['plain', t('idPlain')]], K.look, v => { K.look = v; draw(); fill(); })),
          sec(t('idFont'), chips([['', t('idAll')], ['classic', t('idClassic')], ['modern', t('idModern')]], K.fonts, v => { K.fonts = v; draw(); fill(); })),
          sec(t('idIcon'), h('div', { class: 'idicons' }, icons.map(k => { const b = h('button', { class: 'orn' + (K.icon === k ? ' on' : ''), title: k ? NAMES[k][LQ.lang() === 'en' ? 1 : 0] : t('idNone'), on: { click: () => { K.icon = k; draw(); fill(); } } }); b.innerHTML = k ? `<svg viewBox="-56 -56 112 112"><path d="${LQ.Shapes.build({ kind: k, w: 100, h: 100 }).map(P.d).join('')}"/></svg>` : '✕'; return b; }))),
          grid);
      };
      draw(); fill();
      A.openModal(t('ideas'), body, btn(t('idMore'), () => { K.seed = (Math.random() * 1e9) | 0; fill(); body.parentNode && (grid.scrollIntoView({ block: 'start' })); }, 'or'));
    };
  };
})();
