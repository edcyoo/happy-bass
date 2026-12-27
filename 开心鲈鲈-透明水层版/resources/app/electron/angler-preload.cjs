'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('angler', {
  read: () => ipcRenderer.invoke('angler:read'),
  send: (cmd) => ipcRenderer.invoke('angler:cmd', cmd),
  onChange: (cb) => {
    const listener = (_e, snapshot) => cb(snapshot);
    ipcRenderer.on('angler:state', listener);
    return () => ipcRenderer.removeListener('angler:state', listener);
  },
  close: () => ipcRenderer.send('angler:close'),
});
