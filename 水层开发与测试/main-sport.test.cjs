'use strict';

// Focused main-process unit tests for Angler Center, sport contract wiring, menus, and IPC guards.
// Run with: node --test main-sport.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const { EventEmitter } = require('node:events');
const { runInNewContext } = require('node:vm');

const base = path.resolve(__dirname, '..', '开心鲈鲈-透明水层版', 'resources', 'app');
const sportFile = path.join(base, 'shared', 'sport.cjs');
const hasRealSport = fs.existsSync(sportFile);
const species = ['bass', 'smallmouth', 'salmon', 'culter', 'snakehead', 'mandarin'];
const TINY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';

const FULL_LURES = Object.freeze({
  'jig-paddle-tail': '铅头钩+T尾',
  'jig-curly-tail': '铅头钩+卷尾',
  minnow: '米诺',
  wacky: '面条虫',
  vib: 'VIB',
  frog: '雷蛙',
  popper: '波爬',
  pencil: '铅笔',
  spoon: '亮片',
  spinner: '旋转亮片',
  chatter: '胡须佬',
  texas: '德州钓组',
  swimbait: '大型泳饵',
});

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(__dirname, 'sport-isolated-'));
  t.after(() => {
    const real = fs.realpathSync(dir);
    assert.equal(path.dirname(real), fs.realpathSync(__dirname));
    assert.match(path.basename(real), /^sport-isolated-[a-zA-Z0-9]+$/);
    fs.rmSync(real, { recursive: true });
  });
  return dir;
}

function createSpySport() {
  const calls = { restore: [], command: [], onCast: [], onEvent: [], tick: [], cancelRound: [] };
  let activeRound = null;

  const defaultSport = () => ({
    gear: { rod: 'M', reel: 'spin', line: 'nylon', drag: 50, hook: 'single' },
    stats: {
      casts: 0, bites: 0, hooks: 0, landed: 0, broken: 0, escaped: 0,
      streak: 0, bestStreak: 0, fastestMs: 0, longestMs: 0, byLure: {}, bySpecies: {},
    },
    challenge: null,
    achievements: [],
    notice: '',
  });

  const api = {
    restore(savedSport, catches) {
      calls.restore.push({ savedSport: structuredClone(savedSport), catches: structuredClone(catches) });
      const baseSport = defaultSport();
      if (savedSport && typeof savedSport === 'object') {
        if (savedSport.gear) baseSport.gear = { ...baseSport.gear, ...savedSport.gear };
        if (savedSport.stats) baseSport.stats = { ...baseSport.stats, ...savedSport.stats };
        if (savedSport.challenge) baseSport.challenge = structuredClone(savedSport.challenge);
        if (typeof savedSport.notice === 'string') baseSport.notice = savedSport.notice;
      }
      return baseSport;
    },
    command(state, cmd, now = Date.now()) {
      calls.command.push({ cmd: structuredClone(cmd), now });
      if (cmd.type === 'gear') {
        const g = cmd.gear;
        const rods = ['UL', 'L', 'ML', 'M', 'MH', 'H'];
        const reels = ['spin', 'lowprofile'];
        const lines = ['nylon', 'fluoro', 'pe'];
        const hooks = ['single', 'treble', 'barbless'];
        if (!rods.includes(g.rod) || !reels.includes(g.reel) || !lines.includes(g.line) ||
            !hooks.includes(g.hook) || !Number.isInteger(g.drag) || g.drag < 0 || g.drag > 100) {
          return { ok: false, error: '装备参数越界' };
        }
        state.sport.gear = { rod: g.rod, reel: g.reel, line: g.line, drag: g.drag, hook: g.hook };
        state.sport.notice = '装备已更新';
        return { ok: true };
      }
      if (cmd.type === 'start') {
        const kinds = ['slam', 'casts', 'timed', 'streak', 'lure', 'ul', 'perfect'];
        if (!kinds.includes(cmd.kind)) return { ok: false, error: '未知挑战' };
        if (cmd.kind === 'lure') {
          if (!cmd.lure) return { ok: false, error: '缺少拟饵' };
          state.lure = cmd.lure;
        }
        if (cmd.kind === 'ul') state.sport.gear.rod = 'UL';
        state.sport.challenge = {
          kind: cmd.kind,
          title: cmd.kind,
          goal: cmd.kind === 'timed' ? 2000 : 1,
          progress: 0,
          target: cmd.target || '',
          lure: cmd.lure || '',
          startedAt: now,
          endsAt: cmd.kind === 'timed' ? now + 120 : 0,
          status: 'active',
          detail: '进行中',
        };
        return { ok: true };
      }
      if (cmd.type === 'stop') {
        state.sport.challenge = null;
        return { ok: true };
      }
      return { ok: false, error: '不支持' };
    },
    onCast(state, round, lure, now = Date.now()) {
      calls.onCast.push({ round, lure, now });
      activeRound = round;
      state.sport.stats.casts += 1;
      return true;
    },
    onEvent(state, e, now = Date.now()) {
      calls.onEvent.push({ e: structuredClone(e), now });
      if (!activeRound || e.round !== activeRound) return false;
      if (e.type === 'bite') {
        state.sport.stats.bites += 1;
        return true;
      }
      if (e.type === 'hook') {
        state.sport.stats.hooks += 1;
        return true;
      }
      if (e.type === 'land') {
        state.sport.stats.landed += 1;
        state.sport.stats.streak += 1;
        activeRound = null;
        return true;
      }
      if (e.type === 'broken') {
        state.sport.stats.broken += 1;
        state.sport.stats.streak = 0;
        activeRound = null;
        return true;
      }
      if (e.type === 'escaped') {
        state.sport.stats.escaped += 1;
        state.sport.stats.streak = 0;
        activeRound = null;
        return true;
      }
      if (e.type === 'miss') {
        state.sport.stats.streak = 0;
        activeRound = null;
        return true;
      }
      return false;
    },
    tick(state, now = Date.now()) {
      calls.tick.push({ now, visible: [...state.visibleSpecies] });
      const ch = state.sport.challenge;
      if (ch && ch.kind === 'timed' && ch.status === 'active' && ch.endsAt > 0 && now >= ch.endsAt) {
        ch.status = ch.progress >= ch.goal ? 'won' : 'lost';
        ch.detail = '时间到';
        return true;
      }
      return false;
    },
    cancelRound(state, now = Date.now()) {
      calls.cancelRound.push({ now, hadActive: !!activeRound });
      if (!activeRound) return false;
      activeRound = null;
      state.sport.stats.streak = 0;
      return true;
    },
  };
  return { api, calls };
}

function loadVmModule(filePath, customRequire) {
  const mod = { exports: {} };
  const load = createRequire(filePath);
  const req = name => customRequire(name, load, filePath);
  runInNewContext(fs.readFileSync(filePath, 'utf8'), {
    module: mod,
    exports: mod.exports,
    __dirname: path.dirname(filePath),
    __filename: filePath,
    require: req,
    console,
    Buffer,
  }, { filename: filePath });
  return mod.exports;
}

function mockApp(dir, { env, workArea, useAllLures = true, useRealSport = false } = {}) {
  const ipcMain = new EventEmitter();
  const app = new EventEmitter();
  const windows = [];
  const handlers = new Map();
  const menus = [];
  const popupMenus = [];
  const messages = [];
  const timeouts = [];
  let intervalCb = null;
  const bounds = workArea || { x: 0, y: 0, width: 1920, height: 1020 };
  const paths = { appData: path.join(dir, 'mock-appdata') };

  const fakeElectron = {
    app: Object.assign(app, {
      getPath: key => paths[key],
      setPath: (key, value) => { paths[key] = value; },
      requestSingleInstanceLock: () => true,
      whenReady: () => ({ then: cb => cb() }),
      quit: () => {},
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
        this.sent = [];
        this.webContents = Object.assign(new EventEmitter(), {
          send: (name, data) => {
            const copy = { name, data: structuredClone(data) };
            this.sent.push(copy);
            messages.push({ win: this, ...copy });
          },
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
    screen: Object.assign(new EventEmitter(), { getPrimaryDisplay: () => ({ workArea: bounds, bounds, scaleFactor: 1 }) }),
  };

  const realLife = require(path.join(base, 'shared', 'life.cjs'));
  const hookCalls = [];
  const wrappedLife = {
    ...realLife,
    LURES: useAllLures ? FULL_LURES : realLife.LURES,
    beginCast(fish, now, lure) {
      if (useAllLures && Object.hasOwn(FULL_LURES, lure) && !Object.hasOwn(realLife.LURES, lure)) {
        const res = realLife.beginCast(fish, now, realLife.LURE_ID);
        return res ? { ...res, lure } : null;
      }
      return realLife.beginCast(fish, now, lure);
    },
    registerHook(fish, cast, lure, now, hookType) {
      hookCalls.push({ fishId: fish.id, cast: structuredClone(cast), lure, now, hookType });
      const effectiveLure = useAllLures && Object.hasOwn(FULL_LURES, lure) && !Object.hasOwn(realLife.LURES, lure)
        ? realLife.LURE_ID : lure;
      return realLife.registerHook(fish, cast, effectiveLure, now, hookType);
    },
  };

  const spySport = useRealSport ? null : createSpySport();
  const sportMod = useRealSport ? require(sportFile) : spySport.api;

  const schoolPath = path.join(base, 'shared', 'school.cjs');
  const schoolMod = loadVmModule(schoolPath, (name, load) => {
    if (name === './life.cjs') return wrappedLife;
    if (name === './sport.cjs') return sportMod;
    return load(name);
  });

  const testDir = path.join(dir, 'test-only');
  const runtimeEnv = env ?? { PET_SCHOOL_TEST_DIR: testDir, PET_CAPTURE: 'mock.png' };

  const mainFile = path.join(base, 'electron', 'main.cjs');
  const loadMain = createRequire(mainFile);
  runInNewContext(fs.readFileSync(mainFile, 'utf8'), {
    __dirname: path.dirname(mainFile),
    require: name => {
      if (name === 'electron') return fakeElectron;
      if (name === '../shared/life.cjs') return wrappedLife;
      if (name === '../shared/school.cjs') return schoolMod;
      if (name === '../shared/sport.cjs') return sportMod;
      return loadMain(name);
    },
    process: { platform: 'win32', env: runtimeEnv },
    setInterval: (cb) => { intervalCb = cb; return { unref() {} }; },
    setTimeout: (cb, ms) => {
      const handle = { cb, ms, cleared: false, unref() {} };
      timeouts.push(handle);
      return handle;
    },
    clearTimeout: (handle) => { if (handle) handle.cleared = true; },
    console, Buffer,
  }, { filename: mainFile });

  windows[0].emit('ready-to-show');

  // Wire pet preload
  let petAPI;
  const petRenderer = new EventEmitter();
  const petSender = () => ({ sender: windows[0].webContents });
  windows[0].webContents.send = ((orig) => (channel, data) => {
    orig(channel, data);
    petRenderer.emit(channel, {}, structuredClone(data));
  })(windows[0].webContents.send);
  const preloadFile = path.join(base, 'electron', 'preload.cjs');
  runInNewContext(fs.readFileSync(preloadFile, 'utf8'), {
    require: () => ({
      contextBridge: { exposeInMainWorld: (_n, v) => { petAPI = v; } },
      ipcRenderer: {
        invoke: async (ch, ...args) => structuredClone(await handlers.get(ch)(petSender(), ...args)),
        send: (ch, ...args) => ipcMain.emit(ch, petSender(), ...args),
        on: (ch, fn) => petRenderer.on(ch, fn),
        removeListener: (ch, fn) => petRenderer.removeListener(ch, fn),
      },
    }),
  }, { filename: preloadFile });

  function bindAnglerPreload(anglerWin) {
    let exposedName = '';
    let anglerAPI;
    const renderer = new EventEmitter();
    const origSend = anglerWin.webContents.send;
    anglerWin.webContents.send = (channel, data) => {
      origSend(channel, data);
      renderer.emit(channel, {}, structuredClone(data));
    };
    const sender = () => ({ sender: anglerWin.webContents });
    const file = path.join(base, 'electron', 'angler-preload.cjs');
    runInNewContext(fs.readFileSync(file, 'utf8'), {
      require: () => ({
        contextBridge: { exposeInMainWorld: (n, v) => { exposedName = n; anglerAPI = v; } },
        ipcRenderer: {
          invoke: async (ch, ...args) => structuredClone(await handlers.get(ch)(sender(), ...args)),
          send: (ch, ...args) => ipcMain.emit(ch, sender(), ...args),
          on: (ch, fn) => renderer.on(ch, fn),
          removeListener: (ch, fn) => renderer.removeListener(ch, fn),
        },
      }),
    }, { filename: file });
    return { exposedName, anglerAPI };
  }

  return {
    petAPI,
    bindAnglerPreload,
    windows,
    menus,
    popupMenus,
    messages,
    handlers,
    ipcMain,
    hookCalls,
    sportCalls: spySport?.calls,
    timeouts,
    runInterval: () => intervalCb && intervalCb(),
    testDir,
    schoolMod,
    realLife,
  };
}

test('lure menu groups all 13 lures, opens Angler Center tabs, and keeps stats/guide usable when no fish are alive', async t => {
  const root = fixture(t);
  const ctx = mockApp(root);
  ctx.petAPI.patchSettings({ visibleSpecies: species });

  const trayRows = ctx.menus.at(-1).rows;
  const lureMenu = trayRows.find(r => r.label === '路亚');
  assert.ok(lureMenu);
  assert.notEqual(lureMenu.enabled, false);

  const sub = lureMenu.submenu;
  const freeItem = sub.find(r => r.label?.startsWith('自由作钓'));
  const boxItem = sub.find(r => r.label === '拟饵盒');
  const gearItem = sub.find(r => r.label?.startsWith('装备管理'));
  const challengeItem = sub.find(r => r.label?.startsWith('挑战模式'));
  const statsItem = sub.find(r => r.label?.startsWith('战绩与图鉴'));
  const guideItem = sub.find(r => r.label?.startsWith('操作教学'));
  const endItem = sub.find(r => r.label === '结束作钓');
  assert.ok(freeItem && boxItem && gearItem && challengeItem && statsItem && guideItem && endItem);
  assert.equal(endItem.enabled, false);

  // Categorized tackle box covers all 13 lures across categories + tackle tab opener.
  const categories = boxItem.submenu.filter(r => Array.isArray(r.submenu));
  assert.deepEqual(Array.from(categories, c => c.label), ['水面系', '硬饵', '亮片与复合', '软饵']);
  const allLureLabels = categories.flatMap(c => c.submenu.map(i => i.label));
  assert.equal(allLureLabels.length, 13);
  assert.ok(categories.every(c => c.submenu.every(item => item.type === 'checkbox')));
  for (const name of Object.values(FULL_LURES)) assert.ok(allLureLabels.includes(name));
  const openBoxItem = sub.find(r => r.label === '路亚中心…');
  assert.ok(openBoxItem);

  // Right-click menu also exposes the same lure submenu.
  ctx.petAPI.showFishMenu('bass');
  const fishLure = ctx.popupMenus.at(-1).find(r => r.label === '路亚');
  assert.ok(fishLure && Array.isArray(fishLure.submenu));

  // Selecting a new lure from the tackle box enters lure mode and enables 结束作钓.
  const frogItem = categories[0].submenu.find(i => i.label === '雷蛙');
  frogItem.click();
  let state = await ctx.petAPI.getSettings();
  assert.equal(state.mode, 'lure');
  assert.equal(state.lure, 'frog');
  assert.equal(ctx.menus.at(-1).rows.find(r => r.label === '路亚').submenu.find(r => r.label === '结束作钓').enabled, true);

  // Kill all visible fish -> top-level 路亚 stays enabled; stats/guide remain clickable; fishing actions disabled.
  ctx.petAPI.patchSettings({ visibleSpecies: ['bass'] });
  state = await ctx.petAPI.getSettings();
  // Mutate saved state to simulate a dead fish on reload
  const saveFile = path.join(ctx.testDir, 'state.json');
  const disk = JSON.parse(fs.readFileSync(saveFile, 'utf8'));
  disk.school.bass.fedAt = Date.now() - 20 * ctx.realLife.DAY;
  fs.writeFileSync(saveFile, JSON.stringify(disk));

  const deadCtx = mockApp(root);
  const deadLure = deadCtx.menus.at(-1).rows.find(r => r.label === '路亚');
  assert.notEqual(deadLure.enabled, false);
  assert.equal(deadLure.submenu.find(r => r.label?.startsWith('自由作钓')).enabled, false);
  assert.equal(deadCtx.menus.at(-1).rows.find(r => r.label === '喂食').enabled, false);
  const deadStats = deadLure.submenu.find(r => r.label?.startsWith('战绩与图鉴'));
  const deadGuide = deadLure.submenu.find(r => r.label?.startsWith('操作教学'));
  assert.notEqual(deadStats.enabled, false);
  assert.notEqual(deadGuide.enabled, false);

  // Opening stats & guide works even with 0 alive fish; angler window stays hidden in hiddenTest.
  deadStats.click();
  assert.equal(deadCtx.windows.length, 2);
  const anglerWin = deadCtx.windows[1];
  anglerWin.emit('ready-to-show');
  assert.equal(anglerWin.isVisible(), false);
  const { anglerAPI } = deadCtx.bindAnglerPreload(anglerWin);
  const snap = await anglerAPI.read();
  assert.equal(snap.tab, 'stats');
  assert.deepEqual(snap.aliveSpecies, []);
  // Starting lure/challenge with 0 alive fish is rejected cleanly.
  assert.equal((await anglerAPI.send({ type: 'lure', lure: 'minnow' })).ok, false);
  assert.equal((await anglerAPI.send({ type: 'start', kind: 'slam' })).ok, false);
  deadGuide.click();
  assert.equal(anglerWin.sent.at(-1).data.tab, 'guide');
});

test('Angler Center window options, preload minimalism, tab non-hijacking, and sender validation', async t => {
  const root = fixture(t);
  const ctx = mockApp(root, {
    env: { PET_SCHOOL_TEST_DIR: path.join(root, 'test-only') },
    workArea: { x: 0, y: 0, width: 640, height: 500 },
  });
  ctx.petAPI.patchSettings({ visibleSpecies: ['bass', 'salmon'] });

  const lureSub = ctx.menus.at(-1).rows.find(r => r.label === '路亚').submenu;
  lureSub.find(r => r.label?.startsWith('装备管理')).click();
  assert.equal(ctx.windows.length, 2);
  const anglerWin = ctx.windows[1];
  assert.equal(anglerWin.loadedUrl, 'app://local/angler.html');
  assert.equal(anglerWin.options.width, 640);
  assert.equal(anglerWin.options.height, 500);
  assert.equal(anglerWin.options.minWidth, 360);
  assert.equal(anglerWin.options.minHeight, 440);
  assert.equal(anglerWin.options.useContentSize, true);
  assert.equal(anglerWin.options.frame, false);
  assert.equal(anglerWin.options.resizable, true);
  assert.equal(anglerWin.options.webPreferences.sandbox, true);
  assert.equal(anglerWin.options.webPreferences.contextIsolation, true);
  assert.equal(anglerWin.options.webPreferences.nodeIntegration, false);
  assert.equal(path.basename(anglerWin.options.webPreferences.preload), 'angler-preload.cjs');
  anglerWin.emit('ready-to-show');
  assert.equal(anglerWin.isVisible(), true);

  const { exposedName, anglerAPI } = ctx.bindAnglerPreload(anglerWin);
  assert.equal(exposedName, 'angler');
  assert.deepEqual(Object.keys(anglerAPI).sort(), ['close', 'onChange', 'read', 'send']);

  const initial = await anglerAPI.read();
  assert.equal(initial.tab, 'gear');
  assert.deepEqual(initial.visibleSpecies, ['bass', 'salmon']);
  assert.deepEqual(initial.aliveSpecies, ['bass', 'salmon']);
  assert.equal(initial.species.bass, '大口黑鲈');
  assert.equal(initial.lures.frog, '雷蛙');
  assert.equal(Object.hasOwn(initial, 'catches'), false);
  assert.equal(Object.hasOwn(initial, 'school'), false);

  // Regular updates omit tab so frontend keeps current tab; explicit menu tab click includes tab.
  const updates = [];
  const off = anglerAPI.onChange(snap => updates.push(snap));
  ctx.petAPI.patchSettings({ muted: true });
  assert.equal(updates.length, 1);
  assert.equal(Object.hasOwn(updates[0], 'tab'), false);

  lureSub.find(r => r.label?.startsWith('挑战模式')).click();
  assert.equal(ctx.windows.length, 2);
  assert.equal(anglerWin.focused, 1);
  assert.equal(updates.length, 2);
  assert.equal(updates[1].tab, 'challenge');

  off();
  ctx.petAPI.patchSettings({ muted: false });
  assert.equal(updates.length, 2);

  // Sender checks: pet window cannot read/cmd/close angler; angler cannot saveCatch or hook.
  const petEvent = { sender: ctx.windows[0].webContents };
  const anglerEvent = { sender: anglerWin.webContents };
  assert.equal(await ctx.handlers.get('angler:read')(petEvent), null);
  assert.equal((await ctx.handlers.get('angler:cmd')(petEvent, { type: 'end' })).ok, false);
  ctx.ipcMain.emit('angler:close', petEvent);
  assert.equal(anglerWin.isDestroyed(), false);
  assert.equal((await ctx.handlers.get('catch:save')(anglerEvent, { png: TINY_PNG, info: { species: 'bass' } })).ok, false);

  // Command validation & non-auto-close.
  assert.equal((await anglerAPI.send(null)).ok, false);
  assert.equal((await anglerAPI.send({ type: 'unknown' })).ok, false);
  assert.equal((await anglerAPI.send({ type: 'gear', gear: 'bad' })).ok, false);
  assert.equal((await anglerAPI.send({ type: 'gear', gear: { rod: 'BAD', reel: 'spin', line: 'pe', drag: 50, hook: 'single' } })).ok, false);
  const gearOk = await anglerAPI.send({ type: 'gear', gear: { rod: 'MH', reel: 'lowprofile', line: 'pe', drag: 75, hook: 'barbless' } });
  assert.equal(gearOk.ok, true);
  assert.equal(anglerWin.isDestroyed(), false);

  const startOk = await anglerAPI.send({ type: 'start', kind: 'lure', lure: 'popper' });
  assert.equal(startOk.ok, true);
  let state = await ctx.petAPI.getSettings();
  assert.equal(state.mode, 'lure');
  assert.equal(state.lure, 'popper');
  assert.equal(state.sport.challenge.kind, 'lure');

  // Selecting another lure via angler does not clear active challenge.
  assert.equal((await anglerAPI.send({ type: 'lure', lure: 'spoon' })).ok, true);
  state = await ctx.petAPI.getSettings();
  assert.equal(state.lure, 'spoon');
  assert.equal(state.sport.challenge.kind, 'lure');

  // Stop exits challenge to free fishing; end returns to cruise.
  assert.equal((await anglerAPI.send({ type: 'stop' })).ok, true);
  state = await ctx.petAPI.getSettings();
  assert.equal(state.sport.challenge, null);
  assert.equal(state.mode, 'lure');

  assert.equal((await anglerAPI.send({ type: 'end' })).ok, true);
  state = await ctx.petAPI.getSettings();
  assert.equal(state.mode, 'tease');
  assert.equal(anglerWin.isDestroyed(), false);

  anglerAPI.close();
  assert.equal(anglerWin.isDestroyed(), true);
});

test('round lifecycle, hookType passthrough, strict event gating, idempotent cleanup, and no reset command on sport events', async t => {
  const root = fixture(t);
  const ctx = mockApp(root);
  ctx.petAPI.patchSettings({ visibleSpecies: ['bass', 'smallmouth'], mode: 'lure', lure: 'minnow' });

  // Open angler and switch hook to barbless so we verify hookType is forwarded as 5th arg to registerHook.
  ctx.menus.at(-1).rows.find(r => r.label === '路亚').submenu.find(r => r.label?.startsWith('装备管理')).click();
  const { anglerAPI } = ctx.bindAnglerPreload(ctx.windows[1]);
  assert.equal((await anglerAPI.send({
    type: 'gear',
    gear: { rod: 'M', reel: 'spin', line: 'fluoro', drag: 60, hook: 'barbless' },
  })).ok, true);

  const castMsgBefore = ctx.messages.filter(m => m.win === ctx.windows[0]).length;
  const casts = await ctx.petAPI.beginSchoolCast(['bass', 'smallmouth']);
  assert.equal(typeof casts.bass.round, 'string');
  assert.ok(casts.bass.round.length > 0);
  assert.equal(casts.bass.round, casts.smallmouth.round);
  assert.equal(ctx.sportCalls.onCast.length, 1);
  assert.equal(ctx.sportCalls.onCast[0].round, casts.bass.round);
  assert.equal(ctx.sportCalls.onCast[0].lure, 'minnow');
  assert.equal(ctx.messages.filter(m => m.win === ctx.windows[0]).length, castMsgBefore + 1);

  const round = casts.bass.round;

  // Renderer cannot forge hook, land, or broken before hooking, nor bite an ineligible species or bad round.
  ctx.petAPI.sportEvent({ type: 'hook', round, species: 'bass' });
  ctx.petAPI.sportEvent({ type: 'land', round, species: 'bass', weight: 600, length: 35, fightMs: 4000, perfect: true });
  ctx.petAPI.sportEvent({ type: 'broken', round, species: 'bass' });
  ctx.petAPI.sportEvent({ type: 'bite', round: 'wrong-round', species: 'bass' });
  ctx.petAPI.sportEvent({ type: 'bite', round, species: 'salmon' });
  assert.equal(ctx.sportCalls.onEvent.length, 0);

  // Valid bite persists & publishes pet:state without pet:command reset.
  ctx.petAPI.sportEvent({ type: 'bite', round, species: 'smallmouth' });
  assert.equal(ctx.sportCalls.onEvent.length, 1);
  assert.deepEqual(ctx.sportCalls.onEvent[0].e, { type: 'bite', round, species: 'smallmouth' });

  // Mismatched round in cast is rejected on fish:hook.
  assert.equal(await ctx.petAPI.registerHook({ ...casts.smallmouth, round: 'tampered' }, 'smallmouth'), false);
  // Valid registerHook forwards hookType ('barbless') and emits main-authored hook event.
  assert.equal(await ctx.petAPI.registerHook(casts.smallmouth, 'smallmouth'), true);
  assert.equal(ctx.hookCalls.length, 1);
  assert.equal(typeof ctx.hookCalls[0].now, 'number');
  assert.equal(ctx.hookCalls[0].hookType, 'barbless');
  assert.equal(ctx.sportCalls.onEvent.length, 2);
  assert.deepEqual(ctx.sportCalls.onEvent[1].e, { type: 'hook', round, species: 'smallmouth' });

  // Wrong species land is rejected; valid land settles, persists, and blocks duplicate cleanup events.
  ctx.petAPI.sportEvent({ type: 'land', round, species: 'bass', weight: 999, length: 45, fightMs: 3000, perfect: true });
  assert.equal(ctx.sportCalls.onEvent.length, 2);

  ctx.petAPI.sportEvent({ type: 'land', round, species: 'smallmouth', weight: 720, length: 38, fightMs: 5200, perfect: true });
  assert.equal(ctx.sportCalls.onEvent.length, 3);
  assert.deepEqual(ctx.sportCalls.onEvent[2].e, {
    type: 'land', round, species: 'smallmouth', weight: 720, length: 38, fightMs: 5200, perfect: true,
  });

  // Duplicate land / post-release cleanup events with same round are ignored.
  ctx.petAPI.sportEvent({ type: 'land', round, species: 'smallmouth', weight: 720 });
  ctx.petAPI.sportEvent({ type: 'escaped', round, species: 'smallmouth' });
  ctx.petAPI.sportEvent({ type: 'miss', round });
  assert.equal(ctx.sportCalls.onEvent.length, 3);

  // No reset command was ever sent during normal sport events.
  const commands = ctx.messages.filter(m => m.name === 'pet:command');
  assert.equal(commands.length, 0);

  // Persisted state.json includes updated sport stats & gear.
  const onDisk = JSON.parse(fs.readFileSync(path.join(ctx.testDir, 'state.json'), 'utf8'));
  assert.equal(onDisk.sport.stats.casts, 1);
  assert.equal(onDisk.sport.stats.bites, 1);
  assert.equal(onDisk.sport.stats.hooks, 1);
  assert.equal(onDisk.sport.stats.landed, 1);
  assert.equal(onDisk.sport.gear.hook, 'barbless');
});

test('stale rounds are cancelled on mode, lure, visibleSpecies, gear, reset, and restock; timed challenge settles on timer', async t => {
  const root = fixture(t);
  const ctx = mockApp(root);
  ctx.petAPI.patchSettings({ visibleSpecies: ['bass', 'salmon'], mode: 'lure', lure: 'minnow' });
  ctx.menus.at(-1).rows.find(r => r.label === '路亚').submenu.find(r => r.label?.startsWith('装备管理')).click();
  const { anglerAPI } = ctx.bindAnglerPreload(ctx.windows[1]);

  // 1. Mode change cancels round
  let casts = await ctx.petAPI.beginSchoolCast(['bass']);
  ctx.petAPI.patchSettings({ mode: 'tease' });
  assert.equal(await ctx.petAPI.registerHook(casts.bass, 'bass'), false);
  assert.equal(ctx.sportCalls.cancelRound.at(-1).hadActive, true);

  // 2. Lure change cancels round
  ctx.petAPI.patchSettings({ mode: 'lure', lure: 'minnow' });
  casts = await ctx.petAPI.beginSchoolCast(['bass']);
  ctx.petAPI.patchSettings({ lure: 'vib' });
  assert.equal(await ctx.petAPI.registerHook(casts.bass, 'bass'), false);
  assert.equal(ctx.sportCalls.cancelRound.at(-1).hadActive, true);

  // 3. Visible species change cancels round and triggers sport.tick
  const ticksBefore = ctx.sportCalls.tick.length;
  casts = await ctx.petAPI.beginSchoolCast(['bass', 'salmon']);
  ctx.petAPI.patchSettings({ visibleSpecies: ['bass'] });
  assert.equal(await ctx.petAPI.registerHook(casts.bass, 'bass'), false);
  assert.ok(ctx.sportCalls.tick.length > ticksBefore);

  // 4. Gear change cancels round
  casts = await ctx.petAPI.beginSchoolCast(['bass']);
  assert.equal((await anglerAPI.send({
    type: 'gear',
    gear: { rod: 'UL', reel: 'spin', line: 'nylon', drag: 40, hook: 'single' },
  })).ok, true);
  assert.equal(await ctx.petAPI.registerHook(casts.bass, 'bass'), false);
  assert.equal(ctx.sportCalls.cancelRound.at(-1).hadActive, true);

  // 5. 重排鱼群 cancels round and sends reset command
  casts = await ctx.petAPI.beginSchoolCast(['bass']);
  ctx.menus.at(-1).rows.find(r => r.label === '重排鱼群').click();
  assert.equal(await ctx.petAPI.registerHook(casts.bass, 'bass'), false);
  assert.equal(ctx.sportCalls.cancelRound.at(-1).hadActive, true);
  assert.deepEqual(ctx.messages.filter(m => m.name === 'pet:command').at(-1).data, { type: 'reset' });

  // 6. Restocking a fish cancels round (even after hook!)
  casts = await ctx.petAPI.beginSchoolCast(['bass']);
  assert.equal(await ctx.petAPI.registerHook(casts.bass, 'bass'), true);
  const replaceMenu = ctx.menus.at(-1).rows.find(r => r.label?.startsWith('更换'));
  replaceMenu.submenu.find(r => r.label?.startsWith('投放新的')).click();
  const eventsBefore = ctx.sportCalls.onEvent.length;
  ctx.petAPI.sportEvent({ type: 'land', round: casts.bass.round, species: 'bass', weight: 500 });
  assert.equal(ctx.sportCalls.onEvent.length, eventsBefore);
  assert.equal(ctx.sportCalls.cancelRound.at(-1).hadActive, true);

  // 7. Timed challenge schedules a timeout and finishes when endsAt elapses.
  assert.equal((await anglerAPI.send({ type: 'start', kind: 'timed' })).ok, true);
  const pendingTimer = ctx.timeouts.filter(tm => !tm.cleared).at(-1);
  assert.ok(pendingTimer);
  // Advance past endsAt (~120ms in spy)
  await new Promise(resolve => setTimeout(resolve, 140));
  pendingTimer.cb();
  const state = await ctx.petAPI.getSettings();
  assert.equal(state.sport.challenge.status, 'lost');
});

test('catch:save enforces pet sender and real non-empty valid PNG', async t => {
  const root = fixture(t);
  const ctx = mockApp(root);
  ctx.menus.at(-1).rows.find(r => r.label === '路亚').submenu.find(r => r.label?.startsWith('战绩与图鉴')).click();

  // Bad inputs from pet window are all rejected without creating files or catches entries.
  for (const bad of [
    null,
    {},
    { png: '' },
    { png: 'data:image/png;base64,' },
    { png: 'data:image/png;base64,aGk=' },
    { png: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' },
    { png: TINY_PNG.slice(0, -8) },
  ]) {
    const res = await ctx.petAPI.saveCatch(bad);
    assert.equal(res.ok, false);
  }
  assert.equal((await ctx.petAPI.getSettings()).catches.length, 0);

  // Valid PNG from angler window is rejected.
  const wrongSender = await ctx.handlers.get('catch:save')({ sender: ctx.windows[1].webContents }, { png: TINY_PNG, info: { species: 'bass' } });
  assert.equal(wrongSender.ok, false);
  assert.equal((await ctx.petAPI.getSettings()).catches.length, 0);

  // Valid tiny PNG from pet window succeeds and writes valid PNG bytes.
  const ok = await ctx.petAPI.saveCatch({ png: TINY_PNG, info: { species: 'bass', length: 36, weight: 620 } });
  assert.equal(ok.ok, true);
  assert.equal(ok.count, 1);
  assert.equal(fs.existsSync(ok.file), true);
  assert.equal(fs.readFileSync(ok.file).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
});

test('legacy import passes undefined savedSport with carried-over catches to sport.restore', t => {
  const root = fixture(t);
  const legacyDir = path.join(root, 'five-fish');
  const ownDir = path.join(root, 'enhanced');
  fs.mkdirSync(path.join(legacyDir, 'catches'), { recursive: true });
  const photo = '2026-12-20T08-00-00-000Z.png';
  fs.writeFileSync(path.join(legacyDir, 'catches', photo), Buffer.from(TINY_PNG.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(legacyDir, 'state.json'), JSON.stringify({
    visibleSpecies: ['bass', 'salmon'],
    activeSpecies: 'bass',
    catches: [{ file: path.join(legacyDir, 'catches', photo), info: { species: 'salmon', weight: 900, length: 48 } }],
  }));

  const spy = createSpySport();
  const schoolMod = loadVmModule(path.join(base, 'shared', 'school.cjs'), (name, load) => {
    if (name === './sport.cjs') return spy.api;
    return load(name);
  });
  const state = schoolMod.loadSchool(ownDir, [legacyDir]);
  assert.equal(spy.calls.restore.length, 1);
  assert.equal(spy.calls.restore[0].savedSport, undefined);
  assert.equal(spy.calls.restore[0].catches.length, 1);
  assert.equal(spy.calls.restore[0].catches[0].info.species, 'salmon');
  assert.equal(state.sport.gear.rod, 'M');
});

test('real sport.cjs integration through main process (runs once sport.cjs is present)', { skip: !hasRealSport }, async t => {
  const root = fixture(t);
  const ctx = mockApp(root, { useAllLures: false, useRealSport: true });
  ctx.petAPI.patchSettings({ visibleSpecies: ['bass', 'salmon'], mode: 'lure', lure: 'minnow' });
  ctx.menus.at(-1).rows.find(r => r.label === '路亚').submenu.find(r => r.label?.startsWith('挑战模式')).click();
  const { anglerAPI } = ctx.bindAnglerPreload(ctx.windows[1]);
  assert.equal((await anglerAPI.send({ type: 'start', kind: 'streak' })).ok, true);

  for (let i = 0; i < 3; i += 1) {
    const casts = await ctx.petAPI.beginSchoolCast(['bass', 'salmon']);
    assert.equal(typeof casts.bass.round, 'string');
    assert.equal(casts.bass.round, casts.salmon.round);
    ctx.petAPI.sportEvent({ type: 'bite', round: casts.bass.round, species: 'bass' });
    assert.equal(await ctx.petAPI.registerHook(casts.bass, 'bass'), true);
    ctx.petAPI.sportEvent({ type: 'land', round: casts.bass.round, species: 'bass', weight: 680 + i * 50, length: 37, fightMs: 4100, perfect: true });
    // Duplicate cleanup after release must not break streak or double-count.
    ctx.petAPI.sportEvent({ type: 'escaped', round: casts.bass.round, species: 'bass' });
  }

  const state = await ctx.petAPI.getSettings();
  assert.equal(state.sport.stats.casts, 3);
  assert.equal(state.sport.stats.hooks, 3);
  assert.equal(state.sport.stats.landed, 3);
  assert.equal(state.sport.stats.streak, 3);
  assert.equal(state.sport.challenge.status, 'won');
});

test('abandoned round breaks a streak on restart or a mid-cast challenge switch, completed rounds survive', async t => {
  const ctx = mockApp(fixture(t), { useAllLures: false, useRealSport: true });
  const sport = require(path.join(base, 'shared', 'sport.cjs'));
  const reload = () => sport.restore(JSON.parse(fs.readFileSync(path.join(ctx.testDir, 'state.json'), 'utf8')).sport, []);
  ctx.petAPI.patchSettings({ visibleSpecies:['bass'], mode:'lure', lure:'minnow' });
  ctx.menus.at(-1).rows.find(r => r.label === '路亚').submenu.find(r => r.label === '路亚中心…').click();
  const { anglerAPI } = ctx.bindAnglerPreload(ctx.windows[1]);
  assert.ok((await anglerAPI.send({ type:'start', kind:'streak' })).ok);
  const first = (await ctx.petAPI.beginSchoolCast(['bass'])).bass;
  ctx.petAPI.sportEvent({ type:'bite', round:first.round, species:'bass' });
  assert.ok(await ctx.petAPI.registerHook(first,'bass'));
  ctx.petAPI.sportEvent({ type:'land', round:first.round, species:'bass', weight:830, length:40, fightMs:3150, perfect:true });
  assert.equal(reload().stats.streak,1);
  assert.equal(reload().challenge.progress,1);
  const second = (await ctx.petAPI.beginSchoolCast(['bass'])).bass;
  assert.equal(reload().stats.streak,0);
  assert.equal(reload().challenge.progress,0);
  assert.equal(reload().stats.bestStreak,1);
  assert.ok((await anglerAPI.send({ type:'start', kind:'perfect' })).ok);
  assert.equal((await ctx.petAPI.getSettings()).sport.stats.streak,0);
  assert.deepEqual(ctx.messages.filter(m => m.name==='pet:command').at(-1).data, {type:'cancel-round', round:second.round});
  assert.equal(await ctx.petAPI.registerHook(second,'bass'),false);
  assert.equal(reload().stats.casts,2);
  assert.equal(reload().stats.landed,1);
});
