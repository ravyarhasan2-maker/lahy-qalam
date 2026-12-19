/* Lahy Qalam — page sizes and ready-made design templates (original layouts). */
(function () {
  'use strict';
  const LQ = window.LQ;
  const OR = '#FF7A1A', BK = '#111111';
  const st = (c, extra) => Object.assign({ fill: { t: 'solid', c: c || BK, c2: OR, a: 90 } }, extra || {});
  const txt = (o) => Object.assign({ type: 'text', text: '', font: 'amiri', size: 120, wght: null, features: {}, ls: 0, ws: 0, lh: 1.6, align: 'center', path: { type: 'none', r: 300, start: 0, amp: 40, len: 400 }, ov: {}, x: 0, y: 0, rot: 0, sx: 1, sy: 1, style: st() }, o);
  const shp = (kind, o) => Object.assign({ type: 'shape', kind, p: LQ.Shapes.defaults(kind), w: 200, h: 200, x: 0, y: 0, rot: 0, sx: 1, sy: 1, style: st() }, o);

  LQ.PageSizes = [
    { id: 'logo', ku: 'لۆگۆ (چوارگۆشە)', en: 'Logo square', w: 1000, h: 1000 },
    { id: 'post', ku: 'پۆستی ئینستاگرام', en: 'Instagram post', w: 1080, h: 1080 },
    { id: 'portrait', ku: 'پۆستی درێژ ٤:٥', en: 'Portrait 4:5', w: 1080, h: 1350 },
    { id: 'story', ku: 'ستۆری / تیکتۆک', en: 'Story / TikTok', w: 1080, h: 1920 },
    { id: 'wide', ku: 'بانەر ١٦:٩', en: 'Banner 16:9', w: 1920, h: 1080 },
    { id: 'a4', ku: 'A4 ستوونی', en: 'A4 portrait', w: 794, h: 1123 },
    { id: 'a4l', ku: 'A4 ئاسۆیی', en: 'A4 landscape', w: 1123, h: 794 },
    { id: 'card', ku: 'کارتی بزنس', en: 'Business card', w: 1050, h: 600 },
    { id: 'seal', ku: 'مۆر', en: 'Stamp / seal', w: 800, h: 800 },
    { id: 'label', ku: 'لیبڵی پاکەت', en: 'Package label', w: 1400, h: 700 },
  ];

  /* each template: build(name) returns {w,h,bg,objects}; `name` is the user's text if given */
  LQ.Templates = [
    { id: 'nameLogo', ku: 'لۆگۆی ناو', en: 'Name logo', build: (n) => ({ w: 1000, h: 1000, bg: { on: true, c: '#ffffff' }, objects: [
      txt({ text: n || 'لاهی', font: 'noto-nastaliq', size: 260, x: 500, y: 470 }),
      shp('nuqta', { w: 60, h: 60, x: 690, y: 700, rot: 0, style: st(OR) }),
      txt({ text: 'LAHY SPACE', font: 'noto-kufi', size: 46, ls: 200, x: 500, y: 760, style: st('#555555') }),
    ] }) },
    { id: 'seal', ku: 'مۆری بازنەیی', en: 'Round seal', build: (n) => ({ w: 800, h: 800, bg: { on: true, c: '#ffffff' }, objects: [
      shp('doubleRing', { w: 700, h: 700, x: 400, y: 400, style: st(BK) }),
      shp('beadRing', { w: 600, h: 600, x: 400, y: 400, p: { n: 60, d: 0.009 }, style: st(OR) }),
      txt({ text: 'دیزاین · براند · پاکەت', font: 'aref-ruqaa', size: 50, x: 400, y: 400, path: { type: 'arcTop', r: 205, start: 0, amp: 40, len: 400 } }),
      txt({ text: 'لاهی سپەیس', font: 'aref-ruqaa', size: 44, x: 400, y: 400, path: { type: 'arcBottom', r: 200, start: 0, amp: 40, len: 400 }, style: st(OR) }),
      txt({ text: n || 'لاهی', font: 'aref-ruqaa-bold', size: 120, x: 400, y: 410, style: st(BK) }),
    ] }) },
    { id: 'musanna', ku: 'مەسەننا (ئاوێنەیی)', en: 'Mirrored (musanna)', build: (n) => ({ w: 1200, h: 800, bg: { on: true, c: '#ffffff' }, objects: [
      txt({ text: n || 'خەتاتی', font: 'aref-ruqaa-bold', size: 200, x: 830, y: 400 }),
      txt({ text: n || 'خەتاتی', font: 'aref-ruqaa-bold', size: 200, x: 370, y: 400, fx: true, style: st(OR) }),
      shp('khatam', { w: 90, h: 90, x: 600, y: 400, style: st(BK) }),
    ] }) },
    { id: 'kufiSquare', ku: 'کوفی چوارگۆشە', en: 'Square Kufi', build: (n) => ({ w: 1000, h: 1000, bg: { on: true, c: '#111111' }, objects: [
      shp('frame', { w: 820, h: 820, x: 500, y: 500, p: { t: 0.04, r: 0 }, style: st(OR) }),
      txt({ text: n || 'لاهی', font: 'reem-kufi', wght: 700, size: 300, x: 500, y: 440, style: st('#ffffff') }),
      txt({ text: 'سپەیس', font: 'reem-kufi', size: 120, x: 500, y: 700, ls: 120, style: st(OR) }),
    ] }) },
    { id: 'bismillah', ku: 'بسم الله', en: 'Basmala', build: () => ({ w: 1400, h: 700, bg: { on: true, c: '#fffaf2' }, objects: [
      shp('archFrame', { w: 1250, h: 600, x: 700, y: 360, style: st('#8a5a14') }),
      txt({ text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', font: 'amiri', size: 120, x: 700, y: 390, style: st(BK, { }) }),
    ] }) },
    { id: 'shamsa', ku: 'شەمسە', en: 'Shamsa medallion', build: (n) => ({ w: 1000, h: 1000, bg: { on: true, c: '#ffffff' }, objects: [
      shp('shamsa', { w: 900, h: 900, x: 500, y: 500, style: { fill: { t: 'grad', c: '#FF7A1A', c2: '#B9420A', a: 90 } } }),
      shp('ring', { w: 560, h: 560, x: 500, y: 500, p: { t: 0.03 }, style: st('#ffffff') }),
      txt({ text: n || 'لاهی', font: 'aref-ruqaa-bold', size: 190, x: 500, y: 510, style: st('#ffffff') }),
    ] }) },
    { id: 'card', ku: 'کارتی بزنس', en: 'Business card', build: (n) => ({ w: 1050, h: 600, bg: { on: true, c: '#111111' }, objects: [
      shp('rect', { w: 1050, h: 24, x: 525, y: 588, style: st(OR) }),
      txt({ text: n || 'لاهی سپەیس', font: 'noto-nastaliq', size: 130, x: 525, y: 250, style: st('#ffffff') }),
      txt({ text: 'دیزاینی لۆگۆ · لیبڵ و پاکەت · ئەپ و ماڵپەڕ', font: 'noto-naskh', size: 38, x: 525, y: 420, style: st(OR) }),
      txt({ text: 'lahygroup.com  ·  @lahyspace', font: 'noto-kufi', size: 30, x: 525, y: 490, style: st('#bbbbbb') }),
    ] }) },
    { id: 'ramadan', ku: 'ڕەمەزان', en: 'Ramadan', build: () => ({ w: 1080, h: 1080, bg: { on: true, c: '#0f1b2d' }, objects: [
      shp('crescent', { w: 300, h: 300, x: 540, y: 300, rot: -20, style: st('#f5c451') }),
      shp('star', { w: 70, h: 70, x: 650, y: 230, style: st('#f5c451') }),
      txt({ text: 'ڕەمەزانتان پیرۆز', font: 'aref-ruqaa-bold', size: 170, x: 540, y: 640, style: { fill: { t: 'grad', c: '#ffffff', c2: '#f5c451', a: 90 } } }),
      shp('decoLine', { w: 600, h: 60, x: 540, y: 820, style: st('#f5c451') }),
    ] }) },
    { id: 'arcLogo', ku: 'لۆگۆی کەوانەیی', en: 'Arched logo', build: (n) => ({ w: 1000, h: 1000, bg: { on: true, c: '#ffffff' }, objects: [
      shp('circle', { w: 620, h: 620, x: 500, y: 520, style: st(BK) }),
      txt({ text: n || 'لاهی سپەیس', font: 'noto-nastaliq', size: 150, x: 500, y: 520, style: st('#ffffff') }),
      txt({ text: 'دیزاین · براند · پاکەت', font: 'noto-naskh', size: 60, x: 500, y: 520, path: { type: 'arcBottom', r: 360, start: 0, amp: 40, len: 400 }, style: st(OR) }),
    ] }) },
    { id: 'wave', ku: 'نووسینی شەپۆلی', en: 'Wave text', build: (n) => ({ w: 1600, h: 700, bg: { on: true, c: '#ffffff' }, objects: [
      txt({ text: n || 'خەتی کوردی جوانە', font: 'aref-ruqaa-bold', size: 170, x: 800, y: 350, path: { type: 'wave', r: 300, start: 0, amp: 50, len: 900 }, style: { fill: { t: 'grad', c: '#FF7A1A', c2: '#111111', a: 0 } } }),
    ] }) },
    // v2: templates that show the new engine (justify, 3D, sticker, gold, dot colours)
    { id: 'poem', ku: 'شیعری دوو دێڕی (یەکسان)', en: 'Two-line poem (justified)', build: (n) => ({ w: 1080, h: 1080, bg: { on: true, c: '#f7f1e6' }, objects: [
      shp('doubleFrame', { w: 960, h: 960, x: 540, y: 540, style: st('#8a5a14') }),
      txt({ text: n || 'خەتی جوان وەک باخی گوڵە\nهەر پیتێکی گوڵێکی ئاڵە', font: 'noto-nastaliq', size: 78, lh: 2.1, just: true, x: 540, y: 520, dot: { shape: 'font', s: 1, c: '#B9420A' } }),
      shp('nuqta', { w: 40, h: 40, x: 540, y: 820, style: st('#8a5a14') }),
    ] }) },
    { id: 'newroz', ku: 'نەورۆز (ستیکەر)', en: 'Newroz sticker', build: () => ({ w: 1080, h: 1080, bg: { on: true, c: '#1f7a3f' }, objects: [
      shp('shamsa', { w: 760, h: 760, x: 540, y: 470, p: { n: 24, depth: 0.12 }, style: { fill: { t: 'grad', c: '#FFD23F', c2: '#FF7A1A', a: 90 } } }),
      txt({ text: 'نەورۆزتان پیرۆز', font: 'aref-ruqaa-bold', size: 170, x: 540, y: 880, style: { fill: { t: 'solid', c: '#D7261E' }, stroke: { on: true, c: '#ffffff', w: 10 }, outline2: { on: true, c: '#111111', w: 16 } } }),
      txt({ text: '٢٧٢٧', font: 'reem-kufi', wght: 700, size: 150, x: 540, y: 470, style: st('#ffffff', { extrude: { on: true, c: '#B9420A', d: 14, a: 60 } }) }),
    ] }) },
    { id: 'eid', ku: 'جەژن (زێڕین)', en: 'Eid (gold)', build: () => ({ w: 1080, h: 1350, bg: { on: true, c: '#101820' }, objects: [
      shp('archFrame', { w: 860, h: 1100, x: 540, y: 675, style: { fill: { t: 'grad', c: '#F7D774', c2: '#A8741A', a: 90 } } }),
      txt({ text: 'جەژنتان پیرۆز', font: 'aref-ruqaa-bold', size: 150, x: 540, y: 640, style: { fill: { t: 'grad', c: '#F7D774', c2: '#A8741A', a: 90 }, shadow: { on: true, c: '#000000', b: 10, x: 0, y: 6, o: 0.5 } } }),
      txt({ text: 'عيد مبارك', font: 'amiri', size: 90, x: 540, y: 830, style: st('#F7D774') }),
    ] }) },
    { id: 'label3d', ku: 'لیبڵی بەرهەم (سێ ڕەهەندی)', en: 'Product label (3D)', build: (n) => ({ w: 1400, h: 700, bg: { on: true, c: '#0b5ea8' }, objects: [
      shp('rect', { w: 1300, h: 600, x: 700, y: 350, p: { r: 0.08 }, style: st('#ffffff') }),
      txt({ text: n || 'ئاوی کانی', font: 'reem-kufi', wght: 700, size: 230, x: 700, y: 320, style: { fill: { t: 'solid', c: '#0b5ea8' }, extrude: { on: true, c: '#073b6a', d: 18, a: 50 } } }),
      txt({ text: 'سروشتی · پاک · ساردی', font: 'noto-naskh', size: 52, x: 700, y: 540, style: st('#0b5ea8') }),
    ] }) },
    { id: 'quote', ku: 'پۆستی وتە', en: 'Quote post', build: (n) => ({ w: 1080, h: 1350, bg: { on: true, c: '#111111' }, objects: [
      txt({ text: '«', font: 'amiri', size: 300, x: 860, y: 300, style: st(OR) }),
      txt({ text: n || 'خەت\nجوانترین\nشێوەی وشەیە', font: 'aref-ruqaa-bold', size: 150, lh: 1.5, just: true, x: 540, y: 660, style: st('#ffffff'), dot: { shape: 'rhombus', s: 1.1, c: OR } }),
      txt({ text: '@lahyspace', font: 'noto-kufi', size: 34, x: 540, y: 1220, style: st('#888888') }),
    ] }) },
  ];
})();
