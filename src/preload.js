'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('banan', {
  connect: cfg => ipcRenderer.send('bot:connect', cfg),
  disconnect: () => ipcRenderer.send('bot:disconnect'),
  command: cmd => ipcRenderer.send('bot:command', cmd),
  onLog: fn => ipcRenderer.on('bot:log', (_e, text) => fn(text)),
  onGameChat: fn => ipcRenderer.on('bot:gamechat', (_e, text) => fn(text)),
  onStatus: fn => ipcRenderer.on('bot:status', (_e, status) => fn(status))
});
