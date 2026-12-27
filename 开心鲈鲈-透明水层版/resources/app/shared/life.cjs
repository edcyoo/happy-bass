'use strict';
const SKIN_COUNT = require('./skin-palettes.json').length;

const DAY = 86_400_000;
const FEED_FISH = Object.freeze({
  small: Object.freeze({label:'小鱼', lengthScale:1, gain:5}),
  large: Object.freeze({label:'大鱼', lengthScale:2, gain:20}),
});
const MINUTE = 60_000;
const HOOK_WINDOW = 30 * MINUTE;
const LURE_ID = 'jig-paddle-tail';
const LURES = Object.freeze({
  [LURE_ID]: '铅头钩+T尾',
  'jig-curly-tail': '铅头钩+卷尾',
  minnow: '米诺',
  wacky: '面条虫',
  vib: 'VIB',
  frog: '雷蛙', popper: '波爬', pencil: '铅笔', spoon: '亮片',
  spinner: '旋转亮片', chatter: '胡须佬', texas: '德州钓组', swimbait: '大型泳饵',
});
const GREEN_LOW = .304;
const GREEN_HIGH = .696;
function canTakeLure(fish, lure, now = Date.now()) {
  const status = lifeStatus(fish, now);
  return Object.hasOwn(LURES, lure) && (status.recovery > 0 || status.kind === 'injured' && lure === 'wacky');
}
const mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
const roll = (seed) => (Math.imul(seed ^ 0x517cc1b7, 1664525) >>> 0) / 4294967296;

const INITIAL_FULLNESS = 20;

function newFish(now = Date.now(), seed = Math.floor(Math.random() * 0x7fffffff), fullness = INITIAL_FULLNESS) {
  return { id: `${now}-${seed}`, seed, tone: seed % SKIN_COUNT, bornAt: now, fedAt: now, fullness, meals: 0, casts: 0, hooks: [], injuredAt: null };
}

function fullnessAt(fish, now = Date.now()) {
  const days = Math.max(0, now - fish.fedAt) / DAY;
  const start = fish.fullness;
  const first = Math.min(start, 15);
  const last = Math.min(first, 5);
  if (days < 7) return mix(start, first, days / 7);
  if (days < 13.75) return mix(first, last, (days - 7) / 6.75);
  return mix(last, 0, (days - 13.75) / .25);
}

function lifeStatus(fish, now = Date.now()) {
  const value = fullnessAt(fish, now);
  if (now - fish.fedAt >= 14 * DAY) return { kind: 'dead', label: '已饿死', value: 0, recovery: 0 };
  if (fish.injuredAt != null) {
    const elapsed = now - fish.injuredAt;
    if (elapsed < 60 * MINUTE) return { kind: 'injured', label: '养伤中', value, recovery: 0, minutes: Math.ceil((60 * MINUTE - elapsed) / MINUTE) };
    if (elapsed < 90 * MINUTE) return { kind: 'recovering', label: '恢复中', value, recovery: mix(.35, 1, (elapsed - 60 * MINUTE) / (30 * MINUTE)), minutes: Math.ceil((90 * MINUTE - elapsed) / MINUTE) };
  }
  const alert = recentHooks(fish, now).length >= 6;
  return { kind: alert ? 'alert' : 'normal', label: alert ? '警戒' : '平稳', value, recovery: 1 };
}

function canEat(fish, now = Date.now()) {
  return lifeStatus(fish, now).recovery > 0;
}

function feedFish(fish, now = Date.now(), kind = 'small') {
  if (!Object.hasOwn(FEED_FISH, kind) || !canEat(fish, now)) return false;
  fish.fullness = Math.min(100, fullnessAt(fish, now) + FEED_FISH[kind].gain);
  fish.fedAt = now;
  fish.meals = (fish.meals || 0) + 1;
  return true;
}

function recentHooks(fish, now = Date.now()) {
  return fish.hooks.filter(({ at }) => at > now - HOOK_WINDOW && at <= now);
}

function beginCast(fish, now = Date.now(), lure = LURE_ID) {
  if (!canTakeLure(fish, lure, now)) return null;
  const entries = fish.lureSeen || (fish.lureSeen = {});
  const previous = entries[lure];
  entries[lure] = { at: now, count: previous && now - previous.at <= HOOK_WINDOW ? previous.count + 1 : 1 };
  fish.casts += 1;
  return { fishId: fish.id, number: fish.casts, early: fish.casts <= 3, lure };
}

function registerHook(fish, cast, lure = LURE_ID, now = Date.now(), hookType = 'single') {
  if (!cast || cast.fishId !== fish.id || cast.number !== fish.casts || cast.number <= (fish.lastHookCast || 0) || !canTakeLure(fish, lure, now)) return false;
  fish.hooks = recentHooks(fish, now);
  if (fish.hooks.some((hook) => hook.cast === cast.number)) return false;
  fish.hooks.push({ at: now, cast: cast.number, lure, hookType });
  fish.lastHookCast = cast.number;
  const strain = fish.hooks.reduce((n, h) => n + (h.hookType === 'treble' ? 1.5 : h.hookType === 'barbless' ? .5 : 1), 0);
  if (strain >= 20 && lifeStatus(fish, now).kind !== 'injured') fish.injuredAt = now;
  return true;
}

// Per-lure game balance: curiosity and territorial response.
const action = { wacky:[.53,.10], minnow:[.23,.32], vib:[.18,.52], frog:[.26,.45], popper:[.18,.49], pencil:[.24,.32], spoon:[.25,.28], spinner:[.23,.36], chatter:[.21,.39], texas:[.27,.25], swimbait:[.19,.47] };
function catchProfile(fish, lure = LURE_ID, now = Date.now()) {
  const status = lifeStatus(fish, now);
  const hooks = recentHooks(fish, now);
  const same = hooks.filter((hook) => hook.lure === lure).length;
  const progression = Math.max(0, fish.casts - 3);
  const seen = fish.lureSeen?.[lure];
  const attempts = seen && now - seen.at <= HOOK_WINDOW ? seen.count : 0;
  const memory = Math.max(.23, 1 / (1 + .20 * Math.max(0, attempts - 1) + .16 * same));
  const recovery = status.kind === 'injured' && lure === 'wacky' ? .23 : status.recovery;
  const [curiosity, territory] = Object.hasOwn(action, lure) ? action[lure] : [.21,.30];
  const appetite = 1 - status.value / 100;
  return { familiarity:attempts+same, bite: recovery * Math.min(.96,curiosity + appetite * .58) * (lure === 'wacky' ? .45 + .55 * memory : memory),
    territory: recovery * memory * territory,
    hookDistance: 240 + Math.min(65, progression * 4) + Math.min(35, Math.max(0, hooks.length - 5) * 3) };
}

function appearance(fish, now = Date.now()) {
  const weeks = Math.max(0, (now - fish.bornAt) / (7 * DAY));
  const seed = roll(fish.seed);
  const phases = [0, .26, .50, .76, 1];
  const week = Math.min(3, Math.floor(weeks));
  const lerp = Math.min(1, weeks - week);
  const age = phases[week] + (phases[week + 1] - phases[week]) * lerp;
  const liveUntil = Math.min(now, fish.fedAt + 14 * DAY);
  const grown = (liveUntil - fish.bornAt) / (28 * DAY);
  const scale = mix(.70, 1.50, grown);
  return { seed, age, scale,
    tone: fish.tone ?? fish.seed % 3 };
}

module.exports = { DAY, MINUTE, FEED_FISH, GREEN_LOW, GREEN_HIGH, LURES, LURE_ID, INITIAL_FULLNESS, newFish, fullnessAt, lifeStatus, canEat, feedFish, beginCast, registerHook, catchProfile, appearance };
