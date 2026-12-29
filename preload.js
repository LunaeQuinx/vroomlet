const { contextBridge, ipcRenderer } = require('electron');
const channels = ['settings', 'world', 'tick', 'action', 'battery'];
contextBridge.exposeInMainWorld('desk', {
  on: (name, f) => { if (channels.includes(name)) ipcRenderer.on(name, (_, v) => f(v)); },
  send: (name, v) => { if (['battery', 'hover', 'grab', 'release'].includes(name)) ipcRenderer.send(name, v); },
});
