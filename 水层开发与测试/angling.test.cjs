'use strict';

// Run with: node --test 水层开发与测试/angling.test.cjs
// In-memory patch anchor validation and targeted gameplay unit tests (no build writes, no GUI).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const devDir = __dirname;
const rootDir = path.resolve(devDir, '..');
const enhancedAppDir = path.join(rootDir, '开心鲈鲈-透明水层版', 'resources', 'app');
const patchAngling = require(path.join(devDir, 'patch-angling.cjs'));

const readNormalized = (file) => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

function loadAnglingModule() {
  const code = readNormalized(path.join(devDir, 'angling.js')) + `
  module.exports = {
    DEFAULT_GEAR, LURE_SPECIES, GESTURE_LABELS, LURE_GESTURES,
    ROD_SPECS, REEL_SPECS, LINE_SPECS, HOOK_SPECS,
    normalizeGear, gearKey, computeGearProfile, gestureMatchQuality,
    lureSpeciesAttraction, GestureTracker, SplashFX,
    createAnglingMeter, stepAnglingMeter, createSpeciesFightState,
    triggerSpeciesAction, stepSpeciesFight, LureHud, getAnglingLureInterest
  };`;
  const mod = { exports: {} };
  const ctx = vm.createContext({
    module: mod,
    exports: mod.exports,
    Math,
    Date,
    Object,
    Array,
    Number,
    String,
    Boolean,
    Infinity,
    NaN,
    console,
  });
  vm.runInContext(code, ctx, { filename: 'angling.js' });
  return mod.exports;
}

function makeFakeOverlay() {
  return {
    rings: [],
    bubbles: [],
    floaters: [],
    toasts: [],
    gauges: [],
    lines: [],
    polaroidVisible: false,
    ring(x, y, r) { this.rings.push({ x, y, r }); },
    bubble(x, y, opts) { this.bubbles.push({ x, y, opts }); },
    floater(x, y, text, color) { this.floaters.push({ x, y, text, color }); },
    showToast(text, ms) { this.toasts.push({ text, ms }); },
    hideToast() {},
    gauge(x, y, meter) { this.gauges.push(meter ? { x, y, meter } : null); },
    setLine(a, b) { this.lines.push(a && b ? { a, b } : null); },
    showPolaroid(_p, info, onRelease) { this.polaroidVisible = true; this.lastInfo = info; this.onRelease = onRelease; },
    hidePolaroid() { this.polaroidVisible = false; },
    toCanvas(x, y) { return [x, y]; },
    ctx: null,
  };
}

test('in-memory build + patch-angling.cjs + patch-photo.cjs anchors compile cleanly without writing', () => {
  let src = readNormalized(path.join(rootDir, 'resources', 'app', 'app', 'bundle.js'));
  const at = (anchor) => {
    const i = src.indexOf(anchor);
    assert(i >= 0 && i === src.lastIndexOf(anchor), 'Expected single match for: ' + anchor.slice(0, 90));
    return i;
  };
  const sub = (a, b) => { const i = at(a); src = src.slice(0, i) + b + src.slice(i + a.length); };
  const between = (a, b, repl = '') => {
    const s = at(a), e = at(b);
    assert(e > s, 'Bad range for ' + a);
    src = src.slice(0, s) + repl + src.slice(e);
  };

  // Replay D/build.cjs transforms in memory.
  between('    async init(settings2) {', '    field() {');
  between('    animateReplacement() {', '    update(dt, t, pointer) {');
  between('      if (this.release) this.updateRelease(dt);', '        if (this.drag.active) {', '      if (this.condition?.kind === "dead") {\n        this.state = "dead";\n');
  between('    pickWanderTarget() {', '    setState(next) {');
  between('      if (this.lurePhase === "none" && !this.castPending) {', '    onPointerMove(x, y) {', '    }\n');
  sub('Math.min(24, (dist - 12) * 0.46)', 'Math.min(this.traits.speed, (dist - 12) * 0.52)');
  sub('freq: moving ? 1.1 : 0.72,', 'freq: (moving ? 1.1 : 0.72) * this.traits.beat,');
  sub('tailAmp: moving ? 0.092 : 0.035,', 'tailAmp: (moving ? 0.092 : 0.035) * this.traits.stroke,');
  sub('        this.lure.update(dt, t, {\n          anchor,', '        if (this.school.driver === this) this.lure.update(dt, t, {\n          anchor,');
  sub('if (holding && this.reelFor > 0.38', 'if (this.school.driver === this && holding && this.reelFor > 0.38');
  sub('const range = Math.max(168, appetite.radius * interest);', 'const range = Math.max(168, appetite.radius * interest * this.attraction());');
  sub('      return profile.bite;', '      return Math.min(.97, profile.bite * this.attraction());');
  sub('const targetSpeed = firstAttack ? Math.min(260, dist * 1.15) : (dist < 90 ? 12 : 30 * interest) * appetite.approach;', 'const targetSpeed = this.traits.dash * (firstAttack ? Math.min(245, dist * 1.15) : (dist < 90 ? 12 : 36 * interest) * appetite.approach);');
  sub('this.api.registerHook(cast).then', 'this.api.registerHook(cast, this.species).then');
  sub('this.overlay.floater(this.fish.pos.x, this.fish.pos.y - 50, "\\u4E2D\\u9C7C\\uFF01"', 'this.overlay.floater(this.fish.pos.x, this.fish.pos.y - 50, this.label + "上钩！"');
  sub('this.fight.level = clamp3((this.fish.scalePx / FISH_PX - 0.7) / 0.8, 0, 1);', 'this.fight.level = clamp3((this.fish.scalePx / (FISH_PX * this.traits.size) - 0.7) / 0.8 + this.traits.fight, 0, 1);');
  between('          this.overlay.showToast(`\\u5403', '        }\n        if (bite > food.swallowTime', '          this.school.creditMeal(this, food);\n');
  sub('this.steer(contact.x, contact.y, rush ? 375 : hungry ? 104 : 77,', 'this.steer(contact.x, contact.y, this.traits.dash * (rush ? 345 : hungry ? 116 : 82),');
  sub('      const png = await this.overlay.composePolaroid(photo, info);', '      if (!photo && this.landed !== landed) return;\n      const png = await this.overlay.composePolaroid(photo, info);');
  between('        this.settings.catches = this.settings.catches || [];', '    releaseFish() {', '        this.school.recordCatch(res, info);\n      } else this.overlay.showToast("照片未能保存，请检查磁盘空间", 3200);\n    }\n');
  sub('  // src/main.js', readNormalized(path.join(devDir, 'school.js')) + '\n  // src/main.js');
  sub('  raiseAgain.addEventListener("click", () => api.replaceDeadFish());', '  let deadTarget = null;\n  raiseAgain.addEventListener("click", () => { if (deadTarget) api.replaceDeadFish(deadTarget.species); });');
  sub('renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));', 'renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(3800000 / (view.w * view.h))));');
  sub('  var fish = new Fish();', '');
  between('  var game = new Game({', '  var settings = null;', '  const school = new School({lure, minnow, overlay, view, api, capture:captureFish});\n');
  between('  var lastWindowTarget = "";', '  function setIgnore(next) {');
  between('  window.addEventListener("mousemove", (e) => {', '  async function readFishFrame(center, span) {', readNormalized(path.join(devDir, 'input.js')) + '\n');
  sub('async function readFishFrame(center, span) {', 'async function readFishFrame(center, span, subject) {');
  sub('        renderer.render(scene, snap);', '        school.renderPortrait(subject, () => renderer.render(scene, snap));');
  sub('readFishFrame(f.pivot.position, f.scalePx * 0.66)', 'readFishFrame(f.pivot.position, f.scalePx * 0.70, f)');
  sub('readFishFrame(center, Math.max(extent.x, extent.y) * 0.57)', 'readFishFrame(center, Math.max(extent.x, extent.y) * 0.59, f)');
  between('  function tick(now2) {', '  boot().catch((err) => {', readNormalized(path.join(devDir, 'entry.js')) + '\n');

  // Embed R/shared/life.cjs and run patch-rigs.cjs (if present) + patch-angling.cjs in exact build.cjs order.
  const lifeCode = readNormalized(path.join(enhancedAppDir, 'shared', 'life.cjs')).replace("require('./skin-palettes.json')", 'require_skin_palettes()');
  between('  // shared/life.cjs', '  // src/photo.js',
    '  // shared/life.cjs\n  var require_life = __commonJS({\n    "shared/life.cjs"(exports, module) {\n' + lifeCode + '\n    }\n  });\n\n');
  const patchRigsPath = path.join(devDir, 'patch-rigs.cjs');
  if (fs.existsSync(patchRigsPath)) {
    require(patchRigsPath)({ sub, between, read: readNormalized, at });
  }
  patchAngling({ sub, between, read: readNormalized, at });
  assert.doesNotThrow(() => new vm.Script(src, { filename: 'bundle-in-memory.js' }));

  // Verify patch-photo.cjs anchors still match uniquely AFTER patch-angling.cjs!
  const photoAnchors = [
    '  // src/photo-metadata.js',
    `      const { seed, scale } = appearance(this.settings.fish);
      const lengthCm = ((28 + seed * 16) * scale).toFixed(1);
      const weight = Math.round(0.0125 * Math.pow(parseFloat(lengthCm), 3));
      const prev = this.settings.catches || [];
      const prevMax = prev.reduce((m, c) => Math.max(m, c.info && c.info.weight || 0), 0);
      const isRecord = weight > prevMax;`,
    '        length: lengthCm,',
  ];
  for (const a of photoAnchors) {
    const idx = src.indexOf(a);
    assert(idx >= 0 && idx === src.lastIndexOf(a), 'patch-photo anchor broken: ' + a.slice(0, 60));
  }
  // Confirm onCatchInfo runs right after info assembly and right before showPolaroid.
  const idxInfo = src.indexOf('        lureName: LURES[this.castLure] || LURES[LURE_ID]');
  const idxHook = src.indexOf('      this.onCatchInfo?.(info);');
  const idxShow = src.indexOf('      this.overlay.showPolaroid(null, info, () => this.releaseFish());');
  assert(idxInfo > 0 && idxHook > idxInfo && idxShow > idxHook, 'onCatchInfo order must be info -> onCatchInfo -> showPolaroid');
});

test('all 13 lures have spec-compliant species preferences and distinct gesture affinities', () => {
  const { LURES } = require(path.join(enhancedAppDir, 'shared', 'life.cjs'));
  const A = loadAnglingModule();
  const lureIds = Object.keys(LURES);
  assert.equal(lureIds.length, 13);

  const expectedPrefs = {
    'jig-paddle-tail': ['bass', 'mandarin'],
    'jig-curly-tail': ['smallmouth'],
    minnow: ['culter'],
    wacky: ['snakehead'],
    vib: ['salmon', 'mandarin'],
    frog: ['snakehead'],
    popper: ['bass'],
    pencil: ['culter'],
    spoon: ['culter', 'salmon'],
    spinner: ['salmon', 'smallmouth'],
    chatter: ['bass'],
    texas: ['bass', 'snakehead', 'mandarin'],
    swimbait: ['bass', 'snakehead'],
  };

  for (const id of lureIds) {
    assert.deepEqual(Array.from(A.LURE_SPECIES[id]), expectedPrefs[id], 'Species preference mismatch for ' + id);
    for (const sp of expectedPrefs[id]) {
      assert.equal(A.lureSpeciesAttraction(id, sp), 1.28);
    }
    assert(A.LURE_GESTURES[id]?.primary?.length >= 1, 'Missing gesture preference for ' + id);
  }
  // Distinguish T-tail steady vs curly-tail hop.
  assert.equal(A.gestureMatchQuality('jig-paddle-tail', 'steady'), 2);
  assert.equal(A.gestureMatchQuality('jig-paddle-tail', 'hop'), 0);
  assert.equal(A.gestureMatchQuality('jig-curly-tail', 'hop'), 2);
  assert.equal(A.gestureMatchQuality('jig-curly-tail', 'steady'), 0);
  assert.equal(A.gestureMatchQuality('minnow', 'twitch'), 2);
  assert.equal(A.gestureMatchQuality('wacky', 'drop'), 2);
  assert.equal(A.gestureMatchQuality('wacky', 'shake'), 2);
});

test('all 7 gestures are reliably detected, return empty string when idle, and never stack infinitely', () => {
  const A = loadAnglingModule();
  const field = { x: 0, y: 80, w: 1200, h: 620 }; // bottomY = 700
  const overlay = makeFakeOverlay();

  // 1. Steady (continuous hold)
  {
    const gt = new A.GestureTracker();
    const lure = { mode: 'reel', pos: { x: 400, y: 360 } };
    let res = '';
    for (let i = 0; i <= 30; i++) {
      res = gt.update(0.03, i * 0.03, { x: 420, y: 300 }, true, lure, field, 'jig-paddle-tail', overlay);
    }
    assert.equal(res, 'steady');
    // Driver-only single sample per timestamp check
    assert.equal(gt.update(0.03, 30 * 0.03, { x: 999, y: 999 }, true, lure, field, 'jig-paddle-tail', overlay), 'steady');
    // Anti-stacking check: repeated frames keep bonus strictly capped at 1.22
    const b1 = gt.currentBonus(0.95, 'jig-paddle-tail');
    for (let i = 31; i <= 90; i++) {
      gt.update(0.03, i * 0.03, { x: 420, y: 300 }, true, lure, field, 'jig-paddle-tail', overlay);
    }
    const b2 = gt.currentBonus(2.75, 'jig-paddle-tail');
    assert.equal(b1.attract, 1.22);
    assert.equal(b2.attract, 1.22);
    assert.equal(b2.bite, 1.22);
  }

  // 2. Twitch (2 quick taps + pause)
  {
    const gt = new A.GestureTracker();
    const lure = { mode: 'fall', pos: { x: 400, y: 320 } };
    const step = (t, hold) => gt.update(0.02, t, { x: 400, y: 260 }, hold, lure, field, 'minnow', overlay);
    // Tap 1: 0.10 -> 0.22
    step(0.08, false);
    step(0.10, true); step(0.16, true); step(0.22, false);
    // Gap 0.14s, Tap 2: 0.36 -> 0.48
    step(0.30, false);
    step(0.36, true); step(0.42, true); step(0.48, false);
    // Pause >= 0.12s
    assert.equal(step(0.64, false), 'twitch');
  }

  // 3. Hop (short tap at/near bottom)
  {
    const gt = new A.GestureTracker();
    const lure = { mode: 'bottom', pos: { x: 400, y: 695 } };
    const step = (t, hold) => gt.update(0.02, t, { x: 400, y: 400 }, hold, lure, field, 'jig-curly-tail', overlay);
    step(0.10, false);
    step(0.20, true);
    step(0.30, true);
    lure.mode = 'lift';
    assert.equal(step(0.36, false), 'hop');
  }

  // 4. Drag (intermittent short presses)
  {
    const gt = new A.GestureTracker();
    const lure = { mode: 'fall', pos: { x: 400, y: 420 } };
    const step = (t, hold) => gt.update(0.02, t, { x: 400, y: 320 }, hold, lure, field, 'texas', overlay);
    step(0.05, false);
    // Press 1: 0.10 -> 0.38 (0.28s)
    step(0.10, true); step(0.24, true); step(0.38, false);
    // Pause 0.56s
    step(0.66, false);
    // Press 2: 0.94 -> 1.24 (0.30s)
    step(0.94, true); step(1.10, true);
    assert.equal(step(1.24, false), 'drag');
  }

  // 5. Shake (small repeated wiggles)
  {
    const gt = new A.GestureTracker();
    const lure = { mode: 'fall', pos: { x: 400, y: 340 } };
    const xs = [400, 418, 398, 420, 396, 419, 397, 417];
    let res = '';
    for (let i = 0; i < xs.length; i++) {
      res = gt.update(0.04, 0.1 + i * 0.04, { x: xs[i], y: 300 }, false, lure, field, 'wacky', overlay);
    }
    assert.equal(res, 'shake');
  }

  // 6. Dash (hold + fast directional move)
  {
    const gt = new A.GestureTracker();
    const lure = { mode: 'reel', pos: { x: 400, y: 320 } };
    let res = '';
    for (let i = 0; i <= 8; i++) {
      res = gt.update(0.025, 0.1 + i * 0.025, { x: 300 + i * 28, y: 300 }, true, lure, field, 'vib', overlay);
    }
    assert.equal(res, 'dash');
  }

  // 7. Drop (lift then release while falling)
  {
    const gt = new A.GestureTracker();
    const lure = { mode: 'lift', pos: { x: 400, y: 460 } };
    const step = (t, hold) => gt.update(0.04, t, { x: 400, y: 260 }, hold, lure, field, 'wacky', overlay);
    step(0.04, false);
    for (let i = 0; i <= 12; i++) {
      lure.pos.y = 460 - i * 4;
      step(0.10 + i * 0.04, true);
    }
    lure.mode = 'fall';
    step(0.62, false);
    assert.equal(step(0.74, false), 'drop');
    // Hitting bottom clears drop to empty string
    lure.mode = 'bottom';
    lure.pos.y = 700;
    assert.equal(step(0.82, false), '');
  }

  // 8. Casting or idle returns empty string ''
  {
    const gt = new A.GestureTracker();
    assert.equal(gt.update(0.03, 0.1, { x: 400, y: 300 }, false, { mode: 'cast', pos: { x: 400, y: 300 } }, field, 'minnow', overlay), '');
    assert.equal(gt.update(0.03, 0.2, { x: 400, y: 300 }, false, { mode: 'fall', pos: { x: 400, y: 300 } }, field, 'minnow', overlay), '');
  }
});

test('5 gear categories match exact baseline at default and meaningfully differentiate gameplay', () => {
  const A = loadAnglingModule();
  const base = A.computeGearProfile(A.DEFAULT_GEAR);
  assert.equal(base.hookThreshold, 1);
  assert.equal(base.windowScale, 1);
  assert.equal(base.retrieveScale, 1);
  assert.equal(base.fightReelSpeed, 1);
  assert.equal(base.levelDelta, 0);
  assert.equal(base.tightLimitScale, 1);
  assert.equal(base.slackLimitScale, 1);
  assert.equal(base.lineOutScale, 1);
  assert.equal(base.stealthScale, 1);
  assert.equal(base.tensionRiseScale, 1);
  assert.equal(base.tensionDropScale, 1);
  assert.equal(base.shockScale, 1);
  assert.equal(base.headshakeRisk, 1);

  const ul = A.computeGearProfile({ rod: 'UL', reel: 'spin', line: 'fluoro', drag: 20, hook: 'barbless' });
  const heavy = A.computeGearProfile({ rod: 'H', reel: 'lowprofile', line: 'pe', drag: 90, hook: 'treble' });

  // Rod & line & reel & drag & hook differences
  assert(ul.shockAbsorb > heavy.shockAbsorb);
  assert(ul.levelDelta > base.levelDelta && heavy.levelDelta < base.levelDelta);
  assert(ul.stealthScale > base.stealthScale && heavy.stealthScale < base.stealthScale);
  assert(heavy.retrieveScale > base.retrieveScale);
  assert(heavy.fightReelSpeed > ul.fightReelSpeed);
  assert(heavy.hookThreshold < ul.hookThreshold);
  assert(ul.lineOutScale > heavy.lineOutScale);
  assert(ul.slackLimitScale < heavy.slackLimitScale); // barbless < treble slack tolerance
  // Isolate hook effect on headshake risk (barbless > single > treble on identical rod/line)
  const barblessSame = A.computeGearProfile({ ...A.DEFAULT_GEAR, hook: 'barbless' });
  const trebleSame = A.computeGearProfile({ ...A.DEFAULT_GEAR, hook: 'treble' });
  assert(barblessSame.headshakeRisk > base.headshakeRisk && base.headshakeRisk > trebleSame.headshakeRisk);
  // Isolate rod+line shock effect (soft UL cushions better than stiff H+PE)
  const ulNylon = A.computeGearProfile({ ...A.DEFAULT_GEAR, rod: 'UL', line: 'nylon' });
  const hPe = A.computeGearProfile({ ...A.DEFAULT_GEAR, rod: 'H', line: 'pe' });
  assert(ulNylon.shockScale < base.shockScale && hPe.shockScale > base.shockScale);

  // Low drag slips instead of snapping; high drag tightens faster
  const lowDrag = A.computeGearProfile({ rod: 'UL', reel: 'spin', line: 'nylon', drag: 15, hook: 'single' });
  const highDrag = A.computeGearProfile({ rod: 'M', reel: 'spin', line: 'nylon', drag: 95, hook: 'single' });
  const mLow = A.createAnglingMeter(0.5, 0, lowDrag);
  const mHigh = A.createAnglingMeter(0.5, 0, highDrag);
  mLow.tension = 0.85;
  mHigh.tension = 0.85;
  const rLow = A.stepAnglingMeter(mLow, 0.05, true, 0.5, lowDrag);
  const rHigh = A.stepAnglingMeter(mHigh, 0.05, true, 0.5, highDrag);
  assert(rLow.dragSlip > 0, 'Low drag must trigger clutch slip at high tension');
  assert.equal(rHigh.dragSlip, 0, 'High drag must not slip');
  assert(mLow.tension < mHigh.tension, 'Low drag bleeds tension lower than high drag');
});

test('all 5 species actions produce distinct trajectories/poses and support headshake + turnback counterplay', () => {
  const A = loadAnglingModule();
  const bounds = { left: 100, right: 1100, top: 100, bottom: 700 };
  const gear = A.computeGearProfile(A.DEFAULT_GEAR);
  const overlay = makeFakeOverlay();
  const fx = new A.SplashFX();

  // Bass headshake: downward pointer movement triggers counterplay and reduces slack penalty
  {
    const sp = A.createSpeciesFightState('bass');
    A.triggerSpeciesAction(sp, 'bass', { x: 600, y: 360 }, bounds, overlay, fx);
    assert.equal(sp.active.kind, 'headshake');
    assert(fx.drops.length > 0, 'Bass leap should spawn local splash droplets');
    const rUncountered = A.stepSpeciesFight(sp, 0.05, 1.0, { x: 600, y: 360 }, { x: 600, y: 200 }, false, bounds, gear, overlay, fx);
    assert.equal(sp.active.countered, false);
    assert(rUncountered.slackPenaltyRate > 0.5);
    assert(rUncountered.poseOverride.mouth > 0.8);
    // Now move pointer sharply downward (压竿)
    const rCountered = A.stepSpeciesFight(sp, 0.05, 1.05, { x: 600, y: 360 }, { x: 600, y: 245 }, false, bounds, gear, overlay, fx);
    assert.equal(sp.active.countered, true);
    assert(rCountered.slackPenaltyRate < rUncountered.slackPenaltyRate * 0.35);
  }

  // Culter turnback: slack when not holding, neutralized & line recovered when holding
  {
    const sp = A.createSpeciesFightState('culter');
    sp.active = { kind: 'turnback', t: 0, dur: 0.95, side: 1, countered: false, originY: 300 };
    const rSlack = A.stepSpeciesFight(sp, 0.05, 1.0, { x: 700, y: 300 }, { x: 400, y: 300 }, false, bounds, gear, overlay, fx);
    assert(rSlack.tensionBias < -0.2);
    assert.equal(rSlack.lineInAdd, 0);
    const rReel = A.stepSpeciesFight(sp, 0.05, 1.05, { x: 700, y: 300 }, { x: 400, y: 300 }, true, bounds, gear, overlay, fx);
    assert.equal(sp.active.countered, true);
    assert(rReel.tensionBias > 0.15);
    assert(rReel.lineInAdd > 0);
  }

  // Salmon longRun peels line; snakehead deepDive drives downward with heavy pitch; smallmouth doubleHopDash hops & dashes
  {
    const spSal = A.createSpeciesFightState('salmon');
    spSal.active = { kind: 'longRun', t: 0.4, dur: 1.85, side: 1, countered: false, originY: 350 };
    const rSal = A.stepSpeciesFight(spSal, 0.05, 1.0, { x: 600, y: 350 }, { x: 400, y: 350 }, true, bounds, gear, overlay, fx);
    assert(rSal.lineOutAdd > 0);
    assert(rSal.velAddX > 150);

    const spSnk = A.createSpeciesFightState('snakehead');
    spSnk.active = { kind: 'deepDive', t: 0.2, dur: 1.7, side: -1, countered: false, originY: 300 };
    const rSnk = A.stepSpeciesFight(spSnk, 0.05, 1.0, { x: 600, y: 300 }, { x: 500, y: 200 }, true, bounds, gear, overlay, fx);
    assert(rSnk.velAddY > 200, 'Snakehead deepDive must drive downward');
    assert(rSnk.poseOverride.pitch > 0.3);

    const spMa = A.createSpeciesFightState('mandarin');
    spMa.cooldown=0;
    const advance=(dt,hold)=>A.stepSpeciesFight(spMa,dt,1,{x:600,y:300},{x:400,y:200},hold,bounds,gear,overlay,fx);
    advance(.03,false);
    assert.equal(spMa.active.kind,'bottomRush');
    assert(advance(.05,false).velAddY > 0);
    for(let i=0;i<16;i++)advance(.05,false);
    assert.equal(spMa.active.kind,'turnback');
    assert(advance(.05,false).slackPenaltyRate>0);
    assert(advance(.05,true).lineInAdd>0);
    const spSm = A.createSpeciesFightState('smallmouth');
    spSm.active = { kind: 'doubleHopDash', t: 1.1, dur: 1.55, side: 1, countered: false, originY: 360, hopsDone: 2 };
    const rSm = A.stepSpeciesFight(spSm, 0.05, 1.0, { x: 600, y: 360 }, { x: 400, y: 300 }, true, bounds, gear, overlay, fx);
    assert(rSm.velAddX > 300, 'Smallmouth second phase must execute lateral dash');
  }
});

test('sportEvent wiring enforces idempotency, never sends hook, sets lure.gesture before lure.update, and handles gear/lure/list changes', () => {
  const anglingSrc = readNormalized(path.join(devDir, 'angling.js'));
  const schoolSrc = readNormalized(path.join(devDir, 'school.js'));

  // Minimal harness to instantiate School & Swimmer directly from D/angling.js + D/school.js.
  class Vector2 {
    constructor(x = 0, y = 0) { this.x = x; this.y = y; }
    set(x, y) { this.x = x; this.y = y; return this; }
    copy(v) { this.x = v.x; this.y = v.y; return this; }
    clone() { return new Vector2(this.x, this.y); }
    sub(v) { this.x -= v.x; this.y -= v.y; return this; }
    length() { return Math.hypot(this.x, this.y); }
    lengthSq() { return this.x * this.x + this.y * this.y; }
    normalize() { const l = this.length() || 1; this.x /= l; this.y /= l; return this; }
    divideScalar(s) { this.x /= s; this.y /= s; return this; }
    multiplyScalar(s) { this.x *= s; this.y *= s; return this; }
    addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; return this; }
    lerp(v, a) { this.x += (v.x - this.x) * a; this.y += (v.y - this.y) * a; return this; }
    distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y); }
  }
  class Fish {
    constructor() {
      this.pos = new Vector2(500, 350);
      this.pivot = { visible: true, position: { x: 500, y: 350, z: 0 } };
      this.scalePx = 180;
      this.heading = Math.PI;
      this.roll = 0;
      this.phase = 0;
      this.lastPose = null;
    }
    setScale(s) { this.scalePx = s; }
    setAppearance() {}
    setPose(p) { this.lastPose = p; }
    update() {}
    mouthWorld() { return this.pos.clone(); }
    hitTest(x, y) { return Math.hypot(x - this.pos.x, y - this.pos.y) - 40; }
  }
  class Game {
    constructor({ fish, lure, minnow, overlay, view, api, capture }) {
      Object.assign(this, { fish, lure, minnow, overlay, view, api, capture });
      this.settings = null; this.mode = 'tease'; this.speed = 0; this.state = 'idle'; this.stateT = 0; this.t = 0;
      this.wander = { target: new Vector2(500, 350), nextAt: 0 };
      this.drag = { active: false };
      this.lurePhase = 'none'; this.lureTimer = 0; this.peckTimer = 1.2; this.avoidUntil = 0; this.attention = 0;
      this.fight = { tension: 0, line: 300, run: false, fishVel: new Vector2(), startAt: 0, escape: false };
      this.pending = { startAt: 0, samples: [], hooked: false };
      this.landed = { t: 0, done: false };
      this.pointer = { x: 500, y: 300, down: false };
    }
    field() { return { x: 26, y: 86, w: 1200, h: 640 }; }
    swimBounds() { return { left: 100, right: 1180, top: 100, bottom: 700 }; }
    keepOnScreen() {
      const b = this.swimBounds();
      this.fish.pos.x = Math.max(b.left, Math.min(b.right, this.fish.pos.x));
      this.fish.pos.y = Math.max(b.top, Math.min(b.bottom, this.fish.pos.y));
    }
    mouthPos() { return this.fish.pos.clone(); }
    resetPatrol() {}
    setState(n) { this.state = n; this.stateT = 0; }
    steer(tx, ty, speed, dt) {
      const dx = tx - this.fish.pos.x, dy = ty - this.fish.pos.y, d = Math.hypot(dx, dy) || 1;
      const step = Math.min(d, speed * dt);
      this.fish.pos.x += (dx / d) * step;
      this.fish.pos.y += (dy / d) * step;
    }
    trackBurst() {}
    queueBurst(t = false) { this.lurePhase = 'windup'; this.lureTimer = 0; this.windupDuration = 0.2; this.territorialBurst = t; }
    startSpit() { this.lurePhase = 'spit'; this.spitOut = false; this.lureTimer = 0; }
    escapeFish() { this.lurePhase = 'escape'; this.lureTimer = 0; this.spitOut = false; this.fight.escape = true; }
    landFish() { this.lurePhase = 'landed'; this.landed = { t: 0, done: false }; }
    updateLanded(dt) { this.landed.t += dt; }
    updateTease() {}
    inspectLure() {}
    update(dt, t, pointer) {
      this.t = t; this.pointer.x = pointer.x; this.pointer.y = pointer.y;
      if (this.mode === 'lure') this.updateLure(dt, t);
      if (this.lurePhase === 'fight') this.checkLanding(pointer);
    }
    checkLanding() {}
    async showCatch() {
      const info = { species: this.species, speciesName: this.label, weight: 865, length: '39.2' };
      this.onCatchInfo?.(info);
      this.overlay.showPolaroid(null, info, () => this.releaseFish());
    }
    releaseFish() { this.lurePhase = 'none'; this.overlay.hidePolaroid(); }
    onPointerUp() { this.pointer.down = false; }
  }

  const fakeDoc = {
    body: { appendChild() {} },
    head: { appendChild() {} },
    getElementById() { return null; },
    createElement() {
      return { style: { setProperty() {} }, hidden: true, textContent: '', className: '', append() {}, appendChild() {} };
    },
  };
  const life = require(path.join(enhancedAppDir, 'shared', 'life.cjs'));
  const schoolCatchProfiles = {
    bass: { name: '大口黑鲈' }, smallmouth: { name: '小口黑鲈' },
    salmon: { name: '鲑鱼' }, culter: { name: '翘嘴' }, snakehead: { name: '黑鱼' }, mandarin: { name: '鳜鱼' },
  };
  const ctx = vm.createContext({
    document: fakeDoc,
    Math, Date, Object, Array, Number, String, Boolean, Set, Infinity, NaN, console,
    Vector2,
    MathUtils: {
      clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
      euclideanModulo: (n, m) => ((n % m) + m) % m,
    },
    clamp3: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    TAU2: Math.PI * 2,
    FISH_PX: 180,
    LANDING_LINE_PX: 20,
    FIGHT_PACE: 0.5,
    Fish,
    Game,
    schoolCatchProfiles,
    LURES: life.LURES,
    LURE_ID: life.LURE_ID,
    FEED_FISH: life.FEED_FISH,
    lifeStatus: life.lifeStatus,
    appearance: life.appearance,
    catchProfile: life.catchProfile,
    feedingProfile: () => ({ radius: 360, approach: 1, wait: 0.8, burst: 0.7 }),
    setIgnore() {},
  });
  vm.runInContext(anglingSrc + '\n' + schoolSrc + '\nthis.School = School;', ctx);

  const events = [];
  const hookCalls = [];
  let roundSeq = 0;
  const lureUpdateLog = [];
  const lure = {
    kind: 'jig-paddle-tail',
    pos: new Vector2(500, 350),
    vel: new Vector2(),
    mode: 'fall',
    length: 120,
    speed: 40,
    wobble: 0.4,
    flashInterest: 0,
    group: { visible: false },
    gesture: undefined,
    retrieveScale: 1,
    setKind(k) { this.kind = k; },
    reset() { this.mode = 'hang'; this.length = 260; },
    setVisible(v) { this.group.visible = v; },
    startCast(_from, to) { this.pos.copy(to); this.mode = 'fall'; this.group.visible = true; },
    layout() {},
    update() {
      // Assert lure.gesture is ALWAYS set to a string (gesture key or '') before lure.update!
      assert.equal(typeof this.gesture, 'string');
      lureUpdateLog.push({ gesture: this.gesture, retrieveScale: this.retrieveScale });
    },
  };
  const minnow = { group: { visible: false }, hide() {} };
  const overlay = makeFakeOverlay();
  const view = { w: 1280, h: 720, origin: { x: 0, y: 0 }, display: { x: 0, y: 0, width: 1280, height: 720 }, mode: 'lure' };
  const api = {
    sportEvent(e) { events.push(e); },
    async beginSchoolCast(ids) {
      const round = 'r-' + (++roundSeq);
      const out = {};
      for (const id of ids) out[id] = { fishId: 'fish-' + id, number: roundSeq, early: false, lure: 'jig-paddle-tail', round };
      return out;
    },
    async registerHook(cast, species) { hookCalls.push({ cast, species }); return true; },
  };

  const makeState = (overrides = {}) => {
    const now = Date.now();
    const schoolMap = {};
    for (const sp of ['bass', 'smallmouth', 'salmon', 'culter', 'snakehead', 'mandarin']) {
      schoolMap[sp] = { ...life.newFish(now - 86400000), id: 'fish-' + sp, species: sp };
    }
    return {
      mode: 'lure',
      lure: 'jig-paddle-tail',
      hidden: false,
      activeSpecies: 'bass',
      visibleSpecies: ['bass', 'culter'],
      school: schoolMap,
      catches: [],
      sport: {
        gear: { rod: 'M', reel: 'spin', line: 'nylon', drag: 50, hook: 'single' },
        stats: {},
        challenge: null,
        achievements: [],
        notice: '',
      },
      ...overrides,
    };
  };

  const school = new ctx.School({ lure, minnow, overlay, view, api, capture: null });
  const state = makeState();
  school.sync(state);
  for(const [x,y,width,height] of [[0,0,1280,720],[-1920,48,1920,1032],[60,-1440,2560,1400],[0,0,3840,2100]]){
    view.workArea={x,y,width,height};
    const water=school.waterArea();
    assert.equal(water.y,y+height*.55);
    assert(Math.abs(water.h-height*.45)<.001);
    const fixed=school.waterTip(),reel=school.reelTarget(school.byId.bass.field());
    assert.equal(fixed.side,'right');
    assert.equal(fixed.x,x+width-480);
    assert.equal(fixed.y,water.y-208);
    assert.equal(reel.x,fixed.x);
    assert.equal(reel.y,water.y+9);
    for(const px of [x,x+width/2,x+width-1]){
      for(const py of [y,water.y,water.y+.62*water.h,y+height-1]){
        const tip=school.waterTip({x:px,y:py});
        assert.deepEqual(tip,fixed);
        const target=school.castTarget(px,py);
        assert.equal(target.x,px);
        assert(Math.abs(target.y-Math.max(water.y,py))<1e-6);
        assert(tip.y>y&&tip.y<water.y && tip.x>=x && tip.x<=x+width);
        assert.equal(school.byId.bass.field().y,water.y);
        assert(school.byId.bass.swimBounds().top>water.y);
      }
    }
  }
  delete view.workArea;

  // Start cast r-1
  return school.down(500, 350).then(async () => {
    assert.equal(school.roundState.round, 'r-1');
    // Renderer must refuse to emit 'hook'
    assert.equal(school.emitSportEvent({ type: 'hook', round: 'r-1', species: 'bass' }), false);
    assert.equal(events.length, 0);

    // Keep the other contender outside striking range while testing the bass's second chance.
    // With both mouths at (500,350) a random territorial strike can lock the other fish.
    school.byId.culter.fish.pos.set(1100, 650);
    // Tick once -> driver updates lure with gesture string set before lure.update
    school.update(0.03, 0.03, new Vector2(500, 350));
    assert.equal(lureUpdateLog.length, 1);
    assert.equal(lureUpdateLog[0].gesture, '');
    assert.equal(lureUpdateLog[0].retrieveScale, 1);

    // Watch-only fish gets ONE extra attempt when matched gesture is active
    const bass = school.byId.bass;
    bass.lurePhase = 'out';
    school.guard = null;
    bass.fish.pos.set(660, 350);
    lure.pos.set(500, 350);
    bass.lookInstead = true;
    bass.gestureReengageUsed = false;
    school.gesture.bonus = { gesture: 'steady', quality: 2, until: 10 };
    school.update(0.03, 0.06, new Vector2(500, 350));
    assert.equal(bass.gestureReengageUsed, true);
    assert.equal(bass.lookInstead, false);
    // Setting lookInstead again on same cast will NOT re-engage a second time
    bass.lurePhase = 'out';
    school.guard = null;
    bass.lookInstead = true;
    school.update(0.03, 0.09, new Vector2(500, 350));
    assert.equal(bass.lookInstead, true);

    // Simulate bite -> hooked -> fight -> land -> showCatch -> releaseFish (no duplicate events!)
    bass.lurePhase = 'strike';
    bass.lureTimer = 0.2;
    bass.burstStrike = false;
    const strikeY=bass.field().y+85;
    bass.fish.pos.set(500, strikeY);
    lure.pos.set(500, strikeY);
    bass.updateStrike(0.03);
    assert.equal(bass.lurePhase, 'hooked');
    assert.deepEqual(events.map(e => e.type), ['bite']);

    // Start fight (calls registerHook, does NOT emit sportEvent('hook'))
    bass.startFight();
    assert.equal(bass.lurePhase, 'fight');
    assert.equal(hookCalls.length, 1);
    assert.deepEqual(events.map(e => e.type), ['bite']);

    // Receiving a sport state update (no gear/lure/mode/visible change) does NOT cancel fight!
    const updatedSportState = makeState({
      sport: { ...state.sport, notice: '进度更新' },
    });
    school.sync(updatedSportState);
    assert.equal(bass.lurePhase, 'fight');

    // Land & showCatch -> emits 'land' immediately with real weight/length/perfect
    bass.t = 4.2;
    bass.landFish();
    await bass.showCatch();
    assert.equal(events.length, 2);
    assert.equal(events[1].type, 'land');
    assert.equal(events[1].round, 'r-1');
    assert.equal(events[1].species, 'bass');
    assert.equal(events[1].weight, 865);
    assert.equal(events[1].length, 39.2);
    assert.equal(events[1].perfect, true);
    assert(events[1].fightMs >= 1);

    // Release & clearCast must NOT emit miss/escaped or duplicate land
    bass.releaseFish();
    school.clearCast();
    assert.equal(events.length, 2);

    // Test cast r-2: missed hookset (startSpit) -> emits 'escaped' once and ends round cleanly
    await school.down(500, 350);
    assert.equal(school.roundState.round, 'r-2');
    bass.lurePhase = 'hooked';
    school.guard = bass;
    bass.startSpit();
    assert.equal(events.at(-1).type, 'escaped');
    assert.equal(events.at(-1).round, 'r-2');
    // Finish spit animation -> sets lure.gesture = '' before lure.update and finishes to 'none'
    const logBeforeSpit = lureUpdateLog.length;
    bass.updateSpit(0.20, 5.0, bass.field());
    assert(lureUpdateLog.length > logBeforeSpit);
    assert.equal(lureUpdateLog.at(-1).gesture, '');
    bass.updateSpit(0.35, 5.35, bass.field());
    assert.equal(bass.lurePhase, 'none');

    // Test cast r-3: empty retrieve -> emits 'miss' once
    school.clearCast();
    await school.down(500, 350);
    assert.equal(school.roundState.round, 'r-3');
    school.pressed = true;
    bass.pointer.down = true;
    bass.reelFor = 0.5;
    lure.mode = 'reel';
    lure.length = 20;
    school.update(0.03, 6.0, new Vector2(500, 350));
    assert.equal(events.at(-1).type, 'miss');
    assert.equal(events.at(-1).round, 'r-3');

    // Test cast r-4: gear change cancels active cast cleanly without spurious events
    const countBeforeGear = events.length;
    await school.down(500, 350);
    assert.equal(school.anglers.length, 2);
    const gearChangedState = makeState({
      sport: { ...state.sport, gear: { rod: 'UL', reel: 'lowprofile', line: 'pe', drag: 30, hook: 'barbless' } },
    });
    school.sync(gearChangedState);
    assert.equal(school.anglers.length, 0);
    assert.equal(school.roundState, null);
    assert.equal(events.length, countBeforeGear);
    assert.equal(school.gearProfile().retrieveScale, 1.22);

    // Test cast r-5: broken line emits 'broken' once, never duplicated
    await school.down(500, 350);
    assert.equal(school.roundState.round, 'r-5');
    bass.lurePhase = 'fight';
    school.guard = bass;
    bass.escapeFish(true);
    bass.escapeFish(true); // idempotent guard
    assert.equal(events.at(-1).type, 'broken');
    assert.equal(events.at(-1).round, 'r-5');
    assert.equal(events.filter(e => e.round === 'r-5').length, 1);

    // Test cast r-6: lure change & visibleSpecies change cancel cast without spurious events
    school.clearCast();
    await school.down(500, 350);
    const countBeforeLure = events.length;
    school.sync(makeState({ lure: 'frog' }));
    assert.equal(school.anglers.length, 0);
    assert.equal(events.length, countBeforeLure);

    await school.down(500, 350);
    const countBeforeVis = events.length;
    school.sync(makeState({ lure: 'frog', visibleSpecies: ['bass'] }));
    assert.equal(school.anglers.length, 0);
    assert.equal(events.length, countBeforeVis);

    // Verify fight never pushes any of the 6 species outside swimBounds
    school.sync(makeState({ visibleSpecies: ['bass', 'smallmouth', 'salmon', 'culter', 'snakehead', 'mandarin'] }));
    for (const sp of ['bass', 'smallmouth', 'salmon', 'culter', 'snakehead', 'mandarin']) {
      const fishG = school.byId[sp];
      fishG.cast = { round: 'bounds-' + sp };
      fishG.lurePhase = 'hooked';
      fishG.startFight();
      const b = fishG.swimBounds();
      for (let step = 0; step < 60; step++) {
        fishG.pointer.down = step % 4 < 2;
        fishG.updateFight(0.05, 10 + step * 0.05, { x: 400, y: 300 });
        assert(fishG.fish.pos.x >= b.left && fishG.fish.pos.x <= b.right, sp + ' x out of bounds');
        const dynamic=fishG.swimBounds();
        if(dynamic.top<b.top){
          assert(['bass','smallmouth'].includes(sp));
          assert(['headshake','doubleHopDash'].includes(fishG.fight.speciesState.active?.kind));
          assert(b.top-dynamic.top<=95.001);
        }
        assert(fishG.fish.pos.y >= dynamic.top && fishG.fish.pos.y <= b.bottom, sp + ' y out of bounds');
      }
    }
  });
});

test('LureHud renders lure/gesture/challenge/timer/result in lure mode and hides outside lure mode', () => {
  const A = loadAnglingModule();
  // Create a minimal DOM element tree for LureHud verification
  const makeNode = (tag) => {
    const node = {
      tag, id: '', className: '', hidden: false, textContent: '', children: [],
      append(...items) { this.children.push(...items); },
      appendChild(item) { this.children.push(item); return item; },
      allText() { return this.textContent + this.children.map(c => c.allText()).join(' '); },
    };
    return node;
  };
  const body = makeNode('body');
  const head = makeNode('head');
  const byId = {};
  const fakeDoc = {
    body,
    head,
    getElementById(id) { return byId[id] || null; },
    createElement(tag) {
      const n = makeNode(tag);
      return new Proxy(n, {
        set(target, prop, val) {
          target[prop] = val;
          if (prop === 'id' && val) byId[val] = n;
          return true;
        },
      });
    },
  };
  const code = readNormalized(path.join(devDir, 'angling.js')) + '\nmodule.exports = { LureHud, GestureTracker };';
  const mod = { exports: {} };
  vm.runInContext(code, vm.createContext({
    document: fakeDoc, module: mod, exports: mod.exports,
    Math, Date, Object, Array, Number, String, Boolean, Infinity, NaN, console,
  }));
  const hud = new mod.exports.LureHud();
  const gt = new mod.exports.GestureTracker();
  gt.frameGesture = 'twitch';
  const now = 1_700_000_000_000;
  const settings = {
    mode: 'lure',
    lure: 'popper',
    hidden: false,
    sport: {
      gear: { rod: 'UL', reel: 'lowprofile', line: 'pe', drag: 35, hook: 'single' },
      challenge: {
        kind: 'timed', title: '5分钟称重', goal: 3000, progress: 1200,
        endsAt: now + 125_000, status: 'active', detail: '累计 1200/3000g',
      },
      notice: '',
    },
  };
  hud.update(settings, { mode: 'lure' }, { polaroidVisible: false }, gt, 1.0, now);
  assert.equal(hud.el.hidden, false);
  const txt = hud.el.allText();
  assert(txt.includes('波爬'), 'HUD must show lure name');
  assert(txt.includes('抽停·契合'), 'HUD must show matched gesture');
  assert(txt.includes('UL竿'), 'HUD must show gear');
  assert(txt.includes('挑战中'), 'HUD must show challenge status');
  assert(txt.includes('累计 1200/3000g'), 'HUD must show challenge detail');
  assert(txt.includes('剩余 2:05'), 'HUD must show remaining time');

  // Challenge won state
  settings.sport.challenge.status = 'won';
  settings.sport.notice = '恭喜完成5分钟称重！';
  hud.noteSport(settings.sport, now);
  hud.update(settings, { mode: 'lure' }, { polaroidVisible: false }, gt, 1.0, now);
  assert(hud.el.allText().includes('挑战成功'));
  assert(hud.el.allText().includes('恭喜完成5分钟称重'));

  // Hides outside lure mode or when polaroid visible
  hud.update(settings, { mode: 'tease' }, { polaroidVisible: false }, gt, 1.0, now);
  assert.equal(hud.el.hidden, true);
  hud.update(settings, { mode: 'lure' }, { polaroidVisible: true }, gt, 1.0, now);
  assert.equal(hud.el.hidden, true);
});
