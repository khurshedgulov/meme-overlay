const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bridge', {
  onShow: cb => ipcRenderer.on('show', (_e, d) => cb(d)),
  onHide: cb => ipcRenderer.on('hide', () => cb()),
  onQR: cb => ipcRenderer.on('qr', (_e, d) => cb(d))
});
