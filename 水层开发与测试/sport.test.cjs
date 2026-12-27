'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const base = path.resolve(__dirname, '..', '开心鲈鲈-透明水层版', 'resources', 'app');
const { DAY, newFish, LURES } = require(path.join(base, 'shared', 'life.cjs'));
const { SPECIES } = require(path.join(base, 'shared', 'school.cjs'));
const sport = require(path.join(base, 'shared', 'sport.cjs'));

const ALL_SPECIES = Object.keys(SPECIES);
const ALL_13_LURES = [
  'jig-paddle-tail', 'jig-curly-tail', 'minnow', 'wacky', 'vib',
  'frog', 'popper', 'pencil', 'spoon', 'spinner', 'chatter', 'texas', 'swimbait',
];

function makeState(now = Date.UTC(2026, 11, 20, 12, 0, 0), visible = ALL_SPECIES) {
  const school = {};
  ALL_SPECIES.forEach((id, idx) => {
    school[id] = { ...newFish(now - 14 * DAY, 1000 + idx * 777), species: id, fedAt: now };
  });
  const state = {
    mode: 'lure',
    lure: 'minnow',
    visibleSpecies: [...visible],
    activeSpecies: visible[0] || 'bass',
    school,
    catches: [],
  };
  state.sport = sport.restore(null, state.catches);
  return state;
}

function landCatch(state, round, lure, { species, weight = 600, length = 36, fightMs = 4000, perfect = false }, now) {
  assert.equal(sport.onCast(state, round, lure, now), true);
  assert.equal(sport.onEvent(state, { type: 'bite', round, species }, now + 500), true);
  assert.equal(sport.onEvent(state, { type: 'hook', round, species }, now + 800), true);
  assert.equal(sport.onEvent(state, { type: 'land', round, species, weight, length, fightMs, perfect }, now + 800 + fightMs), true);
}

test('module exports exact contract functions and fresh restore shape', () => {
  assert.deepEqual(Object.keys(sport).sort(), ['cancelRound', 'command', 'onCast', 'onEvent', 'restore', 'tick']);
  const fresh = sport.restore(null, []);
  assert.deepEqual(fresh.gear, { rod: 'M', reel: 'spin', line: 'nylon', drag: 50, hook: 'single' });
  assert.deepEqual(fresh.stats, {
    casts: 0, bites: 0, hooks: 0, landed: 0, broken: 0, escaped: 0,
    streak: 0, bestStreak: 0, fastestMs: 0, longestMs: 0,
    byLure: {}, bySpecies: {},
  });
  assert.equal(fresh.challenge, null);
  assert.equal(fresh.notice, '');
  assert.ok(Array.isArray(fresh.achievements) && fresh.achievements.length >= 6);
  const titles = new Set(fresh.achievements.map(a => a.title));
  for (const required of ['路亚大师', '黑鱼猎手', '五鱼大满贯', '六鱼大满贯', '完美控线']) {
    assert.ok(titles.has(required), `missing achievement: ${required}`);
  }
  for (const a of fresh.achievements) {
    assert.equal(typeof a.id, 'string');
    assert.equal(typeof a.title, 'string');
    assert.equal(typeof a.description, 'string');
    assert.equal(a.unlockedAt, 0);
  }
});

test('restore recovers pokedex and species records from valid legacy photos without inflating counts', () => {
  const catches = [
    { file: 'C:/old/catches/2026-12-19T13-43-12-917Z.png', info: { weight: 306 } },
    { file: 'C:/old/catches/2026-12-19T14-00-00-000Z.png', info: { species: 'bass', weight: 780, length: '39.4' } },
    { file: 'C:/old/catches/2026-12-20T10-00-00-000Z.png', info: { species: 'salmon', weight: 1420, length: 51.2 } },
    { file: 'C:/old/catches/2026-12-20T11-00-00-000Z.png', info: { species: 'culter' } },
    { file: '', info: { species: 'snakehead', weight: -100, length: 0 } },
    { file: 'bad.txt', info: { species: 'dragon', weight: 9999, length: 99 } },
    null,
    {},
    { info: null },
  ];

  const restored = sport.restore(undefined, catches);
  assert.equal(restored.stats.casts, 0);
  assert.equal(restored.stats.landed, 0);
  assert.deepEqual(restored.stats.byLure, {});
  assert.deepEqual(Object.keys(restored.stats.bySpecies).sort(), ['bass', 'culter', 'salmon']);
  assert.deepEqual(restored.stats.bySpecies.bass, { landed: 0, maxWeight: 780, maxLength: 39.4 });
  assert.deepEqual(restored.stats.bySpecies.salmon, { landed: 0, maxWeight: 1420, maxLength: 51.2 });
  assert.deepEqual(restored.stats.bySpecies.culter, { landed: 0, maxWeight: 0, maxLength: 0 });
  assert.equal(Object.hasOwn(restored.stats.bySpecies, 'snakehead'), false);
  assert.equal(Object.hasOwn(restored.stats.bySpecies, 'dragon'), false);
  assert.ok(restored.achievements.every(a => a.unlockedAt === 0));

  // Idempotent across JSON round-trip.
  const again = sport.restore(JSON.parse(JSON.stringify(restored)), catches);
  assert.deepEqual(again, restored);
});

test('restore sanitizes corrupt savedSport fields and drops invalid challenge/keys', () => {
  const corrupt = {
    gear: { rod: 'XXL', reel: 'bad', line: 'pe', drag: 150, hook: 'barbless' },
    stats: {
      casts: -5, bites: 2, hooks: '3', landed: 1, broken: NaN, escaped: 0,
      streak: 4, bestStreak: 2, fastestMs: 8000, longestMs: 3000,
      byLure: { frog: { casts: 2, bites: 1, hooks: 1, landed: 1, broken: -1, escaped: 0 }, fakeLure: { casts: 9 } },
      bySpecies: { bass: { landed: 1, maxWeight: 9999999, maxLength: 35.5 }, ghost: { landed: 5 } },
    },
    challenge: { kind: 'timed', status: 'active', goal: 1000, progress: 100, startedAt: 1000, endsAt: 500 },
    achievements: [{ id: 'first-catch', unlockedAt: 123456 }, { id: 'unknown', unlockedAt: 999 }, { id: 'streak-3', unlockedAt: -1 }],
    notice: 42,
  };
  const restored = sport.restore(corrupt, []);
  assert.deepEqual(restored.gear, { rod: 'M', reel: 'spin', line: 'pe', drag: 50, hook: 'barbless' });
  assert.equal(restored.stats.casts, 0);
  assert.equal(restored.stats.bites, 2);
  assert.equal(restored.stats.hooks, 0);
  assert.equal(restored.stats.streak, 4);
  assert.equal(restored.stats.bestStreak, 4);
  assert.equal(restored.stats.fastestMs, 8000);
  assert.equal(restored.stats.longestMs, 8000);
  assert.deepEqual(Object.keys(restored.stats.byLure), ['frog']);
  assert.equal(restored.stats.byLure.frog.broken, 0);
  assert.deepEqual(Object.keys(restored.stats.bySpecies), ['bass']);
  assert.equal(restored.stats.bySpecies.bass.maxWeight, 0);
  assert.equal(restored.stats.bySpecies.bass.maxLength, 35.5);
  assert.equal(restored.challenge, null);
  assert.equal(restored.achievements.find(a => a.id === 'first-catch').unlockedAt, 123456);
  assert.equal(restored.achievements.find(a => a.id === 'streak-3').unlockedAt, 0);
  assert.equal(restored.notice, '');
});

test('command validates gear, start, stop strictly and rejects main-process commands', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const state = makeState(t0);

  // Rejects commands handled by main process or malformed commands.
  for (const bad of [null, undefined, [], {}, { type: 'lure', lure: 'frog' }, { type: 'end' }, { type: 'unknown' }]) {
    const res = sport.command(state, bad, t0);
    assert.equal(res.ok, false);
    assert.equal(typeof res.error, 'string');
  }

  // Rejects invalid gear inputs atomically without mutating valid fields.
  const badGears = [
    null, {}, { rod: 'XXL' }, { reel: 'baitcaster' }, { line: 'braid' }, { hook: 'double' },
    { drag: -1 }, { drag: 101 }, { drag: 50.5 }, { drag: NaN }, { drag: '50' },
    { rod: 'H', drag: 105 }, { rod: 'H', unknown: 1 },
  ];
  for (const gear of badGears) {
    const res = sport.command(state, { type: 'gear', gear }, t0);
    assert.equal(res.ok, false);
  }
  assert.deepEqual(state.sport.gear, { rod: 'M', reel: 'spin', line: 'nylon', drag: 50, hook: 'single' });

  // Valid gear change cancels active in-flight cast.
  assert.equal(sport.onCast(state, 'r-gear', 'minnow', t0), true);
  assert.equal(sport.onEvent(state, { type: 'hook', round: 'r-gear', species: 'bass' }, t0 + 100), true);
  assert.deepEqual(sport.command(state, {
    type: 'gear',
    gear: { rod: 'MH', reel: 'lowprofile', line: 'pe', drag: 0, hook: 'treble' },
  }, t0 + 200), { ok: true });
  assert.deepEqual(state.sport.gear, { rod: 'MH', reel: 'lowprofile', line: 'pe', drag: 0, hook: 'treble' });
  assert.equal(sport.onEvent(state, { type: 'land', round: 'r-gear', species: 'bass', weight: 500, length: 34 }, t0 + 300), false);
  assert.deepEqual(sport.command(state, { type: 'gear', gear: { drag: 100, hook: 'barbless' } }, t0 + 400), { ok: true });
  assert.equal(state.sport.gear.drag, 100);
  assert.equal(state.sport.gear.hook, 'barbless');

  // Stop clears challenge without wiping stats.
  assert.equal(sport.command(state, { type: 'start', kind: 'perfect' }, t0 + 500).ok, true);
  assert.ok(state.sport.challenge);
  assert.deepEqual(sport.command(state, { type: 'stop' }, t0 + 600), { ok: true });
  assert.equal(state.sport.challenge, null);
  assert.equal(state.sport.stats.casts, 1);
});

test('single physical cast deduplication, out-of-order rejection, boundary sanitization, restart safety, and cancelRound', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const state = makeState(t0);

  // Reject invalid cast inputs.
  assert.equal(sport.onCast(state, '', 'minnow', t0), false);
  assert.equal(sport.onCast(state, '   ', 'minnow', t0), false);
  assert.equal(sport.onCast(state, 'r0', 'not-a-lure', t0), false);
  assert.equal(sport.onCast(state, 'r0', '__proto__', t0), false);
  assert.equal(sport.onEvent(state, { type: 'bite', round: 'r0' }, t0), false);

  // All 13 lures are accepted (5 original + 8 new).
  assert.ok(Object.keys(LURES).every(id => ALL_13_LURES.includes(id)));
  for (let i = 0; i < ALL_13_LURES.length; i++) {
    const lure = ALL_13_LURES[i];
    const r = `lure-check-${i}`;
    assert.equal(sport.onCast(state, r, lure, t0 + i * 10), true);
    assert.equal(sport.onEvent(state, { type: 'miss', round: r }, t0 + i * 10 + 5), true);
  }
  assert.equal(state.sport.stats.casts, 13);
  assert.equal(Object.keys(state.sport.stats.byLure).length, 13);

  // Duplicate cast round and duplicate/out-of-order events rejected.
  assert.equal(sport.onCast(state, 'lure-check-0', 'minnow', t0 + 500), false);
  assert.equal(sport.onCast(state, 'r1', 'frog', t0 + 1000), true);
  // Cannot land/broken/escaped before bite/hook.
  assert.equal(sport.onEvent(state, { type: 'land', round: 'r1', species: 'snakehead', weight: 900, length: 44 }, t0 + 1100), false);
  assert.equal(sport.onEvent(state, { type: 'broken', round: 'r1' }, t0 + 1100), false);
  assert.equal(sport.onEvent(state, { type: 'escaped', round: 'r1' }, t0 + 1100), false);

  assert.equal(sport.onEvent(state, { type: 'bite', round: 'r1', species: 'snakehead' }, t0 + 1200), true);
  assert.equal(sport.onEvent(state, { type: 'bite', round: 'r1', species: 'snakehead' }, t0 + 1250), false); // duplicate bite
  assert.equal(sport.onEvent(state, { type: 'hook', round: 'r1', species: 'snakehead' }, t0 + 1300), true);
  assert.equal(sport.onEvent(state, { type: 'hook', round: 'r1', species: 'snakehead' }, t0 + 1350), false); // duplicate hook
  assert.equal(sport.onEvent(state, { type: 'bite', round: 'r1', species: 'snakehead' }, t0 + 1360), false); // late bite after hook
  assert.equal(sport.onEvent(state, { type: 'miss', round: 'r1' }, t0 + 1370), false); // miss after hook
  assert.equal(sport.onEvent(state, { type: 'land', round: 'r1', species: 'bass', weight: 900 }, t0 + 1380), false); // species mismatch

  // Valid land with boundary-checked negative/corrupt values does not corrupt stats.
  assert.equal(sport.onEvent(state, {
    type: 'land', round: 'r1', species: 'snakehead', weight: -50, length: Infinity, fightMs: -10, perfect: 'true',
  }, t0 + 1500), true);
  assert.equal(state.sport.stats.landed, 1);
  assert.equal(state.sport.stats.fastestMs, 0);
  assert.equal(state.sport.stats.longestMs, 0);
  assert.equal(state.sport.stats.bySpecies.snakehead.maxWeight, 0);
  assert.equal(state.sport.stats.bySpecies.snakehead.maxLength, 0);
  assert.equal(state.sport.achievements.find(a => a.id === 'perfect-control').unlockedAt, 0);

  // Release cleanup / duplicate terminal events on settled round are idempotent (rejected).
  assert.equal(sport.onEvent(state, { type: 'land', round: 'r1', species: 'snakehead', weight: 900 }, t0 + 1600), false);
  assert.equal(sport.onEvent(state, { type: 'miss', round: 'r1' }, t0 + 1610), false);
  assert.equal(sport.onEvent(state, { type: 'escaped', round: 'r1' }, t0 + 1620), false);

  // Out-of-order old round rejected after new cast starts.
  assert.equal(sport.onCast(state, 'r2', 'popper', t0 + 2000), true);
  assert.equal(sport.onCast(state, 'r3', 'popper', t0 + 2100), true); // abandons r2 and resets streak
  assert.equal(state.sport.stats.streak, 0);
  assert.equal(state.sport.stats.bestStreak, 1);
  assert.equal(sport.onEvent(state, { type: 'bite', round: 'r2' }, t0 + 2150), false);
  assert.equal(sport.onEvent(state, { type: 'bite', round: 'r3', species: 'bass' }, t0 + 2200), true);

  // cancelRound cancels active round + streak, preserves history, and is idempotent.
  assert.equal(sport.cancelRound(state, t0 + 2300), true);
  assert.equal(sport.cancelRound(state, t0 + 2310), false);
  assert.equal(sport.onEvent(state, { type: 'hook', round: 'r3', species: 'bass' }, t0 + 2320), false);
  assert.equal(state.sport.stats.landed, 1);
  assert.equal(state.sport.stats.bestStreak, 1);

  // Restart does not continue an in-flight cast.
  assert.equal(sport.onCast(state, 'r-half', 'minnow', t0 + 3000), true);
  assert.equal(sport.onEvent(state, { type: 'hook', round: 'r-half', species: 'bass' }, t0 + 3100), true);
  const restarted = { ...state, sport: sport.restore(JSON.parse(JSON.stringify(state.sport)), state.catches) };
  assert.equal(sport.onEvent(restarted, { type: 'land', round: 'r-half', species: 'bass', weight: 500, length: 35 }, t0 + 3200), false);
});

test('challenge 1 (slam): five-species grand slam, subset collection, duplicate catch, persistence, and unreachability', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const fullState = makeState(t0, ALL_SPECIES.slice(0, 5));
  assert.deepEqual(sport.command(fullState, { type: 'start', kind: 'slam' }, t0), { ok: true });
  assert.equal(fullState.sport.challenge.title, '五鱼大满贯');
  assert.equal(fullState.sport.challenge.goal, 5);
  assert.equal(fullState.sport.challenge.endsAt, 0);

  // Catch bass twice -> progress stays 1.
  landCatch(fullState, 's1', 'minnow', { species: 'bass', weight: 580, length: 36, fightMs: 6000 }, t0 + 1000);
  landCatch(fullState, 's2', 'minnow', { species: 'bass', weight: 610, length: 37, fightMs: 6200 }, t0 + 10000);
  assert.equal(fullState.sport.challenge.progress, 1);

  // Save and restore mid-slam; catching bass again still does not advance.
  fullState.sport = sport.restore(JSON.parse(JSON.stringify(fullState.sport)), fullState.catches);
  landCatch(fullState, 's3', 'spoon', { species: 'bass', weight: 590, length: 36 }, t0 + 20000);
  assert.equal(fullState.sport.challenge.progress, 1);

  // Catch remaining 4 species -> won + unlocks 五鱼大满贯.
  ['smallmouth', 'salmon', 'culter', 'snakehead'].forEach((sp, i) => {
    landCatch(fullState, `s-rest-${i}`, 'spinner', { species: sp, weight: 800, length: 42 }, t0 + 30000 + i * 10000);
  });
  assert.equal(fullState.sport.challenge.status, 'won');
  assert.equal(fullState.sport.challenge.progress, 5);
  assert.ok(fullState.sport.achievements.find(a => a.id === 'five-slam').unlockedAt > 0);

  // Subset with 1 dead fish -> excludes dead & hidden fish, titled 鱼种集齐.
  const subState = makeState(t0, ['bass', 'salmon', 'snakehead']);
  subState.school.snakehead.fedAt = t0 - 15 * DAY; // dead
  assert.deepEqual(sport.command(subState, { type: 'start', kind: 'slam' }, t0), { ok: true });
  assert.equal(subState.sport.challenge.title, '鱼种集齐');
  assert.equal(subState.sport.challenge.goal, 2);
  assert.deepEqual(subState.sport.challenge.target, ['bass', 'salmon']);

  // Catch bass, then bass dies -> already caught, so slam stays active.
  landCatch(subState, 'sub1', 'minnow', { species: 'bass', weight: 500, length: 35 }, t0 + 1000);
  subState.school.bass.fedAt = t0 - 15 * DAY;
  assert.equal(sport.tick(subState, t0 + 2000), false);
  assert.equal(subState.sport.challenge.status, 'active');

  // Remaining target salmon gets hidden -> tick fails challenge.
  subState.visibleSpecies = ['bass'];
  assert.equal(sport.tick(subState, t0 + 3000), true);
  assert.equal(subState.sport.challenge.status, 'lost');
  assert.equal(sport.tick(subState, t0 + 4000), false);
});

test('challenge 2 (casts): 10-cast limit cannot be bypassed by misses/escapes/breaks/cancels/restarts', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const state = makeState(t0, ['bass', 'salmon']);
  state.school.bass.fedAt = t0 - 15 * DAY; // bass is dead

  // Rejects dead or hidden target.
  assert.equal(sport.command(state, { type: 'start', kind: 'casts', target: 'bass' }, t0).ok, false);
  assert.equal(sport.command(state, { type: 'start', kind: 'casts', target: 'culter' }, t0).ok, false);

  // Default target picks visible alive fish (salmon) when activeSpecies (bass) is dead.
  assert.equal(sport.command(state, { type: 'start', kind: 'casts' }, t0).ok, true);
  assert.equal(state.sport.challenge.target, 'salmon');
  assert.equal(state.sport.challenge.goal, 10);
  assert.equal(state.sport.challenge.endsAt, 0);

  // Spend 9 casts via miss, escaped, broken, cancelRound, and wrong species (revive bass first).
  state.school.bass.fedAt = t0;
  for (let i = 1; i <= 4; i++) {
    assert.equal(sport.onCast(state, `c${i}`, 'minnow', t0 + i * 1000), true);
    assert.equal(sport.onEvent(state, { type: 'miss', round: `c${i}` }, t0 + i * 1000 + 500), true);
  }
  assert.equal(sport.onCast(state, 'c5', 'minnow', t0 + 5000), true);
  assert.equal(sport.onEvent(state, { type: 'bite', round: 'c5', species: 'salmon' }, t0 + 5100), true);
  assert.equal(sport.onEvent(state, { type: 'escaped', round: 'c5' }, t0 + 5200), true);

  assert.equal(sport.onCast(state, 'c6', 'minnow', t0 + 6000), true);
  assert.equal(sport.onEvent(state, { type: 'hook', round: 'c6', species: 'salmon' }, t0 + 6100), true);
  assert.equal(sport.onEvent(state, { type: 'broken', round: 'c6' }, t0 + 6200), true);

  assert.equal(sport.onCast(state, 'c7', 'minnow', t0 + 7000), true);
  assert.equal(sport.cancelRound(state, t0 + 7100), true);

  landCatch(state, 'c8', 'minnow', { species: 'bass', weight: 500, length: 35 }, t0 + 8000);
  assert.equal(sport.onCast(state, 'c9', 'minnow', t0 + 15000), true);
  assert.equal(sport.onEvent(state, { type: 'miss', round: 'c9' }, t0 + 15500), true);

  assert.equal(state.sport.challenge.progress, 9);
  assert.equal(state.sport.challenge.status, 'active');
  assert.match(state.sport.challenge.detail, /剩余 1 竿/);

  // Cast #10 in flight stays active until settled, and winning on cast #10 works!
  assert.equal(sport.onCast(state, 'c10', 'spoon', t0 + 16000), true);
  assert.equal(state.sport.challenge.progress, 10);
  assert.equal(state.sport.challenge.status, 'active');

  // Clone state at cast #10 in-flight to also test restart abandonment -> lost.
  const abandonedRestart = sport.restore(JSON.parse(JSON.stringify(state.sport)), state.catches);
  assert.equal(abandonedRestart.challenge.status, 'lost');

  // Landing target on cast #10 wins!
  assert.equal(sport.onEvent(state, { type: 'hook', round: 'c10', species: 'salmon' }, t0 + 16200), true);
  assert.equal(sport.onEvent(state, { type: 'land', round: 'c10', species: 'salmon', weight: 1500, length: 53 }, t0 + 19000), true);
  assert.equal(state.sport.challenge.status, 'won');

  // Losing on cast #10 miss.
  assert.equal(sport.command(state, { type: 'start', kind: 'casts', target: 'salmon' }, t0 + 20000).ok, true);
  for (let i = 1; i <= 10; i++) {
    assert.equal(sport.onCast(state, `lose-${i}`, 'minnow', t0 + 20000 + i * 100), true);
    assert.equal(sport.onEvent(state, { type: 'miss', round: `lose-${i}` }, t0 + 20050 + i * 100), true);
  }
  assert.equal(state.sport.challenge.status, 'lost');
});

test('challenge 3 (timed): absolute-time deadline persists across restart and rejects late wins', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const state = makeState(t0, ['bass', 'salmon']);
  assert.deepEqual(sport.command(state, { type: 'start', kind: 'timed' }, t0), { ok: true });
  const ch = state.sport.challenge;
  assert.equal(ch.endsAt, t0 + 300_000);
  assert.ok(ch.goal >= 500);

  // Partial progress before restart.
  landCatch(state, 't1', 'vib', { species: 'bass', weight: 400, length: 32, fightMs: 3000 }, t0 + 10_000);
  assert.equal(state.sport.challenge.progress, 400);
  assert.equal(state.sport.challenge.status, 'active');

  // cancelRound (e.g. switching to tease) does not reset timer or progress.
  assert.equal(sport.cancelRound(state, t0 + 20_000), true);
  assert.equal(state.sport.challenge.endsAt, t0 + 300_000);
  assert.equal(state.sport.challenge.progress, 400);

  // Restart and check timeout branch using absolute time.
  const expiredState = { ...state, sport: sport.restore(JSON.parse(JSON.stringify(state.sport)), state.catches) };
  assert.equal(sport.tick(expiredState, t0 + 299_999), false);
  assert.equal(sport.tick(expiredState, t0 + 300_000), true);
  assert.equal(expiredState.sport.challenge.status, 'lost');
  assert.equal(sport.tick(expiredState, t0 + 310_000), false);

  // Late catch after endsAt still updates stats, does NOT win expired timed challenge.
  const lateState = { ...state, sport: sport.restore(JSON.parse(JSON.stringify(state.sport)), state.catches) };
  assert.equal(sport.onCast(lateState, 't-late', 'vib', t0 + 295_000), true);
  assert.equal(sport.onEvent(lateState, { type: 'hook', round: 't-late', species: 'salmon' }, t0 + 296_000), true);
  assert.equal(sport.onEvent(lateState, { type: 'land', round: 't-late', species: 'salmon', weight: 9000, length: 70 }, t0 + 301_000), true);
  assert.equal(lateState.sport.challenge.status, 'lost');
  assert.equal(lateState.sport.stats.landed, 2);

  // Winning before endsAt after restart.
  const winState = { ...state, sport: sport.restore(JSON.parse(JSON.stringify(state.sport)), state.catches) };
  landCatch(winState, 't-win', 'swimbait', { species: 'salmon', weight: ch.goal, length: 60 }, t0 + 120_000);
  assert.equal(winState.sport.challenge.status, 'won');
});

test('challenge 4 (streak): starts fresh, breaks on miss/escaped/broken/cancelRound, wins on 3 consecutive', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const state = makeState(t0, ['bass']);

  // Pre-existing streak does not carry into new streak challenge.
  landCatch(state, 'pre1', 'minnow', { species: 'bass', weight: 500, length: 35 }, t0 + 1000);
  assert.equal(state.sport.stats.streak, 1);
  assert.deepEqual(sport.command(state, { type: 'start', kind: 'streak' }, t0 + 10000), { ok: true });
  assert.equal(state.sport.challenge.progress, 0);
  assert.equal(state.sport.challenge.endsAt, 0);

  landCatch(state, 'st1', 'minnow', { species: 'bass', weight: 510, length: 35 }, t0 + 11000);
  landCatch(state, 'st2', 'minnow', { species: 'bass', weight: 520, length: 35 }, t0 + 20000);
  assert.equal(state.sport.challenge.progress, 2);

  // Empty cast breaks streak and challenge progress.
  assert.equal(sport.onCast(state, 'st-miss', 'minnow', t0 + 30000), true);
  assert.equal(sport.onEvent(state, { type: 'miss', round: 'st-miss' }, t0 + 30500), true);
  assert.equal(state.sport.stats.streak, 0);
  assert.equal(state.sport.challenge.progress, 0);
  assert.equal(state.sport.challenge.status, 'active');

  // 1 catch then cancelRound resets streak.
  landCatch(state, 'st3', 'minnow', { species: 'bass', weight: 530, length: 35 }, t0 + 40000);
  assert.equal(state.sport.challenge.progress, 1);
  assert.equal(sport.cancelRound(state, t0 + 45000), true);
  assert.equal(state.sport.challenge.progress, 0);
  assert.equal(state.sport.stats.streak, 0);

  // 3 consecutive catches win and unlock streak-3.
  landCatch(state, 'w1', 'texas', { species: 'bass', weight: 540, length: 36 }, t0 + 50000);
  landCatch(state, 'w2', 'texas', { species: 'bass', weight: 550, length: 36 }, t0 + 60000);
  landCatch(state, 'w3', 'texas', { species: 'bass', weight: 560, length: 36 }, t0 + 70000);
  assert.equal(state.sport.challenge.status, 'won');
  assert.equal(state.sport.stats.bestStreak, 3);
  assert.ok(state.sport.achievements.find(a => a.id === 'streak-3').unlockedAt > 0);
});

test('challenge 5 (lure): auto-sets state.lure, rejects unknown lure, requires matching lure to win', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const state = makeState(t0, ['snakehead', 'bass']);

  assert.equal(sport.command(state, { type: 'start', kind: 'lure', lure: 'bad-lure' }, t0).ok, false);
  assert.deepEqual(sport.command(state, { type: 'start', kind: 'lure', lure: 'frog' }, t0), { ok: true });
  assert.equal(state.lure, 'frog');
  assert.equal(state.sport.challenge.lure, 'frog');
  assert.equal(state.sport.challenge.endsAt, 0);

  // Catching with another lure does not complete challenge.
  landCatch(state, 'l1', 'minnow', { species: 'bass', weight: 550, length: 35 }, t0 + 1000);
  assert.equal(state.sport.challenge.status, 'active');
  assert.equal(state.sport.challenge.progress, 0);

  // Catching with frog completes challenge.
  landCatch(state, 'l2', 'frog', { species: 'snakehead', weight: 920, length: 44 }, t0 + 10000);
  assert.equal(state.sport.challenge.status, 'won');
  assert.equal(state.sport.challenge.progress, 1);
});

test('challenge 6 (ul): auto-equips UL rod, picks largest visible fish by size/species, fails if rod changed away', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const state = makeState(t0, ['bass', 'salmon']);
  // Make bass an old large fish (28+ days old) and salmon a newborn small fish so bass is heavier!
  state.school.bass = { ...newFish(t0 - 35 * DAY, 12345), species: 'bass', fedAt: t0 };
  state.school.salmon = { ...newFish(t0, 12345), species: 'salmon', fedAt: t0 };

  assert.equal(state.sport.gear.rod, 'M');
  assert.deepEqual(sport.command(state, { type: 'start', kind: 'ul' }, t0), { ok: true });
  assert.equal(state.sport.gear.rod, 'UL');
  assert.equal(state.sport.challenge.target, 'bass');
  assert.match(state.sport.challenge.detail, /UL/);
  assert.match(state.sport.challenge.detail, /大口黑鲈/);
  assert.equal(state.sport.challenge.endsAt, 0);

  // Catching smaller salmon does not win UL challenge.
  landCatch(state, 'u1', 'spinner', { species: 'salmon', weight: 550, length: 38 }, t0 + 1000);
  assert.equal(state.sport.challenge.status, 'active');

  // Catching larger target bass with UL rod wins and unlocks UL achievement.
  landCatch(state, 'u2', 'chatter', { species: 'bass', weight: 1800, length: 52 }, t0 + 10000);
  assert.equal(state.sport.challenge.status, 'won');
  assert.ok(state.sport.achievements.find(a => a.id === 'ul-challenger').unlockedAt > 0);

  // Switching rod away from UL while active fails the challenge.
  assert.deepEqual(sport.command(state, { type: 'start', kind: 'ul' }, t0 + 20000), { ok: true });
  assert.equal(state.sport.gear.rod, 'UL');
  assert.deepEqual(sport.command(state, { type: 'gear', gear: { rod: 'H' } }, t0 + 21000), { ok: true });
  assert.equal(state.sport.challenge.status, 'lost');
});

test('challenge 7 (perfect) and dead-pool guards across challenges', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const state = makeState(t0, ['culter']);

  assert.deepEqual(sport.command(state, { type: 'start', kind: 'perfect' }, t0), { ok: true });
  assert.equal(state.sport.challenge.endsAt, 0);

  // Non-perfect catch does not win.
  landCatch(state, 'p1', 'pencil', { species: 'culter', weight: 700, length: 45, perfect: false }, t0 + 1000);
  assert.equal(state.sport.challenge.status, 'active');

  // Perfect catch wins and unlocks 完美控线.
  landCatch(state, 'p2', 'pencil', { species: 'culter', weight: 750, length: 46, fightMs: 3200, perfect: true }, t0 + 10000);
  assert.equal(state.sport.challenge.status, 'won');
  assert.ok(state.sport.achievements.find(a => a.id === 'perfect-control').unlockedAt > 0);

  // Zero visible alive fish rejects starting any challenge and fails active challenge on tick.
  assert.deepEqual(sport.command(state, { type: 'start', kind: 'perfect' }, t0 + 20000), { ok: true });
  state.school.culter.fedAt = t0 - 15 * DAY;
  assert.equal(sport.tick(state, t0 + 21000), true);
  assert.equal(state.sport.challenge.status, 'lost');
  for (const kind of ['slam', 'casts', 'timed', 'streak', 'lure', 'ul', 'perfect']) {
    assert.equal(sport.command(state, { type: 'start', kind }, t0 + 22000).ok, false);
  }
});

test('achievements unlock genuinely (黑鱼猎手, 路亚大师, 速战速决, 巨物纪录, etc.) and preserve unlockedAt', () => {
  const t0 = Date.UTC(2026, 11, 20, 12, 0, 0);
  const state = makeState(t0, ALL_SPECIES);

  const plan = [
    ['frog', 'snakehead', 900, 43, 6500, false],
    ['popper', 'snakehead', 1100, 46, 4200, true],
    ['texas', 'snakehead', 2100, 58, 7200, false],
    ['pencil', 'culter', 850, 48, 5500, false],
    ['spoon', 'salmon', 1900, 56, 8100, false],
    ['spinner', 'smallmouth', 450, 32, 3100, false],
    ['chatter', 'bass', 720, 38, 4900, false],
    ['swimbait', 'bass', 950, 42, 5200, false],
    ['minnow', 'bass', 680, 37, 4500, false],
    ['vib', 'salmon', 1600, 53, 6000, false],
  ];

  plan.forEach(([lure, species, weight, length, fightMs, perfect], idx) => {
    landCatch(state, `ach-${idx}`, lure, { species, weight, length, fightMs, perfect }, t0 + idx * 20_000);
  });

  const byId = Object.fromEntries(state.sport.achievements.map(a => [a.id, a]));
  assert.ok(byId['first-catch'].unlockedAt > 0);
  assert.ok(byId['perfect-control'].unlockedAt > 0);
  assert.ok(byId['streak-3'].unlockedAt > 0);
  assert.ok(byId['snakehead-hunter'].unlockedAt > 0);
  assert.ok(byId['five-slam'].unlockedAt > 0);
  assert.ok(byId['lure-collector'].unlockedAt > 0);
  assert.ok(byId['speed-angler'].unlockedAt > 0);
  assert.ok(byId['heavyweight'].unlockedAt > 0);
  assert.ok(byId['lure-master'].unlockedAt > 0);
  assert.equal(state.sport.stats.fastestMs, 3100);
  assert.equal(state.sport.stats.longestMs, 8100);
  assert.equal(state.sport.stats.landed, 10);

  // Unlocked timestamps survive restart and are not overwritten by later catches.
  const firstAt = byId['first-catch'].unlockedAt;
  const hunterAt = byId['snakehead-hunter'].unlockedAt;
  state.sport = sport.restore(JSON.parse(JSON.stringify(state.sport)), state.catches);
  landCatch(state, 'ach-extra', 'frog', { species: 'snakehead', weight: 950, length: 44, fightMs: 5000 }, t0 + 500_000);
  assert.equal(state.sport.achievements.find(a => a.id === 'first-catch').unlockedAt, firstAt);
  assert.equal(state.sport.achievements.find(a => a.id === 'snakehead-hunter').unlockedAt, hunterAt);
});

test('six species grand slam survives restart and leaves the five-species milestone intact', () => {
  const t=Date.UTC(2026,11,23);
  const state=makeState(t);
  assert.equal(sport.command(state,{type:'start',kind:'slam'},t).ok,true);
  assert.equal(state.sport.challenge.title,'六鱼大满贯');
  const unlocked=id=>Boolean(state.sport.achievements.find(a=>a.id===id).unlockedAt);
  const ids=['mandarin','salmon','bass','snakehead','culter','smallmouth'];
  ids.forEach((id,i)=>{
    if(i===5){
      assert.ok(unlocked('five-slam')&&!unlocked('six-slam'));
      state.sport=sport.restore(JSON.parse(JSON.stringify(state.sport)),[]);
      assert.equal(state.sport.challenge.goal,6);
      assert.equal(state.sport.challenge.progress,5);
      assert.deepEqual(state.sport.challenge.target,['smallmouth']);
    }
    landCatch(state,'mandarin-slam-'+i,'texas',{species:id},t+1000+i*10000);
  });
  assert.equal(state.sport.challenge.status,'won');
  assert.ok(unlocked('six-slam')&&unlocked('five-slam'));
});
