const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desk', {
  onCursor: f => ipcRenderer.on('cursor', (_, p) => f(p)),
  onAction: f => ipcRenderer.on('action', (_, a) => ['dropCan', 'showLow', 'remind'].includes(a) && f(a)),
  onSettings: f => ipcRenderer.on('settings', (_, s) => f(s)),
});
