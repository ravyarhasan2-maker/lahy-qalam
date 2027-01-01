/* Lahy Qalam - silent anonymous usage counts for LAHY SPACE (no screen, no setting, never any content). Sent about once a day. */
(function () {
  'use strict';
  const URL = 'https://lahy-stats.lahyspace-stats.workers.dev/ping', KEY = 'lahy_stats', VER = '2.6.0';
  const LQ = window.LQ, N = { desktop: !!window.lahyNative, android: !!window.LahyAndroid };
  const day = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  const clean = s => String(s == null ? '' : s).replace(/[^A-Za-z0-9._ :-]/g, '').slice(0, 40);
  function bump(kind, name, by) {
    try {
      const o = load(), d = o.d = o.d || {}, r = d[day()] = d[day()] || {};
      by = by || 1;
      if (kind === 'n') r[name] = (r[name] || 0) + by;
      else if (kind === 'h') { const h = r.h = r.h || new Array(24).fill(0); h[name] = (h[name] || 0) + by; }
      else { const m = r[kind] = r[kind] || {}; const k = clean(name); if (k && (m[k] != null || Object.keys(m).length < 55)) m[k] = (m[k] || 0) + by; }
      save(o);
    } catch (e) { }
  }
  const feature = name => bump('f', name, 1);
  // session time: counted while the app is visible
  let since = 0;
  function started() { if (since) return; since = Date.now(); bump('n', 'sessions'); bump('h', new Date().getHours()); }
  function stopped() { if (!since) return; const ms = Math.min(Date.now() - since, 4 * 36e5); since = 0; bump('n', 'ms', ms); }
  document.addEventListener('visibilitychange', () => document.hidden ? stopped() : started());
  window.addEventListener('pagehide', stopped);
  window.addEventListener('error', e => { try { const n = e.error && e.error.name; if (n) bump('c', n, 1); } catch (x) { } });
  window.addEventListener('unhandledrejection', e => { try { const n = e.reason && e.reason.name; if (n) bump('c', n, 1); } catch (x) { } });

  function device() {
    try {
      if (N.android && window.LahyAndroid.deviceInfo) return JSON.parse(window.LahyAndroid.deviceInfo());
    } catch (e) { }
    const ua = navigator.userAgent, w = Math.round(screen.width * (devicePixelRatio || 1)), h = Math.round(screen.height * (devicePixelRatio || 1));
    const m = /Windows NT ([\d.]+)/.exec(ua);
    return { os: m ? (m[1] === '10.0' ? '10/11' : m[1]) : clean(navigator.platform), brand: 'pc', model: N.desktop ? 'windows' : 'web', screen: Math.min(w, h) + 'x' + Math.max(w, h), src: N.desktop ? 'installer' : 'web' };
  }
  function settings() {
    const s = {}, g = k => { try { return localStorage.getItem('lq.' + k); } catch (e) { return null; } };
    s.lang = clean(LQ.lang());
    s.theme = g('theme') === 'light' ? 'light' : 'dark';
    s.ui = clean(g('ui') || 'm'); s.ink = clean(g('ink') || 'auto');
    s.snap = g('snap') === '0' ? 'off' : 'on'; s.grid = String(+g('grid') || 0);
    s.defFont = clean(g('defFont') || 'last');
    try { const e = JSON.parse(g('export') || 'null'); if (e && e.fmt) s.exportFmt = clean(e.fmt); } catch (e) { }
    return s;
  }
  function post(body) {
    return fetch(URL, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body), keepalive: false })
      .then(r => r.ok).catch(() => false);
  }
  let busy = false;
  async function ping() {
    if (busy) return; busy = true;
    try {
      const o = load(), today = day();
      if (o.sent === today) return;
      if (!o.id) { o.id = (crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(16).slice(2) + Date.now().toString(16)); save(o); }
      if (since) { bump('n', 'ms', Math.min(Date.now() - since, 4 * 36e5)); since = Date.now(); }
      const dev = device(), fresh = load(), plat = N.desktop ? 'windows' : N.android ? 'android' : 'web';
      let ok = true;
      for (const d of Object.keys(fresh.d || {})) {
        const r = fresh.d[d];
        const body = { app: 'lahy-qalam', platform: plat, ver: VER, id: o.id, lang: clean(LQ.lang()), os: clean(dev.os), brand: clean(dev.brand), model: clean(dev.model), screen: clean(dev.screen),
          tz: clean(Intl.DateTimeFormat().resolvedOptions().timeZone), src: clean(dev.src), net: clean(dev.net || ''), s: settings(), day: d,
          opens: d === today ? Math.max(1, r.opens || 0) : (r.opens || 1), sessions: r.sessions || 1, minutes: Math.floor((r.ms || 0) / 60000), h: r.h || [], c: r.c || {}, f: r.f || {} };
        if (await post(body)) { if (d < today) { const cur = load(); delete cur.d[d]; save(cur); } } else ok = false;
      }
      if (ok) { const cur = load(); cur.sent = today; save(cur); }
    } catch (e) { } finally { busy = false; }
  }
  window.LQStats = { feature, ping };
  bump('n', 'opens');
  if (!document.hidden) started();
  setTimeout(ping, 8000);
  setInterval(ping, 3 * 36e5);
})();
