/* Lahy Qalam — studio tools: Bézier pen, brush strokes with their own width, knife, break apart, corner rounding,
   square-Kufi grid, picture-to-vector, light effects, page looks. LQ.studio(A) gets the app's inner helpers from app.js. */
(function () {
  'use strict';
  const LQ = window.LQ, P = LQ.P, M = LQ.M;
  const r2 = (v) => Math.round(v * 100) / 100;

  LQ.addI18n({
    toolBez: ['قەڵەمی خاڵ و کەوانە (B)', 'قلم المنحنيات (B)', 'Curve pen (B)', 'قلم منحنی (B)'], toolBezS: ['کەوانە', 'منحنى', 'Curve', 'منحنی'],
    toolCut: ['چەقۆ: شێوە ببڕە (K)', 'سكين: قص الشكل (K)', 'Knife: cut shapes (K)', 'چاقو: برش شکل (K)'], toolCutS: ['چەقۆ', 'سكين', 'Knife', 'چاقو'],
    toolKufi: ['تۆڕی کوفی چوارگۆشە', 'شبكة الكوفي المربع', 'Square Kufi grid', 'شبکهٔ کوفی مربع'], toolKufiS: ['کوفی', 'كوفي', 'Kufi', 'کوفی'],
    hintBez: ['کرتە = گۆشە · ڕاکێشان = کەوانە · کرتە لە خاڵی یەکەم = داخستن · Enter = تەواو · Backspace = سڕینەوەی دوا خاڵ', 'نقرة = زاوية · سحب = منحنى · النقطة الأولى = إغلاق · Enter = إنهاء', 'Click = corner · drag = curve · first point = close · Enter = finish · Backspace = last point'],
    hintCut: ['هێڵێک بەسەر شێوەکەدا ڕابکێشە تا لەوێدا ببڕێت', 'اسحب خطًا فوق الشكل لقصّه', 'Drag a line across a shape to cut it there'],
    bezMode: ['جۆری کێشان', 'نوع الرسم', 'Drawing type'], bezFill: ['شێوەی پڕ', 'شكل مملوء', 'Filled shape'], bezBrush: ['لێدانی قەڵەم', 'ضربة قلم', 'Brush stroke'],
    brushSec: ['لێدانی قەڵەم', 'ضربة القلم', 'Brush stroke'], brushW: ['پانی', 'العرض', 'Width'], nodeW: ['پانی لەم خاڵەدا', 'العرض عند النقطة', 'Width at this point'],
    pfEven: ['یەکسان', 'متساوٍ', 'Even'], pfBoth: ['هەردوو سەر تیژ', 'طرفان مدببان', 'Both ends sharp'], pfEnd: ['کۆتایی تیژ', 'نهاية مدببة', 'Sharp end'], pfStart: ['سەرەتا تیژ', 'بداية مدببة', 'Sharp start'], pfSwash: ['خەتی خۆشنووسی', 'خطي', 'Calligraphic'],
    roundCap: ['سەری خڕ', 'طرف دائري', 'Round ends'], expandBrush: ['بیکە بە شێوە', 'تحويل إلى شكل', 'Turn into a shape'],
    addNode: ['خاڵ زیاد بکە', 'إضافة نقطة', 'Add point'], cornerNode: ['گۆشەی تیژ', 'زاوية حادة', 'Sharp corner'],
    breakApart: ['پارچەکان جیا بکەوە', 'فصل الأجزاء', 'Break apart'], divide: ['دابەشکردن لە یەکتربڕین', 'تقسيم عند التقاطع', 'Divide'], roundCorners: ['گۆشەکان خڕ بکە', 'تدوير الزوايا', 'Round corners'], cornerR: ['خڕیی گۆشە', 'نصف قطر الزاوية', 'Corner radius'],
    roundNode: ['ئەم گۆشەیە خڕ بکە', 'تدوير هذه الزاوية', 'Round this corner'], roundNo: ['تەنها گۆشەی نێوان دوو هێڵی ڕاست خڕ دەکرێت', 'الزوايا بين خطين مستقيمين فقط', 'Only corners between two straight lines can be rounded'],
    toolFold: ['سێبەری چەماوە (F)', 'ظل الطيّ (F)', 'Fold shadow (F)'], toolFoldS: ['چەماوە', 'طيّ', 'Fold'], hintFold: ['لەو شوێنەی پیتەکە دەچەمێتەوە، هێڵێک بەسەر لێدانەکەدا ڕابکێشە', 'اسحب خطًا فوق الحرف حيث ينطوي', 'Drag a line across the stroke where the ribbon should fold'], foldW: ['پانی سێبەر', 'عرض الظل', 'Shadow width'], foldO: ['هێزی سێبەر', 'قوة الظل', 'Shadow strength'], foldFlip: ['لای پێچەوانە', 'الجهة الأخرى', 'Other side'], foldDel: ['ئەم سێبەرە بسڕەوە', 'حذف هذا الظل', 'Delete this shadow'], foldClear: ['هەموو سێبەرەکان بسڕەوە', 'حذف كل الظلال', 'Delete all shadows'],
    cutDone: ['بڕدرا', 'تم القص', 'Cut'], cutNone: ['هێڵەکە بەسەر هیچ شێوەیەکدا نەڕۆیشت', 'الخط لم يمر فوق شكل', 'The line did not cross a shape'],
    metals: ['کانزا و بریقە', 'معادن', 'Metals'], stops: ['ڕەنگەکانی تێکەڵ', 'ألوان التدرج', 'Gradient colours'], stopHint: ['کرتە لە شریتەکە بکە بۆ ڕەنگی نوێ. خاڵەکان ڕابکێشە.', 'انقر الشريط لإضافة لون واسحب النقاط.', 'Click the bar to add a colour; drag the dots.'], stopDel: ['ئەم ڕەنگە بسڕەوە', 'حذف اللون', 'Remove colour'], stopA: ['ڕوونی ڕەنگ', 'شفافية اللون', 'Colour opacity'],
    radial: ['بازنەیی', 'دائري', 'Radial'], noFill: ['بێ ڕەنگ', 'بلا لون', 'No fill'], scopeObj: ['بەسەر هەموویدا', 'على الكل', 'Across the whole'], scopeLetter: ['بۆ هەر پیتێک بە جیا', 'لكل حرف', 'Each letter'], gradReset: ['ڕاستکردنەوەی ئاراستە', 'إعادة الاتجاه', 'Reset direction'], gradHint: ['لەسەر پەڕەکە دوو خاڵە شینەکە ڕابکێشە بۆ گۆڕینی ئاراستەی ڕەنگەکە.', 'اسحب النقطتين الزرقاوين على الصفحة.', 'Drag the two blue dots on the page to aim the gradient.'],
    dash: ['پچڕپچڕ', 'متقطع', 'Dashes'], strokeMetal: ['هێڵی کانزایی', 'حد معدني', 'Metal stroke'],
    bevel: ['قووڵایی و بریقە', 'بروز ولمعان', 'Bevel & shine'], bvRound: ['خڕ', 'مستدير', 'Round'], bvChisel: ['لێواری تیژ', 'محفور', 'Chisel'], bvSize: ['پانی لێوار', 'عرض الحافة', 'Edge width'], bvDepth: ['بەرزی', 'الارتفاع', 'Height'], bvSoft: ['نەرمی', 'النعومة', 'Softness'], bvAngle: ['ئاراستەی ڕووناکی', 'اتجاه الضوء', 'Light angle'], bvHi: ['ڕووناکی', 'الضوء', 'Highlight'], bvLo: ['تاریکی', 'الظل', 'Shade'], bvGloss: ['بریقە', 'اللمعان', 'Gloss'], bvLc: ['ڕەنگی تاریکی', 'لون الظل', 'Shade colour'],
    innerSh: ['سێبەری ناوەوە', 'ظل داخلي', 'Inner shadow'], glow: ['ڕووناکی دەوروبەر', 'توهج خارجي', 'Outer glow'], reflect: ['وێنەی ئاوێنە لە ژێرەوە', 'انعكاس', 'Reflection'], rfLen: ['درێژی', 'الطول', 'Length'], rfGap: ['دووری', 'المسافة', 'Gap'], objBlur: ['لێڵی', 'ضبابية', 'Blur'], blend: ['تێکەڵبوون لەگەڵ ژێرەوە', 'المزج', 'Blend'],
    bm_normal: ['ئاسایی', 'عادي', 'Normal'], bm_screen: ['ڕووناک', 'تفتيح', 'Screen'], bm_multiply: ['تاریک', 'تعتيم', 'Multiply'], bm_overlay: ['بەهێز', 'تراكب', 'Overlay'], 'bm_soft-light': ['نەرم', 'ناعم', 'Soft light'],
    fxGold3: ['زێڕی قەبارەدار', 'ذهب بارز', '3D gold'], fxSilver3: ['زیوی قەبارەدار', 'فضة بارزة', '3D silver'], fxGoldCut: ['زێڕی تاشراو', 'ذهب محفور', 'Chiselled gold'], fxEmboss: ['دەرپەڕیو', 'بارز', 'Embossed'], fxLine: ['تەنها هێڵ', 'خط فقط', 'Line art'],
    bgKind: ['جۆری پاشبنەما', 'نوع الخلفية', 'Background type'], color3: ['ڕەنگی دووەم', 'اللون الثاني', 'Second colour'], bgLooks: ['پاشبنەمای ئامادە', 'خلفيات جاهزة', 'Ready backgrounds'], texture: ['ڕووی پاشبنەما', 'ملمس', 'Texture'], texAmt: ['هێزی ڕوو', 'قوة الملمس', 'Texture amount'], texSize: ['قەبارەی ڕوو', 'حجم الملمس', 'Texture size'], vignette: ['تاریکیی لێوارەکان', 'تعتيم الأطراف', 'Dark edges'],
    tx_none: ['هیچ', 'بلا', 'None'], tx_leather: ['چەرم', 'جلد', 'Leather'], tx_grain: ['دەنکۆڵە', 'حبيبات', 'Grain'], tx_paper: ['کاغەز', 'ورق', 'Paper'], tx_linen: ['قوماش', 'قماش', 'Linen'], tx_concrete: ['کۆنکرێت', 'خرسانة', 'Concrete'],
    lk_darkGold: ['ڕەش و زێڕ', 'أسود وذهبي', 'Dark gold'], lk_leather: ['چەرمی تاریک', 'جلد داكن', 'Dark leather'], lk_studio: ['ستودیۆی سپی', 'استوديو أبيض', 'White studio'], lk_navy: ['شینی تۆخ', 'كحلي', 'Navy'], lk_black: ['ڕەش', 'أسود', 'Black'], lk_paper: ['کاغەز', 'ورق', 'Paper'],
    lights: ['ڕووناکی و سێبەر', 'أضواء وظلال', 'Lights & shadows'], lt_ground: ['سێبەری زەوی', 'ظل أرضي', 'Ground shadow'], lt_spot: ['ڕووناکی نەرم', 'ضوء ناعم', 'Soft light'], lt_flare: ['بریسکە', 'وميض', 'Flare'], lt_streak: ['هێڵی ڕووناک', 'خط ضوء', 'Light line'], watermark: ['هێڵکاری گەورە لە پشتەوە', 'رسم خطي خلفي', 'Line-art behind'],
    imgUse: ['ئەم وێنەیە بۆ چییە؟', 'ما استخدام الصورة؟', 'What is this picture for?'], imgTrace: ['بۆ ئەوەی لەسەری بکێشم', 'للرسم فوقها', 'To draw over it'], imgTraceN: ['کاڵ دەبێتەوە و قفڵ دەکرێت، لە هەناردەدا دەرناچێت.', 'باهتة ومقفلة ولا تُصدّر.', 'Faded, locked, never exported.'], imgIn: ['بەشێکە لە دیزاینەکە', 'جزء من التصميم', 'Part of the design'], imgInN: ['بە ڕەنگی تەواو دادەنرێت و هەناردە دەکرێت.', 'تظهر كاملة وتُصدّر.', 'Full colour, exported.'], imgBg: ['پاشبنەمای هەموو پەڕەکە', 'خلفية الصفحة', 'Page background'], imgBgN: ['پەڕەکە پڕ دەکات و دەتوانیت تاریکی یان لێڵی بکەیت.', 'تملأ الصفحة ويمكن تعتيمها.', 'Fills the page; you can darken or blur it.'],
    guideOnly: ['تەنها بۆ کێشان (هەناردە نابێت)', 'للرسم فقط (لا تُصدّر)', 'Guide only (not exported)'], bright: ['ڕووناکی', 'السطوع', 'Brightness'], satur: ['تێری ڕەنگ', 'التشبع', 'Saturation'], vecImg: ['وێنە بکە بە ڤێکتۆر', 'تحويل إلى متجه', 'Turn into vector'],
    bvEl: ['بەرزیی ڕووناکی', 'ارتفاع الضوء', 'Light height'], trTones: ['چەند ڕەنگ', 'عدة ألوان', 'Several colours'], trN: ['ژمارەی ڕەنگەکان', 'عدد الألوان', 'Number of colours'],
    trTitle: ['وێنە بۆ ڤێکتۆر', 'تحويل الصورة إلى متجه', 'Picture to vector'], trHint: ['بۆ نووسینی سەر کاغەز، ڕەشنووس یان لۆگۆی کۆن. لە وێنەکە کرتە بکە بۆ هەڵبژاردنی ڕەنگێک.', 'لخط على ورق أو شعار قديم. انقر الصورة لاختيار لون.', 'For writing on paper, sketches or old logos. Click the picture to pick one colour.'], trDark: ['بەشە تاریکەکان', 'الأجزاء الداكنة', 'Dark parts'], trLight: ['بەشە ڕووناکەکان', 'الأجزاء الفاتحة', 'Light parts'], trColor: ['یەک ڕەنگ', 'لون واحد', 'One colour'], trThr: ['سنوور', 'الحد', 'Threshold'], trSm: ['نەرمی هێڵ', 'نعومة الخط', 'Smoothness'], trMin: ['پاککردنەوەی پەڵە', 'إزالة البقع', 'Remove specks'], trDo: ['دروستی بکە', 'إنشاء', 'Create'], trEmpty: ['هیچ شێوەیەک نەدۆزرایەوە', 'لا يوجد شكل', 'Nothing found'],
    kfTitle: ['تۆڕی کوفی چوارگۆشە', 'شبكة الكوفي المربع', 'Square Kufi grid'], kfHint: ['لەسەر خانەکان ڕابکێشە بۆ پڕکردنەوە. هەمان ڕەنگ لەسەر خانەی پڕ = سڕینەوە.', 'اسحب فوق الخانات للملء، ونفس اللون يمسح.', 'Drag over cells to fill them; the same colour on a filled cell erases.'], kfSize: ['ژمارەی خانە', 'عدد الخانات', 'Cells'], kfRound: ['گۆشەی خڕ', 'زوايا مدورة', 'Rounded corners'], kfTilt: ['٤٥° لار بێت', 'مائل 45°', 'Turn 45°'], kfFlip: ['ئاوێنەیی', 'عكس', 'Mirror'], kfInv: ['پێچەوانە', 'قلب', 'Invert'], kfClear: ['بیسڕەوە', 'مسح', 'Clear'], kfEdit: ['تۆڕەکە دەستکاری بکەوە', 'تعديل الشبكة', 'Edit the grid'],
    expLook: ['جۆری PDF', 'نوع PDF', 'PDF type'], expVec: ['ڤێکتۆر (بۆ چاپخانە)', 'متجه', 'Vector'], expPic: ['وەک شاشە (وێنە)', 'مطابق للشاشة', 'Exactly as on screen'], lookWarn: ['قووڵایی، سێبەر، ڕووناکی و وێنە لە PDF/EPS ـی ڤێکتۆردا دەرناچن. بۆ هەمان شێوەی سەر شاشە PNG یان «وەک شاشە» هەڵبژێرە.', 'البروز والظلال والأضواء والصور لا تخرج في PDF/EPS المتجه. اختر PNG أو «مطابق للشاشة».', 'Bevels, shadows, glows and pictures are left out of vector PDF/EPS. Choose PNG or “Exactly as on screen”.'],
    saveFail: ['پاشەکەوتی خۆکار سەرکەوتوو نەبوو. تکایە دیزاینەکە بە دەست پاشەکەوت بکە.', 'فشل الحفظ التلقائي. احفظ التصميم يدويًا.', 'Autosave failed. Please save the design yourself.'],
  });

  /* ---------- brush stroke: a centre line with a width at every point ---------- */
  const PROF = { even: () => 1, both: (u) => Math.pow(Math.sin(Math.PI * u), 0.7), end: (u) => u < 0.55 ? 1 : Math.pow(Math.cos((u - 0.55) / 0.45 * Math.PI / 2), 0.8), start: (u) => PROF.end(1 - u), swash: (u) => u < 0.12 ? 0.35 + 0.65 * Math.sin(u / 0.12 * Math.PI / 2) : Math.pow(Math.cos((u - 0.12) / 0.88 * Math.PI / 2), 0.75) };
  LQ.brushOutline = function (sp) {
    const w = Math.max(0.2, sp.w || 20), cm = P.toCubic(sp.cmds || []), pts = [], ws = sp.ws || {}; let x = 0, y = 0;
    cm.forEach((c, k) => {
      if (c[0] === 'M') { x = c[1]; y = c[2]; pts.push([x, y, ws[k] == null ? 1 : ws[k]]); return; }
      if (c[0] === 'Z') return;
      const e = c.slice(-2), a = pts[pts.length - 1][2], b = ws[k] == null ? 1 : ws[k], q = c[0] === 'C' ? c : ['C', x + (e[0] - x) / 3, y + (e[1] - y) / 3, x + (e[0] - x) * 2 / 3, y + (e[1] - y) * 2 / 3, e[0], e[1]];
      const L = Math.hypot(q[1] - x, q[2] - y) + Math.hypot(q[3] - q[1], q[4] - q[2]) + Math.hypot(q[5] - q[3], q[6] - q[4]), n = Math.max(6, Math.min(60, Math.ceil(L / Math.max(2, w * 0.35))));
      for (let i = 1; i <= n; i++) { const t = i / n, s = 1 - t, m = t * t * (3 - 2 * t); pts.push([s * s * s * x + 3 * s * s * t * q[1] + 3 * s * t * t * q[3] + t * t * t * q[5], s * s * s * y + 3 * s * s * t * q[2] + 3 * s * t * t * q[4] + t * t * t * q[6], a + (b - a) * m]); }
      x = e[0]; y = e[1];
    });
    const p = pts.filter((a, i) => !i || Math.hypot(a[0] - pts[i - 1][0], a[1] - pts[i - 1][1]) > 1e-3), n = p.length; if (n < 2) return [];
    const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const f = PROF[sp.prof] || PROF.even, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = Math.max(0.02, f(cum[i] / cum[n - 1]) * p[i][2]) * w / 2, nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h;
      L.push([p[i][0] + nx, p[i][1] + ny]); R.push([p[i][0] - nx, p[i][1] - ny]);
    }
    const out = [['M', L[0][0], L[0][1]]];
    const curve = (q) => { for (let i = 0; i < q.length - 1; i++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(q.length - 1, i + 2)]; out.push(['C', b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]]); } };
    const cap = (a, b, dx, dy) => { const h = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; if (!sp.cap || h < 0.3) return out.push(['L', b[0], b[1]]); const k = h * 4 / 3, l = Math.hypot(dx, dy) || 1; out.push(['C', a[0] + dx / l * k, a[1] + dy / l * k, b[0] + dx / l * k, b[1] + dy / l * k, b[0], b[1]]); };
    curve(L); cap(L[n - 1], R[n - 1], p[n - 1][0] - p[n - 2][0], p[n - 1][1] - p[n - 2][1]);
    curve(R.slice().reverse()); cap(R[0], L[0], p[0][0] - p[1][0], p[0][1] - p[1][1]); out.push(['Z']);
    return out;
  };

  /* cells (n columns, m rows, values 0..k) -> outline of one colour; diagonal cells stay separate */
  LQ.cellOutline = function (cells, n, m, v, s) {
    const at = (x, y) => x >= 0 && y >= 0 && x < n && y < m && cells[y * n + x] === v, next = new Map();
    const add = (a, b, c, d) => { const k = a + ',' + b; if (!next.has(k)) next.set(k, []); next.get(k).push([c, d]); };
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) if (at(x, y)) { if (!at(x, y - 1)) add(x, y, x + 1, y); if (!at(x + 1, y)) add(x + 1, y, x + 1, y + 1); if (!at(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!at(x - 1, y)) add(x, y + 1, x, y); }
    const out = [];
    for (const [k0, l0] of next) while (l0.length) {
      const st = k0.split(',').map(Number), pts = [st]; let cur = st, nx = l0.shift(), dir = [nx[0] - cur[0], nx[1] - cur[1]];
      for (;;) {
        if (nx[0] === st[0] && nx[1] === st[1]) break;
        const l = next.get(nx[0] + ',' + nx[1]); if (!l || !l.length) break;
        // prefer turning right: keeps cells that only touch at a corner apart
        let bi = 0; if (l.length > 1) bi = Math.max(0, l.findIndex(q => (dir[0] * (q[1] - nx[1]) - dir[1] * (q[0] - nx[0])) > 0));
        const q = l.splice(bi, 1)[0], d2 = [q[0] - nx[0], q[1] - nx[1]]; if (d2[0] !== dir[0] || d2[1] !== dir[1]) pts.push(nx); cur = nx; nx = q; dir = d2;
      }
      const f = pts.length > 3 ? pts : null; if (!f) continue;
      const a = f[f.length - 1], b = f[1]; if ((a[0] === f[0][0] && b[0] === f[0][0]) || (a[1] === f[0][1] && b[1] === f[0][1])) f.shift();
      f.forEach((q, i) => out.push([i ? 'L' : 'M', q[0] * s, q[1] * s])); out.push(['Z']);
    }
    return out;
  };
  /* round every corner where two straight lines meet */
  LQ.roundCorners = function (cmds, r, only) {
    const out = []; let c = [];
    const flush = () => {
      if (!c.length) return; const seg = c.filter(x => x[0] !== 'Z'), closed = c.some(x => x[0] === 'Z'); c = [];
      const pt = (s) => s.slice(-2); if (closed && seg.length > 2) { const a = pt(seg[0]), z = pt(seg[seg.length - 1]); if (Math.hypot(a[0] - z[0], a[1] - z[1]) > 1e-6) seg.push(['L', a[0], a[1]]); }
      const n = seg.length - 1; const line = (i) => seg[i] && seg[i][0] === 'L'; const res = []; let start = pt(seg[0]);
      const corner = (pr, p, nx) => { if (only && Math.hypot(p[0] - only[0], p[1] - only[1]) > 1e-3) return null; const l1 = Math.hypot(pr[0] - p[0], pr[1] - p[1]), l2 = Math.hypot(nx[0] - p[0], nx[1] - p[1]), d = only ? Math.min(r, l1, l2) * 0.999 : Math.min(r, l1 / 2, l2 / 2); if (d < 0.05) return null; const A = [p[0] + (pr[0] - p[0]) / l1 * d, p[1] + (pr[1] - p[1]) / l1 * d], B = [p[0] + (nx[0] - p[0]) / l2 * d, p[1] + (nx[1] - p[1]) / l2 * d], k = 0.4477; return { A, B, c: ['C', p[0] + (A[0] - p[0]) * k, p[1] + (A[1] - p[1]) * k, p[0] + (B[0] - p[0]) * k, p[1] + (B[1] - p[1]) * k, B[0], B[1]] }; };
      let first = null; if (closed && line(1) && line(n)) { first = corner(pt(seg[n - 1]), start, pt(seg[1])); if (first) start = first.B; }
      res.push(['M', start[0], start[1]]);
      for (let i = 1; i <= n; i++) {
        const s = seg[i], p = pt(s), k = line(i) ? (i < n ? (line(i + 1) ? corner(pt(seg[i - 1]), p, pt(seg[i + 1])) : null) : first) : null;
        if (k) res.push(['L', k.A[0], k.A[1]], k.c); else res.push(s.slice());
      }
      if (closed) res.push(['Z']); out.push(...res);
    };
    for (const s of cmds) { if (s[0] === 'M') flush(); c.push(s); } flush(); return out;
  };

  /* picture -> contours -> curves (corners stay sharp) */
  LQ.traceImage = function (im, opt, pp) {
    const W = im.width, H = im.height, d = im.data; let v = new Float32Array(W * H);
    if (opt.v) v = opt.v; else for (let i = 0; i < v.length; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3] / 255; let x;
      if (opt.mode === 'color') x = 0.5 + (opt.thr * 2.4 - Math.sqrt((r - opt.c[0]) ** 2 * 0.9 + (g - opt.c[1]) ** 2 * 1.2 + (b - opt.c[2]) ** 2 * 0.9)) / 60;
      else { const l = (opt.mode === 'dark' ? 0.299 * r + 0.587 * g + 0.114 * b : Math.max(r, g, b)) * a + 255 * (1 - a) * (opt.mode === 'dark' ? 1 : 0); x = 0.5 + (opt.mode === 'dark' ? opt.thr - l : l - opt.thr) / 60; }
      v[i] = Math.max(0, Math.min(1, x * (a > 0.05 || opt.mode === 'dark' ? 1 : 0)));
    }
    if (opt.sm > 0) { const k = v.slice(); for (let t = 0; t < Math.ceil(opt.sm / 2); t++) { for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; k[i] = (v[i] * 4 + (v[i - 1] + v[i + 1] + v[i - W] + v[i + W]) * 2 + v[i - W - 1] + v[i - W + 1] + v[i + W - 1] + v[i + W + 1]) / 16; } v.set(k); } }
    for (let x = 0; x < W; x++) { v[x] = 0; v[(H - 1) * W + x] = 0; } for (let y = 0; y < H; y++) { v[y * W] = 0; v[y * W + W - 1] = 0; }
    // marching squares; each edge crossing has one id, each cell links them with the inside on one side
    const link = new Map(), pos = new Map(), h = (x, y) => (y * W + x) * 2, vt = (x, y) => (y * W + x) * 2 + 1;
    const eH = (x, y) => { const id = h(x, y); if (!pos.has(id)) { const a = v[y * W + x], b = v[y * W + x + 1]; pos.set(id, [x + (0.5 - a) / (b - a || 1e-9), y]); } return id; }, eV = (x, y) => { const id = vt(x, y); if (!pos.has(id)) { const a = v[y * W + x], b = v[(y + 1) * W + x]; pos.set(id, [x, y + (0.5 - a) / (b - a || 1e-9)]); } return id; };
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const i = y * W + x, c = (v[i] > 0.5 ? 1 : 0) | (v[i + 1] > 0.5 ? 2 : 0) | (v[i + W + 1] > 0.5 ? 4 : 0) | (v[i + W] > 0.5 ? 8 : 0); if (!c || c === 15) continue;
      const T = () => eH(x, y), B = () => eH(x, y + 1), L = () => eV(x, y), R = () => eV(x + 1, y), j = (a, b) => link.set(a, b);
      switch (c) { case 1: j(L(), T()); break; case 2: j(T(), R()); break; case 3: j(L(), R()); break; case 4: j(R(), B()); break; case 5: j(L(), T()); j(R(), B()); break; case 6: j(T(), B()); break; case 7: j(L(), B()); break; case 8: j(B(), L()); break; case 9: j(B(), T()); break; case 10: j(T(), R()); j(B(), L()); break; case 11: j(B(), R()); break; case 12: j(R(), L()); break; case 13: j(R(), T()); break; case 14: j(T(), L()); break; }
    }
    const out = [];
    while (link.size) {
      const s = link.keys().next().value; let k = s; const q = [];
      while (link.has(k)) { q.push(pos.get(k)); const nx = link.get(k); link.delete(k); k = nx; }
      if (q.length < 6 || Math.abs(P.area(q)) < opt.min) continue;
      const n = q.length, w = Math.min(7, Math.floor(n / 6)), turn = q.map((p, i) => { const a = q[(i - w + n) % n], b = q[(i + w) % n]; let t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]); while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; return Math.abs(t); });
      const cs = []; if (w > 2) for (let i = 0; i < n; i++) if (turn[i] > 0.95) { let top = true; for (let z = -w; z <= w && top; z++) if (z && (turn[(i + z + n) % n] > turn[i] || (turn[(i + z + n) % n] === turn[i] && z < 0))) top = false; if (top) cs.push(i); }
      const fit = (pts, closed) => { const path = new pp.Path({ segments: pts, closed, insert: false }); path.simplify(opt.tol); return path; };
      let cm;
      if (cs.length < 1) { const path = fit(q, true); cm = P.parse(path.pathData); }
      else { cm = []; cs.forEach((a, i) => { const b = cs[(i + 1) % cs.length], pts = []; for (let z = a; ; z = (z + 1) % n) { pts.push(q[z]); if (z === b && pts.length > 1) break; if (pts.length > n + 1) break; } const c = P.parse(fit(pts, false).pathData); cm.push(...(i ? c.slice(1) : c)); }); cm.push(['Z']); }
      out.push(...cm);
    }
    return out;
  };

  /* several colours at once: group the colours, drop the background, give every blurred edge pixel to a flat neighbour,
     then trace layer over layer (each one also covers what lies above it, so no gaps show) */
  LQ.traceTones = function (im, opt, pp) {
    const W = im.width, H = im.height, d = im.data, N = W * H, K = opt.n + 1, st = Math.max(1, Math.floor(N / 30000));
    const at = i => { const a = d[i * 4 + 3] / 255, w = 255 * (1 - a); return [d[i * 4] * a + w, d[i * 4 + 1] * a + w, d[i * 4 + 2] * a + w]; }, ds = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const G = new Uint8Array(N); // 1 = sharp edge here
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (ds(at(i - 1), at(i + 1)) + ds(at(i - W), at(i + W)) > 700) G[i] = 1; }
    const S = [], B = [0, 0, 0]; let bn = 0; for (let i = 0; i < N; i += st) if (!G[i]) S.push(at(i));
    for (let x = 0; x < W; x += 7) for (const i of [x + W, (H - 2) * W + x]) { const c = at(i); B[0] += c[0]; B[1] += c[1]; B[2] += c[2]; bn++; }
    if (!S.length) return [];
    let C = [B.map(v => v / bn)]; while (C.length < K) { let m = -1, q = S[0]; for (const s of S) { const e = Math.min(...C.map(c => ds(c, s))); if (e > m) { m = e; q = s; } } C.push(q.slice()); }
    const near = p => { let b = 0, m = 1e9; for (let k = 0; k < C.length; k++) { const e = ds(C[k], p); if (e < m) { m = e; b = k; } } return b; };
    for (let t = 0; t < 14; t++) { const a = C.map(() => [0, 0, 0, 0]); for (const s of S) { const q = a[near(s)]; q[0] += s[0]; q[1] += s[1]; q[2] += s[2]; q[3]++; } C = C.map((c, k) => a[k][3] ? a[k].slice(0, 3).map(v => v / a[k][3]) : c); }
    const L = new Int8Array(N).fill(-1); let fr = []; for (let i = 0; i < N; i++) if (!G[i]) { L[i] = near(at(i)); fr.push(i); }
    while (fr.length) { const nx = []; for (const i of fr) { const x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && L[j] < 0) { L[j] = L[i]; nx.push(j); } } fr = nx; }
    const o = C.map((c, k) => k).filter(k => k).sort((a, b) => ds(C[a], C[0]) - ds(C[b], C[0])), rank = new Int8Array(C.length).fill(-1); o.forEach((k, r) => { rank[k] = r; });
    return o.map((k, r) => { const v = new Float32Array(N); for (let i = 0; i < N; i++) v[i] = rank[L[i]] >= r ? 1 : 0; return { c: '#' + C[k].map(q => Math.max(0, Math.min(255, Math.round(q))).toString(16).padStart(2, '0')).join(''), cm: LQ.traceImage(im, { v, sm: Math.max(2, opt.sm), min: opt.min, tol: opt.tol }, pp) }; }).filter(l => l.cm.length);
  };

  LQ.BG_LOOKS = {
    darkGold: { t: 'radial', c: '#A67714', c2: '#231F20', stops: [[0, '#A67714'], [0.35, '#59431A'], [0.75, '#231F20'], [1, '#231F20']], l: [1.05, -0.1, 0.35, 0.55], tex: '', vig: 0 },
    leather: { t: 'radial', c: '#4A4E5A', c2: '#121419', stops: [[0, '#3D414C'], [0.45, '#23262E'], [1, '#0E1014']], l: [0.5, 0.28, 1.2, 0.28], tex: 'leather', texO: 0.13, texS: 0.7, vig: 0.35 },
    studio: { t: 'radial', c: '#FFFFFF', c2: '#E6E9EA', stops: [[0, '#FFFFFF'], [0.55, '#F1F3F4'], [1, '#E4E8E9']], l: [0.5, 0.5, 1.15, 0.5], tex: '', vig: 0 },
    navy: { t: 'radial', c: '#0A2036', c2: '#020A14', stops: [[0, '#0B2238'], [1, '#020A14']], l: [0.5, 0.4, 1.2, 0.4], tex: '', vig: 0 },
    black: { t: 'solid', c: '#000000', tex: '', vig: 0 },
    paper: { t: 'radial', c: '#F7F1E4', c2: '#E4D9C2', stops: null, l: [0.5, 0.45, 1.2, 0.45], tex: 'paper', texO: 0.25, texS: 1, vig: 0.08 },
  };

  LQ.studio = function (A) {
    const { S, h, t, btn, sec, chips, slider, slider2, check, colorRow, changed, render, renderPanel, renderOverlay, pushUndo, newId, fixObj, clone, obj, selObjs, one, toast, hint, toDoc, toScreen, toolColor } = A;
    const X = {}; let B = null, cut = null;
    X.bez = { mode: 'fill', w: 24, prof: 'both' }; try { Object.assign(X.bez, JSON.parse(localStorage.getItem('lq.bez') || '{}')); } catch (e) { /* defaults */ }
    const saveBez = () => { try { localStorage.setItem('lq.bez', JSON.stringify(X.bez)); } catch (e) { /* ignore */ } };
    const near = (a, b, px) => Math.hypot(a[0] - b[0], a[1] - b[1]) * S.view.z < px;

    /* ----- Bézier pen ----- */
    const snap45 = (p, q) => { const a = Math.round(Math.atan2(q[1] - p[1], q[0] - p[0]) / (Math.PI / 4)) * Math.PI / 4, l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; };
    function bezCmds(n, closed) {
      if (!n.length) return []; const c = [['M', n[0].p[0], n[0].p[1]]];
      const seg = (a, b) => c.push(a.o || b.i ? ['C', ...(a.o || a.p), ...(b.i || b.p), ...b.p] : ['L', ...b.p]);
      for (let i = 1; i < n.length; i++) seg(n[i - 1], n[i]); if (closed) { seg(n[n.length - 1], n[0]); c.push(['Z']); } return c;
    }
    X.bezActive = () => !!B;
    X.bezCancel = () => { B = null; renderOverlay(); };
    X.bezBack = () => { if (!B) return; B.n.pop(); if (!B.n.length) B = null; renderOverlay(); };
    X.bezFinish = function (closed) {
      const b = B; B = null; if (!b || b.n.length < 2) return renderOverlay();
      const brush = X.bez.mode === 'brush', cm = bezCmds(b.n, closed || !brush), bb = P.bbox(cm), cx = r2((bb[0] + bb[2]) / 2), cy = r2((bb[1] + bb[3]) / 2), loc = P.map(cm, (x, y) => [r2(x - cx), r2(y - cy)]);
      pushUndo(); const n = { id: newId(), type: 'path', name: t(brush ? 'brushSec' : 'tShape'), x: cx, y: cy, rot: 0, sx: 1, sy: 1, style: b.style || A.autoInk(LQ.defaultStyle()), visible: true };
      if (brush) n.sp = { cmds: loc.filter(c => c[0] !== 'Z'), w: X.bez.w, prof: X.bez.prof, ws: {}, cap: !!X.bez.cap }; else n.cmds = loc;
      S.doc.objects.push(fixObj(n)); S.lastStyle = clone(n.style); S.sel = [n.id]; changed(true);
    };
    X.down = function (e, pd) {
      if (S.tool === 'cut' || S.tool === 'fold') { cut = [pd, pd]; return { kind: 'cut' }; }
      if (!B) { B = { n: [], cur: pd }; S.sel = []; S.nodes = null; }
      const n = B.n; if (n.length > 1 && near(pd, n[0].p, 7)) { B.closing = true; return { kind: 'bez', close: true, p0: pd }; }
      if (e.shiftKey && n.length) pd = snap45(n[n.length - 1].p, pd);
      n.push({ p: pd }); renderOverlay(); return { kind: 'bez', i: n.length - 1, p0: pd };
    };
    X.move = function (e, pd, d) {
      if (d.kind === 'cut') { cut[1] = e.shiftKey ? snap45(cut[0], pd) : pd; return renderOverlay(); }
      if (!B) return; const k = d.close ? B.n[0] : B.n[d.i]; if (!k || near(pd, k.p, 4)) return;
      if (e.shiftKey) pd = snap45(k.p, pd);
      if (d.close) k.i = [2 * k.p[0] - pd[0], 2 * k.p[1] - pd[1]];
      else { k.o = pd; if (!e.altKey) k.i = [2 * k.p[0] - pd[0], 2 * k.p[1] - pd[1]]; }
      renderOverlay();
    };
    X.up = function (d) { if (d.kind === 'cut') { const c = cut; cut = null; renderOverlay(); if (Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) * S.view.z > 6) (S.tool === 'fold' ? foldLine : cutLine)(c[0], c[1]); } else if (d.close) X.bezFinish(true); };
    X.hover = function (pd) { if (B) { B.cur = pd; renderOverlay(); } };
    X.overlay = function () {
      let od = '', os = ''; const NS = ' vector-effect="non-scaling-stroke"';
      if (cut) od += `<path d="M${cut[0].map(r2).join(' ')}L${cut[1].map(r2).join(' ')}" class="cutline"${NS} pointer-events="none"/>`;
      if (B) {
        const n = B.n, last = n[n.length - 1], cm = bezCmds(n, false), q = (p) => toScreen(p).map(r2);
        if (X.bez.mode === 'brush' && n.length > 1) od += `<path d="${P.d(LQ.brushOutline({ cmds: cm, w: X.bez.w, prof: X.bez.prof, cap: X.bez.cap }))}" fill="${toolColor()}" opacity=".5" pointer-events="none"/>`;
        else if (n.length > 2) od += `<path d="${P.d(cm)}Z" fill="${toolColor()}" opacity=".18" pointer-events="none"/>`;
        od += `<path d="${P.d(cm)}" class="bezline"${NS} fill="none" pointer-events="none"/>`;
        if (B.cur && last) od += `<path d="${P.d([['M', ...last.p], last.o ? ['C', ...last.o, ...B.cur, ...B.cur] : ['L', ...B.cur]])}" class="bezline ghost"${NS} fill="none" pointer-events="none"/>`;
        if (last && last.o) for (const e of [last.o, last.i]) if (e) { const a = q(last.p), b = q(e); os += `<path d="M${a.join(' ')}L${b.join(' ')}" class="hcl" pointer-events="none"/><circle cx="${b[0]}" cy="${b[1]}" r="3.5" class="hc" pointer-events="none"/>`; }
        n.forEach((k, i) => { const a = q(k.p); os += `<rect x="${a[0] - 4}" y="${a[1] - 4}" width="8" height="8" class="hn${i === 0 ? ' on' : ''}" pointer-events="none"/>`; });
      }
      return { od, os };
    };
    X.toolPanel = function () {
      if (S.tool === 'fold') return h('div', null, sec(t('toolFoldS'), h('div', { class: 'note', text: t('hintFold') })), X.foldSection(), h('div', { class: 'btns' }, btn(t('penDone'), () => A.setTool('select'), 'or')));
      if (S.tool === 'cut') return sec(t('toolCutS'), h('div', { class: 'note', text: t('hintCut') }));
      return h('div', null, sec(t('bezMode'), h('div', { class: 'note', text: t('hintBez') }), chips([['fill', t('bezFill')], ['brush', t('bezBrush')]], X.bez.mode, v => { X.bez.mode = v; saveBez(); renderPanel(); renderOverlay(); })), X.bez.mode === 'brush' ? brushOpts(null) : null, h('div', { class: 'btns' }, btn(t('penDone'), () => { X.bezFinish(false); A.setTool('select'); }, 'sm', 'cursor')));
    };
    const profChips = (cur, set) => chips([['even', t('pfEven')], ['both', t('pfBoth')], ['end', t('pfEnd')], ['start', t('pfStart')], ['swash', t('pfSwash')]], cur, set);
    function brushOpts(o) {
      const s = o ? o.sp : X.bez, set = (fn) => (v) => { fn(s, v); if (o) { X.bez.w = o.sp.w; X.bez.prof = o.sp.prof; } saveBez(); if (!o) renderOverlay(); };
      const k = o && S.nodes && S.nodes.id === o.id ? S.nodes.k : -1;
      return sec(t('brushSec'), (o ? slider : slider2)(t('brushW'), s.w, 1, 400, 1, set((q, v) => { q.w = v; })),
        k >= 0 ? slider(t('nodeW'), (s.ws || {})[k] == null ? 1 : s.ws[k], 0, 3, 0.02, v => { s.ws = s.ws || {}; s.ws[k] = v; }) : null,
        profChips(s.prof, v => { if (o) pushUndo(); set((q, z) => { q.prof = z; })(v); o ? changed(true) : renderPanel(); }),
        h('label', { class: 'row', style: 'cursor:pointer;margin-top:8px' }, h('input', { type: 'checkbox', checked: !!s.cap, on: { change: (e) => { if (o) pushUndo(); s.cap = e.target.checked; saveBez(); o ? changed(true) : renderOverlay(); } } }), h('span', { text: t('roundCap') })),
        o ? h('div', { class: 'btns' }, btn(t('expandBrush'), () => { pushUndo(); o.cmds = LQ.brushOutline(o.sp).map(c => c.map((v, i) => i ? r2(v) : v)); delete o.sp; S.nodes = null; changed(true); }, 'sm')) : null);
    }
    X.brushSection = brushOpts;

    /* ----- pieces, knife, corners ----- */
    /* split a shape into its separate islands, each with its own holes */
    function islands(pp, item) {
      const ch = item.children ? item.children.slice() : [item]; const ps = ch.filter(c => Math.abs(c.area) > 0.5).sort((a, b) => Math.abs(b.area) - Math.abs(a.area)); const out = [];
      for (const c of ps) {
        const pt = c.getPointAt(0.01) || c.firstSegment.point; let depth = 0, host = null;
        for (const q of ps) if (q !== c && Math.abs(q.area) > Math.abs(c.area) && q.contains(pt)) { depth++; if (!host || Math.abs(q.area) < Math.abs(host.area)) host = q; }
        if (depth % 2 === 0) out.push({ o: c, holes: [] }); else { const g = out.find(z => z.o === host); if (g) g.holes.push(c); }
      }
      return out.map(g => new pp.CompoundPath({ children: [g.o, ...g.holes].map(c => c.clone({ insert: false })), fillRule: 'evenodd', insert: false }).reorient(false, true));
    }
    const baseName = (n) => String(n || '').replace(/ [·⧉✦✎]+.*$/, '');
    X.breakApart = async function () {
      const objs = selObjs().filter(o => o.type !== 'image'); if (!objs.length) return toast(t('nothingSel'));
      const pp = await A.ensurePaper(), ids = [], jobs = [];
      for (const o of objs) {
        const g = LQ.docGeometry(o), by = new Map(); if (!g) continue;
        for (const p of g.pieces) { const k = JSON.stringify(p.fill || p.color || 0); if (!by.has(k)) by.set(k, { p, l: [] }); by.get(k).l.push(p); }
        const news = [];
        for (const { p, l } of by.values()) { let it = pp.PathItem.create(l.map(q => P.d(q.cmds)).join(' ')); it.fillRule = 'nonzero'; it = it.unite(new pp.Path(), { insert: false }) || it;
          for (const c of islands(pp, it)) { const n = A.paperToObj(pp, c, o, baseName(A.objLabel(o)) + ' · ' + (news.length + 1)); if (!n) continue; if (p.fill) n.style.fill = Object.assign(LQ.defaultStyle().fill, clone(p.fill)); else if (p.color) n.style.fill = Object.assign(LQ.style(o).fill, { t: 'solid', c: p.color }); news.push(n); } }
        if (news.length > 1) jobs.push([o, news]);
      }
      if (!jobs.length) return toast(t('boolEmpty'));
      pushUndo(); for (const [o, news] of jobs) { S.doc.objects.splice(S.doc.objects.indexOf(o), 1, ...news.map(fixObj)); ids.push(...news.map(n => n.id)); }
      S.sel = ids; if (S.level !== 'object') A.setLevel('object'); changed(true);
    };
    /* ----- ribbon folds: soft shading along a line, kept on the object so it follows every move ----- */
    function foldLine(a, b) {
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], can = (o) => o && o.type !== 'image' && !o.locked && o.visible !== false;
      const r = document.querySelector('#stage').getBoundingClientRect(), v = S.view; let o = null;
      for (const k of [0.5, 0.35, 0.65, 0.2, 0.8]) { const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; for (const e of document.elementsFromPoint(r.left + x * v.z + v.x, r.top + y * v.z + v.y)) if (e.dataset && e.dataset.id && can(obj(e.dataset.id))) { o = obj(e.dataset.id); break; } if (o) break; }
      if (!o) return toast(t('cutNone'));
      const m = LQ.M.inv(LQ.objMatrix(o)), p = (q) => LQ.M.ap(m, q[0], q[1]).map(r2), ks = Math.sqrt(Math.abs((o.sx || 1) * (o.sy || 1))), hx = LQ.Export.hex(LQ.stops(LQ.style(o).fill)[0][1]);
      pushUndo(); o.folds = (o.folds || []).concat([{ a: p(a), b: p(b), w: r2(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.15 / ks), o: 0.6, c: hx[0] > hx[2] + 0.2 ? '#4A2200' : '#15171C', flip: false }]);
      S.sel = [o.id]; S.fk = o.folds.length - 1; changed(true);
    }
    X.foldSection = function () {
      const o = one(), L = o && o.folds; if (!L || !L.length) return null; if (S.fk == null || S.fk >= L.length) S.fk = L.length - 1; const f = L[S.fk], mx = Math.max(60, Math.round(f.w * 3));
      return sec(t('toolFold'), L.length > 1 ? chips(L.map((_, i) => [i, String(i + 1)]), S.fk, v => { S.fk = v; renderPanel(); }) : null, h('div', { style: 'height:6px' }), slider(t('foldW'), f.w, 2, mx, 1, v => { f.w = v; }), slider(t('foldO'), f.o, 0, 1, 0.05, v => { f.o = v; }), colorRow(t('color'), f.c, v => { f.c = v; }),
        h('div', { class: 'btns' }, btn(t('foldFlip'), () => { pushUndo(); f.flip = !f.flip; changed(true); }, 'sm', 'mirror'), btn(t('foldDel'), () => { pushUndo(); L.splice(S.fk, 1); if (!L.length) delete o.folds; changed(true); }, 'sm', 'trash')), L.length > 1 ? h('div', { class: 'btns' }, btn(t('foldClear'), () => { pushUndo(); delete o.folds; changed(true); }, 'sm')) : null);
    };
    async function cutLine(a, b) {
      let list = selObjs().filter(o => o.type !== 'image' && !o.locked); if (!list.length) list = S.doc.objects.filter(o => o.type !== 'image' && !o.locked && o.visible !== false);
      const pp = await A.ensurePaper(), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, F = 1e5, ids = [], jobs = [];
      const half = (s) => new pp.Path({ segments: [[a[0] - ux * F, a[1] - uy * F], [a[0] + ux * F, a[1] + uy * F], [a[0] + ux * F - uy * F * s, a[1] + uy * F + ux * F * s], [a[0] - ux * F - uy * F * s, a[1] - uy * F + ux * F * s]], closed: true, insert: false });
      const H1 = half(1), H2 = half(-1), seg = new pp.Path.Line({ from: a, to: b, insert: false });
      // where a piece touches the knife line: intervals along it
      const contacts = (it) => { const r = []; for (const p of (it.children || [it])) for (const c of p.curves) { const on = (q) => { const x = q.x - a[0], y = q.y - a[1]; return Math.abs(x * uy - y * ux) < 0.05 ? x * ux + y * uy : null; }; const s = on(c.point1), e = on(c.point2); if (s != null && e != null && Math.abs(s - e) > 0.05 && c.isStraight()) r.push([Math.min(s, e), Math.max(s, e)]); } return r; };
      for (const o of list) {
        const it = A.objToPaper(pp, o); if (!it || !it.getIntersections(seg).length) continue;
        const parts = []; let any = false;
        for (const is of islands(pp, it)) {
          if (is.getIntersections(seg).length < 2) { parts.push(is); continue; }
          const p1 = islands(pp, is.intersect(H1, { insert: false })), p2 = islands(pp, is.intersect(H2, { insert: false })), all = p1.concat(p2), c = all.map(contacts), root = all.map((_, i) => i), find = (i) => root[i] === i ? i : (root[i] = find(root[i]));
          for (let i = 0; i < p1.length; i++) for (let j = p1.length; j < all.length; j++) for (const u of c[i]) for (const w of c[j]) { const lo = Math.max(u[0], w[0]), hi = Math.min(u[1], w[1]); if (hi - lo > 0.05 && ((lo + hi) / 2 < 0 || (lo + hi) / 2 > len)) root[find(i)] = find(j); } // cut beyond the drawn line: glue back
          const gr = new Map(); all.forEach((x, i) => { const r = find(i); gr.set(r, gr.has(r) ? gr.get(r).unite(x, { insert: false }) : x); }); if (gr.size > 1) { any = true; parts.push(...gr.values()); } else parts.push(is);
        }
        if (any) jobs.push([o, parts.map((x, i) => A.paperToObj(pp, x, o, baseName(A.objLabel(o)) + ' · ' + (i + 1))).filter(Boolean)]);
      }
      if (!jobs.length) return toast(t('cutNone'));
      pushUndo(); for (const [o, news] of jobs) { S.doc.objects.splice(S.doc.objects.indexOf(o), 1, ...news.map(fixObj)); ids.push(...news.map(n => n.id)); }
      S.sel = ids; changed(true); toast(t('cutDone') + ' · ' + ids.length);
    }
    X.divide = async function () {
      const objs = selObjs().filter(o => o.type !== 'image').sort((p, q) => S.doc.objects.indexOf(p) - S.doc.objects.indexOf(q)); if (objs.length < 2) return toast(t('boolNeed2'));
      const pp = await A.ensurePaper(); let regs = [];
      for (const o of objs) { let rest = A.objToPaper(pp, o); if (!rest) continue; const nx = []; for (const g of regs) { const x = g.it.intersect(rest, { insert: false }); if (Math.abs(x.area) < 0.5) { nx.push(g); continue; } const d = g.it.subtract(rest, { insert: false }); if (Math.abs(d.area) > 0.5) nx.push({ it: d, o: g.o }); nx.push({ it: x, o }); rest = rest.subtract(g.it, { insert: false }); } if (Math.abs(rest.area) > 0.5) nx.push({ it: rest, o }); regs = nx; }
      const news = []; for (const g of regs) for (const c of islands(pp, g.it)) { const n = A.paperToObj(pp, c, g.o, baseName(A.objLabel(g.o)) + ' · ' + (news.length + 1)); if (n) news.push(fixObj(n)); }
      pushUndo(); const at = S.doc.objects.indexOf(objs[objs.length - 1]); S.doc.objects.splice(at + 1, 0, ...news); S.doc.objects = S.doc.objects.filter(o => objs.indexOf(o) < 0); S.sel = news.map(n => n.id); changed(true);
    };
    X.round = function (r) {
      const objs = selObjs().filter(o => o.type !== 'image'); if (!objs.length) return toast(t('nothingSel')); pushUndo();
      for (const o of objs) { const g = LQ.docGeometry(o); if (!g || !g.bbox) continue; const cx = r2((g.bbox[0] + g.bbox[2]) / 2), cy = r2((g.bbox[1] + g.bbox[3]) / 2), cm = LQ.roundCorners([].concat(...g.pieces.map(p => p.cmds)), r); for (const k of ['text', 'kind', 'p', 'pen', 'sp', 'ov', 'path', 'font', 'kufi', 'fx', 'fy', 'w', 'h']) delete o[k]; Object.assign(o, { type: 'path', cmds: P.map(cm, (x, y) => [r2(x - cx), r2(y - cy)]), x: cx, y: cy, rot: 0, sx: 1, sy: 1 }); }
      changed(true);
    };
    X.roundNode = function () {
      const o = S.nodes && obj(S.nodes.id), c = o && o.cmds && o.cmds[S.nodes.k]; if (!c || c.length < 3) return toast(t('pickNode'));
      const p = c.slice(-2), n = o.cmds.length, cm = LQ.roundCorners(o.cmds, S.cornR / Math.max(0.01, Math.abs(o.sx || 1)), p); if (cm.length <= n && JSON.stringify(cm) === JSON.stringify(o.cmds)) return toast(t('roundNo'));
      pushUndo(); o.cmds = cm.map(q => q.map((v, i) => i ? r2(v) : v)); S.nodes.k = -1; changed(true);
    };
    X.nodeSection = () => sec(t('cornerR'), slider2(t('cornerR'), S.cornR, 1, 200, 1, v => { S.cornR = v; }), h('div', { class: 'btns' }, btn(t('roundNode'), X.roundNode, 'sm or')));
    if (S.cornR == null) S.cornR = 12;
    X.shapeOps = function (n) {
      return h('div', null, h('div', { class: 'btns' }, btn(t('breakApart'), X.breakApart, 'sm'), n > 1 ? btn(t('divide'), X.divide, 'sm') : null), slider2(t('cornerR'), S.cornR, 1, 200, 1, v => { S.cornR = v; }), h('div', { class: 'btns' }, btn(t('roundCorners'), () => X.round(S.cornR), 'sm')));
    };

    /* ----- gradient editor ----- */
    X.gradEditor = function (f, setAll) {
      const st = LQ.stops(f); if (S.gs == null || S.gs >= st.length) S.gs = 0; const cur = st[S.gs];
      const write = (list) => setAll(q => { q.stops = clone(list); q.c = list[0][1]; q.c2 = list[list.length - 1][1]; });
      const css = 'linear-gradient(to right,' + st.map(s => { const c = LQ.Export.hex(s[1]).map(v => Math.round(v * 255)); return `rgba(${c.join(',')},${s[2]}) ${s[0] * 100}%`; }).join(',') + ')';
      const bar = h('div', { class: 'gbar', dir: 'ltr' }, h('div', { class: 'gfill', style: 'background:' + css }));
      const posOf = (e) => { const r = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
      st.forEach((s, i) => { const k = h('button', { class: 'gst' + (i === S.gs ? ' on' : ''), style: `left:${s[0] * 100}%;background:${s[1]}` });
        k.addEventListener('pointerdown', (e) => { e.stopPropagation(); k.setPointerCapture(e.pointerId); let moved = false; const mv = (ev) => { if (!moved) { pushUndo(); moved = true; } s[0] = Math.round(posOf(ev) * 100) / 100; k.style.left = s[0] * 100 + '%'; write(st.slice().sort((a, b) => a[0] - b[0])); render(); }; k.addEventListener('pointermove', mv); k.addEventListener('pointerup', () => { k.removeEventListener('pointermove', mv); S.gs = st.slice().sort((a, b) => a[0] - b[0]).indexOf(s); changed(true); }, { once: true }); }); bar.append(k); });
      bar.addEventListener('pointerdown', (e) => { const p = posOf(e); let i = st.findIndex(s => s[0] > p); if (i < 0) i = st.length; const a = st[Math.max(0, i - 1)], b = st[Math.min(st.length - 1, i)], k = b[0] > a[0] ? (p - a[0]) / (b[0] - a[0]) : 0, ha = LQ.Export.hex(a[1]), hb = LQ.Export.hex(b[1]); const c = '#' + ha.map((v, j) => Math.round((v + (hb[j] - v) * Math.max(0, Math.min(1, k))) * 255).toString(16).padStart(2, '0')).join(''); pushUndo(); st.splice(i, 0, [Math.round(p * 100) / 100, c, a[2]]); S.gs = i; write(st); changed(true); });
      return h('div', null, sec(t('stops'), bar, h('div', { class: 'note', text: t('stopHint') })), colorRow(t('color'), cur[1], v => { cur[1] = v; write(st); }), slider(t('stopA'), cur[2], 0, 1, 0.05, v => { cur[2] = v; write(st); }), st.length > 2 ? h('div', { class: 'btns' }, btn(t('stopDel'), () => { pushUndo(); st.splice(S.gs, 1); S.gs = 0; write(st); changed(true); }, 'sm', 'trash')) : null);
    };
    X.metalRow = (set, cur) => h('div', { class: 'metals' }, Object.keys(LQ.METALS).map(k => { const m = LQ.METALS[k]; return h('button', { class: 'metal' + (cur === k ? ' on' : ''), title: m[LQ.lang() === 'ckb' ? 'ku' : LQ.lang()] || m.en, style: `background:linear-gradient(${m.a + 90}deg,${m.s.map(s => s[1] + ' ' + s[0] * 100 + '%').join(',')})`, on: { click: () => set(k) } }); }));

    /* ----- page looks ----- */
    X.bgSection = function () {
      const b = S.doc.bg; if (!b.on) return null; const g = b.t === 'grad' || b.t === 'radial', ed = (fn) => fn(b);
      return h('div', null, sec(t('bgLooks'), h('div', { class: 'chips' }, Object.keys(LQ.BG_LOOKS).map(k => h('button', { class: 'chip', text: t('lk_' + k), on: { click: () => { pushUndo(); S.doc.bg = Object.assign({ on: true }, clone(LQ.BG_LOOKS[k])); changed(true); } } })))),
        sec(t('bgKind'), chips([['solid', t('solid')], ['grad', t('gradient')], ['radial', t('radial')]], b.t || 'solid', v => { pushUndo(); b.t = v; if (v !== 'solid' && !b.stops) b.stops = [[0, b.c], [1, b.c2 || '#000000']]; b.l = null; changed(true); })),
        g ? X.gradEditor(b, ed) : null, b.t === 'grad' ? slider(t('angle'), b.a == null ? 90 : b.a, -180, 180, 1, v => { b.a = v; b.l = null; }) : null,
        sec(t('texture'), chips([['', t('tx_none')]].concat(LQ.TEXTURES.map(k => [k, t('tx_' + k)])), b.tex || '', v => { pushUndo(); b.tex = v; changed(true); }), b.tex ? h('div', { style: 'margin-top:8px' }, slider(t('texAmt'), b.texO == null ? 0.35 : b.texO, 0, 1, 0.01, v => { b.texO = v; }), slider(t('texSize'), b.texS || 1, 0.2, 4, 0.05, v => { b.texS = v; })) : null),
        slider(t('vignette'), b.vig || 0, 0, 1, 0.01, v => { b.vig = v; }));
    };

    /* ----- lights and shadows ----- */
    X.LIGHTS = ['ground', 'spot', 'flare', 'streak'];
    X.addLight = function (k) {
      const W = S.doc.w, H = S.doc.h, m = Math.min(W, H), bb = A.selBBox(), cx = bb ? (bb[0] + bb[2]) / 2 : W / 2; pushUndo();
      const mk = (w, hh, x, y, stops, blend, name) => ({ id: newId(), type: 'shape', kind: 'circle', p: {}, name: t(name), w, h: hh, x, y, rot: 0, sx: 1, sy: 1, visible: true, style: Object.assign(LQ.defaultStyle(), { blend, fill: { t: 'radial', c: stops[0][1], c2: stops[stops.length - 1][1], a: 0, stops, l: null, scope: 'object' } }) });
      const add = []; const gid = newId();
      if (k === 'ground') add.push(mk(bb ? (bb[2] - bb[0]) * 1.15 : m * 0.6, m * 0.045, cx, bb ? bb[3] + m * 0.05 : H * 0.8, [[0, '#000000', 0.5], [0.3, '#000000', 0.2], [0.65, '#000000', 0.05], [1, '#000000', 0]], 'normal', 'lt_ground'));
      if (k === 'spot') add.push(mk(m * 0.5, m * 0.5, cx, bb ? (bb[1] + bb[3]) / 2 : H / 2, [[0, '#FFFFFF', 0.55], [0.4, '#FFFFFF', 0.16], [1, '#FFFFFF', 0]], 'screen', 'lt_spot'));
      if (k === 'flare') { const y = bb ? bb[1] : H * 0.3; add.push(mk(m * 0.22, m * 0.018, cx, y, [[0, '#FFF6D0', 1], [0.3, '#FFC63A', 0.6], [1, '#FFB000', 0]], 'screen', 'lt_flare'), mk(m * 0.09, m * 0.06, cx, y, [[0, '#FFF1B8', 0.95], [0.3, '#FFB81F', 0.45], [1, '#FF9A00', 0]], 'screen', 'lt_flare')); }
      if (k === 'streak') add.push(mk(m * 0.6, m * 0.004, cx, H / 2, [[0, '#FFFFFF', 1], [0.6, '#FFFFFF', 0.4], [1, '#FFFFFF', 0]], 'screen', 'lt_streak'), mk(m * 0.32, m * 0.03, cx, H / 2, [[0, '#FFFFFF', 0.5], [0.4, '#FFFFFF', 0.12], [1, '#FFFFFF', 0]], 'screen', 'lt_streak'));
      if (add.length > 1) add.forEach(o => { o.group = gid; }); add.forEach(fixObj);
      if (k === 'ground') S.doc.objects.unshift(...add); else S.doc.objects.push(...add);
      if (k === 'ground') { const im = S.doc.objects.filter(o => o.type === 'image'); S.doc.objects = im.concat(S.doc.objects.filter(o => o.type !== 'image')); }
      S.sel = add.map(o => o.id); if (S.level !== 'object') A.setLevel('object'); changed(true);
    };
    X.watermark = function () {
      const objs = selObjs().filter(o => o.type !== 'image'), bb = A.selBBox(); if (!objs.length || !bb) return toast(t('nothingSel')); pushUndo(); const gid = newId(), k = 1.75, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, lum = LQ.Export.hex(LQ.stops(Object.assign({ c: '#fff' }, S.doc.bg))[0][1]).reduce((a, b) => a + b) / 3;
      const c = objs.map(o => { const n = clone(o); n.id = newId(); n.group = gid; n.name = '≈ ' + A.objLabel(o); n.locked = false; n.x = S.doc.w / 2 + (o.x - cx) * k; n.y = S.doc.h / 2 + (o.y - cy) * k; n.sx *= k; n.sy *= k; for (const g in (n.ov || {})) { delete n.ov[g].color; delete n.ov[g].fill; } const s = LQ.defaultStyle(); s.fill.t = 'none'; Object.assign(s.stroke, { on: true, c: lum < 0.6 ? '#ffffff' : '#000000', w: Math.max(0.6, S.doc.w / 1100), dash: S.doc.w / 160 }); s.op = 0.22; n.style = s; return n; });
      const at = S.doc.objects.findIndex(o => o.type !== 'image'); S.doc.objects.splice(Math.max(0, at), 0, ...c); S.sel = c.map(o => o.id); changed(true);
    };
    X.lightSection = () => sec(t('lights'), h('div', { class: 'chips' }, X.LIGHTS.map(k => h('button', { class: 'chip', text: t('lt_' + k), on: { click: () => { A.closeModal(); X.addLight(k); } } })), S.sel.length ? h('button', { class: 'chip', text: t('watermark'), on: { click: () => { A.closeModal(); X.watermark(); } } }) : null));

    /* ----- what a new picture is for ----- */
    X.askImage = function (o) {
      const card = (a, b, fn) => h('button', { class: 'imguse', on: { click: () => { A.closeModal(); fn(); } } }, h('b', { text: t(a) }), h('small', { text: t(b) }));
      const put = (p) => { pushUndo(); Object.assign(o, p); S.doc.objects.unshift(fixObj(o)); S.sel = o.locked ? [] : [o.id]; changed(true); };
      const cover = () => { const k = Math.max(S.doc.w / o.w, S.doc.h / o.h); return { w: Math.ceil(o.w * k), h: Math.ceil(o.h * k), x: S.doc.w / 2, y: S.doc.h / 2, op: 1, bgimg: true, locked: true }; };
      A.openModal(t('imgUse'), h('div', { class: 'imguses' }, card('imgTrace', 'imgTraceN', () => put({ op: 0.45, guide: true, locked: true })), card('imgIn', 'imgInN', () => { put({ op: 1 }); S.doc.objects.push(S.doc.objects.shift()); changed(true); }), card('imgBg', 'imgBgN', () => put(cover())), card('vecImg', 'trHint', () => X.openTrace(o, true))), null, true);
    };
    X.imageProps = function (o) {
      return sec(null, slider(t('opacity'), o.op == null ? 1 : o.op, 0.05, 1, 0.05, v => { o.op = v; }), slider(t('bright'), o.br == null ? 1 : o.br, 0, 2, 0.01, v => { o.br = v; }), slider(t('satur'), o.sat == null ? 1 : o.sat, 0, 2, 0.01, v => { o.sat = v; }), slider(t('objBlur'), o.blur || 0, 0, 40, 0.5, v => { o.blur = v; }),
        sec(t('blend'), chips(['normal', 'screen', 'multiply', 'overlay'].map(k => [k, t('bm_' + k)]), o.blend || 'normal', v => { pushUndo(); o.blend = v; changed(true); })), check(t('guideOnly'), o.guide, v => { o.guide = v; }), h('div', { class: 'btns' }, btn(t('vecImg'), () => X.openTrace(o), 'sm or')));
    };

    /* ----- picture to vector ----- */
    X.openTrace = async function (o, fresh) {
      const pp = await A.ensurePaper(), im = new Image(); im.src = o.src; try { await im.decode(); } catch (e) { return toast(t('badFile')); }
      const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), W = Math.round(im.naturalWidth * k), H = Math.round(im.naturalHeight * k), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, W, H); const data = cx.getImageData(0, 0, W, H);
      const T = { mode: 'dark', thr: 128, sm: 2, min: 40, c: [0, 0, 0], n: 2 }; let cm = [], layers = null, tm = 0;
      const pv = h('div', { class: 'trpv' }), body = h('div'); pv.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><image href="${o.src}" width="${W}" height="${H}" opacity=".35" preserveAspectRatio="none"/><path fill="#FF7A1A" fill-opacity=".85"/><g/></svg>`;
      const run = () => { clearTimeout(tm); tm = setTimeout(() => { const tol = 0.4 + T.sm * 0.45, g = pv.querySelector('g'); layers = null; g.innerHTML = '';
        if (T.mode === 'tones') { layers = LQ.traceTones(data, { n: T.n, sm: T.sm, min: T.min, tol }, pp); pv.querySelector('path').setAttribute('d', ''); g.innerHTML = layers.map(l => `<path d="${P.d(l.cm)}" fill="${l.c}"/>`).join(''); return; }
        cm = LQ.traceImage(data, { mode: T.mode, thr: T.thr, sm: T.sm, min: T.min, c: T.c, tol }, pp); pv.querySelector('path').setAttribute('d', P.d(cm)); }, 60); };
      const draw = () => { body.innerHTML = ''; body.append(h('div', { class: 'note', text: t('trHint') }), pv, h('div', { style: 'height:10px' }), chips([['dark', t('trDark')], ['light', t('trLight')], ['color', t('trColor')], ['tones', t('trTones')]], T.mode, v => { T.mode = v; T.thr = v === 'color' ? 40 : 128; draw(); run(); }), h('div', { style: 'height:8px' }), T.mode === 'tones' ? slider2(t('trN'), T.n, 1, 8, 1, v => { T.n = Math.round(v); run(); }) : slider2(t('trThr'), T.thr, 5, 250, 1, v => { T.thr = v; run(); }), slider2(t('trSm'), T.sm, 0, 8, 1, v => { T.sm = v; run(); }), slider2(t('trMin'), T.min, 0, 1500, 5, v => { T.min = v; run(); })); };
      pv.addEventListener('click', (e) => { const r = pv.firstChild.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H), i = (y * W + x) * 4; if (!(x >= 0 && y >= 0 && x < W && y < H)) return; T.c = [data.data[i], data.data[i + 1], data.data[i + 2]]; if (T.mode !== 'color') { T.mode = 'color'; T.thr = 40; } draw(); run(); });
      draw(); run();
      A.openModal(t('trTitle'), body, btn(t('trDo'), () => {
        const parts = T.mode === 'tones' ? (layers || []) : cm.length ? [{ cm }] : []; if (!parts.length) return toast(t('trEmpty')); pushUndo(); const ids = [], gid = parts.length > 1 ? newId() : null;
        for (const q of parts) {
        const m = LQ.objMatrix(o), w = o.w / W, hh = o.h / H, d = P.map(q.cm, (x, y) => M.ap(m, x * w - o.w / 2, y * hh - o.h / 2)), bb = P.bbox(d), cx2 = r2((bb[0] + bb[2]) / 2), cy2 = r2((bb[1] + bb[3]) / 2), st = A.autoInk(LQ.defaultStyle());
        if (T.mode === 'color') st.fill.c = '#' + T.c.map(v => v.toString(16).padStart(2, '0')).join('');
        if (q.c) st.fill.c = q.c;
        const n = fixObj({ id: newId(), group: gid || undefined, type: 'path', name: t('vecImg') + (q.c ? ' ' + (ids.length + 1) : ''), cmds: P.map(d, (x, y) => [r2(x - cx2), r2(y - cy2)]), x: cx2, y: cy2, rot: 0, sx: 1, sy: 1, style: st, visible: true });
        S.doc.objects.push(n); ids.push(n.id);
        }
        S.sel = ids; A.closeModal(); changed(true);
      }, 'or'));
      document.querySelector('#modal').dataset.keep = '1'; // a slip outside must not throw the drawing away
    };

    /* ----- square Kufi ----- */
    X.openKufi = function (src) {
      const K = src && src.kufi ? clone(src.kufi) : { n: 15, m: 15, c: null, cols: ['#111111', '#6F4B3E', '#4F7389', '#D9A02C'], round: 0, tilt: false }; if (!K.c) K.c = new Array(K.n * K.m).fill(0);
      let cur = 1, hist = []; const cv = h('canvas', { class: 'kfcv' }), body = h('div'); const cx = cv.getContext('2d');
      const paint = () => { const s = Math.max(8, Math.floor(480 / Math.max(K.n, K.m))); cv.width = K.n * s; cv.height = K.m * s; cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); for (let y = 0; y < K.m; y++) for (let x = 0; x < K.n; x++) { const v = K.c[y * K.n + x]; if (v) { cx.fillStyle = K.cols[v - 1]; cx.fillRect(x * s, y * s, s, s); } } cx.strokeStyle = 'rgba(90,90,120,.28)'; cx.lineWidth = 1; cx.beginPath(); for (let x = 0; x <= K.n; x++) { cx.moveTo(x * s + 0.5, 0); cx.lineTo(x * s + 0.5, cv.height); } for (let y = 0; y <= K.m; y++) { cx.moveTo(0, y * s + 0.5); cx.lineTo(cv.width, y * s + 0.5); } cx.stroke(); };
      const resize = (n, m) => { const c = new Array(n * m).fill(0); for (let y = 0; y < Math.min(m, K.m); y++) for (let x = 0; x < Math.min(n, K.n); x++) c[y * n + x] = K.c[y * K.n + x]; K.n = n; K.m = m; K.c = c; paint(); };
      let pt = null; const cell = (e) => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * K.n), y = Math.floor((e.clientY - r.top) / r.height * K.m); return x >= 0 && y >= 0 && x < K.n && y < K.m ? [x, y] : null; };
      cv.addEventListener('pointerdown', (e) => { const c = cell(e); if (!c) return; cv.setPointerCapture(e.pointerId); hist.push(K.c.slice()); const i = c[1] * K.n + c[0]; pt = { v: K.c[i] === cur ? 0 : cur, l: c }; K.c[i] = pt.v; paint(); });
      cv.addEventListener('pointermove', (e) => { if (!pt) return; const c = cell(e); if (!c) return; const [a, b] = pt.l, n = Math.max(Math.abs(c[0] - a), Math.abs(c[1] - b), 1); for (let i = 0; i <= n; i++) K.c[Math.round(b + (c[1] - b) * i / n) * K.n + Math.round(a + (c[0] - a) * i / n)] = pt.v; pt.l = c; paint(); });
      const end = () => { pt = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      const op = (fn) => () => { hist.push(K.c.slice()); fn(); paint(); };
      const draw = () => { body.innerHTML = ''; body.append(h('div', { class: 'note', text: t('kfHint') }), cv,
        h('div', { class: 'swatches', style: 'margin:10px 0' }, K.cols.map((c, i) => h('button', { class: 'sw' + (cur === i + 1 ? ' on' : ''), style: 'background:' + c, on: { click: () => { cur = i + 1; draw(); } } })), h('input', { type: 'color', value: K.cols[cur - 1], on: { input: (e) => { K.cols[cur - 1] = e.target.value; paint(); }, change: draw } })),
        slider2(t('kfSize') + ' ↔', K.n, 5, 48, 1, v => resize(Math.max(5, Math.min(48, Math.round(v))), K.m)), slider2(t('kfSize') + ' ↕', K.m, 5, 48, 1, v => resize(K.n, Math.max(5, Math.min(48, Math.round(v))))), slider2(t('kfRound'), K.round, 0, 1, 0.05, v => { K.round = v; }),
        h('div', { class: 'btns' }, btn(t('undo'), () => { if (hist.length) { const c = hist.pop(); if (c.length === K.c.length) K.c = c; paint(); } }, 'sm', 'undo'), btn(t('kfFlip'), op(() => { K.c = K.c.map((_, i) => K.c[Math.floor(i / K.n) * K.n + K.n - 1 - i % K.n]); }), 'sm', 'mirror'), btn(t('kfInv'), op(() => { K.c = K.c.map(v => v ? 0 : cur); }), 'sm'), btn(t('kfClear'), op(() => { K.c.fill(0); }), 'sm', 'trash')),
        h('label', { class: 'row', style: 'cursor:pointer' }, h('input', { type: 'checkbox', checked: K.tilt, on: { change: (e) => { K.tilt = e.target.checked; } } }), h('span', { text: t('kfTilt') }))); paint(); };
      draw();
      A.openModal(t('kfTitle'), body, btn(t('trDo'), () => {
        const used = [1, 2, 3, 4].filter(v => K.c.indexOf(v) >= 0); if (!used.length) return toast(t('trEmpty')); pushUndo();
        let u = Math.min(S.doc.w, S.doc.h) * 0.55 / Math.max(K.n, K.m), px = S.doc.w / 2, py = S.doc.h / 2, rot = K.tilt ? 45 : 0; const old = src && src.kufi ? S.doc.objects.filter(o => o.kufi && o.kufi.id === src.kufi.id) : [];
        if (src && src.kufi) { u = src.kufi.u || u; } K.id = newId(); K.u = u;
        const news = used.map(v => { let cm = LQ.cellOutline(K.c, K.n, K.m, v, u); if (K.round) cm = LQ.roundCorners(cm, u * K.round); const bb = P.bbox(cm), cx1 = (bb[0] + bb[2]) / 2, cy1 = (bb[1] + bb[3]) / 2, a = rot * Math.PI / 180, dx = cx1 - K.n * u / 2, dy = cy1 - K.m * u / 2, st = LQ.defaultStyle(); st.fill.c = K.cols[v - 1]; return fixObj({ id: newId(), type: 'path', name: t('toolKufiS') + ' ' + v, kufi: K, group: K.id, cmds: P.map(cm, (x, y) => [r2(x - cx1), r2(y - cy1)]), x: r2(px + dx * Math.cos(a) - dy * Math.sin(a)), y: r2(py + dx * Math.sin(a) + dy * Math.cos(a)), rot, sx: 1, sy: 1, style: st, visible: true }); });
        S.doc.objects = S.doc.objects.filter(o => old.indexOf(o) < 0).concat(news); S.sel = news.map(o => o.id); if (S.level !== 'object') A.setLevel('object'); A.closeModal(); changed(true);
      }, 'or'));
      document.querySelector('#modal').dataset.keep = '1'; // a slip outside must not throw the drawing away
    };
    return X;
  };
})();
