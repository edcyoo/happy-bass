'use strict';

// Run with node --test. All file operations use disposable fixtures. No GUI or Electron is started.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const { EventEmitter } = require('node:events');
const { runInNewContext } = require('node:vm');
const base = path.resolve(__dirname, '..', '开心鲈鲈-透明水层版', 'resources', 'app');
const { newFish, DAY, MINUTE, lifeStatus, appearance, feedFish, beginCast, registerHook } = require(path.join(base, 'shared', 'life.cjs'));
const { SPECIES, loadSchool, selectFish, replaceFish, recordDeaths, updateSettings, setVisibleSpecies } = require(path.join(base, 'shared', 'school.cjs'));
const species = ['bass', 'smallmouth', 'salmon', 'culter', 'snakehead', 'mandarin'];

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(__dirname, 'main-isolated-'));
  t.after(() => {
    const real = fs.realpathSync(dir);
    assert.equal(path.dirname(real), fs.realpathSync(__dirname));
    assert.match(path.basename(real), /^main-isolated-[a-zA-Z0-9]+$/);
    fs.rmSync(real, { recursive: true });
  });
  return dir;
}

test('legacy fish, stats and photo are copied once and never written back', t => {
  const root = fixture(t);
  const original = path.join(root, '鲈鲈');
  const dir = path.join(root, '新版');
  fs.mkdirSync(path.join(original, 'catches'), { recursive: true });
  const name = '2026-12-19T13-43-12-917Z.png';
  const originalImage = path.join(original, 'catches', name);
  const source = path.join(original, 'state.json');
  const fish = newFish(Date.now() - DAY);
  const save = JSON.stringify({
    hidden: true, mode: 'feed', fish, deathCount: 3, muted: true,
    catches: [{ file: originalImage, info: { weight: 306 } }],
  });
  fs.writeFileSync(source, save);
  fs.writeFileSync(originalImage, 'photo-data');
  const state = loadSchool(dir, [original]);
  assert.deepEqual(Object.keys(state.school), species);
  assert.deepEqual(state.visibleSpecies, ['bass']);
  assert.equal(state.needsPicker, true);
  assert.equal(new Set(Object.values(state.school).map(f => f.id)).size, 6);
  assert.equal(state.school.bass.id, fish.id);
  assert.equal(state.school.bass.bornAt, fish.bornAt);
  assert.equal(state.fish, state.school.bass);
  assert.equal(state.hidden, false);
  assert.equal(state.mode, 'tease');
  assert.equal(state.muted, true);
  assert.equal(state.deathCounts.bass, 3);
  assert.equal(state.catches[0].info.speciesName, '大口黑鲈');
  assert.equal(state.catches[0].info.legacy, true);
  assert.equal(state.catches[0].file, path.join(dir, 'catches', name));
  assert.equal(fs.readFileSync(state.catches[0].file, 'utf8'), 'photo-data');
  assert.equal(setVisibleSpecies(state, species), true);
  selectFish(state, 'smallmouth');
  state.school.bass.meals = 1;
  const serialized = JSON.stringify(state);
  assert.equal(Object.hasOwn(JSON.parse(serialized), 'needsPicker'), false);
  fs.writeFileSync(path.join(dir, 'state.json'), serialized);
  const resumed = loadSchool(dir, [original]);
  assert.equal(resumed.needsPicker, false);
  assert.deepEqual(resumed.visibleSpecies, species);
  assert.equal(resumed.school.bass.meals, 1);
  assert.equal(resumed.fish, resumed.school.smallmouth);
  assert.equal(resumed.catches.length, 1);
  assert.equal(resumed.catches[0].info.legacy, true);
  assert.equal(fs.readFileSync(source, 'utf8'), save);
  assert.equal(fs.readFileSync(originalImage, 'utf8'), 'photo-data');
});

test('death counts are idempotent, restocking preserves other fish and the current mode', t => {
  const now = Date.now();
  const state = loadSchool(fixture(t), [], now);
  updateSettings(state, { visibleSpecies: species, mode: 'lure', activeSpecies: 'snakehead', showNames: true }, now);
  assert.equal(state.fish, state.school.snakehead);
  assert.equal(state.showNames, true);
  state.school.snakehead.fedAt = now - DAY * 14;
  state.school.salmon.fedAt = now - DAY * 16;
  assert.equal(recordDeaths(state, now), true);
  assert.equal(recordDeaths(state, now), false);
  assert.equal(state.deathCount, 2);
  assert.equal(state.deathCounts.snakehead, 1);
  assert.equal(state.deathCounts.salmon, 1);
  assert.equal(state.mode, 'lure');
  const initial = structuredClone(state.school);
  assert.equal(replaceFish(state, 'snakehead', now), true);
  assert.notEqual(state.school.snakehead.id, initial.snakehead.id);
  for (const id of species.slice(0, 4)) assert.deepEqual(state.school[id], initial[id]);
  assert.equal(state.fish, state.school.snakehead);
  assert.equal(state.mode, 'lure');
  assert.equal(recordDeaths(state, now + 15 * DAY), true);
  assert.equal(state.deathCount, species.length + 1);
  assert.equal(state.mode, 'tease');
});

test('paused fish keep pause time across restarts, resume shifted, reject invalid lists, and never revive dead legacy fish', t => {
  const root = fixture(t);
  const t0 = Date.UTC(2026, 11, 1, 12, 0, 0);
  // Old 5-fish save without visibleSpecies: activeSpecies is salmon, bass already starved.
  const oldSave = {
    activeSpecies: 'salmon',
    mode: 'lure',
    catches: [{ file: '2026-12-01T10-00-00-000Z.png', info: { species: 'salmon', length: 48, weight: 880 } }],
    school: Object.fromEntries(species.map(id => [id, { ...newFish(t0 - 3 * DAY), species: id }])),
  };
  oldSave.school.bass.fedAt = t0 - 15 * DAY;
  fs.writeFileSync(path.join(root, 'state.json'), JSON.stringify(oldSave));

  let state = loadSchool(root, [], t0);
  assert.equal(state.needsPicker, true);
  assert.deepEqual(state.visibleSpecies, ['salmon']);
  assert.equal(state.activeSpecies, 'salmon');
  assert.equal(state.school.bass.pausedAt, undefined);
  assert.equal(state.school.smallmouth.pausedAt, t0);
  assert.equal(state.deathCount, 0);
  // Hidden fish cannot be selected or replaced.
  assert.equal(selectFish(state, 'smallmouth'), false);
  assert.equal(replaceFish(state, 'smallmouth', t0), false);
  assert.equal(replaceFish(state, 'bass', t0), false);

  // Give salmon meals, recent hook, lure memory, and injury before pausing.
  const t1 = t0 + 2 * DAY;
  assert.equal(feedFish(state.school.salmon, t1 - 2 * MINUTE, 'large'), true);
  const cast = beginCast(state.school.salmon, t1 - MINUTE, 'minnow');
  assert.equal(registerHook(state.school.salmon, cast, 'minnow', t1 - MINUTE), true);
  state.school.salmon.injuredAt = t1 - 10 * MINUTE;
  const salmonId = state.school.salmon.id;
  const preStatus = lifeStatus(state.school.salmon, t1);
  const preAppearance = appearance(state.school.salmon, t1);

  // Switch to smallmouth so salmon pauses at t1; activeSpecies must become visible.
  assert.equal(setVisibleSpecies(state, ['smallmouth'], t1), true);
  assert.deepEqual(state.visibleSpecies, ['smallmouth']);
  assert.equal(state.activeSpecies, 'smallmouth');
  assert.equal(state.fish, state.school.smallmouth);
  assert.equal(state.school.salmon.pausedAt, t1);
  assert.equal(state.school.smallmouth.pausedAt, undefined);

  // Invalid combinations are rejected without disturbing visibleSpecies or pausedAt.
  for (const bad of [[], Array(1), ['unknown'], ['smallmouth', 'unknown'], null, 'smallmouth']) {
    assert.equal(setVisibleSpecies(state, bad, t1 + DAY), false);
    updateSettings(state, { visibleSpecies: bad }, t1 + DAY);
  }
  assert.deepEqual(state.visibleSpecies, ['smallmouth']);
  assert.equal(state.school.salmon.pausedAt, t1);

  // Global hide and repeated settings updates / restarts never reset pausedAt or alter visibleSpecies.
  updateSettings(state, { hidden: true, muted: true, visibleSpecies: ['smallmouth'] }, t1 + 5 * DAY);
  assert.equal(state.hidden, true);
  assert.deepEqual(state.visibleSpecies, ['smallmouth']);
  assert.equal(state.school.salmon.pausedAt, t1);
  fs.writeFileSync(path.join(root, 'state.json'), JSON.stringify(state));

  const t2 = t1 + 20 * DAY;
  state = loadSchool(root, [], t2);
  assert.equal(state.needsPicker, false);
  assert.equal(state.hidden, true);
  assert.deepEqual(state.visibleSpecies, ['smallmouth']);
  assert.equal(state.school.salmon.pausedAt, t1);
  // Visible smallmouth dies after 20 days and returns mode to tease; paused salmon does not die.
  assert.equal(state.mode, 'tease');
  assert.equal(state.deathCounts.smallmouth, 1);
  assert.equal(state.deathCounts.salmon, 0);
  assert.equal(state.deathCount, 1);
  assert.equal(recordDeaths(state, t2), false);

  // Resume salmon and dead legacy bass at t2 (canonical order enforced).
  assert.equal(setVisibleSpecies(state, ['salmon', 'bass', 'salmon'], t2), true);
  assert.deepEqual(state.visibleSpecies, ['bass', 'salmon']);
  assert.equal(state.activeSpecies, 'bass');
  assert.equal(state.school.salmon.pausedAt, undefined);
  assert.equal(state.school.salmon.id, salmonId);
  assert.equal(state.school.salmon.meals, 1);
  assert.equal(state.catches.length, 1);
  assert.deepEqual(lifeStatus(state.school.salmon, t2), preStatus);
  assert.deepEqual(appearance(state.school.salmon, t2), preAppearance);
  assert.equal(state.school.salmon.hooks[0].at, t2 - MINUTE);
  assert.equal(state.school.salmon.lureSeen.minnow.at, t2 - MINUTE);
  // Old starved bass was never revived and its death is recorded once.
  assert.equal(lifeStatus(state.school.bass, t2).kind, 'dead');
  assert.equal(state.school.bass.deathRecorded, true);
  assert.equal(state.deathCounts.bass, 1);
  assert.equal(recordDeaths(state, t2), false);
});

function mockApp(dir, { env, workArea } = {}) {
  const ipcMain = new EventEmitter();
  const app = new EventEmitter();
  const windows = [];
  const handlers = new Map();
  const menus = [];
  const popupMenus = [];
  const messages = [];
  const bounds = workArea || { x: 0, y: 0, width: 1920, height: 1020 };
  const paths = { appData: path.join(dir, 'mock-appdata') };
  const fake = {
    app: Object.assign(app, {
      getPath: key => paths[key],
      setPath: (key, value) => { paths[key] = value; },
      requestSingleInstanceLock: () => true,
      whenReady: () => ({ then: cb => cb() }),
    }),
    ipcMain: Object.assign(ipcMain, { handle: (name, fn) => handlers.set(name, fn) }),
    protocol: { registerSchemesAsPrivileged() {}, handle() {} },
    nativeImage: { createFromPath: () => ({ setTemplateImage() {} }) },
    Tray: class { setToolTip() {} setContextMenu(menu) { menus.push(menu); } },
    Menu: {
      buildFromTemplate: rows => ({
        rows,
        popup() { popupMenus.push(rows); },
      }),
    },
    BrowserWindow: class extends EventEmitter {
      constructor(options) {
        super();
        this.options = options;
        this.visible = false;
        this.destroyed = false;
        this.focused = 0;
        this.loadedUrl = '';
        this.alwaysOnTopArgs = null;
        this.webContents = Object.assign(new EventEmitter(), {
          send: (name, data) => messages.push({ name, data: structuredClone(data) }),
        });
        windows.push(this);
      }
      getBounds() { return bounds; }
      isDestroyed() { return this.destroyed; }
      setAlwaysOnTop(...args) { this.alwaysOnTopArgs = args; }
      setIgnoreMouseEvents() {}
      loadURL(url) { this.loadedUrl = url; }
      show() { this.visible = true; }
      showInactive() { this.visible = true; }
      hide() { this.visible = false; }
      focus() { this.focused++; }
      close() {
        if (this.destroyed) return;
        this.destroyed = true;
        this.visible = false;
        this.emit('closed');
      }
      isVisible() { return this.visible; }
    },
    screen: Object.assign(new EventEmitter(), {getPrimaryDisplay: () => ({ workArea: bounds, bounds, scaleFactor: 1 })}),
  };
  let api;
  const event = () => ({ sender: windows[0].webContents });
  fake.contextBridge = { exposeInMainWorld: (_name, value) => { api = value; } };
  fake.ipcRenderer = {
    invoke: async (channel, ...args) => structuredClone(await handlers.get(channel)(event(), ...args)),
    send: (channel, ...args) => ipcMain.emit(channel, event(), ...args),
  };
  const testDir = path.join(dir, 'test-only');
  const runtimeEnv = env ?? { PET_SCHOOL_TEST_DIR: testDir, PET_CAPTURE: 'mock.png' };
  for (const file of ['main.cjs', 'preload.cjs']) {
    const filename = path.join(base, 'electron', file);
    const load = createRequire(filename);
    runInNewContext(fs.readFileSync(filename, 'utf8'), {
      __dirname: path.dirname(filename),
      require: name => name === 'electron' ? fake : load(name),
      process: { platform: 'win32', env: runtimeEnv },
      setInterval: () => ({ unref() {} }),
      console, Buffer,
    }, { filename });
  }
  windows[0].emit('ready-to-show');
  return { api, paths, testDir, messages, menus, popupMenus, windows, handlers, ipcMain };
}

test('real IPC handlers and preload route a meal and only one successful hook to the winners', async t => {
  const root = fixture(t);
  const { api, windows, messages, menus, handlers, paths, testDir } = mockApp(root);
  assert.equal(paths.userData, testDir);
  assert.equal(paths.sessionData, testDir);
  assert.equal(fs.existsSync(paths.appData), false);
  assert.equal(windows.length, 1);
  assert.equal(windows[0].isVisible(), false);
  assert.equal(windows[0].options.width, 1920);
  api.patchSettings({ visibleSpecies: species });
  assert.equal(menus.at(-1).rows.filter(r => r.type === 'radio').length, 6);
  assert.equal((await api.getSettings()).showNames, false);
  menus.at(-1).rows.find(r => r.label === '常显鱼名').click();
  api.showFishMenu('salmon');
  api.patchSettings({ mode: 'feed', school: {}, fish: null });
  assert.equal(await api.feedFish('small', 'nonsense'), false);
  assert.equal(await api.feedFish('large', 'culter'), true);
  let state = await api.getSettings();
  assert.equal(state.showNames, true);
  assert.equal(state.activeSpecies, 'salmon');
  assert.equal(state.fish.id, state.school.salmon.id);
  assert.equal(state.school.culter.meals, 1);
  // Fractions of a second elapse between birth and the first meal.
  assert.equal(Math.ceil(state.school.culter.fullness), 40);
  assert.equal(state.school.salmon.meals, 0);
  api.patchSettings({ mode: 'lure', lure: 'minnow' });
  const before = messages.length;
  const cast = await api.beginSchoolCast([...species, 'culter', 'invalid']);
  assert.deepEqual(Object.keys(cast), species);
  assert.equal(messages.length, before + 1);
  assert.equal(messages.at(-1).name, 'pet:state');
  assert.equal(await api.registerHook(cast.bass, 'salmon'), false);
  assert.equal(await api.registerHook(cast.smallmouth, 'smallmouth'), true);
  assert.equal(await api.registerHook(cast.salmon, 'salmon'), false);
  assert.equal(await api.registerHook(cast.smallmouth, 'smallmouth'), false);
  assert.equal(await api.feedFish('small', 'salmon'), false);
  const next = await api.beginCast('salmon');
  assert.equal(await api.registerHook(next, 'salmon'), true);
  state = await api.getSettings();
  assert.equal(state.school.smallmouth.hooks.length, 1);
  assert.equal(state.school.salmon.hooks[0].lure, 'minnow');
  assert.equal(state.school.culter.casts, 1);
  assert.equal(state.school.snakehead.hooks.length, 0);
  const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';
  const saved = await api.saveCatch({ png: tinyPng, info:{ species:'salmon', length:53, weight:1000 } });
  assert.equal(saved.ok, true);
  menus.at(-1).rows.find(r => r.label?.includes('鱼获册')).click();
  const spread = await handlers.get('album:spread')({ sender: windows[1].webContents }, null);
  assert.equal(spread.cards[0].speciesName, '鲑鱼');
  assert.equal(spread.cards[0].length, 53);
  assert.equal(spread.cards[0].weight, 1000);
  assert.equal(spread.cards[0].legacy, false);
  const resumed = await mockApp(root).api.getSettings();
  assert.equal(resumed.activeSpecies, 'salmon');
  assert.equal(resumed.showNames, true);
  assert.equal(resumed.catches.length, 1);
  assert.deepEqual(resumed.school, state.school);
  assert.equal(fs.existsSync(paths.appData), false);
});

test('picker opens once on first normal launch, validates sender and payload, rejects hidden fish IPC, and invalidates stale casts', async t => {
  // 1. First normal launch auto-opens picker once; second launch remembers selection and does not reopen.
  const normalRoot = fixture(t);
  const first = mockApp(normalRoot, { env: {} });
  assert.equal(first.windows.length, 2);
  const autoPicker = first.windows[1];
  assert.equal(autoPicker.loadedUrl, 'app://local/picker.html');
  assert.equal(autoPicker.options.width, 420);
  assert.equal(autoPicker.options.height, 610);
  assert.equal(autoPicker.options.frame, false);
  assert.equal(autoPicker.options.alwaysOnTop, true);
  assert.equal(autoPicker.options.webPreferences.nodeIntegration, false);
  assert.equal(autoPicker.options.webPreferences.contextIsolation, true);
  assert.equal(autoPicker.options.webPreferences.sandbox, true);
  assert.equal(path.basename(autoPicker.options.webPreferences.preload), 'picker-preload.cjs');
  autoPicker.emit('ready-to-show');
  assert.equal(autoPicker.isVisible(), true);
  first.ipcMain.emit('picker:close', { sender: autoPicker.webContents });
  assert.equal(autoPicker.isDestroyed(), true);

  const second = mockApp(normalRoot, { env: {} });
  assert.equal(second.windows.length, 1);

  // Small screen clamps picker dimensions to workArea.
  const smallRoot = fixture(t);
  const small = mockApp(smallRoot, { env: {}, workArea: { x: 0, y: 0, width: 360, height: 480 } });
  assert.equal(small.windows[1].options.width, 360);
  assert.equal(small.windows[1].options.height, 480);

  // 2. Test mode does not auto-open picker, still allows opening from tray and fish menus; hiddenTest keeps window hidden.
  const testRoot = fixture(t);
  const app = mockApp(testRoot);
  assert.equal(app.windows.length, 1);
  const trayMenu = app.menus.at(-1).rows;
  assert.match(trayMenu[0].label, /^选择桌面鱼….*1\/6/);
  assert.equal(trayMenu.filter(r => r.type === 'radio').length, 1);

  app.api.showFishMenu('bass');
  const fishMenu = app.popupMenus.at(-1);
  assert.equal(fishMenu[0].label, trayMenu[0].label);
  fishMenu[0].click();
  assert.equal(app.windows.length, 2);
  const picker = app.windows[1];
  picker.emit('ready-to-show');
  assert.equal(picker.isVisible(), false);
  // Singleton: clicking tray entry focuses existing window instead of creating another.
  trayMenu[0].click();
  assert.equal(app.windows.length, 2);
  assert.equal(picker.focused, 1);

  // Sender and payload validation on picker IPCs.
  const petSender = { sender: app.windows[0].webContents };
  const pickerSender = { sender: picker.webContents };
  assert.equal(await app.handlers.get('picker:get')(petSender), null);
  assert.deepEqual(structuredClone(await app.handlers.get('picker:get')(pickerSender)), {
    species: SPECIES,
    visibleSpecies: ['bass'],
    activeSpecies: 'bass',
  });
  assert.equal(await app.handlers.get('picker:apply')(petSender, ['bass', 'salmon']), false);
  assert.equal(await app.handlers.get('picker:apply')(pickerSender, []), false);
  assert.equal(await app.handlers.get('picker:apply')(pickerSender, ['bass', 'nope']), false);
  assert.equal(picker.isDestroyed(), false);
  app.ipcMain.emit('picker:close', petSender);
  assert.equal(picker.isDestroyed(), false);

  // Applying valid selection normalizes order, unhides desktop, updates menu, and closes picker.
  app.api.patchSettings({ hidden: true });
  assert.equal((await app.api.getSettings()).hidden, true);
  assert.equal(await app.handlers.get('picker:apply')(pickerSender, ['snakehead', 'bass']), true);
  assert.equal(picker.isDestroyed(), true);
  let state = await app.api.getSettings();
  assert.deepEqual(state.visibleSpecies, ['bass', 'snakehead']);
  assert.equal(state.hidden, false);
  assert.match(app.menus.at(-1).rows[0].label, /^选择桌面鱼….*2\/6/);
  assert.equal(app.menus.at(-1).rows.filter(r => r.type === 'radio').length, 2);

  // Non-hiddenTest mode shows desktop window after picker:apply unhides it.
  const visibleRoot = fixture(t);
  const visibleApp = mockApp(visibleRoot, { env: { PET_SCHOOL_TEST_DIR: path.join(visibleRoot, 'test-only') } });
  assert.equal(visibleApp.windows.length, 1);
  visibleApp.api.patchSettings({ hidden: true });
  assert.equal(visibleApp.windows[0].isVisible(), false);
  visibleApp.menus.at(-1).rows[0].click();
  visibleApp.windows[1].emit('ready-to-show');
  assert.equal(visibleApp.windows[1].isVisible(), true);
  assert.equal(await visibleApp.handlers.get('picker:apply')({ sender: visibleApp.windows[1].webContents }, ['bass', 'culter']), true);
  assert.equal(visibleApp.windows[0].isVisible(), true);

  // 3. Pet IPC rejects hidden fish (salmon is hidden while bass & snakehead are visible).
  app.api.selectFish('salmon');
  app.api.showFishMenu('salmon');
  assert.equal((await app.api.getSettings()).activeSpecies, 'bass');
  app.api.patchSettings({ mode: 'feed' });
  assert.equal(await app.api.feedFish('large', 'salmon'), false);
  assert.equal((await app.api.getSettings()).school.salmon.meals, 0);
  app.api.patchSettings({ mode: 'lure', lure: 'minnow' });
  assert.equal(await app.api.beginCast('salmon'), null);
  assert.equal((await app.api.getSettings()).school.salmon.casts, 0);
  const casts = await app.api.beginSchoolCast(species);
  assert.deepEqual(Object.keys(casts), ['bass', 'snakehead']);
  assert.equal((await app.api.getSettings()).school.salmon.casts, 0);
  // Dead hidden fish cannot be replaced via IPC either.
  const salmonIdBefore = (await app.api.getSettings()).school.salmon.id;
  app.api.replaceDeadFish('salmon');
  assert.equal((await app.api.getSettings()).school.salmon.id, salmonIdBefore);
  // Changing visibleSpecies invalidates in-flight pendingCast even for fish that stay visible.
  app.api.patchSettings({ visibleSpecies: ['bass', 'culter'] });
  assert.equal(await app.api.registerHook(casts.bass, 'bass'), false);
  assert.equal(await app.api.registerHook(casts.snakehead, 'snakehead'), false);
  // Changing visibleSpecies via picker:apply also invalidates in-flight pendingCast.
  const casts2 = await app.api.beginSchoolCast(['bass', 'culter']);
  assert.deepEqual(Object.keys(casts2), ['bass', 'culter']);
  app.menus.at(-1).rows[0].click();
  const picker2 = app.windows[2];
  assert.equal(await app.handlers.get('picker:apply')({ sender: picker2.webContents }, ['bass']), true);
  assert.equal(await app.api.registerHook(casts2.bass, 'bass'), false);
  assert.equal((await app.api.getSettings()).school.bass.hooks.length, 0);
});

test('import from the lure edition preserves the fish, gear and stats and keeps saves independent', t=>{
  const root=fixture(t);
  const prior=path.join(root,'开心鲈鲈-路亚增强版'), next=path.join(root,'开心鲈鲈-透明水层版');
  fs.mkdirSync(prior);fs.mkdirSync(next);
  const before=loadSchool(prior,[]);
  updateSettings(before,{visibleSpecies:['bass','snakehead'],lure:'frog',mode:'lure'});
  before.sport.gear.drag=62;
  before.sport.stats.casts=15;
  const source=JSON.stringify(before),save=path.join(prior,'state.json');
  fs.writeFileSync(save,source);
  const loaded=loadSchool(next,[prior]);
  assert.deepEqual(loaded.visibleSpecies,['bass','snakehead']);
  assert.equal(loaded.school.snakehead.id,before.school.snakehead.id);
  assert.equal(loaded.sport.gear.drag,62);
  assert.equal(loaded.sport.stats.casts,15);
  loaded.sport.gear.drag=41;
  fs.writeFileSync(path.join(next,'state.json'),JSON.stringify(loaded));
  assert.equal(loadSchool(next,[prior]).sport.gear.drag,41);
  assert.equal(fs.readFileSync(save,'utf8'),source);
});

test('v1.1 five-fish save adds a paused mandarin without changing visibility, other IDs or achievements', t=>{
  const dir=fixture(t),file=path.join(dir,'state.json'),t0=Date.UTC(2026,11,24);
  const old=loadSchool(dir,[],t0);
  updateSettings(old,{visibleSpecies:['salmon','snakehead'],activeSpecies:'snakehead'},t0);
  delete old.school.mandarin;delete old.deathCounts.mandarin;
  old.sport.achievements=old.sport.achievements.filter(a=>a.id!=='six-slam');
  old.sport.achievements.find(a=>a.id==='five-slam').unlockedAt=t0-60000;
  fs.writeFileSync(file,JSON.stringify(old));
  const game=loadSchool(dir,[],t0+DAY);
  assert.deepEqual(game.visibleSpecies,old.visibleSpecies);
  assert.equal(game.activeSpecies,'snakehead');
  assert.equal(game.needsPicker,false);
  for(const id of Object.keys(old.school))assert.equal(game.school[id].id,old.school[id].id);
  assert.equal(game.sport.achievements.find(a=>a.id==='five-slam').unlockedAt,t0-60000);
  assert.equal(game.school.mandarin.pausedAt,t0+DAY);
  assert.ok(setVisibleSpecies(game,['mandarin'],t0+2*DAY));
  assert.ok(feedFish(game.school.mandarin,t0+2*DAY+MINUTE,'large'));
  const t1=t0+3*DAY;
  const before=lifeStatus(game.school.mandarin,t1);
  const size=appearance(game.school.mandarin,t1);
  setVisibleSpecies(game,['bass'],t1);
  fs.writeFileSync(file,JSON.stringify(game));
  const later=t1+25*DAY;
  const reloaded=loadSchool(dir,[],later);
  setVisibleSpecies(reloaded,['mandarin'],later);
  assert.deepEqual(lifeStatus(reloaded.fish,later),before);
  assert.deepEqual(appearance(reloaded.fish,later),size);
  assert.equal(reloaded.fish.meals,1);
  assert.equal(reloaded.fish.id,game.school.mandarin.id);
});
