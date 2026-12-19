/* Lahy Qalam — desktop shell (Electron). (c) Lahy Space */
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let win;
function create() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 360, minHeight: 520,
    backgroundColor: '#0e0e10', title: 'قەڵەمی لاهی · Lahy Qalam',
    icon: path.join(__dirname, 'app', 'img', 'icon-512.png'),
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  if (process.env.LQ_TEST) require('./test.js')(win);
}
ipcMain.handle('lq:save', async (e, name, b64) => {
  const ext = path.extname(name).slice(1).toLowerCase();
  const r = await dialog.showSaveDialog(win, { defaultPath: name, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, Buffer.from(b64, 'base64'));
  return r.filePath;
});
// installed system fonts (read-only): list TTF/OTF in the OS font folders, read only files from that list
function fontDirs() {
  const d = [];
  if (process.platform === 'win32') { d.push(path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts')); if (process.env.LOCALAPPDATA) d.push(path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Windows', 'Fonts')); }
  else if (process.platform === 'darwin') { d.push('/System/Library/Fonts', '/Library/Fonts', path.join(app.getPath('home'), 'Library', 'Fonts')); }
  else { d.push('/usr/share/fonts', '/usr/local/share/fonts', path.join(app.getPath('home'), '.local', 'share', 'fonts'), path.join(app.getPath('home'), '.fonts')); }
  return d;
}
let fontList = null;
function scanFonts() {
  const out = [], seen = new Set();
  const walk = (dir, depth) => {
    let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
    for (const en of ents) {
      const p = path.join(dir, en.name);
      if (en.isDirectory() && depth < 4) walk(p, depth + 1);
      else if (en.isFile() && /\.(ttf|otf)$/i.test(en.name) && !seen.has(p.toLowerCase())) {
        seen.add(p.toLowerCase()); let size = 0; try { size = fs.statSync(p).size; } catch (e) {}
        if (size > 0 && size < 60 * 1024 * 1024) out.push({ path: p, name: en.name.replace(/\.(ttf|otf)$/i, ''), size });
      }
    }
  };
  for (const d of fontDirs()) walk(d, 0);
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}
ipcMain.handle('lq:fonts', () => { fontList = scanFonts(); return fontList; });
ipcMain.handle('lq:readfont', (e, p) => {
  if (!fontList) fontList = scanFonts();
  if (typeof p !== 'string' || !fontList.some(f => f.path === p)) return null;
  try { return fs.readFileSync(p).toString('base64'); } catch (er) { return null; }
});
ipcMain.handle('lq:open', (e, url) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); });
// open a .lahy project given on the command line (double-click in Explorer)
let pending = null, rendererReady = false;
function fileFromArgs(argv) { return (argv || []).slice(1).find(a => /\.lahy$/i.test(a) && fs.existsSync(a)); }
function sendFile(p) {
  if (!p) return;
  let txt; try { txt = fs.readFileSync(p, 'utf8'); } catch (e) { return; }
  if (win && rendererReady) win.webContents.send('lq:file', txt); else pending = txt;
}
ipcMain.on('lq:ready', () => { rendererReady = true; if (pending) { win.webContents.send('lq:file', pending); pending = null; } });
if (!app.requestSingleInstanceLock()) { app.quit(); } else {
  app.on('second-instance', (e, argv) => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } sendFile(fileFromArgs(argv)); });
  app.whenReady().then(() => { create(); sendFile(fileFromArgs(process.argv)); });
}
app.on('window-all-closed', () => app.quit());
