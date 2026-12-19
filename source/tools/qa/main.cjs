/* QA driver: loads the real app, drives it with real mouse/touch/keyboard input via CDP, records errors. */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'); const fs = require('fs');
const OUT = process.env.QA_OUT || '/tmp/qa'; fs.mkdirSync(OUT, { recursive: true });
const MODE = process.env.QA_MODE || 'desktop'; // desktop | phone
const SCRIPT = process.env.QA_SCRIPT;
const APPDIR = path.resolve(__dirname, '../../app');
const log = []; const L = (...a) => { const s = a.join(' '); log.push(s); console.log(s); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
app.commandLine.appendSwitch('touch-events', 'enabled');
let saved = [];
ipcMain.handle('lq:save', async (e, name, b64) => { const p = path.join(OUT, 'saved-' + name); fs.writeFileSync(p, Buffer.from(b64, 'base64')); saved.push(p); L('SAVED', name, fs.statSync(p).size); return p; });
ipcMain.handle('lq:open', (e, url) => { L('OPENURL', url); });
ipcMain.on('lq:ready', () => {});
let qaFonts = null;
function qaScan() { const out = []; const walk = (d, k) => { let e; try { e = fs.readdirSync(d, { withFileTypes: true }); } catch (er) { return; } for (const x of e) { const p = path.join(d, x.name); if (x.isDirectory() && k < 4) walk(p, k + 1); else if (/\.(ttf|otf)$/i.test(x.name)) out.push({ path: p, name: x.name.replace(/\.(ttf|otf)$/i, ''), size: fs.statSync(p).size }); } }; walk('/usr/share/fonts', 0); out.sort((a, b) => a.name.localeCompare(b.name)); return out; }
ipcMain.handle('lq:fonts', () => { qaFonts = qaScan(); L('SYSFONTS', qaFonts.length); return qaFonts; });
ipcMain.handle('lq:readfont', (e, p) => { if (!qaFonts || !qaFonts.some(f => f.path === p)) return null; return fs.readFileSync(p).toString('base64'); });
app.whenReady().then(async () => {
  const W = MODE === 'phone' ? [393, 852] : [1366, 800];
  const win = new BrowserWindow({ width: W[0], height: W[1], show: true, useContentSize: true,
    webPreferences: { preload: path.resolve(__dirname, '../../desktop/preload.js'), contextIsolation: true, sandbox: true, partition: 'qa' + Date.now() } });
  const wc = win.webContents; const dbg = wc.debugger; dbg.attach('1.3');
  const cdp = (m, p) => dbg.sendCommand(m, p || {});
  wc.on('console-message', (e, level, msg, line, src) => { if (level >= 2) L('CONSOLE' + level, msg, (src || '').split('/').pop() + ':' + line); });
  wc.on('render-process-gone', (e, d) => L('CRASH', JSON.stringify(d)));
  L('BOOT');
  L('LOAD'); await wc.loadFile(path.join(APPDIR, 'index.html')); L('LOADED');
  if (MODE === 'phone') {
    L('EMU');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 393, height: 852, deviceScaleFactor: 2.75, mobile: true });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36' });
  }
  if (MODE === 'phone') { await wc.reload(); await new Promise(r => wc.once('did-finish-load', r)); L('RELOADED'); }

  const js = (s) => wc.executeJavaScript(s, true);
  await js(`window.__errs=[];addEventListener('error',e=>__errs.push('ERR '+e.message+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));addEventListener('unhandledrejection',e=>__errs.push('REJ '+(e.reason&&(e.reason.stack||e.reason.message)||e.reason)));`);
  for (let i = 0; i < 80; i++) { if (await js('!!(window.LQ&&LQ.app&&LQ.app.S.doc&&!document.getElementById("splash"))')) break; await sleep(250); }
  await sleep(600);
  let shotN = 0;
  const H = {
    L, sleep, js, cdp, OUT, MODE, saved, win,
    async shot(name) { await sleep(350); const img = await wc.capturePage(); fs.writeFileSync(path.join(OUT, String(++shotN).padStart(3, '0') + '-' + name + '.png'), img.toPNG()); },
    async errs(tag) { const e = await js('window.__errs.splice(0)'); for (const x of e) L('!!', tag, x); return e.length; },
    async rect(sel, idx) { return js(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;});const e=els[${idx || 0}];if(!e)return null;e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height];})()`); },
    async rectText(sel, text) { return js(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.textContent.trim().includes(${JSON.stringify(text)})&&e.getBoundingClientRect().width>0);if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];})()`); },
    async mouse(type, x, y, opt) { await cdp('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse' }, opt || {})); },
    async click(x, y, opt) { if (MODE === 'phone') return H.tap(x, y); await H.mouse('mouseMoved', x, y, { buttons: 0 }); await H.mouse('mousePressed', x, y, opt); await H.mouse('mouseReleased', x, y, opt); await sleep(120); },
    async tap(x, y) { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); await sleep(40); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(160); },
    async press(sel, idx) { const r = await H.rect(sel, idx); if (!r) { L('MISSING', sel, idx || 0); return false; } await H.click(r[0], r[1]); return true; },
    async pressText(sel, text) { const r = await H.rectText(sel, text); if (!r) { L('MISSING-TEXT', sel, text); return false; } await H.click(r[0], r[1]); return true; },
    async drag(x0, y0, x1, y1, steps, opt) {
      steps = steps || 12;
      if (MODE === 'phone') { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] }); for (let i = 1; i <= steps; i++) { await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / steps, y: y0 + (y1 - y0) * i / steps, id: 1 }] }); await sleep(16); } await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(150); return; }
      await H.mouse('mouseMoved', x0, y0, { buttons: 0 }); await H.mouse('mousePressed', x0, y0, opt); for (let i = 1; i <= steps; i++) { await H.mouse('mouseMoved', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, opt); await sleep(16); } await H.mouse('mouseReleased', x1, y1, opt); await sleep(150);
    },
    async stroke(pts) {
      const [x0, y0] = pts[0];
      if (MODE === 'phone') { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] }); for (const [x, y] of pts.slice(1)) { await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] }); await sleep(10); } await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(150); return; }
      await H.mouse('mouseMoved', x0, y0, { buttons: 0 }); await H.mouse('mousePressed', x0, y0); for (const [x, y] of pts.slice(1)) { await H.mouse('mouseMoved', x, y); await sleep(8); } const l = pts[pts.length - 1]; await H.mouse('mouseReleased', l[0], l[1]); await sleep(150);
    },
    async pinch(cx, cy, d0, d1) { const pts = (d) => [{ x: cx - d / 2, y: cy, id: 1 }, { x: cx + d / 2, y: cy, id: 2 }]; await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(d0) }); for (let i = 1; i <= 10; i++) { await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(d0 + (d1 - d0) * i / 10) }); await sleep(16); } await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(150); },
    async key(key, mods) { const m = (mods || 0); const code = key.length === 1 ? key.toUpperCase().charCodeAt(0) : ({ Escape: 27, Delete: 46, Backspace: 8, Tab: 9, ArrowLeft: 37, ArrowRight: 39, ArrowUp: 38, ArrowDown: 40, Enter: 13, ' ': 32 })[key]; await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, windowsVirtualKeyCode: code, modifiers: m }); if (key.length === 1 && !(m & 2)) await cdp('Input.dispatchKeyEvent', { type: 'char', text: key, modifiers: m }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode: code, modifiers: m }); await sleep(120); },
    async type(text) { await cdp('Input.insertText', { text }); await sleep(200); },
    async state() { return js(`(()=>{const S=LQ.app.S;return {n:S.doc.objects.length,sel:S.sel.slice(),level:S.level,modal:!document.getElementById('modal').classList.contains('hidden'),panel:document.getElementById('panel').classList.contains('open'),undo:S.undo.length,redo:S.redo.length,z:S.view.z};})()`); },
    async closeModal() { if (await js("!document.getElementById('modal').classList.contains('hidden')")) { const ok = await H.press('#modalCard .x, #modalCard [data-close], #modalCard .modal-x'); if (!ok) await js('LQ.onBack()'); await sleep(200); } },
  };
  try { await require(path.resolve(SCRIPT))(H); } catch (e) { L('SCRIPTERR', e.stack || e); }
  await H.errs('end');
  fs.writeFileSync(path.join(OUT, 'qa.log'), log.join('\n'));
  setTimeout(() => app.exit(0), 300);
});
