/* Lahy Qalam - interactive first-run tour.
   A spotlight walks a new user through the real buttons, step by step, and waits for them to try the main ones.
   Texts: ckb (Kurdish Sorani), ar, fa, en. Start: LQ.tour.start(). Remembered in localStorage 'lq.tour' = '3'. */
(function () {
  'use strict';
  const LQ = window.LQ;
  const X = {
    next: { ckb: 'دواتر', ar: 'التالي', fa: 'بعدی', en: 'Next' },
    back: { ckb: 'پێشتر', ar: 'السابق', fa: 'قبلی', en: 'Back' },
    skip: { ckb: 'تێپەڕاندن', ar: 'تخطّي', fa: 'رد کردن', en: 'Skip' },
    done: { ckb: 'دەستپێبکە ✓', ar: 'ابدأ ✓', fa: 'شروع ✓', en: 'Start creating ✓' },
    ok: { ckb: '✓ زۆر باشە! دەتوانیت بەردەوام بیت', ar: '✓ ممتاز! تابع', fa: '✓ عالی! ادامه دهید', en: '✓ Great! Carry on' },
    tryIt: { ckb: 'ئێستا خۆت تاقی بکەرەوە', ar: 'جرّب بنفسك الآن', fa: 'خودتان امتحان کنید', en: 'Try it yourself now' },
    of: { ckb: 'لە', ar: 'من', fa: 'از', en: 'of' }
  };
  // each step: sel = list of selectors (first visible wins), text per language, optional check() = user action to wait for
  const objCount = () => { try { return LQ.app.S.doc.objects.length; } catch (e) { return 0; } };
  const S = () => LQ.app.S;
  let base = 0;
  const STEPS = [
    { sel: null, icon: '✒️',
      t: { ckb: 'بەخێربێیت بۆ قەڵەمی لاهی', ar: 'أهلًا بك في قلم لاهي', fa: 'به قلم لاهی خوش آمدید', en: 'Welcome to Lahy Qalam' },
      d: { ckb: 'ئەم بەرنامەیە بۆ خۆشنووسی و دروستکردنی لۆگۆیە. لە ٢ خولەکدا فێرت دەکەم چۆن بەکاری بهێنیت. هەر کاتێک بتەوێت «تێپەڕاندن» دابگرە.', ar: 'برنامج للخط العربي وتصميم الشعارات. سأعلّمك الأساسيات في دقيقتين. يمكنك الضغط على «تخطّي» في أي وقت.', fa: 'برنامهٔ خوشنویسی و ساخت لوگو. در دو دقیقه کار با آن را یاد می‌گیرید. هر زمان خواستید «رد کردن» را بزنید.', en: 'A tool for calligraphy and logo design. In two minutes you will learn the basics. Press Skip at any time.' } },
    { sel: ['#stage'], pos: 'center',
      t: { ckb: 'ئەمە پەڕەی کارەکەتە', ar: 'هذه صفحة عملك', fa: 'این صفحهٔ کار شماست', en: 'This is your page' },
      d: { ckb: 'هەموو شتێک لێرە دروست دەکرێت. نووسینەکە بگرە و ڕایبکێشە بۆ جێگەی نوێ. بە دوو پەنجە یان چەرخی ماوس گەورەی بکە و بچووکی بکەرەوە.', ar: 'كل شيء يُصمَّم هنا. اسحب النص لتحريكه، وكبّر وصغّر بإصبعين أو بعجلة الفأرة.', fa: 'همه چیز اینجا ساخته می‌شود. نوشته را بکشید تا جابه‌جا شود؛ با دو انگشت یا چرخ ماوس بزرگ و کوچک کنید.', en: 'Everything is made here. Drag the text to move it. Pinch with two fingers or use the mouse wheel to zoom.' } },
    { sel: ['[data-act="addText"]'], tryIt: true, check: () => objCount() > base,
      onEnter: () => { base = objCount(); },
      t: { ckb: 'یەکەم: نووسینێک زیاد بکە', ar: 'أولًا: أضف نصًا', fa: 'اول: یک نوشته اضافه کنید', en: 'First: add some text' },
      d: { ckb: 'دوگمەی «نووسین» دابگرە. نووسینێکی نوێ دێتە سەر پەڕە. دواتر لە لای ڕاست (یان خوارەوە لە مۆبایل) ناوەڕۆکەکەی بگۆڕە و بە کیبۆردی کوردی بنووسە.', ar: 'اضغط «نص» فيظهر نص جديد على الصفحة. ثم غيّر محتواه من اللوحة (بلوحة المفاتيح الكردية إن شئت).', fa: 'دکمهٔ «نوشته» را بزنید تا نوشتهٔ تازه‌ای بیاید. سپس محتوایش را در پنل عوض کنید.', en: 'Press Text. A new text appears on the page. Then change its words in the panel (a Kurdish keyboard is built in).' } },
    { sel: ['#panel', '[data-act="panel"]'], pos: 'side',
      t: { ckb: 'پانێلی تایبەتمەندی', ar: 'لوحة الخصائص', fa: 'پنل ویژگی‌ها', en: 'The properties panel' },
      d: { ckb: 'ئێرە شوێنی گۆڕینی نووسین، خەت (نەسخ، نەستەعلیق، کوفی، ڕوقعە...)، قەبارە، دووری پیتەکان و دانانە. لە مۆبایل دوگمەی «پانێڵ» بکەرەوە.', ar: 'هنا تغيّر النص والخط (نسخ، نستعليق، كوفي، رقعة…) والحجم والتباعد والموضع. في الجوال افتح زر «لوحة».', fa: 'اینجا نوشته، خط (نسخ، نستعلیق، کوفی، رقعه…)، اندازه و فاصله را عوض می‌کنید. در موبایل دکمهٔ «پنل» را بزنید.', en: 'Change the words, the script (Naskh, Nastaliq, Kufi, Ruqaa…), size and spacing here. On a phone open the Panel button.' } },
    { sel: ['#levelSeg'], tryIt: true, check: () => { try { return S().level && S().level !== 'object'; } catch (e) { return false; } },
      t: { ckb: 'سێ ئاستی دەستکاری: وشە / پیت / خاڵ', ar: 'ثلاثة مستويات: كلمة / حرف / نقطة', fa: 'سه سطح ویرایش: شیء / حرف / نقطه', en: 'Three levels: word / letter / dot' },
      d: { ckb: 'ئەمە گرنگترین تایبەتمەندی خەتاتییە. «پیت» هەڵبژێرە و پیتێک بگرە: دەتوانیت بیجوڵێنیت، پانی بکەیت، کەشیدەی بۆ زیاد بکەیت. «خاڵ»: خاڵ و حەرەکەکان بە دەست بجوڵێنە.', ar: 'هذه أهم ميزة للخطاط. اختر «حرف» ثم المس حرفًا: حرّكه أو وسّعه أو أضف كشيدة. «نقطة»: حرّك النقاط والحركات يدويًا.', fa: 'مهم‌ترین امکان برای خوشنویس. «حرف» را انتخاب کنید و حرفی را بگیرید: جابه‌جا، پهن یا کشیده کنید. «نقطه»: نقطه‌ها و حرکات را با دست جابه‌جا کنید.', en: 'The key feature for calligraphers. Choose Letter and grab a letter: move it, widen it, add kashida. Dot: move dots and vowel marks by hand.' } },
    { sel: ['[data-tool="pen"]'],
      t: { ckb: 'قەڵەمی قامیش', ar: 'قلم القصب', fa: 'قلم نی', en: 'The reed pen' },
      d: { ckb: 'بە ماوس یان پەنجە یان قەڵەمی تابلێت ڕاستەوخۆ بنووسە، وەک قەڵەمی قامیشی ڕاستەقینە (ئاستی ستوری و ناسکی بە گۆشەی قەڵەم دیاری دەبێت).', ar: 'اكتب مباشرة بالفأرة أو الإصبع أو قلم اللوحة كقلم القصب الحقيقي؛ تتحدد الغلظة والرقة بزاوية القلم.', fa: 'مستقیم با ماوس، انگشت یا قلم تبلت بنویسید، مثل قلم نی واقعی؛ کلفتی و نازکی با زاویهٔ قلم تعیین می‌شود.', en: 'Write freehand with mouse, finger or tablet pen like a real reed pen; thick and thin strokes come from the nib angle.' } },
    { sel: ['[data-act="ornaments"]', '[data-act="moreTools"]'],
      t: { ckb: 'ڕازاندنەوە و شێوە', ar: 'الزخارف والأشكال', fa: 'تزئینات و شکل‌ها', en: 'Ornaments and shapes' },
      d: { ckb: 'قاب، ئەستێرە، گوڵ، هێڵی ڕازاندنەوە و حەرەکە لێرە دەدۆزیتەوە. بۆ لۆگۆ چەند شێوە دابنێ و لە پانێڵ «یەکخستن / لێکردنەوە / بڕین» بەکاربهێنە.', ar: 'ستجد هنا الإطارات والنجوم والزخارف والحركات. للشعارات ادمج الأشكال بـ«دمج / طرح / تقاطع» من اللوحة.', fa: 'قاب، ستاره، گل و حرکات اینجاست. برای لوگو شکل‌ها را با «ادغام / تفریق / اشتراک» ترکیب کنید.', en: 'Frames, stars, flourishes and vowel marks live here. For logos, combine shapes with Unite / Subtract / Intersect in the panel.' } },
    { sel: ['[data-act="ideas"]'], icon: '💡',
      t: { ckb: 'بیرۆکەی لۆگۆ', ar: 'أفكار شعارات', fa: 'ایده‌های لوگو', en: 'Logo ideas' },
      d: { ckb: 'ناوەکە بنووسە و چەندین لۆگۆی جیاوازت پیشان دەدات. یەکێک هەڵبژێرە و دەستکاری بکە.', ar: 'اكتب الاسم فتظهر لك شعارات كثيرة. اختر واحدًا وعدّله.', fa: 'نام را بنویس تا لوگوهای گوناگون ببینی. یکی را انتخاب و ویرایش کن.', en: 'Type a name and get many different logos. Pick one and edit it.' } },
    { sel: ['[data-tool="bez"]'],
      t: { ckb: 'کەوانە و چەقۆ و چەماوە', ar: 'المنحنى والسكين والطيّ', fa: 'منحنی، چاقو و تا', en: 'Curve, knife and fold' },
      d: { ckb: 'بە کەوانە شێوەی خۆت بکێشە، بە چەقۆ پیتەکان ببڕە، و بە چەماوە سێبەری قەیتانی زیاد بکە.', ar: 'ارسم أشكالك بالمنحنى، واقطع الحروف بالسكين، وأضف ظل الشريط بالطيّ.', fa: 'با منحنی شکل بکش، با چاقو حروف را ببر و با تا سایهٔ روبان بده.', en: 'Draw your own shapes with Curve, cut letters with Knife, and shade ribbons with Fold.' } },
    { sel: ['[data-act="templates"]', '[data-act="moreTools"]'],
      t: { ckb: 'قاڵب و قەبارەی ئامادە', ar: 'قوالب جاهزة', fa: 'قالب‌های آماده', en: 'Ready templates' },
      d: { ckb: 'ئەگەر نازانیت لە کوێوە دەست پێ بکەیت، قاڵبێکی ئامادە هەڵبژێرە (لۆگۆ، پۆستی ئینستاگرام، ستۆری، کارتی بزنس، لیبڵ...) و نووسینەکەی بگۆڕە.', ar: 'إن لم تعرف من أين تبدأ اختر قالبًا جاهزًا (شعار، منشور إنستغرام، ستوري، بطاقة، ملصق…) وغيّر نصه.', fa: 'اگر نمی‌دانید از کجا شروع کنید، قالبی آماده انتخاب کنید (لوگو، پست، استوری، کارت ویزیت، لیبل…) و متنش را عوض کنید.', en: 'Not sure where to start? Pick a ready template (logo, Instagram post, story, business card, label…) and change its words.' } },
    { sel: ['#tabs [data-tab="style"]'], tryIt: true, check: () => { const b = document.querySelector('#tabs [data-tab="style"]'); return !!(b && b.classList.contains('on')); },
      t: { ckb: 'ڕەنگ و ستایل', ar: 'اللون والأسلوب', fa: 'رنگ و سبک', en: 'Colour and style' },
      d: { ckb: 'ئەم تابە بکەرەوە: ڕەنگ، گرادیەنت، سێبەر، دەوری پیت، و ستایلی ئامادە وەک زێڕین، سێ ڕەهەند، ستیکەر و نیۆن.', ar: 'افتح هذا التبويب: اللون والتدرج والظل والإطار وأنماط جاهزة كالذهبي وثلاثي الأبعاد والملصق والنيون.', fa: 'این زبانه را باز کنید: رنگ، گرادیان، سایه، دورخط و سبک‌های آماده مثل طلایی، سه‌بعدی، استیکر و نئون.', en: 'Open this tab: colour, gradient, shadow, outline and ready styles such as gold, 3D, sticker and neon.' } },
    { sel: ['#fileGroup'],
      t: { ckb: 'پاشەکەوتکردن', ar: 'الحفظ', fa: 'ذخیره', en: 'Saving your work' },
      d: { ckb: 'کارەکەت خۆکارانە پاشەکەوت دەبێت. بۆ ئەوەی دواتر دووبارە دەستکاری بکەیتەوە «پاشەکەوت» بکە (فایلی .lahy). «نوێ» بۆ دیزاینی تازەیە. Ctrl+Z گەڕانەوەیە.', ar: 'يُحفظ عملك تلقائيًا. للتعديل لاحقًا اضغط «حفظ» (ملف .lahy). «جديد» لتصميم جديد. Ctrl+Z للتراجع.', fa: 'کار شما خودکار ذخیره می‌شود. برای ویرایش بعدی «ذخیره» را بزنید (فایل .lahy). «جدید» برای طرح تازه. Ctrl+Z واگرد.', en: 'Your work autosaves. To edit it later press Save (a .lahy file). New starts a fresh design. Ctrl+Z undoes.' } },
    { sel: ['[data-act="export"]'],
      t: { ckb: 'هەناردەکردن', ar: 'التصدير', fa: 'خروجی', en: 'Export' },
      d: { ckb: 'کە تەواو بوویت: SVG یان PDF یان EPS (ڤێکتەر، بۆ ئیلەستریتەر و کۆڕڵ و چاپخانە) یان PNG بێ باکگراوند یان JPG. لۆگۆکەت لێرە دەبەیتە دەرەوە.', ar: 'عند الانتهاء: SVG أو PDF أو EPS (متجهي للمطبعة وإليستريتر وكوريل) أو PNG شفاف أو JPG.', fa: 'پس از پایان: SVG، PDF یا EPS (برداری برای چاپخانه، ایلستریتور و کورل)، PNG شفاف یا JPG.', en: 'When done: SVG, PDF or EPS (vector, for print shops, Illustrator, Corel), transparent PNG or JPG.' } },
    { sel: ['[data-act="help"]', '[data-act="moreTools"]', '#btnAbout'],
      t: { ckb: 'ئامادەیت!', ar: 'أنت جاهز!', fa: 'آماده‌اید!', en: 'You are ready!' },
      d: { ckb: 'هەر کاتێک ڕێنمایی بتەوێت دوگمەی «ڕێنمایی» بکەرەوە و ئەم گەشتە دووبارە دەست پێ دەکاتەوە. لە ڕێکخستنەکانیش دەتوانیت زمان بگۆڕیت (کوردی، عەرەبی، فارسی، ئینگلیزی).', ar: 'يمكنك إعادة هذه الجولة من زر «دليل». ومن الإعدادات تغيّر اللغة (كردي، عربي، فارسي، إنجليزي).', fa: 'هر زمان می‌توانید این تور را از دکمهٔ «راهنما» دوباره ببینید. زبان را از تنظیمات عوض کنید.', en: 'Reopen this tour any time from the Guide button. Change the language in Settings (Kurdish, Arabic, Persian, English).' } }
  ];

  let root = null, i = 0, timer = null;
  const L = () => { const l = LQ.lang(); return l; };
  const tx = (o) => o[L()] || o.ckb;
  const isEn = () => L() === 'en';
  const num = (n) => isEn() ? String(n) : String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const find = (sels) => { if (!sels) return null; for (const s of sels) { const e = document.querySelector(s); if (vis(e)) return e; } return null; };

  function close(markDone) {
    clearInterval(timer); timer = null;
    window.removeEventListener('resize', place);
    if (root) { root.remove(); root = null; }
    if (markDone) { try { localStorage.setItem('lq.tour', '3'); } catch (e) { /* ignore */ } }
  }

  function place() {
    if (!root) return;
    const st = STEPS[i]; const el = find(st.sel);
    const spot = root.querySelector('.tr-spot'), card = root.querySelector('.tr-card');
    const vw = innerWidth, vh = innerHeight;
    if (el) {
      const r = el.getBoundingClientRect(); const p = 6;
      spot.style.display = 'block';
      Object.assign(spot.style, { left: (r.left - p) + 'px', top: (r.top - p) + 'px', width: (r.width + 2 * p) + 'px', height: (r.height + 2 * p) + 'px' });
      root.classList.remove('nospot');
    } else { spot.style.display = 'none'; root.classList.add('nospot'); }
    const cw = Math.min(340, vw - 24); card.style.width = cw + 'px';
    const ch = card.offsetHeight;
    let left, top;
    if (!el) { left = (vw - cw) / 2; top = Math.max(12, (vh - ch) / 2); }
    else {
      const r = el.getBoundingClientRect();
      const big = r.width > vw * 0.5 && r.height > vh * 0.5;
      if (big) { left = (vw - cw) / 2; top = Math.max(12, vh - ch - 90); }
      else {
        // prefer below, then above, then beside
        if (r.bottom + ch + 16 < vh) { top = r.bottom + 14; left = r.left + r.width / 2 - cw / 2; }
        else if (r.top - ch - 16 > 0) { top = r.top - ch - 14; left = r.left + r.width / 2 - cw / 2; }
        else { top = Math.max(12, Math.min(vh - ch - 12, r.top + r.height / 2 - ch / 2)); left = (r.left + r.width / 2 < vw / 2) ? r.right + 14 : r.left - cw - 14; }
      }
    }
    left = Math.max(12, Math.min(vw - cw - 12, left)); top = Math.max(12, Math.min(vh - ch - 12, top));
    card.style.left = left + 'px'; card.style.top = top + 'px';
  }

  function show() {
    const st = STEPS[i]; const last = i === STEPS.length - 1;
    if (st.onEnter) st.onEnter();
    const card = root.querySelector('.tr-card');
    card.dir = isEn() ? 'ltr' : 'rtl';
    card.innerHTML = '';
    const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const head = mk('div', 'tr-head');
    head.append(mk('span', 'tr-n', num(i + 1) + ' ' + tx(X.of) + ' ' + num(STEPS.length)), mk('button', 'tr-skip', tx(X.skip)));
    head.lastChild.onclick = () => close(true);
    const bar = mk('div', 'tr-bar'); const fill = mk('i'); fill.style.width = ((i + 1) / STEPS.length * 100) + '%'; bar.append(fill);
    card.append(head, bar, mk('h4', 'tr-t', (st.icon ? st.icon + ' ' : '') + tx(st.t)), mk('p', 'tr-d', tx(st.d)));
    let status = null;
    if (st.tryIt) { status = mk('div', 'tr-try', '👆 ' + tx(X.tryIt)); card.append(status); }
    const foot = mk('div', 'tr-foot');
    if (i > 0) { const b = mk('button', 'tr-b ghost', tx(X.back)); b.onclick = () => { i--; show(); }; foot.append(b); }
    const nb = mk('button', 'tr-b or', last ? tx(X.done) : tx(X.next)); nb.onclick = () => { if (last) close(true); else { i++; show(); } };
    foot.append(nb); card.append(foot);
    clearInterval(timer);
    if (st.check) timer = setInterval(() => { let ok = false; try { ok = st.check(); } catch (e) { /* ignore */ } if (ok) { clearInterval(timer); status.textContent = tx(X.ok); status.classList.add('ok'); nb.classList.add('pulse'); place(); } }, 350);
    const el = find(st.sel); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    root.querySelector('.tr-spot').classList.toggle('click', !!st.tryIt);
    place(); setTimeout(place, 120);
  }

  function start() {
    if (root) close(false);
    try { const m = document.getElementById('modal'); if (m && !m.classList.contains('hidden')) LQ.app.closeModal && LQ.app.closeModal(); } catch (e) { /* ignore */ }
    root = document.createElement('div'); root.id = 'tour';
    root.innerHTML = '<div class="tr-shade"></div><div class="tr-spot"></div><div class="tr-card"></div>';
    document.body.append(root);
    i = 0; window.addEventListener('resize', place); show();
  }

  LQ.tour = { start, close, steps: STEPS };
})();
