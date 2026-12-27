'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { INITIAL_FULLNESS, newFish, FEED_FISH, lifeStatus, LURES, LURE_ID } = require('./life.cjs');
const palettes = require('./skin-palettes.json');

const SPECIES = Object.freeze({
  bass: '大口黑鲈',
  smallmouth: '小口黑鲈',
  salmon: '鲑鱼',
  culter: '翘嘴',
  snakehead: '黑鱼',
  mandarin: '鳜鱼',
});
const ids = Object.keys(SPECIES);
const known = id => typeof id === 'string' && Object.hasOwn(SPECIES, id);
const isVisible = (state, id) => known(id) && Array.isArray(state?.visibleSpecies) && state.visibleSpecies.includes(id);
const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;

function normalizeVisible(list) {
  if (!Array.isArray(list) || !list.length) return null;
  for (const id of list) if (!known(id)) return null;
  const chosen = new Set(list);
  return ids.filter(id => chosen.has(id));
}

function pauseFish(fish, now) {
  if (Number.isFinite(fish.pausedAt)) return;
  if (fish.deathRecorded || lifeStatus(fish, now).kind === 'dead') return;
  fish.pausedAt = Math.max(now, fish.fedAt, fish.bornAt);
}

function resumeFish(fish, now) {
  if (!Number.isFinite(fish.pausedAt)) return;
  const delta = Math.max(0, now - fish.pausedAt);
  if (delta > 0 && !fish.deathRecorded && lifeStatus(fish, fish.pausedAt).kind !== 'dead') {
    fish.bornAt += delta;
    fish.fedAt += delta;
    if (Number.isFinite(fish.injuredAt)) fish.injuredAt += delta;
    fish.hooks = fish.hooks.map(hook => ({ ...hook, at: hook.at + delta }));
    if (fish.lureSeen) {
      fish.lureSeen = Object.fromEntries(
        Object.entries(fish.lureSeen).map(([lure, entry]) => [
          lure,
          entry && typeof entry === 'object' && Number.isFinite(entry.at) ? { ...entry, at: entry.at + delta } : entry,
        ])
      );
    }
  }
  delete fish.pausedAt;
}

function syncPaused(state, now) {
  for (const id of ids) {
    if (state.visibleSpecies.includes(id)) resumeFish(state.school[id], now);
    else pauseFish(state.school[id], now);
  }
}

function restoreFish(record, species, now) {
  if (!record || typeof record !== 'object' || !Number.isFinite(record.fedAt) ||
      !Number.isFinite(record.fullness) || !Array.isArray(record.hooks)) {
    return { ...newFish(now), species };
  }
  const fish = { ...record, species };
  if (!Number.isFinite(fish.bornAt)) fish.bornAt = fish.fedAt;
  if (!Number.isFinite(fish.seed)) fish.seed = newFish(now).seed;
  if (!fish.id) fish.id = `${fish.bornAt}-${fish.seed}`;
  fish.casts = count(fish.casts);
  fish.meals = count(fish.meals);
  fish.hooks = fish.hooks.filter(h => Number.isFinite(h?.at));
  if (!fish.lureSeen || typeof fish.lureSeen !== 'object') delete fish.lureSeen;
  if (!Number.isFinite(fish.pausedAt) || fish.pausedAt < fish.fedAt) delete fish.pausedAt;
  // Preserve the trial build's initial-fullness migration.
  if (fish.fullness === 100 && fish.fedAt === fish.bornAt && !fish.meals && !fish.casts && !fish.hooks.length) {
    fish.fullness = INITIAL_FULLNESS;
  }
  return fish;
}

function selectFish(state, id) {
  if (!isVisible(state, id) || state.fish === state.school[id]) return false;
  state.activeSpecies = id;
  // For existing clients, fish always references the selected school member.
  state.fish = state.school[id];
  return true;
}

function setVisibleSpecies(state, list, now = Date.now()) {
  const next = normalizeVisible(list);
  if (!next) return false;
  state.visibleSpecies = next;
  syncPaused(state, now);
  if (!isVisible(state, state.activeSpecies)) {
    state.activeSpecies = next[0];
    state.fish = state.school[next[0]];
  }
  recordDeaths(state, now);
  return true;
}

function updateSettings(state, patch, now = Date.now()) {
  if (!patch || typeof patch !== 'object') return;
  for (const flag of ['muted', 'onTop', 'hidden', 'showNames']) {
    if (typeof patch[flag] === 'boolean') state[flag] = patch[flag];
  }
  if (['tease', 'feed', 'lure'].includes(patch.mode)) state.mode = patch.mode;
  if (['small', 'standard', 'large'].includes(patch.size)) state.size = patch.size;
  if (typeof patch.lure === 'string' && Object.hasOwn(LURES, patch.lure)) state.lure = patch.lure;
  if (typeof patch.feedKind === 'string' && Object.hasOwn(FEED_FISH, patch.feedKind)) state.feedKind = patch.feedKind;
  if (patch.visibleSpecies !== undefined) setVisibleSpecies(state, patch.visibleSpecies, now);
  selectFish(state, patch.activeSpecies);
}

function recordDeaths(state, now = Date.now()) {
  let changed = false;
  const visible = state.visibleSpecies;
  for (const id of visible) {
    const fish = state.school[id];
    if (fish.deathRecorded || lifeStatus(fish, now).kind !== 'dead') continue;
    fish.deathRecorded = true;
    state.deathCounts[id]++;
    state.deathCount++;
    changed = true;
  }
  if (state.mode !== 'tease' && visible.every(id => lifeStatus(state.school[id], now).kind === 'dead')) {
    state.mode = 'tease';
    changed = true;
  }
  return changed;
}

function replaceFish(state, id, now = Date.now()) {
  if (!isVisible(state, id)) return false;
  recordDeaths(state, now);
  const previous = state.school[id];
  const fish = { ...newFish(now), species: id };
  if (fish.tone === previous.tone) {
    fish.tone = (fish.tone + 1 + Math.floor(Math.random() * (palettes.length - 1))) % palettes.length;
  }
  state.school[id] = fish;
  selectFish(state, id);
  state.hidden = false;
  return true;
}

function photoName(entry) {
  const name = path.basename(typeof entry?.file === 'string' ? entry.file : '');
  return /^\d{4}-[\dTZ-]+\.png$/i.test(name) ? name : '';
}

function carryOver(entry, oldDir, dataDir) {
  const name = photoName(entry);
  const file = name ? path.join(dataDir, 'catches', name) : '';
  if (oldDir && name) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.copyFileSync(path.join(oldDir, 'catches', name), file, fs.constants.COPYFILE_EXCL);
    } catch (error) {
      // Keep historical stats even if a photo has been removed from the old album.
      if (error.code !== 'EEXIST') console.warn('[album] could not import', name, error.code);
    }
  }
  const info = { ...entry.info };
  if (!known(info.species)) {
    info.species = 'bass';
    info.legacy = true;
  }
  info.speciesName = SPECIES[info.species];
  return { ...entry, file, info };
}

function loadSchool(dataDir, legacyDirs = [], now = Date.now()) {
  const ownPath = path.join(dataDir, 'state.json');
  const oldDir = !fs.existsSync(ownPath) && legacyDirs.find(dir => fs.existsSync(path.join(dir, 'state.json')));
  const source = oldDir ? path.join(oldDir, 'state.json') : ownPath;
  let parsed = {};
  try {
    const input = JSON.parse(fs.readFileSync(source, 'utf8').replace(/^\uFEFF/, ''));
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new SyntaxError('Invalid save');
    parsed = input;
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('[school] could not read save', error.message);
      if (!oldDir) fs.copyFileSync(ownPath, `${ownPath}.corrupt.${Date.now()}`);
    }
  }
  const savedVisible = normalizeVisible(parsed.visibleSpecies);
  const fallbackSpecies = known(parsed.activeSpecies) ? parsed.activeSpecies : 'bass';
  const catches = Array.isArray(parsed.catches) ? parsed.catches.filter(Boolean).map(c => carryOver(c, oldDir, dataDir)) : [];
  const sport = require('./sport.cjs');
  const state = {
    mode: 'tease', feedKind: 'small', size: 'standard', muted: false,
    onTop: true, hidden: false, showNames: false, lure: LURE_ID,
    visibleSpecies: savedVisible || [fallbackSpecies],
    school: {}, deathCounts: {}, deathCount: 0,
    catches,
    lastCatchAt: count(parsed.lastCatchAt),
    sport: sport.restore(oldDir && path.basename(oldDir)!=='开心鲈鲈-路亚增强版' ? undefined : parsed.sport, catches),
  };
  for (const id of ids) {
    const legacy = id === 'bass' && !parsed.school ? parsed.fish : undefined;
    state.school[id] = restoreFish(parsed.school?.[id] ?? legacy, id, now);
    state.deathCounts[id] = count(parsed.deathCounts?.[id] ?? (id === 'bass' ? parsed.deathCount : 0));
    state.deathCount += state.deathCounts[id];
  }
  syncPaused(state, now);
  selectFish(state, state.visibleSpecies[0]);
  updateSettings(state, parsed, now);
  if (oldDir) {
    state.hidden = false;
    state.mode = 'tease';
  }
  recordDeaths(state, now);
  Object.defineProperty(state, 'needsPicker', { value: !savedVisible, enumerable: false, configurable: true });
  return state;
}

module.exports = {
  SPECIES,
  known,
  isVisible,
  normalizeVisible,
  setVisibleSpecies,
  loadSchool,
  replaceFish,
  selectFish,
  recordDeaths,
  updateSettings,
  photoName,
};
