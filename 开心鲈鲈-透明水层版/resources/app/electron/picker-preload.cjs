'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fishPicker', {
  read: () => ipcRenderer.invoke('picker:get'),
  apply: (ids) => ipcRenderer.invoke('picker:apply', ids),
  close: () => ipcRenderer.send('picker:close'),
});
