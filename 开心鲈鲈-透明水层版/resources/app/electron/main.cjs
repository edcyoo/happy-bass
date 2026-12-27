'use strict';

const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, protocol, net } = require('electron');
const { FEED_FISH, lifeStatus, feedFish, beginCast, registerHook, LURES, LURE_ID } = require('../shared/life.cjs');
const { SPECIES, known, isVisible, normalizeVisible, loadSchool, replaceFish, selectFish, recordDeaths, updateSettings, photoName } = require('../shared/school.cjs');
const sport = require('../shared/sport.cjs');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const PRODUCT_NAME = '开心鲈鲈-透明水层版';
const isWindows = process.platform === 'win32';
const testDir = process.env.PET_SCHOOL_TEST_DIR;
if (testDir && !path.isAbsolute(testDir)) throw new Error('PET_SCHOOL_TEST_DIR needs an absolute path');
const hiddenTest = !!(testDir && process.env.PET_CAPTURE);

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true },
  },
]);

const APP_DIR = path.join(__dirname, '..', 'app');
const ANGLER_TABS = new Set(['tackle', 'gear', 'challenge', 'stats', 'guide']);
const LURE_GROUPS = [
  { label: '水面系', ids: ['frog', 'popper', 'pencil'] },
  { label: '硬饵', ids: ['minnow', 'vib', 'swimbait'] },
  { label: '亮片与复合', ids: ['spoon', 'spinner', 'chatter'] },
  { label: '软饵', ids: ['jig-paddle-tail', 'jig-curly-tail', 'wacky', 'texas'] },
];
const RENDERER_SPORT_EVENTS = new Set(['bite', 'land', 'broken', 'escaped', 'miss']);
const TERMINAL_SPORT_EVENTS = new Set(['land', 'broken', 'escaped', 'miss']);
const PNG_PREFIX = 'data:image/png;base64,';
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_IEND = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
const bootId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

let win = null;
let albumWindow = null;
let pickerWindow = null;
let anglerWindow = null;
let anglerTab = 'tackle';
let tray = null;
let state;
let menuStatus = '';
let pendingCast = null;
let activeRound = null;
let roundSeq = 0;
let timedTimer = null;
let lastBounds = { x: 0, y: 0, width: 820, height: 640 };

function nextRoundId(now) {
  roundSeq += 1;
  return `${bootId}-${now}-${roundSeq}`;
}

function decodeValidPng(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith(PNG_PREFIX)) return null;
  const body = dataUrl.slice(PNG_PREFIX.length);
  if (!body || body.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(body)) return null;
  const buf = Buffer.from(body, 'base64');
  if (buf.length < 45) return null;
  if (!buf.subarray(0, 8).equals(PNG_SIG)) return null;
  if (buf.readUInt32BE(8) !== 13 || buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  if (buf.readUInt32BE(16) === 0 || buf.readUInt32BE(20) === 0) return null;
  if (!buf.subarray(buf.length - 12).equals(PNG_IEND)) return null;
  return buf;
}

function statePath() {
  return path.join(app.getPath('userData'), 'state.json');
}
function catchesDir() {
  const dir = path.join(app.getPath('userData'), 'catches');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function saveState() {
  if (!state) return;
  const target = statePath();
  const tmp = `${target}.tmp`;
  try {
    // Persist only a marker for an unfinished cast. A restart cannot resume its physics.
    const snapshot = activeRound ? { ...state, sport: { ...state.sport, interrupted: true } } : state;
    fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2), 'utf8');
    fs.renameSync(tmp, target);
  } catch (err) {
    console.error('[state] save failed', err);
  }
}

function registerProtocol() {
  protocol.handle('app', (request) => {
    const url = new URL(request.url);
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const filePath = path.join(APP_DIR, rel);
    if (!filePath.startsWith(APP_DIR)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(filePath).toString());
  });
}

function createWindow() {
  const { x, y, width, height } = screen.getPrimaryDisplay().workArea;

  win = new BrowserWindow({
    x, y,
    width,
    height,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: !isWindows,
    maximizable: false,
    fullscreenable: false,
    movable: false,
    skipTaskbar: true,
    backgroundColor: '#00000000',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
      spellcheck: false,
    },
  });

  win.setAlwaysOnTop(state.onTop, 'floating');
  if (!isWindows) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });
  lastBounds = win.getBounds();
  win.loadURL('app://local/index.html');

  win.once('ready-to-show', () => {
    syncWindowVisibility();
    console.log('[window] ready-to-show; visible=', win.isVisible(), win.getBounds());
  });

  win.webContents.on('did-finish-load', () => {
    console.log('[window] did-finish-load');
  });

  win.webContents.on('render-process-gone', (_e, details) => {
    console.error('[renderer gone]', details);
  });
  win.webContents.on('console-message', (_e, level, message, line, sourceId) => {
    console.log(`[renderer:${level}] ${message} (${sourceId}:${line})`);
  });

  if (hiddenTest) {
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          await win.webContents.executeJavaScript('document.body.dataset.ready || "no-ready"').then((v) => console.log('[qa] ready=', v));
          if (process.env.PET_PROBE) {
            const diag = await win.webContents.executeJavaScript(`(() => {
              const p = window.__pet;
              if (!p) return 'no __pet';
              const r = p.renderer;
              const v2 = new p.THREE.Vector2();
              const sz = r.getSize(v2);
              return JSON.stringify({
                triangles: r.info.render.triangles,
                calls: r.info.render.calls,
                size: [sz.x, sz.y],
                pixelRatio: r.getPixelRatio(),
                pivot: p.fish.pivot.position.toArray(),
                scale: p.fish.scalePx,
                pos: [p.fish.pos.x, p.fish.pos.y],
                heading: p.fish.heading,
                origin: [p.view.origin.x, p.view.origin.y],
                view: [p.view.w, p.view.h],
                cam: [p.camera.left, p.camera.right, p.camera.top, p.camera.bottom],
                camPos: p.camera.position.toArray(),
                meshPos: p.fish.mesh ? p.fish.mesh.position.toArray() : null,
                meshScale: p.fish.mesh ? p.fish.mesh.scale.toArray() : null,
                mat: p.fish.mesh ? p.fish.mesh.material.type : null,
                visible: p.fish.pivot.visible,
                mode: p.game.mode,
                state: p.game.state,
                lurePhase: p.game.lurePhase,
                tension: p.game.fight ? p.game.fight.tension : null,
                line: p.game.fight ? p.game.fight.line : null,
                catches: p.game.settings ? (p.game.settings.catches || []).length : null
              });
            })()`);
            console.log('[probe]', diag);
          }
          if (process.env.PET_SCRIPT) {
            try {
              const code = fs.readFileSync(process.env.PET_SCRIPT, 'utf8');
              const out = await win.webContents.executeJavaScript(code, true);
              console.log('[qa] script=', JSON.stringify(out));
            } catch (err) {
              console.error('[qa] script failed', err);
            }
          }
          console.log('[qa] visible=', win.isVisible(), 'bounds=', JSON.stringify(win.getBounds()));
          const img = await win.webContents.capturePage();
          fs.writeFileSync(process.env.PET_CAPTURE, img.toPNG());
          console.log('[qa] captured', process.env.PET_CAPTURE, JSON.stringify(img.getSize()));
        } catch (err) {
          console.error('[qa] capture failed', err);
        }
        if (process.env.PET_EXIT) app.quit();
      }, Number(process.env.PET_CAPTURE_DELAY || 5000));
    });
  }
}

function openAlbum() {
  if (albumWindow && !albumWindow.isDestroyed()) { albumWindow.focus(); return; }
  const { width,height }=screen.getPrimaryDisplay().workArea;
  albumWindow=new BrowserWindow({
    width:Math.min(width,972),height:Math.min(height,850),minWidth:420,minHeight:370,
    title:'鱼获册',frame:false,transparent:true,backgroundColor:'#00000000',
    hasShadow:false,show:false,fullscreenable:false,resizable:!isWindows,
    webPreferences:{preload:path.join(__dirname,'album-preload.cjs'),contextIsolation:true,sandbox:true},
  });
  if (isWindows) {
    syncWindowVisibility();
  } else {
    albumWindow.on('focus', () => win?.setAlwaysOnTop(false));
    albumWindow.on('blur', () => win?.setAlwaysOnTop(state.onTop, 'floating'));
  }
  albumWindow.once('ready-to-show',()=>{ if (!hiddenTest) albumWindow?.show(); });
  albumWindow.on('closed', () => {
    albumWindow = null;
    win?.setAlwaysOnTop(state.onTop, 'floating');
    if (isWindows) syncWindowVisibility();
  });
  albumWindow.loadURL('app://local/album.html');
}

function openPicker() {
  if (pickerWindow && !pickerWindow.isDestroyed()) {
    if (!hiddenTest) pickerWindow.show();
    pickerWindow.focus();
    return;
  }
  const { width, height } = screen.getPrimaryDisplay().workArea;
  pickerWindow = new BrowserWindow({
    width: Math.min(width, 420),
    height: Math.min(height, 610),
    useContentSize: true,
    title: '选择桌面鱼',
    frame: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    backgroundColor: '#f7f4ee',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'picker-preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  pickerWindow.setAlwaysOnTop(true, 'pop-up-menu');
  pickerWindow.once('ready-to-show', () => {
    if (!hiddenTest) pickerWindow?.show();
  });
  pickerWindow.on('closed', () => {
    pickerWindow = null;
  });
  pickerWindow.loadURL('app://local/picker.html');
}

function aliveSpecies(now = Date.now()) {
  return state.visibleSpecies.filter(id => lifeStatus(state.school[id], now).kind !== 'dead');
}

function anglerSnapshot(tab) {
  const snap = {
    species: { ...SPECIES },
    lures: { ...LURES },
    visibleSpecies: [...state.visibleSpecies],
    aliveSpecies: aliveSpecies(),
    lure: state.lure,
    mode: state.mode,
    sport: state.sport,
  };
  if (tab !== undefined) snap.tab = tab;
  return snap;
}

function notifyAngler(tab) {
  if (anglerWindow && !anglerWindow.isDestroyed()) {
    anglerWindow.webContents.send('angler:state', anglerSnapshot(tab));
  }
}

function openAngler(tab = 'tackle') {
  const targetTab = ANGLER_TABS.has(tab) ? tab : 'tackle';
  anglerTab = targetTab;
  if (anglerWindow && !anglerWindow.isDestroyed()) {
    if (!hiddenTest) anglerWindow.show();
    anglerWindow.focus();
    notifyAngler(targetTab);
    return;
  }
  const { width, height } = screen.getPrimaryDisplay().workArea;
  anglerWindow = new BrowserWindow({
    width: Math.min(width, 860),
    height: Math.min(height, 660),
    minWidth: Math.min(width, 360),
    minHeight: Math.min(height, 440),
    useContentSize: true,
    title: '路亚中心',
    frame: false,
    resizable: true,
    fullscreenable: false,
    alwaysOnTop: true,
    backgroundColor: '#f7f4ee',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'angler-preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  anglerWindow.setAlwaysOnTop(true, 'pop-up-menu');
  anglerWindow.once('ready-to-show', () => {
    if (!hiddenTest) anglerWindow?.show();
  });
  anglerWindow.on('closed', () => {
    anglerWindow = null;
  });
  anglerWindow.loadURL('app://local/angler.html');
}

async function readSpread(index) {
  const total=Math.max(1,Math.ceil(state.catches.length/4));
  const page=index===null ? total-1 : Math.min(total-1,Math.max(0,index));
  const entries=state.catches.slice(page*4,page*4+4);
  const root=catchesDir();
  const cards=await Promise.all(entries.map(async entry=>{
    const name = photoName(entry);
    if (!name) return null;
    try {
      const data=await fs.promises.readFile(path.join(root,name));
      const info = entry.info || {};
      const species = known(info.species) ? info.species : 'bass';
      return {
        image: `data:image/png;base64,${data.toString('base64')}`, date: info.date,
        species, speciesName: SPECIES[species], length: info.length, weight: info.weight,
        legacy: !!info.legacy || !info.species,
      };
    } catch { return null; }
  }));
  return { page,total,cards };
}

function createTray() {
  const icon = isWindows ? 'HappyBass.ico' : 'BassTrayTemplate.png';
  const img = nativeImage.createFromPath(path.join(APP_DIR, 'assets', icon));
  if (!isWindows) img.setTemplateImage(true);
  tray = new Tray(img);
  tray.setToolTip(PRODUCT_NAME);
  refreshTray();
}

function fishMenuStatus() {
  const now = Date.now();
  return state.visibleSpecies.map((id) => {
    const status = lifeStatus(state.school[id], now);
    const detail = status.minutes ? `${status.label} ${status.minutes} 分钟` : status.label;
    const text = `${SPECIES[id]}　·　饱腹 ${Math.ceil(status.value)}/100　·　${detail}`;
    return { id, text, alive: status.kind !== 'dead' };
  });
}

function syncWindowVisibility() {
  if (!win || win.isDestroyed()) return;
  if (hiddenTest || state.hidden || (isWindows && albumWindow)) win.hide();
  else win.showInactive();
}

function selectMember(id) {
  if (selectFish(state, id)) publishFish();
}

function cancelActiveRound(now = Date.now()) {
  const had = !!(pendingCast || activeRound);
  if (activeRound) send('pet:command', { type: 'cancel-round', round: activeRound.id });
  pendingCast = null;
  activeRound = null;
  if (!had) return false;
  return !!sport.cancelRound(state, now);
}

function syncTimedChallenge(now = Date.now()) {
  if (typeof clearTimeout === 'function' && timedTimer) {
    clearTimeout(timedTimer);
    timedTimer = null;
  }
  const ch = state?.sport?.challenge;
  if (!ch || ch.kind !== 'timed' || ch.status !== 'active' || !Number.isFinite(ch.endsAt)) return;
  if (typeof setTimeout !== 'function') return;
  const delay = Math.max(1, Math.min(ch.endsAt - now, 2147483647));
  timedTimer = setTimeout(() => {
    timedTimer = null;
    if (tickState(Date.now())) publishFish();
  }, delay);
  timedTimer?.unref?.();
}

function tickState(now = Date.now()) {
  const deadChanged = recordDeaths(state, now);
  let canceled = false;
  if (deadChanged && (state.mode !== 'lure' || (activeRound?.hookedSpecies && lifeStatus(state.school[activeRound.hookedSpecies], now).kind === 'dead'))) {
    canceled = cancelActiveRound(now);
  }
  const tickChanged = !!sport.tick(state, now);
  return deadChanged || canceled || tickChanged;
}

function restock(id) {
  const now = Date.now();
  if (replaceFish(state, id, now)) {
    cancelActiveRound(now);
    sport.tick(state, now);
    publishFish();
    syncWindowVisibility();
  }
}

function startFreeFishing() {
  const now = Date.now();
  if (!aliveSpecies(now).length) return;
  let changed = false;
  if (state.sport?.challenge) {
    const res = sport.command(state, { type: 'stop' }, now);
    if (res?.ok) changed = true;
  }
  if (state.mode !== 'lure') {
    patchState({ mode: 'lure' });
    return;
  }
  if (changed) {
    cancelActiveRound(now);
    publishFish();
  }
}

function resetSchool() {
  if (cancelActiveRound(Date.now())) publishFish();
  send('pet:command', { type: 'reset' });
}

function buildTackleSubmenu(alive) {
  const seen = new Set();
  const makeItem = (id) => ({
    label: LURES[id],
    type: 'checkbox',
    enabled: alive,
    checked: state.mode === 'lure' && state.lure === id,
    click: () => setMode('lure', { lure: id }),
  });
  const items = [];
  for (const group of LURE_GROUPS) {
    const ids = group.ids.filter(id => Object.hasOwn(LURES, id));
    if (!ids.length) continue;
    ids.forEach(id => seen.add(id));
    items.push({ label: group.label, submenu: ids.map(makeItem) });
  }
  const extra = Object.keys(LURES).filter(id => !seen.has(id));
  if (extra.length) {
    items.push({ label: '其他拟饵', submenu: extra.map(makeItem) });
  }
  return items;
}

function buildLureMenu(alive) {
  const lureLabel = LURES[state.lure] || state.lure;
  return [
    { label: '路亚中心…', click: () => openAngler('tackle') },
    {
      label: `自由作钓（${lureLabel}）`,
      type: 'checkbox',
      enabled: alive,
      checked: state.mode === 'lure' && state.sport?.challenge?.status !== 'active',
      click: startFreeFishing,
    },
    { label: '拟饵盒', submenu: buildTackleSubmenu(alive) },
    { type: 'separator' },
    { label: '装备管理…', click: () => openAngler('gear') },
    { label: '挑战模式…', click: () => openAngler('challenge') },
    { label: '战绩与图鉴…', click: () => openAngler('stats') },
    { label: '操作教学…', click: () => openAngler('guide') },
    { type: 'separator' },
    { label: '结束作钓', enabled: state.mode === 'lure', click: () => setMode('tease') },
  ];
}

function buildMenu(rows = fishMenuStatus()) {
  const selected = state.activeSpecies;
  const selectedName = SPECIES[selected];
  const alive = rows.some(row => row.alive);
  const canReplace = !!rows.find(row => row.id === selected)?.alive;
  const template = [
    { label: `选择桌面鱼…（${rows.length}/${Object.keys(SPECIES).length}）`, click: openPicker },
    { type: 'separator' },
    { label: '鱼群状态　·　选择要管理的鱼', enabled: false },
    ...rows.map(({id, text}) => ({
      label: text, type: 'radio', checked: id === selected, click: () => selectMember(id),
    })),
    { type: 'separator' },
    { label: '巡游', type: 'checkbox', checked: state.mode === 'tease',
      click: () => setMode('tease') },
    { label: '喂食', enabled: alive, submenu: Object.entries(FEED_FISH).map(([id, food]) => ({
      label: food.label, type: 'radio', checked: state.mode === 'feed' && state.feedKind === id,
      click: () => setMode('feed', { feedKind: id }),
    })) },
    { label: '路亚', submenu: buildLureMenu(alive) },
    canReplace ? {
      label: `更换${selectedName}`, submenu: [
        { label: '仅重置这条鱼的成长进度', enabled: false },
        { label: `投放新的${selectedName}`, click: () => restock(selected) },
      ],
    } : { label: `补放${selectedName}`, click: () => restock(selected) },
    { label: '鱼获册…', click: openAlbum },
    { type: 'separator' },
    { label: '常显鱼名', type: 'checkbox', checked: state.showNames, click: () => patchState({ showNames: !state.showNames }) },
    { label: '静音', type: 'checkbox', checked: state.muted, click: () => patchState({ muted: !state.muted }) },
    { label: '置顶', type: 'checkbox', checked: state.onTop, click: () => patchState({ onTop: !state.onTop }) },
    { label: '隐藏', type: 'checkbox', checked: state.hidden, click: () => patchState({ hidden: !state.hidden }) },
    { label: '重排鱼群', click: resetSchool },
    { type: 'separator' },
    { label: PRODUCT_NAME, enabled: false },
    { label: '退出', click: () => app.quit() },
  ];
  return Menu.buildFromTemplate(template);
}

function refreshTray(rows = fishMenuStatus()) {
  if (!tray) return;
  tray.setContextMenu(buildMenu(rows));
  menuStatus = rows.map(row => row.text).join('|');
}

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function setMode(mode, options = {}) {
  if (state.mode === mode && Object.entries(options).every(([key,value]) => state[key] === value)) return;
  patchState({ ...options, mode });
}

function publishFish() {
  saveState();
  refreshTray();
  send('pet:state', state);
  notifyAngler();
  syncTimedChallenge();
}

function patchState(patch) {
  const now = Date.now();
  const { mode, lure, hidden, onTop } = state;
  const prevVisible = state.visibleSpecies.join(',');
  updateSettings(state, patch, now);
  const visibleChanged = prevVisible !== state.visibleSpecies.join(',');
  if (mode !== state.mode || lure !== state.lure || visibleChanged) {
    cancelActiveRound(now);
  }
  if (visibleChanged) {
    sport.tick(state, now);
  }
  if (hidden !== state.hidden) syncWindowVisibility();
  if (onTop !== state.onTop) win?.setAlwaysOnTop(state.onTop, 'floating');
  publishFish();
}

function windowGeometry() {
  const display = screen.getPrimaryDisplay();
  return { bounds: lastBounds, display: display.bounds, workArea: display.workArea, dpr: display.scaleFactor };
}

function updateWindowGeometry() {
  if (!win || win.isDestroyed()) return;
  const geometry = windowGeometry();
  const area = geometry.workArea;
  if (Object.keys(area).some(key => area[key] !== lastBounds[key])) {
    win.setBounds(area, false);
    lastBounds = win.getBounds();
  }
  send('window:bounds', { ...geometry, bounds: lastBounds, dragPosition: null });
}

// One physical cast can attract several fish. Only the winner can be hooked.
function beginSchoolCast(ids) {
  const casts = {};
  if (state.mode !== 'lure' || !Array.isArray(ids)) return casts;
  const now = Date.now();
  const canceled = cancelActiveRound(now);
  const round = nextRoundId(now);
  for (const id of new Set(ids)) {
    if (!isVisible(state, id)) continue;
    const fish = state.school[id];
    const cast = beginCast(fish, now, state.lure);
    if (!cast) continue;
    fish.castLure = state.lure;
    casts[id] = { ...cast, species: id, round };
  }
  const eligibleIds = Object.keys(casts);
  if (eligibleIds.length) {
    pendingCast = casts;
    activeRound = { id: round, species: new Set(eligibleIds), hookedSpecies: null };
    sport.onCast(state, round, state.lure, now);
    publishFish();
  } else if (canceled) {
    publishFish();
  }
  return casts;
}

function wireIpc() {
  const fromPet = event => !!win && event.sender === win.webContents;
  const fromPicker = event => !!pickerWindow && !pickerWindow.isDestroyed() && event.sender === pickerWindow.webContents;
  const fromAngler = event => !!anglerWindow && !anglerWindow.isDestroyed() && event.sender === anglerWindow.webContents;
  ipcMain.on('menu:fish', (event, id) => {
    if (!fromPet(event)) return;
    selectMember(id);
    buildMenu().popup({ window: win });
  });
  ipcMain.on('fish:select', (event, id) => {
    if (fromPet(event)) selectMember(id);
  });
  ipcMain.handle('settings:get', () => {
    if (tickState(Date.now())) publishFish();
    return state;
  });
  ipcMain.on('fish:replace', (event, id = state.activeSpecies) => {
    if (!fromPet(event) || !isVisible(state, id)) return;
    if (lifeStatus(state.school[id]).kind === 'dead') restock(id);
  });
  ipcMain.handle('school:cast', (event, ids = state.visibleSpecies) => {
    return fromPet(event) ? beginSchoolCast(ids) : {};
  });
  ipcMain.handle('fish:cast', (event, id = state.activeSpecies) => {
    if (!fromPet(event) || !isVisible(state, id)) return null;
    return beginSchoolCast([id])[id] || null;
  });
  ipcMain.handle('fish:hook', (event, cast, id = cast?.species ?? state.activeSpecies) => {
    if (!fromPet(event) || !isVisible(state, id) || state.mode !== 'lure') return false;
    const eligible = pendingCast?.[id];
    if (!eligible || !activeRound || eligible.round !== activeRound.id || !cast ||
        eligible.fishId !== cast.fishId || eligible.number !== cast.number ||
        cast.round !== eligible.round) return false;
    const now = Date.now();
    if (!registerHook(state.school[id], cast, eligible.lure, now, state.sport?.gear?.hook)) return false;
    pendingCast = null;
    activeRound.hookedSpecies = id;
    sport.onEvent(state, { type: 'hook', round: eligible.round, species: id }, now);
    publishFish();
    return true;
  });
  ipcMain.on('sport:event', (event, raw) => {
    if (!fromPet(event) || state.mode !== 'lure') return;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
    const type = raw.type;
    if (typeof type !== 'string' || !RENDERER_SPORT_EVENTS.has(type)) return;
    if (!activeRound || typeof raw.round !== 'string' || raw.round !== activeRound.id) return;

    const now = Date.now();
    const payload = { type, round: activeRound.id };

    if (type === 'bite') {
      if (activeRound.hookedSpecies !== null) return;
      if (typeof raw.species !== 'string' || !activeRound.species.has(raw.species) || !isVisible(state, raw.species)) return;
      payload.species = raw.species;
    } else if (type === 'miss') {
      if (activeRound.hookedSpecies !== null) return;
    } else if (type === 'escaped') {
      if (activeRound.hookedSpecies !== null) {
        if (raw.species !== undefined && raw.species !== activeRound.hookedSpecies) return;
        payload.species = activeRound.hookedSpecies;
      } else if (raw.species !== undefined) {
        if (typeof raw.species !== 'string' || !activeRound.species.has(raw.species) || !isVisible(state, raw.species)) return;
        payload.species = raw.species;
      }
      if (typeof raw.fightMs === 'number' && Number.isFinite(raw.fightMs) && raw.fightMs >= 0) {
        payload.fightMs = raw.fightMs;
      }
    } else if (type === 'broken') {
      if (activeRound.hookedSpecies === null) return;
      if (raw.species !== undefined && raw.species !== activeRound.hookedSpecies) return;
      payload.species = activeRound.hookedSpecies;
      if (typeof raw.fightMs === 'number' && Number.isFinite(raw.fightMs) && raw.fightMs >= 0) {
        payload.fightMs = raw.fightMs;
      }
    } else if (type === 'land') {
      if (activeRound.hookedSpecies === null) return;
      if (raw.species !== undefined && raw.species !== activeRound.hookedSpecies) return;
      payload.species = activeRound.hookedSpecies;
      if (typeof raw.weight === 'number' && Number.isFinite(raw.weight) && raw.weight >= 0) {
        payload.weight = raw.weight;
      }
      if (typeof raw.length === 'number' && Number.isFinite(raw.length) && raw.length >= 0) {
        payload.length = raw.length;
      }
      if (typeof raw.fightMs === 'number' && Number.isFinite(raw.fightMs) && raw.fightMs >= 0) {
        payload.fightMs = raw.fightMs;
      }
      if (typeof raw.perfect === 'boolean') {
        payload.perfect = raw.perfect;
      }
    }

    const changed = !!sport.onEvent(state, payload, now);
    if (changed && TERMINAL_SPORT_EVENTS.has(type)) {
      pendingCast = null;
      activeRound = null;
    }
    if (changed) publishFish();
  });
  ipcMain.handle('fish:feed', (event, kind, id = state.activeSpecies) => {
    if (!fromPet(event) || !isVisible(state, id) || state.mode !== 'feed' ||
        !feedFish(state.school[id], Date.now(), kind)) return false;
    publishFish();
    return true;
  });
  ipcMain.on('settings:patch', (event, patch) => {
    if (fromPet(event)) patchState(patch);
  });
  ipcMain.handle('angler:read', (event) => {
    if (!fromAngler(event)) return null;
    if (tickState(Date.now())) publishFish();
    return anglerSnapshot(anglerTab);
  });
  ipcMain.handle('angler:cmd', (event, cmd) => {
    if (!fromAngler(event)) return { ok: false, error: '未授权的窗口' };
    if (!cmd || typeof cmd !== 'object' || Array.isArray(cmd) || typeof cmd.type !== 'string') {
      return { ok: false, error: '无效指令' };
    }
    const now = Date.now();
    if (tickState(now)) publishFish();

    if (cmd.type === 'gear') {
      if (!cmd.gear || typeof cmd.gear !== 'object' || Array.isArray(cmd.gear)) {
        return { ok: false, error: '无效装备参数' };
      }
      const res = sport.command(state, { type: 'gear', gear: cmd.gear }, now);
      if (!res?.ok) return { ok: false, error: res?.error || '装备保存失败' };
      cancelActiveRound(now);
      publishFish();
      return { ok: true };
    }
    if (cmd.type === 'start') {
      if (typeof cmd.kind !== 'string' || !cmd.kind) {
        return { ok: false, error: '无效挑战类型' };
      }
      if (cmd.target !== undefined && typeof cmd.target !== 'string') {
        return { ok: false, error: '无效目标鱼种' };
      }
      if (cmd.lure !== undefined && typeof cmd.lure !== 'string') {
        return { ok: false, error: '无效拟饵' };
      }
      if (!aliveSpecies(now).length) {
        return { ok: false, error: '当前没有可作钓的活鱼' };
      }
      const clean = { type: 'start', kind: cmd.kind };
      if (cmd.target !== undefined) clean.target = cmd.target;
      if (cmd.lure !== undefined) clean.lure = cmd.lure;
      const res = sport.command(state, clean, now);
      if (!res?.ok) return { ok: false, error: res?.error || '无法开始挑战' };
      // The sport module has already retired the previous cast.
      if (activeRound) send('pet:command', { type: 'cancel-round', round: activeRound.id });
      pendingCast = null;
      activeRound = null;
      state.mode = 'lure';
      publishFish();
      return { ok: true };
    }
    if (cmd.type === 'stop') {
      const res = sport.command(state, { type: 'stop' }, now);
      if (!res?.ok) return { ok: false, error: res?.error || '退出挑战失败' };
      cancelActiveRound(now);
      if (aliveSpecies(now).length) state.mode = 'lure';
      publishFish();
      return { ok: true };
    }
    if (cmd.type === 'lure') {
      if (typeof cmd.lure !== 'string' || !Object.hasOwn(LURES, cmd.lure)) {
        return { ok: false, error: '未知拟饵' };
      }
      if (!aliveSpecies(now).length) {
        return { ok: false, error: '当前没有可作钓的活鱼' };
      }
      setMode('lure', { lure: cmd.lure });
      return { ok: true };
    }
    if (cmd.type === 'end') {
      setMode('tease');
      return { ok: true };
    }
    return { ok: false, error: '未知指令' };
  });
  ipcMain.on('angler:close', (event) => {
    if (fromAngler(event)) anglerWindow.close();
  });
  ipcMain.handle('picker:get', (event) => {
    if (!fromPicker(event)) return null;
    return {
      species: SPECIES,
      visibleSpecies: [...state.visibleSpecies],
      activeSpecies: state.activeSpecies,
    };
  });
  ipcMain.handle('picker:apply', (event, ids) => {
    if (!fromPicker(event)) return false;
    const next = normalizeVisible(ids);
    if (!next) return false;
    patchState({ visibleSpecies: next, hidden: false });
    syncWindowVisibility();
    pickerWindow?.close();
    return true;
  });
  ipcMain.on('picker:close', (event) => {
    if (fromPicker(event)) pickerWindow.close();
  });

  ipcMain.on('mouse:ignore', (_e, ignore) => {
    if (!win || win.isDestroyed()) return;
    win.setIgnoreMouseEvents(!!ignore, { forward: true });
  });

  ipcMain.handle('catch:save', (event, payload) => {
    if (!fromPet(event)) return { ok: false, error: '未授权的窗口' };
    try {
      const buf = decodeValidPng(payload?.png);
      if (!buf) return { ok: false, error: '无效的PNG图片' };
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const file = path.join(catchesDir(), `${stamp}.png`);
      fs.writeFileSync(file, buf);
      state.catches.push({ at: Date.now(), info: payload && payload.info ? payload.info : null, file });
      state.lastCatchAt = Date.now();

      saveState();
      refreshTray();
      return { ok: true, count: state.catches.length, file };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });

  ipcMain.on('app:quit', () => app.quit());
  ipcMain.handle('album:spread', (event,index) => {
    if (event.sender!==albumWindow?.webContents || (index!==null && !Number.isSafeInteger(index))) return null;
    return readSpread(index);
  });

  ipcMain.on('album:close', event=>{
    if (event.sender===albumWindow?.webContents) albumWindow.close();
  });

  ipcMain.handle('catch:region', async (event, rect) => {
    if (!fromPet(event) || !win || win.isDestroyed()) return null;
    try {
      const img = await win.webContents.capturePage({
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      });
      const sized = img.resize({ width: 320, height: 320, quality: 'best' });
      return sized.toDataURL();
    } catch (err) {
      console.error('[catch] region failed', err);
      return null;
    }
  });

  ipcMain.handle('qa:capture', async (_e, filePath) => {
    if (!win) return null;
    const img = await win.webContents.capturePage();
    fs.writeFileSync(filePath, img.toPNG());
    return filePath;
  });

  ipcMain.handle('qa:input', async (_e, event) => {
    if (!win || !event) return false;
    const type = event.type;
    if (type === 'move') {
      win.webContents.sendInputEvent({ type: 'mouseMove', x: event.x, y: event.y });
    } else if (type === 'down') {
      win.webContents.sendInputEvent({ type: 'mouseDown', x: event.x, y: event.y, button: 'left', clickCount: 1 });
    } else if (type === 'up') {
      win.webContents.sendInputEvent({ type: 'mouseUp', x: event.x, y: event.y, button: 'left', clickCount: 1 });
    }
    return true;
  });

  ipcMain.handle('qa:ready', windowGeometry);
}

// The original app keeps its own save and photos. Import copies only on first use.
const appData = app.getPath('appData');
const userData = testDir || path.join(appData, PRODUCT_NAME);
const legacyDirs = testDir ? [] : ['开心鲈鲈-路亚增强版', '开心鲈鲈-五鱼版', '鲈鲈', '鲈鲈试玩版'].map(name => path.join(appData, name));
fs.mkdirSync(userData, { recursive: true });
app.setPath('userData', userData);
app.setPath('sessionData', userData);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', syncWindowVisibility);

  app.whenReady().then(() => {
    app.dock && app.dock.hide();
    state = loadSchool(userData, legacyDirs);
    tickState(Date.now());
    saveState();
    syncTimedChallenge();
    setInterval(() => {
      if (tickState(Date.now())) publishFish();
      else {
        const rows = fishMenuStatus();
        if (tray && rows.map(row => row.text).join('|') !== menuStatus) refreshTray(rows);
      }
    }, 5000).unref();
    registerProtocol();
    wireIpc();
    createTray();
    createWindow();
    if (state.needsPicker && !testDir) openPicker();
    screen.on('display-metrics-changed', () => updateWindowGeometry());
    screen.on('display-added', () => updateWindowGeometry());
    screen.on('display-removed', () => updateWindowGeometry());
  });

  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => {
    if (typeof clearTimeout === 'function' && timedTimer) {
      clearTimeout(timedTimer);
      timedTimer = null;
    }
    saveState();
  });
}
