/* Lahy Qalam - update notifier. Reads version.json from the Lahy Qalam download page (GitHub Pages) and,
   when a newer version exists, shows a banner with what is new and the right download link for this device. */
(function () {
  'use strict';
  const LQ = window.LQ;
  LQ.VERSION = '2.6.0'; LQ.VERSION_CODE = 8;
  const URL_JSON = 'https://ravyarhasan2-maker.github.io/lahy-qalam/version.json';
  const PAGE = 'https://ravyarhasan2-maker.github.io/lahy-qalam/';
  const X = {
    title: { ckb: 'وەشانێکی نوێی قەڵەمی لاهی هەیە', ar: 'يتوفر إصدار جديد من قلم لاهي', fa: 'نسخهٔ تازهٔ قلم لاهی آمده است', en: 'A new version of Lahy Qalam is available' },
    get: { ckb: 'داگرتن', ar: 'تحميل', fa: 'دریافت', en: 'Download' },
    later: { ckb: 'دواتر', ar: 'لاحقًا', fa: 'بعدا', en: 'Later' },
    none: { ckb: 'وەشانەکەت نوێترینە ✓', ar: 'إصدارك هو الأحدث ✓', fa: 'نسخهٔ شما به‌روز است ✓', en: 'You have the latest version ✓' },
    fail: { ckb: 'ئینتەرنێت نییە یان پەیوەندی نەکرا', ar: 'تعذّر الاتصال بالإنترنت', fa: 'اتصال اینترنت برقرار نشد', en: 'Could not reach the internet' }
  };
  const tx = (o) => o[LQ.lang()] || o.ckb;
  const platform = () => (window.lahyNative ? 'windows' : (window.LahyAndroid || /Android/i.test(navigator.userAgent)) ? 'android' : 'web');
  const open = (u) => { if (window.lahyNative && window.lahyNative.openExternal) return window.lahyNative.openExternal(u); if (window.LahyAndroid && window.LahyAndroid.openUrl) return window.LahyAndroid.openUrl(u); window.open(u, '_blank', 'noopener'); };

  function banner(v) {
    const old = document.getElementById('updBanner'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'updBanner'; el.dir = LQ.lang() === 'en' ? 'ltr' : 'rtl';
    const notes = (v.notes && (v.notes[LQ.lang()] || v.notes.ckb)) || '';
    const b = document.createElement('b'); b.textContent = tx(X.title) + ' · ' + v.versionName;
    const p = document.createElement('p'); p.textContent = notes;
    const row = document.createElement('div'); row.className = 'ub-row';
    const g = document.createElement('button'); g.className = 'tr-b or'; g.textContent = tx(X.get);
    g.onclick = () => { open(v[platform()] || v.page || PAGE); el.remove(); };
    const l = document.createElement('button'); l.className = 'tr-b'; l.textContent = tx(X.later);
    l.onclick = () => { try { localStorage.setItem('lq.upd.skip', String(v.versionCode)); } catch (e) { /* ignore */ } el.remove(); };
    row.append(g, l); el.append(b, p, row); document.body.append(el);
  }

  LQ.checkUpdate = async function (manual) {
    window.LQStats && manual && LQStats.feature('check_update');
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 7000);
      const r = await fetch(URL_JSON + '?t=' + Date.now(), { cache: 'no-store', signal: ctl.signal }); clearTimeout(to);
      const v = await r.json();
      if (!v || !(v.versionCode > LQ.VERSION_CODE)) { if (manual && LQ.app) LQ.app.toast(tx(X.none)); return false; }
      let skip = 0; try { skip = +localStorage.getItem('lq.upd.skip') || 0; } catch (e) { /* ignore */ }
      if (!manual && skip >= v.versionCode) return false;
      banner(v); return true;
    } catch (e) { if (manual && LQ.app) LQ.app.toast(tx(X.fail)); return false; }
  };
  setTimeout(() => { if (navigator.onLine !== false && !document.getElementById('tour')) LQ.checkUpdate(false); }, 6000);
})();
