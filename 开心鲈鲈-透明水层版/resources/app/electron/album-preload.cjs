'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('album', {
  close: () => ipcRenderer.send('album:close'),
  spread: index => ipcRenderer.invoke('album:spread', index),
});
