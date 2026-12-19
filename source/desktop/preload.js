const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('lahyNative', {
  saveFile: (name, b64) => ipcRenderer.invoke('lq:save', name, b64),
  listFonts: () => ipcRenderer.invoke('lq:fonts'),
  readFont: (p) => ipcRenderer.invoke('lq:readfont', p),
  openExternal: (url) => ipcRenderer.invoke('lq:open', url),
  onOpenFile: (cb) => { ipcRenderer.on('lq:file', (e, txt) => cb(txt)); ipcRenderer.send('lq:ready'); },
});
