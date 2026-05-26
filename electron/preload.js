const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  expand: () => ipcRenderer.send('window-expand'),
  collapse: () => ipcRenderer.send('window-collapse'),
  move: (dx, dy) => ipcRenderer.send('window-move', dx, dy),
  hide: () => ipcRenderer.send('app-hide'),
  startCapture: () => ipcRenderer.send('start-capture'),
  stopCapture: () => ipcRenderer.send('stop-capture'),
  getClipboard: () => ipcRenderer.invoke('get-clipboard'),
  isExpanded: () => ipcRenderer.invoke('is-expanded'),
  // API proxy — routes HTTP requests through main process to avoid CORS
  apiFetch: (url, options) => ipcRenderer.invoke('api-fetch', url, options),
  onCaptureContent: (cb) => ipcRenderer.on('clipboard-captured', (_, c) => cb(c)),
  removeCaptureListener: () => ipcRenderer.removeAllListeners('clipboard-captured'),
  onExpand: (cb) => ipcRenderer.on('window-expanded', () => cb()),
  onCollapse: (cb) => ipcRenderer.on('window-collapsed', () => cb()),
  removeExpandListener: () => ipcRenderer.removeAllListeners('window-expanded'),
  removeCollapseListener: () => ipcRenderer.removeAllListeners('window-collapsed'),
});
