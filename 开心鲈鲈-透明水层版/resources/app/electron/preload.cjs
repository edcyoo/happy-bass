'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petAPI', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  patchSettings: (patch) => ipcRenderer.send('settings:patch', patch),
  setIgnoreMouse: (ignore) => ipcRenderer.send('mouse:ignore', ignore),
  replaceDeadFish: species => ipcRenderer.send('fish:replace', species),
  showFishMenu: species => ipcRenderer.send('menu:fish', species),
  selectFish: species => ipcRenderer.send('fish:select', species),
  beginCast: species => ipcRenderer.invoke('fish:cast', species),
  beginSchoolCast: speciesIds => ipcRenderer.invoke('school:cast', speciesIds),
  registerHook: (cast, species) => ipcRenderer.invoke('fish:hook', cast, species),
  sportEvent: (event) => ipcRenderer.send('sport:event', event),
  feedFish: (kind, species) => ipcRenderer.invoke('fish:feed', kind, species),
  saveCatch: (payload) => ipcRenderer.invoke('catch:save', payload),
  captureRegion: (rect) => ipcRenderer.invoke('catch:region', rect),
  quit: () => ipcRenderer.send('app:quit'),
  onCommand: (cb) => {
    const listener = (_e, payload) => cb(payload);
    ipcRenderer.on('pet:command', listener);
    return () => ipcRenderer.removeListener('pet:command', listener);
  },
  onState: (cb) => {
    const listener = (_e, payload) => cb(payload);
    ipcRenderer.on('pet:state', listener);
    return () => ipcRenderer.removeListener('pet:state', listener);
  },
  onBounds: (cb) => {
    const listener = (_e, payload) => cb(payload);
    ipcRenderer.on('window:bounds', listener);
    return () => ipcRenderer.removeListener('window:bounds', listener);
  },
  qa: {
    capture: (file) => ipcRenderer.invoke('qa:capture', file),
    input: (event) => ipcRenderer.invoke('qa:input', event),
    ready: () => ipcRenderer.invoke('qa:ready'),
  },
});
