'use strict';

const { LURES, LURE_ID, lifeStatus, appearance } = require('./life.cjs');
const { SPECIES, known, photoName } = require('./school.cjs');

const SPECIES_IDS = Object.freeze(Object.keys(SPECIES));

const EXTRA_LURES = Object.freeze({
  frog: '雷蛙',
  popper: '波爬',
  pencil: '铅笔',
  spoon: '亮片',
  spinner: '旋转亮片',
  chatter: '胡须佬',
  texas: '德州钓组',
  swimbait: '大型泳饵',
});

const RODS = Object.freeze(['UL', 'L', 'ML', 'M', 'MH', 'H']);
const REELS = Object.freeze(['spin', 'lowprofile']);
const LINES = Object.freeze(['nylon', 'fluoro', 'pe']);
const HOOKS = Object.freeze(['single', 'treble', 'barbless']);
const GEAR_KEYS = Object.freeze(['rod', 'reel', 'line', 'drag', 'hook']);

const REEL_LABELS = Object.freeze({ spin: '纺车轮', lowprofile: '水滴轮' });
const LINE_LABELS = Object.freeze({ nylon: '尼龙线', fluoro: '碳线', pe: 'PE线' });
const HOOK_LABELS = Object.freeze({ single: '单钩', treble: '三本钩', barbless: '无倒刺钩' });

const DEFAULT_GEAR = Object.freeze({
  rod: 'M',
  reel: 'spin',
  line: 'nylon',
  drag: 50,
  hook: 'single',
});

const CHALLENGE_KINDS = Object.freeze(['slam', 'casts', 'timed', 'streak', 'lure', 'ul', 'perfect']);
const CHALLENGE_STATUSES = Object.freeze(['active', 'won', 'lost']);
const EVENT_TYPES = Object.freeze(['bite', 'hook', 'land', 'broken', 'escaped', 'miss']);

const TIMED_DURATION_MS = 5 * 60 * 1000;
const CASTS_LIMIT = 10;
const STREAK_GOAL = 3;
const MAX_WEIGHT_G = 500_000;
const MAX_LENGTH_CM = 500;
const MAX_FIGHT_MS = 3_600_000;
const MAX_SEEN_ROUNDS = 2000;

const SPECIES_PROFILES = Object.freeze({
  bass: Object.freeze({ min: 28, max: 44, factor: 0.0125 }),
  smallmouth: Object.freeze({ min: 24, max: 38, factor: 0.0135 }),
  salmon: Object.freeze({ min: 42, max: 68, factor: 0.0105 }),
  culter: Object.freeze({ min: 36, max: 60, factor: 0.0076 }),
  snakehead: Object.freeze({ min: 32, max: 54, factor: 0.0110 }),
  mandarin: Object.freeze({ min: 30, max: 48, factor: 0.0145 }),
});

const ACHIEVEMENT_DEFS = Object.freeze([
  Object.freeze({ id: 'first-catch', title: '初露锋芒', description: '在路亚增强版首次成功上岸 1 条鱼' }),
  Object.freeze({ id: 'perfect-control', title: '完美控线', description: '整场搏斗控线从未出黄框并成功上岸' }),
  Object.freeze({ id: 'streak-3', title: '三连上岸', description: '达成连续 3 竿成功上岸' }),
  Object.freeze({ id: 'snakehead-hunter', title: '黑鱼猎手', description: '累计成功钓获 3 条黑鱼' }),
  Object.freeze({ id: 'five-slam', title: '五鱼大满贯', description: '完成五鱼大满贯挑战，或累计钓获任意 5 种鱼' }),
  Object.freeze({ id: 'six-slam', title: '六鱼大满贯', description: '完成六鱼大满贯挑战，或累计钓获全部 6 种鱼' }),
  Object.freeze({ id: 'ul-challenger', title: 'UL轻装高手', description: '完成 UL 挑战，或用 UL 竿钓获 1000 克以上大鱼' }),
  Object.freeze({ id: 'lure-collector', title: '拟饵达人', description: '使用至少 5 种不同拟饵成功上岸' }),
  Object.freeze({ id: 'speed-angler', title: '速战速决', description: '单次搏斗 5 秒内成功上岸' }),
  Object.freeze({ id: 'heavyweight', title: '巨物纪录', description: '单条钓获重量达到 2000 克以上' }),
  Object.freeze({ id: 'lure-master', title: '路亚大师', description: '累计成功上岸 10 条鱼，且使用过至少 5 种拟饵上岸' }),
]);

const runtimeMap = new WeakMap();

function getRuntime(sport) {
  let rt = runtimeMap.get(sport);
  if (!rt) {
    rt = { activeRound: null, seenRounds: new Set() };
    runtimeMap.set(sport, rt);
  }
  return rt;
}

function rememberRound(rt, roundId) {
  rt.seenRounds.add(roundId);
  if (rt.seenRounds.size > MAX_SEEN_ROUNDS) {
    const oldest = rt.seenRounds.values().next().value;
    if (oldest !== undefined) rt.seenRounds.delete(oldest);
  }
}

function isPlainObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function normalizeNow(now) {
  return typeof now === 'number' && Number.isFinite(now) ? Math.floor(now) : Date.now();
}

function nonNegInt(v) {
  return Number.isSafeInteger(v) && v >= 0 ? v : 0;
}

function posInt(v) {
  return Number.isSafeInteger(v) && v > 0 ? v : 0;
}

function parseFiniteNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  if (typeof v === 'string') {
    const trimmed = v.trim();
    if (!trimmed) return NaN;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : NaN;
  }
  return NaN;
}

function parseWeight(v) {
  const n = parseFiniteNumber(v);
  if (!Number.isFinite(n) || n <= 0 || n > MAX_WEIGHT_G) return 0;
  return Math.round(n);
}

function parseLength(v) {
  const n = parseFiniteNumber(v);
  if (!Number.isFinite(n) || n <= 0 || n > MAX_LENGTH_CM) return 0;
  return Math.round(n * 10) / 10;
}

function parseFightMs(v) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > MAX_FIGHT_MS) return 0;
  return Math.round(v);
}

function lureName(id) {
  if (typeof id !== 'string') return '';
  if (Object.hasOwn(LURES, id)) return LURES[id];
  if (Object.hasOwn(EXTRA_LURES, id)) return EXTRA_LURES[id];
  return '';
}

function isKnownLure(id) {
  return lureName(id) !== '';
}

function speciesName(id) {
  return known(id) ? SPECIES[id] : '';
}

function visibleAlive(state, now) {
  if (!isPlainObject(state) || !Array.isArray(state.visibleSpecies) || !isPlainObject(state.school)) return [];
  const chosen = new Set();
  for (const id of state.visibleSpecies) {
    if (!known(id)) continue;
    const fish = state.school[id];
    if (!isPlainObject(fish) || !Number.isFinite(fish.fedAt) || !Number.isFinite(fish.fullness)) continue;
    if (lifeStatus(fish, now).kind !== 'dead') chosen.add(id);
  }
  return SPECIES_IDS.filter(id => chosen.has(id));
}

function estimateFish(species, fish, now) {
  const profile = SPECIES_PROFILES[species];
  const { seed, scale } = appearance(fish, now);
  const length = Math.round(((profile.min + seed * (profile.max - profile.min)) * scale) * 10) / 10;
  const weight = Math.round(profile.factor * length ** 3);
  return { species, length, weight };
}

function formatGearSummary(gear) {
  return `${gear.rod}竿 · ${REEL_LABELS[gear.reel]} · ${LINE_LABELS[gear.line]} · 泄力${gear.drag} · ${HOOK_LABELS[gear.hook]}`;
}

function makeLureStats(src) {
  if (!isPlainObject(src)) {
    return { casts: 0, bites: 0, hooks: 0, landed: 0, broken: 0, escaped: 0 };
  }
  return {
    casts: nonNegInt(src.casts),
    bites: nonNegInt(src.bites),
    hooks: nonNegInt(src.hooks),
    landed: nonNegInt(src.landed),
    broken: nonNegInt(src.broken),
    escaped: nonNegInt(src.escaped),
  };
}

function makeSpeciesStats(src) {
  if (!isPlainObject(src)) {
    return { landed: 0, maxWeight: 0, maxLength: 0 };
  }
  return {
    landed: nonNegInt(src.landed),
    maxWeight: parseWeight(src.maxWeight),
    maxLength: parseLength(src.maxLength),
  };
}

function ensureLureEntry(stats, lure) {
  if (!Object.hasOwn(stats.byLure, lure)) {
    stats.byLure[lure] = makeLureStats(null);
  }
  return stats.byLure[lure];
}

function ensureSpeciesEntry(stats, species) {
  if (!Object.hasOwn(stats.bySpecies, species)) {
    stats.bySpecies[species] = makeSpeciesStats(null);
  }
  return stats.bySpecies[species];
}

function restoreGear(saved) {
  if (!isPlainObject(saved)) return { ...DEFAULT_GEAR };
  return {
    rod: RODS.includes(saved.rod) ? saved.rod : DEFAULT_GEAR.rod,
    reel: REELS.includes(saved.reel) ? saved.reel : DEFAULT_GEAR.reel,
    line: LINES.includes(saved.line) ? saved.line : DEFAULT_GEAR.line,
    drag: Number.isInteger(saved.drag) && saved.drag >= 0 && saved.drag <= 100 ? saved.drag : DEFAULT_GEAR.drag,
    hook: HOOKS.includes(saved.hook) ? saved.hook : DEFAULT_GEAR.hook,
  };
}

function restoreStats(saved, catches) {
  const src = isPlainObject(saved) ? saved : {};
  const streak = nonNegInt(src.streak);
  const bestStreak = Math.max(nonNegInt(src.bestStreak), streak);
  const fastestMs = nonNegInt(src.fastestMs);
  let longestMs = nonNegInt(src.longestMs);
  if (fastestMs > 0 && longestMs > 0 && fastestMs > longestMs) longestMs = fastestMs;
  if (fastestMs > 0 && longestMs === 0) longestMs = fastestMs;

  const byLure = {};
  if (isPlainObject(src.byLure)) {
    for (const [id, entry] of Object.entries(src.byLure)) {
      if (!isKnownLure(id) || !isPlainObject(entry)) continue;
      byLure[id] = makeLureStats(entry);
    }
  }

  const bySpecies = {};
  if (isPlainObject(src.bySpecies)) {
    for (const [id, entry] of Object.entries(src.bySpecies)) {
      if (!known(id) || !isPlainObject(entry)) continue;
      bySpecies[id] = makeSpeciesStats(entry);
    }
  }

  if (Array.isArray(catches)) {
    for (const entry of catches) {
      if (!isPlainObject(entry) || !isPlainObject(entry.info)) continue;
      const rawSpecies = entry.info.species;
      let sp;
      if (rawSpecies === undefined || rawSpecies === null || rawSpecies === '') {
        sp = 'bass';
      } else if (known(rawSpecies)) {
        sp = rawSpecies;
      } else {
        continue;
      }
      const weight = parseWeight(entry.info.weight);
      const length = parseLength(entry.info.length);
      const hasFile = Boolean(photoName(entry));
      if (weight === 0 && length === 0 && !hasFile) continue;
      if (!Object.hasOwn(bySpecies, sp)) {
        bySpecies[sp] = { landed: 0, maxWeight: 0, maxLength: 0 };
      }
      if (weight > bySpecies[sp].maxWeight) bySpecies[sp].maxWeight = weight;
      if (length > bySpecies[sp].maxLength) bySpecies[sp].maxLength = length;
    }
  }

  return {
    casts: nonNegInt(src.casts),
    bites: nonNegInt(src.bites),
    hooks: nonNegInt(src.hooks),
    landed: nonNegInt(src.landed),
    broken: nonNegInt(src.broken),
    escaped: nonNegInt(src.escaped),
    streak,
    bestStreak,
    fastestMs,
    longestMs,
    byLure,
    bySpecies,
  };
}

function restoreAchievements(saved) {
  const unlockedById = new Map();
  if (Array.isArray(saved)) {
    for (const item of saved) {
      if (!isPlainObject(item) || typeof item.id !== 'string') continue;
      const at = posInt(item.unlockedAt);
      if (at > 0) unlockedById.set(item.id, at);
    }
  }
  return ACHIEVEMENT_DEFS.map(def => ({
    id: def.id,
    title: def.title,
    description: def.description,
    unlockedAt: unlockedById.get(def.id) || 0,
  }));
}

function defaultChallengeTitle(kind, goal) {
  switch (kind) {
    case 'slam': return goal === 6 ? '六鱼大满贯' : goal === 5 ? '五鱼大满贯' : '鱼种集齐';
    case 'casts': return '限10竿挑战';
    case 'timed': return '5分钟称重赛';
    case 'streak': return '三连竿挑战';
    case 'lure': return '指定拟饵挑战';
    case 'ul': return 'UL竿大鱼挑战';
    case 'perfect': return '完美控线挑战';
    default: return '';
  }
}

function buildSlamDetail(ch) {
  if (ch.status === 'won') return `${ch.title}完成！已集齐全部 ${ch.goal} 种目标鱼`;
  const names = ch.target.map(speciesName).join('、');
  return `${ch.title}：已集齐 ${ch.progress}/${ch.goal} 种，待钓：${names || '无'}`;
}

function buildCastsDetail(ch, inFlight = false) {
  const name = speciesName(ch.target);
  const remain = Math.max(0, ch.goal - ch.progress);
  if (ch.status === 'won') return `限${ch.goal}竿挑战成功！第 ${ch.progress} 竿钓获「${name}」`;
  if (ch.status === 'lost') return `限${ch.goal}竿挑战失败：未能在 ${ch.goal} 竿内钓获「${name}」`;
  const tail = remain === 0 && inFlight ? '（最后一竿进行中）' : '';
  return `限${ch.goal}竿钓获「${name}」：已用 ${ch.progress}/${ch.goal} 竿，剩余 ${remain} 竿${tail}`;
}

function buildTimedDetail(ch) {
  if (ch.status === 'won') return `5分钟称重赛成功！累计 ${ch.progress} / ${ch.goal} 克`;
  if (ch.status === 'lost') return `5分钟称重赛结束：累计 ${ch.progress} / ${ch.goal} 克，未达标`;
  return `5分钟累计重量：${ch.progress} / ${ch.goal} 克`;
}

function buildStreakDetail(ch) {
  if (ch.status === 'won') return `三连竿挑战成功！连续 ${ch.goal} 竿成功上岸`;
  if (ch.status === 'lost') return '三连竿挑战失败：当前已无可见活鱼';
  return `连续 ${ch.goal} 竿成功上岸：当前 ${ch.progress}/${ch.goal} 竿（空竿、脱钩、断线或中断将归零）`;
}

function buildLureDetail(ch) {
  const name = lureName(ch.lure);
  if (ch.status === 'won') return `指定拟饵挑战成功！已使用「${name}」成功上岸`;
  if (ch.status === 'lost') return `指定拟饵挑战失败：当前已无可见活鱼`;
  return `使用指定拟饵「${name}」成功上岸：${ch.progress}/${ch.goal}`;
}

function buildPerfectDetail(ch) {
  if (ch.status === 'won') return '完美控线挑战成功！整场未出黄框并成功上岸';
  if (ch.status === 'lost') return '完美控线挑战失败：当前已无可见活鱼';
  return `整场搏斗控线从未出黄框并成功上岸：${ch.progress}/${ch.goal}`;
}

function restoreChallenge(saved) {
  if (!isPlainObject(saved)) return null;
  const kind = saved.kind;
  if (!CHALLENGE_KINDS.includes(kind)) return null;
  const status = CHALLENGE_STATUSES.includes(saved.status) ? saved.status : null;
  if (!status) return null;

  const goal = posInt(saved.goal);
  if (!goal) return null;
  const startedAt = nonNegInt(saved.startedAt);
  const endsAt = kind === 'timed' ? posInt(saved.endsAt) : 0;
  if (kind === 'timed' && (!endsAt || (startedAt > 0 && endsAt <= startedAt))) return null;

  let progress = nonNegInt(saved.progress);
  let target = null;
  let lure = null;

  if (kind === 'slam') {
    const rawList = Array.isArray(saved.target)
      ? saved.target
      : typeof saved.target === 'string' && saved.target.trim()
        ? saved.target.split(',').map(s => s.trim())
        : [];
    const seen = new Set();
    for (const id of rawList) {
      if (known(id)) seen.add(id);
    }
    target = SPECIES_IDS.filter(id => seen.has(id));
    if (status === 'active' && target.length === 0) return null;
    if (goal > SPECIES_IDS.length) return null;
    progress = Math.min(goal, Math.max(progress, goal - target.length));
  } else if (kind === 'casts' || kind === 'ul') {
    if (!known(saved.target)) return null;
    target = saved.target;
  } else if (kind === 'lure') {
    if (!isKnownLure(saved.lure)) return null;
    lure = saved.lure;
  }

  const title = typeof saved.title === 'string' && saved.title.trim()
    ? saved.title.trim()
    : defaultChallengeTitle(kind, goal);
  let detail = typeof saved.detail === 'string' ? saved.detail : '';

  const ch = { kind, title, goal, progress, target, lure, startedAt, endsAt, status, detail };

  // Restart never continues an in-flight cast; if cast limit was already spent, mark lost.
  if (ch.kind === 'casts' && ch.status === 'active' && ch.progress >= ch.goal) {
    ch.status = 'lost';
    ch.detail = buildCastsDetail(ch, false);
  } else if (!ch.detail) {
    if (ch.kind === 'slam') ch.detail = buildSlamDetail(ch);
    else if (ch.kind === 'casts') ch.detail = buildCastsDetail(ch, false);
    else if (ch.kind === 'timed') ch.detail = buildTimedDetail(ch);
    else if (ch.kind === 'streak') ch.detail = buildStreakDetail(ch);
    else if (ch.kind === 'lure') ch.detail = buildLureDetail(ch);
    else if (ch.kind === 'ul') ch.detail = `使用 UL 竿钓获目标「${speciesName(ch.target)}」：${ch.progress}/${ch.goal}`;
    else if (ch.kind === 'perfect') ch.detail = buildPerfectDetail(ch);
  }

  return ch;
}

function restore(savedSport, catches) {
  const src = isPlainObject(savedSport) ? savedSport : {};
  const restored = {
    gear: restoreGear(src.gear),
    stats: restoreStats(src.stats, catches),
    challenge: restoreChallenge(src.challenge),
    achievements: restoreAchievements(src.achievements),
    notice: typeof src.notice === 'string' ? src.notice : '',
  };
  if (src.interrupted === true) handleRoundBreak(restored, '上次退出时还有一竿未完成，连胜已中断');
  return restored;
}

function ensureSport(state) {
  if (!isPlainObject(state.sport)) {
    state.sport = restore(null, state.catches);
  }
  return state.sport;
}

function failChallenge(sport, detail, notice) {
  const ch = sport.challenge;
  if (!ch || ch.status !== 'active') return false;
  ch.status = 'lost';
  ch.detail = detail;
  sport.notice = notice || detail;
  return true;
}

function checkChallengeState(state, now) {
  const sport = ensureSport(state);
  const ch = sport.challenge;
  if (!ch || ch.status !== 'active') return false;

  const alive = visibleAlive(state, now);
  const rt = getRuntime(sport);

  if (ch.kind === 'timed' && now >= ch.endsAt) {
    if (ch.progress >= ch.goal) {
      ch.status = 'won';
      ch.detail = buildTimedDetail(ch, now);
      sport.notice = `挑战成功：5分钟称重赛达成 ${ch.progress} 克`;
    } else {
      ch.status = 'lost';
      ch.detail = buildTimedDetail(ch, now);
      sport.notice = `挑战失败：5分钟称重赛时间已到（累计 ${ch.progress}/${ch.goal} 克）`;
    }
    return true;
  }

  if (ch.kind === 'ul' && sport.gear.rod !== 'UL') {
    return failChallenge(
      sport,
      `当前装备为 ${sport.gear.rod} 竿（非 UL 竿），UL 挑战失败`,
      '挑战失败：UL 挑战期间更换为非 UL 竿'
    );
  }

  if (ch.kind === 'casts' && ch.progress >= ch.goal && (!rt.activeRound || rt.activeRound.settled)) {
    return failChallenge(
      sport,
      buildCastsDetail({ ...ch, status: 'lost' }, false),
      `挑战失败：限${ch.goal}竿挑战已用完竿数，未钓获${speciesName(ch.target)}`
    );
  }

  if (ch.kind === 'slam') {
    const missing = ch.target.filter(id => !alive.includes(id));
    if (missing.length > 0) {
      const names = missing.map(speciesName).join('、');
      return failChallenge(
        sport,
        `目标鱼种「${names}」已不在上屏活鱼中，${ch.title}无法完成`,
        `挑战失败：${names}已不可钓，${ch.title}结束`
      );
    }
    return false;
  }

  if (ch.kind === 'casts' || ch.kind === 'ul') {
    if (!alive.includes(ch.target)) {
      const name = speciesName(ch.target);
      return failChallenge(
        sport,
        `目标鱼种「${name}」已不在上屏活鱼中，${ch.title}失败`,
        `挑战失败：目标鱼「${name}」已不可钓，${ch.title}结束`
      );
    }
    return false;
  }

  if (alive.length === 0) {
    return failChallenge(
      sport,
      `当前已无可见活鱼，${ch.title}无法继续`,
      `挑战失败：当前已无可见活鱼，${ch.title}结束`
    );
  }

  return false;
}

function handleRoundBreak(sport, reasonText) {
  let changed = false;
  if (sport.stats.streak > 0) {
    sport.stats.streak = 0;
    changed = true;
  }
  const ch = sport.challenge;
  if (ch && ch.status === 'active') {
    if (ch.kind === 'streak' && ch.progress > 0) {
      ch.progress = 0;
      ch.detail = buildStreakDetail(ch);
      changed = true;
    } else if (ch.kind === 'casts' && ch.progress >= ch.goal) {
      failChallenge(
        sport,
        buildCastsDetail({ ...ch, status: 'lost' }, false),
        `挑战失败：${ch.goal}竿已用完，未钓获${speciesName(ch.target)}`
      );
      return true;
    }
  }
  if (reasonText) sport.notice = reasonText;
  return changed;
}

function abortActiveRound(sport, { resetStreak, reasonText }) {
  const rt = getRuntime(sport);
  let changed = false;
  if (rt.activeRound && !rt.activeRound.settled) {
    rt.activeRound.settled = true;
    rt.activeRound = null;
    changed = true;
    if (resetStreak) {
      handleRoundBreak(sport, reasonText);
    } else {
      const ch = sport.challenge;
      if (ch && ch.status === 'active' && ch.kind === 'casts' && ch.progress >= ch.goal) {
        failChallenge(
          sport,
          buildCastsDetail({ ...ch, status: 'lost' }, false),
          `挑战失败：${ch.goal}竿已用完，未钓获${speciesName(ch.target)}`
        );
      }
    }
  }
  return changed;
}

function unlockAchievements(sport, context, now) {
  const stats = sport.stats;
  const ch = sport.challenge;
  const distinctLandedLures = Object.values(stats.byLure).filter(v => v.landed >= 1).length;
  const landedSpecies = SPECIES_IDS.filter(id => (stats.bySpecies[id]?.landed || 0) >= 1).length;
  const wonSlam = ch && ch.kind === 'slam' && ch.status === 'won' ? ch.goal : 0;

  const checks = {
    'first-catch': () => stats.landed >= 1,
    'perfect-control': () => context.perfect === true || (ch && ch.kind === 'perfect' && ch.status === 'won'),
    'streak-3': () => stats.bestStreak >= 3,
    'snakehead-hunter': () => (stats.bySpecies.snakehead?.landed || 0) >= 3,
    'five-slam': () => landedSpecies >= 5 || wonSlam >= 5,
    'six-slam': () => landedSpecies >= 6 || wonSlam >= 6,
    'ul-challenger': () => (ch && ch.kind === 'ul' && ch.status === 'won') || (sport.gear.rod === 'UL' && context.weight >= 1000),
    'lure-collector': () => distinctLandedLures >= 5,
    'speed-angler': () => stats.fastestMs > 0 && stats.fastestMs <= 5000,
    'heavyweight': () => context.weight >= 2000 || Object.values(stats.bySpecies).some(v => v.landed >= 1 && v.maxWeight >= 2000),
    'lure-master': () => stats.landed >= 10 && distinctLandedLures >= 5,
  };

  const newlyUnlocked = [];
  for (const item of sport.achievements) {
    if (item.unlockedAt > 0) continue;
    const fn = checks[item.id];
    if (fn && fn()) {
      item.unlockedAt = now;
      newlyUnlocked.push(item.title);
    }
  }
  return newlyUnlocked;
}

function handleGearCommand(state, cmd, now) {
  if (!isPlainObject(cmd.gear)) return { ok: false, error: '无效的装备参数' };
  const keys = Object.keys(cmd.gear);
  if (keys.length === 0) return { ok: false, error: '缺少装备配置项' };

  const patch = {};
  for (const key of keys) {
    if (!GEAR_KEYS.includes(key)) return { ok: false, error: `未知装备项：${key}` };
    const value = cmd.gear[key];
    if (key === 'rod') {
      if (!RODS.includes(value)) return { ok: false, error: '无效的鱼竿硬度' };
    } else if (key === 'reel') {
      if (!REELS.includes(value)) return { ok: false, error: '无效的渔轮类型' };
    } else if (key === 'line') {
      if (!LINES.includes(value)) return { ok: false, error: '无效的钓线材质' };
    } else if (key === 'drag') {
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 100) {
        return { ok: false, error: '泄力值必须为 0~100 的整数' };
      }
    } else if (key === 'hook') {
      if (!HOOKS.includes(value)) return { ok: false, error: '无效的鱼钩类型' };
    }
    patch[key] = value;
  }

  const sport = ensureSport(state);
  let changed = false;
  for (const [key, value] of Object.entries(patch)) {
    if (sport.gear[key] !== value) {
      sport.gear[key] = value;
      changed = true;
    }
  }

  if (changed) {
    const cancelled = abortActiveRound(sport, { resetStreak: true, reasonText: '' });
    if (sport.challenge && sport.challenge.status === 'active' && sport.challenge.kind === 'ul' && sport.gear.rod !== 'UL') {
      failChallenge(
        sport,
        `已更换为 ${sport.gear.rod} 竿（非 UL 竿），UL 挑战失败`,
        '挑战失败：UL 挑战期间更换为非 UL 竿'
      );
    } else {
      const suffix = cancelled ? '（已取消当前抛竿）' : '';
      sport.notice = `已更新装备：${formatGearSummary(sport.gear)}${suffix}`;
    }
  }

  return { ok: true };
}

function handleStartCommand(state, cmd, now) {
  const kind = cmd.kind;
  if (!CHALLENGE_KINDS.includes(kind)) return { ok: false, error: '无效的挑战类型' };

  const alive = visibleAlive(state, now);
  if (alive.length === 0) return { ok: false, error: '当前没有可见活鱼，无法开始挑战' };

  const sport = ensureSport(state);
  let ch;

  if (kind === 'slam') {
    const title = defaultChallengeTitle('slam', alive.length);
    ch = {
      kind: 'slam',
      title,
      goal: alive.length,
      progress: 0,
      target: [...alive],
      lure: null,
      startedAt: now,
      endsAt: 0,
      status: 'active',
      detail: '',
    };
    ch.detail = buildSlamDetail(ch);
  } else if (kind === 'casts') {
    let target;
    if (cmd.target !== undefined && cmd.target !== null && cmd.target !== '') {
      if (!known(cmd.target)) return { ok: false, error: '无效的目标鱼种' };
      if (!alive.includes(cmd.target)) return { ok: false, error: '目标鱼种当前不在上屏活鱼中' };
      target = cmd.target;
    } else {
      target = alive.includes(state.activeSpecies) ? state.activeSpecies : alive[0];
    }
    ch = {
      kind: 'casts',
      title: defaultChallengeTitle('casts', CASTS_LIMIT),
      goal: CASTS_LIMIT,
      progress: 0,
      target,
      lure: null,
      startedAt: now,
      endsAt: 0,
      status: 'active',
      detail: '',
    };
    ch.detail = buildCastsDetail(ch, false);
  } else if (kind === 'timed') {
    const estimates = alive.map(id => estimateFish(id, state.school[id], now));
    const avgWeight = estimates.reduce((sum, item) => sum + item.weight, 0) / estimates.length;
    const goal = Math.max(500, Math.round((avgWeight * 3) / 50) * 50);
    ch = {
      kind: 'timed',
      title: defaultChallengeTitle('timed', goal),
      goal,
      progress: 0,
      target: null,
      lure: null,
      startedAt: now,
      endsAt: now + TIMED_DURATION_MS,
      status: 'active',
      detail: '',
    };
    ch.detail = buildTimedDetail(ch, now);
  } else if (kind === 'streak') {
    ch = {
      kind: 'streak',
      title: defaultChallengeTitle('streak', STREAK_GOAL),
      goal: STREAK_GOAL,
      progress: 0,
      target: null,
      lure: null,
      startedAt: now,
      endsAt: 0,
      status: 'active',
      detail: '',
    };
    ch.detail = buildStreakDetail(ch);
  } else if (kind === 'lure') {
    let lure;
    if (cmd.lure !== undefined && cmd.lure !== null && cmd.lure !== '') {
      if (!isKnownLure(cmd.lure)) return { ok: false, error: '无效的拟饵类型' };
      lure = cmd.lure;
    } else {
      lure = isKnownLure(state.lure) ? state.lure : LURE_ID;
    }
    state.lure = lure;
    ch = {
      kind: 'lure',
      title: defaultChallengeTitle('lure', 1),
      goal: 1,
      progress: 0,
      target: null,
      lure,
      startedAt: now,
      endsAt: 0,
      status: 'active',
      detail: '',
    };
    ch.detail = buildLureDetail(ch);
  } else if (kind === 'ul') {
    const estimates = alive
      .map(id => estimateFish(id, state.school[id], now))
      .sort((a, b) => b.weight - a.weight || b.length - a.length || SPECIES_IDS.indexOf(a.species) - SPECIES_IDS.indexOf(b.species));

    let chosen;
    if (cmd.target !== undefined && cmd.target !== null && cmd.target !== '') {
      if (!known(cmd.target)) return { ok: false, error: '无效的目标鱼种' };
      if (!alive.includes(cmd.target)) return { ok: false, error: '目标鱼种当前不在上屏活鱼中' };
      chosen = estimates.find(item => item.species === cmd.target);
    } else {
      chosen = estimates[0];
    }

    sport.gear.rod = 'UL';
    const qualifier = alive.length > 1 ? '当前上屏较大目标' : '当前上屏目标';
    ch = {
      kind: 'ul',
      title: defaultChallengeTitle('ul', 1),
      goal: 1,
      progress: 0,
      target: chosen.species,
      lure: null,
      startedAt: now,
      endsAt: 0,
      status: 'active',
      detail: `已自动换装 UL 竿，${qualifier}「${speciesName(chosen.species)}」（预估约 ${chosen.weight} 克 / ${chosen.length.toFixed(1)} cm）：0/1`,
    };
  } else {
    ch = {
      kind: 'perfect',
      title: defaultChallengeTitle('perfect', 1),
      goal: 1,
      progress: 0,
      target: null,
      lure: null,
      startedAt: now,
      endsAt: 0,
      status: 'active',
      detail: '',
    };
    ch.detail = buildPerfectDetail(ch);
  }

  // Cancel any in-flight cast from before the challenge so pre-challenge casts cannot settle into the new challenge.
  abortActiveRound(sport, { resetStreak: true, reasonText: '' });

  sport.challenge = ch;
  sport.notice = `已开始挑战：${ch.title}（${ch.detail}）`;
  return { ok: true };
}

function handleStopCommand(state) {
  const sport = ensureSport(state);
  const prev = sport.challenge;
  sport.challenge = null;
  if (prev) {
    sport.notice = prev.status === 'active'
      ? `已中断挑战「${prev.title}」，切换为自由作钓`
      : `已结束挑战「${prev.title}」，切换为自由作钓`;
  } else {
    sport.notice = '当前为自由作钓';
  }
  return { ok: true };
}

function command(state, cmd, now = Date.now()) {
  if (!isPlainObject(state)) return { ok: false, error: '无效状态对象' };
  if (!isPlainObject(cmd) || typeof cmd.type !== 'string') return { ok: false, error: '无效指令' };
  const ts = normalizeNow(now);

  if (cmd.type === 'gear') return handleGearCommand(state, cmd, ts);
  if (cmd.type === 'start') return handleStartCommand(state, cmd, ts);
  if (cmd.type === 'stop') return handleStopCommand(state);
  return { ok: false, error: `不支持的指令：${cmd.type}` };
}

function onCast(state, round, lure, now = Date.now()) {
  if (!isPlainObject(state)) return false;
  if (typeof round !== 'string' || !round.trim()) return false;
  if (!isKnownLure(lure)) return false;

  const ts = normalizeNow(now);
  const sport = ensureSport(state);
  const rt = getRuntime(sport);
  if (rt.seenRounds.has(round)) return false;

  checkChallengeState(state, ts);

  // If a previous cast was left unsettled, abandon it and break streak/final-cast before counting the new cast.
  if (rt.activeRound && !rt.activeRound.settled) {
    abortActiveRound(sport, { resetStreak: true, reasonText: '' });
  }

  rememberRound(rt, round);
  rt.activeRound = {
    id: round,
    lure,
    startedAt: ts,
    bitten: false,
    hooked: false,
    species: null,
    hookedSpecies: null,
    settled: false,
  };

  sport.stats.casts += 1;
  ensureLureEntry(sport.stats, lure).casts += 1;

  const ch = sport.challenge;
  if (ch && ch.status === 'active' && ch.kind === 'casts') {
    ch.progress += 1;
    ch.detail = buildCastsDetail(ch, true);
  }

  return true;
}

function onEvent(state, e, now = Date.now()) {
  if (!isPlainObject(state) || !isPlainObject(e)) return false;
  if (typeof e.type !== 'string' || !EVENT_TYPES.includes(e.type)) return false;
  if (typeof e.round !== 'string' || !e.round.trim()) return false;

  const ts = normalizeNow(now);
  const sport = ensureSport(state);
  const rt = getRuntime(sport);
  const r = rt.activeRound;
  if (!r || r.settled || r.id !== e.round) return false;

  if (e.species !== undefined && e.species !== null && !known(e.species)) return false;

  // Settle any timed expiration or fish-availability failure before applying event to challenge.
  const challengeChangedBefore = checkChallengeState(state, ts);
  const expiredNotice = challengeChangedBefore ? sport.notice : '';

  const stats = sport.stats;
  const lureStats = ensureLureEntry(stats, r.lure);

  if (e.type === 'bite') {
    if (r.bitten || r.hooked) return false;
    r.bitten = true;
    if (known(e.species)) r.species = e.species;
    stats.bites += 1;
    lureStats.bites += 1;
    return true;
  }

  if (e.type === 'hook') {
    if (r.hooked) return false;
    r.hooked = true;
    if (known(e.species)) {
      r.species = e.species;
      r.hookedSpecies = e.species;
    }
    stats.hooks += 1;
    lureStats.hooks += 1;
    return true;
  }

  if (e.type === 'miss') {
    if (r.hooked) return false;
    r.settled = true;
    rt.activeRound = null;
    handleRoundBreak(sport, '空竿收回');
    return true;
  }

  if (e.type === 'escaped') {
    if (!r.bitten && !r.hooked) return false;
    r.settled = true;
    rt.activeRound = null;
    stats.escaped += 1;
    lureStats.escaped += 1;
    handleRoundBreak(sport, r.hooked ? '鱼已脱钩跑掉' : '未及时刺鱼，鱼已逃走');
    return true;
  }

  if (e.type === 'broken') {
    if (!r.hooked) return false;
    r.settled = true;
    rt.activeRound = null;
    stats.broken += 1;
    lureStats.broken += 1;
    handleRoundBreak(sport, '切线跑鱼！注意控制泄力与张力');
    return true;
  }

  // e.type === 'land'
  if (!r.hooked) return false;
  if (r.hookedSpecies && known(e.species) && e.species !== r.hookedSpecies) return false;
  const species = known(e.species) ? e.species : r.species;
  if (!known(species)) return false;

  const weight = parseWeight(e.weight);
  const length = parseLength(e.length);
  const fightMs = parseFightMs(e.fightMs);
  const perfect = e.perfect === true;

  r.settled = true;
  rt.activeRound = null;

  stats.landed += 1;
  lureStats.landed += 1;
  stats.streak += 1;
  if (stats.streak > stats.bestStreak) stats.bestStreak = stats.streak;

  if (fightMs > 0) {
    if (stats.fastestMs === 0 || fightMs < stats.fastestMs) stats.fastestMs = fightMs;
    if (fightMs > stats.longestMs) stats.longestMs = fightMs;
  }

  const sp = ensureSpeciesEntry(stats, species);
  const prevMaxWeight = sp.maxWeight;
  sp.landed += 1;
  if (weight > sp.maxWeight) sp.maxWeight = weight;
  if (length > sp.maxLength) sp.maxLength = length;
  const isNewRecord = weight > 0 && weight > prevMaxWeight;

  const notices = [];
  const weightText = weight > 0 ? ` ${weight} 克` : '';
  const lengthText = length > 0 ? ` / ${length.toFixed(1)} cm` : '';
  notices.push(`成功上岸「${speciesName(species)}」${weightText}${lengthText}`);
  if (isNewRecord && prevMaxWeight > 0) notices.push('刷新同种纪录');
  if (expiredNotice) notices.push(expiredNotice);

  const ch = sport.challenge;
  if (ch && ch.status === 'active') {
    if (ch.kind === 'slam') {
      const idx = ch.target.indexOf(species);
      if (idx >= 0) {
        ch.target.splice(idx, 1);
        ch.progress = ch.goal - ch.target.length;
        if (ch.target.length === 0) {
          ch.status = 'won';
          ch.detail = buildSlamDetail(ch);
          notices.push(`挑战成功：${ch.title}`);
        } else {
          ch.detail = buildSlamDetail(ch);
        }
      }
    } else if (ch.kind === 'casts') {
      if (species === ch.target) {
        ch.status = 'won';
        ch.detail = buildCastsDetail(ch, false);
        notices.push(`挑战成功：${ch.title}`);
      } else if (ch.progress >= ch.goal) {
        ch.status = 'lost';
        ch.detail = buildCastsDetail(ch, false);
        notices.push(`挑战失败：${ch.goal}竿未钓获${speciesName(ch.target)}`);
      } else {
        ch.detail = buildCastsDetail(ch, false);
      }
    } else if (ch.kind === 'timed') {
      if (weight > 0) ch.progress += weight;
      if (ch.progress >= ch.goal) {
        ch.status = 'won';
        ch.detail = buildTimedDetail(ch, ts);
        notices.push(`挑战成功：${ch.title}`);
      } else {
        ch.detail = buildTimedDetail(ch, ts);
      }
    } else if (ch.kind === 'streak') {
      ch.progress += 1;
      if (ch.progress >= ch.goal) {
        ch.status = 'won';
        ch.detail = buildStreakDetail(ch);
        notices.push(`挑战成功：${ch.title}`);
      } else {
        ch.detail = buildStreakDetail(ch);
      }
    } else if (ch.kind === 'lure') {
      if (r.lure === ch.lure) {
        ch.progress = 1;
        ch.status = 'won';
        ch.detail = `指定拟饵挑战成功！使用「${lureName(ch.lure)}」钓获「${speciesName(species)}」`;
        notices.push(`挑战成功：${ch.title}`);
      } else {
        notices.push(`当前使用「${lureName(r.lure)}」，需用「${lureName(ch.lure)}」完成挑战`);
      }
    } else if (ch.kind === 'ul') {
      if (sport.gear.rod === 'UL' && species === ch.target) {
        ch.progress = 1;
        ch.status = 'won';
        ch.detail = `UL 挑战成功！使用 UL 竿成功钓获「${speciesName(species)}」`;
        notices.push(`挑战成功：${ch.title}`);
      } else if (sport.gear.rod !== 'UL') {
        ch.status = 'lost';
        ch.detail = `当前装备为 ${sport.gear.rod} 竿（非 UL 竿），UL 挑战失败`;
        notices.push('挑战失败：未使用 UL 竿');
      }
    } else if (ch.kind === 'perfect') {
      if (perfect) {
        ch.progress = 1;
        ch.status = 'won';
        ch.detail = buildPerfectDetail(ch);
        notices.push(`挑战成功：${ch.title}`);
      } else {
        notices.push('控线曾出黄框，未达成完美控线');
      }
    }
  }

  const unlocked = unlockAchievements(sport, { species, weight, length, fightMs, perfect, lure: r.lure }, ts);
  if (unlocked.length > 0) notices.push(`解锁成就：${unlocked.join('、')}`);

  sport.notice = notices.join(' · ');
  return true;
}

function tick(state, now = Date.now()) {
  if (!isPlainObject(state)) return false;
  return checkChallengeState(state, normalizeNow(now));
}

function cancelRound(state, now = Date.now()) {
  if (!isPlainObject(state)) return false;
  const sport = ensureSport(state);
  const rt = getRuntime(sport);
  let changed = false;
  let challengeLost = false;

  if (rt.activeRound && !rt.activeRound.settled) {
    rt.activeRound.settled = true;
    rt.activeRound = null;
    changed = true;
    const ch = sport.challenge;
    if (ch && ch.status === 'active' && ch.kind === 'casts' && ch.progress >= ch.goal) {
      failChallenge(
        sport,
        buildCastsDetail({ ...ch, status: 'lost' }, false),
        `挑战失败：${ch.goal}竿已用完，未钓获${speciesName(ch.target)}`
      );
      challengeLost = true;
    }
  }

  if (sport.stats.streak > 0) {
    sport.stats.streak = 0;
    changed = true;
  }

  const ch = sport.challenge;
  if (ch && ch.status === 'active' && ch.kind === 'streak' && ch.progress > 0) {
    ch.progress = 0;
    ch.detail = buildStreakDetail(ch);
    changed = true;
  }

  if (changed && !challengeLost) {
    sport.notice = '已取消当前抛竿并重置连胜';
  }

  return changed;
}

module.exports = { restore, command, onCast, onEvent, tick, cancelRound };
