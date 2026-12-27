// Lure angling mechanics: 7-gesture recognition, 13-lure preferences,
// 5-category gear physics, 5-species attack/fight actions, local splashes, and HUD.
const DEFAULT_GEAR = Object.freeze({
  rod: 'M',
  reel: 'spin',
  line: 'nylon',
  drag: 50,
  hook: 'single',
});

const LURE_NAMES_FALLBACK = Object.freeze({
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

// Species favorites per lure (original 5 unchanged, 8 new per spec).
const LURE_SPECIES = Object.freeze({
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
});

const GESTURE_LABELS = Object.freeze({
  steady: '匀收',
  twitch: '抽停',
  hop: '跳底',
  drag: '慢拖',
  shake: '颤抖',
  dash: '快速逃窜',
  drop: '自由落体',
});

// Primary and secondary gesture affinity for each of the 13 lures.
const LURE_GESTURES = Object.freeze({
  'jig-paddle-tail': { primary: ['steady'], secondary: ['drag', 'drop'] },
  'jig-curly-tail':  { primary: ['hop'], secondary: ['drag', 'drop'] },
  minnow:            { primary: ['twitch'], secondary: ['dash', 'steady'] },
  wacky:             { primary: ['drop', 'shake'], secondary: ['drag'] },
  vib:               { primary: ['steady', 'dash'], secondary: ['hop'] },
  frog:              { primary: ['twitch', 'drag'], secondary: ['shake'] },
  popper:            { primary: ['twitch'], secondary: ['shake', 'hop'] },
  pencil:            { primary: ['twitch', 'shake'], secondary: ['dash'] },
  spoon:             { primary: ['steady', 'drop'], secondary: ['dash'] },
  spinner:           { primary: ['steady'], secondary: ['dash', 'drag'] },
  chatter:           { primary: ['steady', 'shake'], secondary: ['hop'] },
  texas:             { primary: ['hop', 'drag'], secondary: ['drop'] },
  swimbait:          { primary: ['steady', 'dash'], secondary: ['twitch'] },
});

const LURE_CATEGORY = Object.freeze({
  'jig-paddle-tail': 'soft',
  'jig-curly-tail': 'soft',
  minnow: 'hard',
  wacky: 'finesse',
  vib: 'vib',
  frog: 'topwater',
  popper: 'topwater',
  pencil: 'topwater',
  spoon: 'metal',
  spinner: 'metal',
  chatter: 'vib',
  texas: 'finesse',
  swimbait: 'hard',
});

const ROD_SPECS = Object.freeze({
  UL: { label: 'UL', hookThreshold: 1.16, window: 0.88, reelPower: 0.76, levelDelta: 0.16,  shockAbsorb: 1.32, lineOut: 1.24, stealth: 1.12 },
  L:  { label: 'L',  hookThreshold: 1.10, window: 0.94, reelPower: 0.86, levelDelta: 0.09,  shockAbsorb: 1.20, lineOut: 1.14, stealth: 1.08 },
  ML: { label: 'ML', hookThreshold: 1.05, window: 0.98, reelPower: 0.94, levelDelta: 0.04,  shockAbsorb: 1.10, lineOut: 1.06, stealth: 1.04 },
  M:  { label: 'M',  hookThreshold: 1.00, window: 1.00, reelPower: 1.00, levelDelta: 0.00,  shockAbsorb: 1.00, lineOut: 1.00, stealth: 1.00 },
  MH: { label: 'MH', hookThreshold: 0.92, window: 1.04, reelPower: 1.10, levelDelta: -0.05, shockAbsorb: 0.92, lineOut: 0.92, stealth: 0.96 },
  H:  { label: 'H',  hookThreshold: 0.84, window: 1.08, reelPower: 1.22, levelDelta: -0.10, shockAbsorb: 0.82, lineOut: 0.84, stealth: 0.91 },
});

const REEL_SPECS = Object.freeze({
  spin:       { label: '纺车', retrieveScale: 1.00, fightReelSpeed: 1.00, tensionRise: 1.00, tensionDrop: 1.00 },
  lowprofile: { label: '水滴', retrieveScale: 1.22, fightReelSpeed: 1.14, tensionRise: 1.12, tensionDrop: 1.06 },
});

const LINE_SPECS = Object.freeze({
  nylon:  { label: '尼龙', stealth: 1.00, hookThreshold: 1.00, tightLimit: 1.00, slackLimit: 1.00, window: 1.00, shockTransfer: 1.00 },
  fluoro: { label: '碳线', stealth: 1.16, hookThreshold: 0.95, tightLimit: 1.10, slackLimit: 1.02, window: 1.02, shockTransfer: 1.06 },
  pe:     { label: 'PE',   stealth: 0.90, hookThreshold: 0.86, tightLimit: 1.28, slackLimit: 0.92, window: 0.94, shockTransfer: 1.18 },
});

const HOOK_SPECS = Object.freeze({
  single:   { label: '单钩',   hookThreshold: 1.00, holdSeconds: 1.00, slackLimit: 1.00, headshakeRisk: 1.00, stealth: 1.00 },
  treble:   { label: '三本钩', hookThreshold: 0.86, holdSeconds: 1.10, slackLimit: 1.18, headshakeRisk: 0.82, stealth: 0.93 },
  barbless: { label: '无倒刺', hookThreshold: 0.88, holdSeconds: 0.96, slackLimit: 0.72, headshakeRisk: 1.35, stealth: 1.06 },
});

function normalizeGear(raw) {
  const g = raw && typeof raw === 'object' ? raw : DEFAULT_GEAR;
  const rod = Object.hasOwn(ROD_SPECS, g.rod) ? g.rod : DEFAULT_GEAR.rod;
  const reel = Object.hasOwn(REEL_SPECS, g.reel) ? g.reel : DEFAULT_GEAR.reel;
  const line = Object.hasOwn(LINE_SPECS, g.line) ? g.line : DEFAULT_GEAR.line;
  const hook = Object.hasOwn(HOOK_SPECS, g.hook) ? g.hook : DEFAULT_GEAR.hook;
  const dragNum = Number.isFinite(Number(g.drag)) ? Math.round(Number(g.drag)) : DEFAULT_GEAR.drag;
  const drag = Math.max(0, Math.min(100, dragNum));
  return { rod, reel, line, drag, hook };
}

function gearKey(raw) {
  const g = normalizeGear(raw);
  return `${g.rod}|${g.reel}|${g.line}|${g.drag}|${g.hook}`;
}

function computeGearProfile(raw) {
  const gear = normalizeGear(raw);
  const rod = ROD_SPECS[gear.rod];
  const reel = REEL_SPECS[gear.reel];
  const line = LINE_SPECS[gear.line];
  const hook = HOOK_SPECS[gear.hook];
  const d = (gear.drag - 50) / 50; // -1 (drag=0) .. 0 (baseline=50) .. +1 (drag=100)
  const dragHook = d < 0 ? 1 - 0.14 * d : 1 - 0.10 * d;
  const dragReel = d < 0 ? 1 + 0.25 * d : 1 + 0.22 * d;
  const dragLineOut = d < 0 ? 1 - 0.55 * d : 1 - 0.45 * d;
  const dragRise = d < 0 ? 1 + 0.26 * d : 1 + 0.34 * d;
  const dragTight = d < 0 ? 1 - 0.35 * d : 1 - 0.32 * d;
  const dragSurgePush = d < 0 ? 1 + 0.30 * d : 1 + 0.38 * d;
  // Drag clutch slip ceiling: active below drag 50; inactive (>= 1.0) at baseline and above.
  const slipCeiling = gear.drag < 50 ? 0.68 + (gear.drag / 50) * 0.28 : 1.05;
  const shockScale = line.shockTransfer / rod.shockAbsorb;
  return {
    gear,
    rod,
    reel,
    line,
    hook,
    hookThreshold: +(rod.hookThreshold * line.hookThreshold * hook.hookThreshold * dragHook).toFixed(4),
    holdSecondsScale: hook.holdSeconds,
    windowScale: +(rod.window * line.window).toFixed(4),
    retrieveScale: reel.retrieveScale,
    fightReelSpeed: +(rod.reelPower * reel.fightReelSpeed * dragReel).toFixed(4),
    levelDelta: rod.levelDelta,
    tightLimitScale: +(line.tightLimit * dragTight).toFixed(4),
    slackLimitScale: +(line.slackLimit * hook.slackLimit).toFixed(4),
    lineOutScale: +(rod.lineOut * dragLineOut).toFixed(4),
    stealthScale: +(rod.stealth * line.stealth * hook.stealth).toFixed(4),
    tensionRiseScale: +(reel.tensionRise * dragRise).toFixed(4),
    tensionDropScale: reel.tensionDrop,
    shockAbsorb: rod.shockAbsorb,
    shockScale: +shockScale.toFixed(4),
    surgePushScale: +dragSurgePush.toFixed(4),
    headshakeRisk: +(hook.headshakeRisk * shockScale).toFixed(4),
    slipCeiling: +slipCeiling.toFixed(4),
  };
}

function gestureMatchQuality(lureKind, gesture) {
  if (!gesture || !Object.hasOwn(GESTURE_LABELS, gesture)) return 0;
  const prefs = LURE_GESTURES[lureKind];
  if (!prefs) return 0;
  if (prefs.primary.includes(gesture)) return 2;
  if (prefs.secondary.includes(gesture)) return 1;
  return 0;
}

function lureSpeciesAttraction(lureKind, species) {
  const list = LURE_SPECIES[lureKind];
  if (Array.isArray(list) && list.includes(species)) return 1.28;
  return 0.96;
}

function formatLureName(id) {
  if (typeof LURES !== 'undefined' && LURES && Object.hasOwn(LURES, id)) return LURES[id];
  return LURE_NAMES_FALLBACK[id] || LURE_NAMES_FALLBACK['jig-paddle-tail'];
}

function clampAngling(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Driver-only per-cast gesture detector for all 7 angling retrieves.
class GestureTracker {
  constructor() {
    this.reset();
  }
  reset() {
    this.holding = false;
    this.holdStart = 0;
    this.holdStartY = 0;
    this.minYDuringHold = Infinity;
    this.nearBottomAtDown = false;
    this.lastBottomAt = -99;
    this.presses = [];
    this.samples = [];
    this.activeGesture = '';
    this.activeUntil = 0;
    this.frameGesture = '';
    this.dropArmed = null;
    this.bonus = null; // { gesture, quality, until } — non-stacking single slot
    this.lastHintAt = -99;
    this.lastHintGesture = '';
    this.lastSampleT = -1;
  }
  clearPointer() {
    this.samples.length = 0;
  }
  _isNearBottom(lure, field) {
    if (!lure || !field) return false;
    const bottomY = field.y + field.h;
    return lure.mode === 'bottom' || lure.mode === 'hop' || (bottomY - lure.pos.y) <= 44;
  }
  onDown(t, x, y, lure, field) {
    if (this.holding) return;
    this.holding = true;
    this.holdStart = t;
    this.holdStartY = lure?.pos?.y ?? y ?? 0;
    this.minYDuringHold = this.holdStartY;
    this.nearBottomAtDown = this._isNearBottom(lure, field) || (t - this.lastBottomAt) <= 0.25;
    this.dropArmed = null;
    if (this.activeGesture === 'drop') {
      this.activeGesture = '';
      this.activeUntil = 0;
    }
    if (Number.isFinite(x) && Number.isFinite(y)) {
      this.samples.push({ x, y, t, holding: true });
    }
  }
  onUp(t, x, y, lure, field) {
    if (!this.holding) return;
    this.holding = false;
    const dur = Math.max(0, t - this.holdStart);
    const lift = Math.max(0, this.holdStartY - this.minYDuringHold);
    const press = {
      downAt: this.holdStart,
      upAt: t,
      dur,
      lift,
      nearBottom: this.nearBottomAtDown,
      usedTwitch: false,
      usedDrag: false,
    };
    this.presses.push(press);
    if (this.presses.length > 8) this.presses.splice(0, this.presses.length - 8);
    if (this.activeGesture === 'steady' || this.activeGesture === 'dash') {
      this.activeGesture = '';
      this.activeUntil = 0;
    }
    const bottomY = field ? field.y + field.h : Infinity;
    const aboveBottom = !lure || !field || (bottomY - lure.pos.y) > 26;
    // Hop: single short press from/near bottom.
    if (press.nearBottom && dur >= 0.04 && dur <= 0.38) {
      this._trigger('hop', t, 0.85);
    } else if (dur >= 0.36 || lift >= 26) {
      if (aboveBottom) this.dropArmed = { at: t, until: t + 1.5 };
    }
    // Check intermittent drag on 2nd press release if not a fast double-tap twitch.
    if (this.presses.length >= 2) {
      const p1 = this.presses[this.presses.length - 2];
      const p2 = press;
      const gap = p2.downAt - p1.upAt;
      const isTwitchCadence = p1.dur >= 0.04 && p1.dur <= 0.34 && p2.dur >= 0.04 && p2.dur <= 0.34 && gap >= 0.03 && gap <= 0.42;
      const isBottomHop = p2.nearBottom && p2.dur <= 0.34;
      if (!isTwitchCadence && !isBottomHop && !p2.usedDrag &&
          p1.dur >= 0.08 && p1.dur <= 0.78 && p2.dur >= 0.08 && p2.dur <= 0.78 &&
          gap >= 0.28 && gap <= 1.50) {
        p2.usedDrag = true;
        this.dropArmed = null;
        this._trigger('drag', t, 1.05);
      }
    }
    if (Number.isFinite(x) && Number.isFinite(y)) {
      this.samples.push({ x, y, t, holding: false });
    }
  }
  _trigger(name, t, duration) {
    const prev = this.activeGesture;
    this.activeGesture = name;
    this.activeUntil = prev === name ? Math.max(this.activeUntil, t + duration) : t + duration;
  }
  _detectDash(t) {
    if (!this.holding || this.samples.length < 2) return false;
    const recent = this.samples.filter(s => s.holding && t - s.t <= 0.26);
    if (recent.length < 2) return false;
    const span = recent[recent.length - 1].t - recent[0].t;
    if (span < 0.04) return false;
    let path = 0;
    for (let i = 1; i < recent.length; i++) {
      path += Math.hypot(recent[i].x - recent[i - 1].x, recent[i].y - recent[i - 1].y);
    }
    const net = Math.hypot(
      recent[recent.length - 1].x - recent[0].x,
      recent[recent.length - 1].y - recent[0].y
    );
    return path >= 105 && net >= 80 && (path / span) >= 420;
  }
  _detectShake(t) {
    const recent = this.samples.filter(s => t - s.t <= 0.56);
    if (recent.length < 4) return false;
    let path = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let prevDx = 0, prevDy = 0, reversals = 0;
    let segX = 0, segY = 0;
    for (let i = 0; i < recent.length; i++) {
      const p = recent[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (i === 0) continue;
      const dx = p.x - recent[i - 1].x;
      const dy = p.y - recent[i - 1].y;
      const step = Math.hypot(dx, dy);
      path += step;
      segX += dx;
      segY += dy;
      if (Math.hypot(segX, segY) >= 5) {
        if (prevDx || prevDy) {
          const dot = prevDx * segX + prevDy * segY;
          if (dot < -0.2 * Math.hypot(prevDx, prevDy) * Math.hypot(segX, segY)) {
            reversals++;
          }
        }
        prevDx = segX;
        prevDy = segY;
        segX = 0;
        segY = 0;
      }
    }
    const span = Math.hypot(maxX - minX, maxY - minY);
    const net = Math.hypot(
      recent[recent.length - 1].x - recent[0].x,
      recent[recent.length - 1].y - recent[0].y
    );
    return path >= 44 && reversals >= 3 && span <= 115 && net <= Math.max(52, path * 0.54);
  }
  update(dt, t, pointer, holding, lure, field, lureKind, overlay) {
    if (this.lastSampleT === t) return this.frameGesture;
    this.lastSampleT = t;
    if (!lure || lure.mode === 'cast') {
      this.frameGesture = '';
      return '';
    }
    const nearBottom = this._isNearBottom(lure, field);
    if (nearBottom) this.lastBottomAt = t;
    // Sync press transitions if caller toggled holding without calling onDown/onUp.
    if (holding && !this.holding) this.onDown(t, pointer.x, pointer.y, lure, field);
    else if (!holding && this.holding) this.onUp(t, pointer.x, pointer.y, lure, field);

    if (this.holding && lure.pos) {
      if (lure.pos.y < this.minYDuringHold) this.minYDuringHold = lure.pos.y;
    }
    this.samples.push({ x: pointer.x, y: pointer.y, t, holding: this.holding });
    while (this.samples.length && t - this.samples[0].t > 0.65) this.samples.shift();
    while (this.presses.length && t - this.presses[0].upAt > 2.4) this.presses.shift();

    // Expire previous impulse gesture.
    if (this.activeGesture && t > this.activeUntil) {
      this.activeGesture = '';
    }

    // 1. Fast escape (hold + fast directional move).
    if (this._detectDash(t)) {
      this._trigger('dash', t, 0.50);
    } else if (this._detectShake(t)) {
      // 2. Rod-tip shake (small repeated oscillations).
      this._trigger('shake', t, 0.55);
    } else if (this.holding) {
      const holdDur = t - this.holdStart;
      // 3. Steady continuous retrieve.
      if (holdDur >= 0.60) {
        this._trigger('steady', t, 0.18);
      } else if (this.presses.length >= 1) {
        // Early drag recognition on 2nd intermittent press while holding.
        const prev = this.presses[this.presses.length - 1];
        const gap = this.holdStart - prev.upAt;
        if (!prev.usedDrag && prev.dur >= 0.12 && prev.dur <= 0.78 && gap >= 0.38 && gap <= 1.50 && holdDur >= 0.18) {
          this._trigger('drag', t, 0.45);
        }
      }
    } else {
      // Not holding: check twitch (2 quick taps + pause) and drop (free fall after lift).
      if (this.presses.length >= 2) {
        const p1 = this.presses[this.presses.length - 2];
        const p2 = this.presses[this.presses.length - 1];
        const gap = p2.downAt - p1.upAt;
        const paused = t - p2.upAt;
        if (!p2.usedTwitch && p1.dur >= 0.04 && p1.dur <= 0.34 && p2.dur >= 0.04 && p2.dur <= 0.34 &&
            gap >= 0.03 && gap <= 0.42 && paused >= 0.12 && paused <= 0.90) {
          p2.usedTwitch = true;
          this.dropArmed = null;
          this._trigger('twitch', t, 0.95);
        }
      }
      if (this.dropArmed) {
        const bottomY = field ? field.y + field.h : Infinity;
        const falling = (lure.mode === 'fall' || lure.mode === 'hang') && (bottomY - lure.pos.y) > 18;
        if (t > this.dropArmed.until || !falling) {
          if (this.activeGesture === 'drop') this.activeGesture = '';
          if (!falling && lure.mode === 'bottom') this.dropArmed = null;
        } else if (t >= this.dropArmed.at + 0.08 && (!this.activeGesture || this.activeGesture === 'drop')) {
          this._trigger('drop', t, 0.35);
        }
      }
    }

    const g = this.activeGesture || '';
    this.frameGesture = g;

    if (g) {
      const quality = gestureMatchQuality(lureKind, g);
      // Refresh single non-stacking bonus slot (never accumulates).
      const prevBonus = this.bonus && t <= this.bonus.until ? this.bonus : null;
      if (!prevBonus || quality >= prevBonus.quality || prevBonus.gesture === g) {
        this.bonus = { gesture: g, quality, until: t + 2.2 };
      }
      const changed = g !== this.lastHintGesture;
      if (overlay && (changed && t - this.lastHintAt >= 0.55 || t - this.lastHintAt >= 2.2)) {
        this.lastHintAt = t;
        this.lastHintGesture = g;
        const label = GESTURE_LABELS[g] + (quality === 2 ? ' · 契合' : quality === 1 ? ' · 适配' : '');
        const color = quality === 2 ? '#ffe484' : quality === 1 ? '#b7f5d0' : '#cdeeff';
        overlay.floater(lure.pos.x, lure.pos.y - 26, label, color);
      }
    }
    return g;
  }
  currentBonus(t, lureKind) {
    if (!this.bonus || t > this.bonus.until) return { gesture: '', quality: 0, attract: 1, bite: 1, range: 1 };
    const quality = gestureMatchQuality(lureKind, this.bonus.gesture);
    if (quality === 2) return { gesture: this.bonus.gesture, quality: 2, attract: 1.22, bite: 1.22, range: 1.15 };
    if (quality === 1) return { gesture: this.bonus.gesture, quality: 1, attract: 1.11, bite: 1.10, range: 1.08 };
    return { gesture: this.bonus.gesture, quality: 0, attract: 1.04, bite: 1.04, range: 1.03 };
  }
  displayState(t, lureKind) {
    const active = this.frameGesture || (this.bonus && t <= this.bonus.until ? this.bonus.gesture : '');
    if (!active) return { key: '', label: '', quality: 0 };
    return { key: active, label: GESTURE_LABELS[active] || '', quality: gestureMatchQuality(lureKind, active) };
  }
}

// Local water-splash droplet effects (no weather or global environment).
class SplashFX {
  constructor() {
    this.drops = [];
  }
  clear() {
    this.drops.length = 0;
  }
  burst(overlay, x, y, opts = {}) {
    const count = opts.count || 10;
    const speed = opts.speed || 120;
    const spread = opts.spread || 14;
    const upward = opts.upward ?? 0.65;
    const color = opts.color || 'rgba(225,248,255,0.85)';
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.12 + Math.random() * 0.76);
      const v = speed * (0.5 + Math.random() * 0.75);
      this.drops.push({
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread * 0.5,
        vx: Math.cos(ang) * v * (1.2 - upward * 0.4),
        vy: Math.sin(ang) * v * (0.7 + upward * 0.65),
        r: 1.4 + Math.random() * 2.2,
        g: 360 + Math.random() * 140,
        age: 0,
        life: 0.32 + Math.random() * 0.30,
        color,
      });
    }
    if (this.drops.length > 96) this.drops.splice(0, this.drops.length - 96);
    if (overlay) {
      overlay.ring(x, y, opts.ring || 28);
      if (opts.doubleRing) overlay.ring(x, y + 3, (opts.ring || 28) * 1.45);
      overlay.bubble(x, y, { count: opts.bubbles || 5, spread: spread + 4 });
    }
  }
  wake(overlay, x, y, vx, vy, count = 3) {
    const mag = Math.hypot(vx, vy) || 1;
    const bx = -vx / mag, by = -vy / mag;
    for (let i = 0; i < count; i++) {
      this.drops.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        vx: bx * (40 + Math.random() * 65) + (Math.random() - 0.5) * 35,
        vy: by * (25 + Math.random() * 45) - 20 - Math.random() * 35,
        r: 1.1 + Math.random() * 1.5,
        g: 260,
        age: 0,
        life: 0.24 + Math.random() * 0.22,
        color: 'rgba(215,245,255,0.72)',
      });
    }
    if (this.drops.length > 96) this.drops.splice(0, this.drops.length - 96);
    if (overlay && Math.random() < 0.45) overlay.bubble(x, y, { count: 1, spread: 10 });
  }
  draw(overlay, dt) {
    if (!overlay?.ctx || !this.drops.length) return;
    const ctx = overlay.ctx;
    ctx.save();
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      if (d.age >= d.life) {
        this.drops.splice(i, 1);
        continue;
      }
      d.vy += d.g * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const a = 1 - d.age / d.life;
      const [cx, cy] = overlay.toCanvas(d.x, d.y);
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(cx, cy, d.r * (0.65 + 0.35 * a), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Gear-aware fight meter (matches base fight-meter.js 1:1 on baseline gear).
function createAnglingMeter(level, alert, gearProf) {
  const baseW = 0.32 * (gearProf?.windowScale ?? 1);
  return {
    level,
    alert,
    tension: 0.48,
    low: 0.5 - baseW / 2,
    high: 0.5 + baseW / 2,
    phase: 'steady',
    phaseTime: 0,
    phaseDuration: 2 + 1.4 * Math.random(),
    swayPhase: 0,
    center: 0.5,
    width: baseW,
    entryWidth: baseW,
    zone: 'perfect',
    outsideTime: 0,
  };
}

function stepAnglingMeter(meter, dt, holding, lunge, gearProf, actionMod = null) {
  const { level, alert } = meter;
  const g = gearProf || computeGearProfile(DEFAULT_GEAR);
  const baseW = 0.32 * g.windowScale;
  meter.phaseTime += dt;
  if (meter.phaseTime >= meter.phaseDuration) {
    meter.phaseTime -= meter.phaseDuration;
    meter.entryWidth = meter.width;
    if (meter.phase === 'steady') {
      meter.phase = 'struggle';
      meter.phaseDuration = 3 + level * 3;
    } else if (meter.phase === 'struggle') {
      meter.phase = 'exhausted';
      meter.phaseDuration = 3.3 - level * 0.65;
    } else {
      meter.phase = 'steady';
      meter.phaseDuration = 2.4 + 1.3 * Math.random();
    }
  }
  const struggling = meter.phase === 'struggle';
  const exhausted = meter.phase === 'exhausted';
  const targetWidth = baseW * (struggling ? 0.6 : exhausted ? 1.2 : 1);
  const q = clampAngling(meter.phaseTime / (struggling ? 1.5 : exhausted ? 0.75 : 0.55), 0, 1);
  const widthMix = q * q * (3 - 2 * q);
  meter.width = meter.entryWidth + (targetWidth - meter.entryWidth) * widthMix;
  const effort = struggling ? 1 : exhausted ? 0.24 : 0.54;
  meter.swayPhase += dt * Math.PI * 2 * (0.57 + level * 0.36 + alert * 0.14 + effort * 0.28);
  const swayBoost = actionMod?.swayBoost ?? 1;
  const amplitude = (0.055 + 0.095 * level + 0.046 * alert) * effort * g.shockScale * swayBoost;
  const sway = Math.sin(meter.swayPhase) + 0.19 * Math.sin(meter.swayPhase * 2.13);
  const center = clampAngling(
    0.5 + amplitude * sway + lunge * 0.066 * effort * g.shockScale,
    meter.width / 2,
    1 - meter.width / 2
  );
  meter.center += (center - meter.center) * (1 - Math.exp(-dt / 0.11));
  meter.low = meter.center - meter.width / 2;
  meter.high = meter.center + meter.width / 2;

  const baseDelta = holding ? 0.42 * g.tensionRiseScale : -0.36 * g.tensionDropScale;
  const bias = actionMod?.tensionBias ?? 0;
  let nextTension = clampAngling(meter.tension + dt * (baseDelta + bias), 0, 1);
  // Drag clutch slip: low drag bleeds excessive tension into line out instead of snapping.
  let dragSlip = 0;
  if (nextTension > g.slipCeiling && g.gear.drag < 50) {
    const excess = nextTension - g.slipCeiling;
    const bleed = excess * Math.min(1, dt * 7.5);
    nextTension -= bleed;
    dragSlip = excess;
  }
  meter.tension = nextTension;

  const zone = meter.tension < meter.low ? 'slack' : meter.tension > meter.high ? 'tight' : 'perfect';
  const extraSlack = actionMod?.slackPenaltyRate ?? 0;
  if (zone === 'perfect') {
    meter.outsideTime = 0;
  } else if (zone === meter.zone) {
    meter.outsideTime += dt * (zone === 'slack' ? 1 + extraSlack : 1);
  } else {
    meter.outsideTime = dt;
  }
  meter.zone = zone;
  const slackLimit = 5 * g.slackLimitScale;
  const tightLimit = 4 * g.tightLimitScale;
  if (zone === 'slack' && meter.outsideTime >= slackLimit) return { outcome: 'unhooked', dragSlip };
  if (zone === 'tight' && meter.outsideTime >= tightLimit) return { outcome: 'broken', dragSlip };
  return { outcome: null, dragSlip };
}

// Species-specific fight maneuvers & interactive counterplays.
function createSpeciesFightState(species) {
  return {
    species,
    cooldown: species === 'culter' ? 1.5 : species === 'bass' ? 1.8 : 2.1,
    active: null, // { kind, t, dur, side, countered, hintShown, originY, hopPhase }
    prevPointerY: null,
    downStroke: 0,
    unhookRisk: 0,
    dragHintAt: -99,
  };
}

function triggerSpeciesAction(sp, species, fishPos, bounds, overlay, fx) {
  const side = Math.random() < 0.5 ? -1 : 1;
  if (species === 'bass') {
    sp.active = { kind: 'headshake', t: 0, dur: 1.35, side, countered: false, originY: fishPos.y, splashDone: false };
    overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 54), '跃起洗鳃！向下压竿', '#ffe28a');
    fx?.burst(overlay, fishPos.x, fishPos.y, { count: 12, speed: 145, ring: 30, bubbles: 6 });
    return;
  }
  if (species === 'smallmouth') {
    const turnback = Math.random() < 0.38;
    if (turnback) {
      sp.active = { kind: 'turnback', t: 0, dur: 0.95, side, countered: false, originY: fishPos.y };
      overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 50), '突然回头！按住收线', '#ffe694');
    } else {
      sp.active = { kind: 'doubleHopDash', t: 0, dur: 1.55, side, countered: false, originY: fishPos.y, hopsDone: 0 };
      overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 52), '连跳横冲！压竿控线', '#ffdca8');
      fx?.burst(overlay, fishPos.x, fishPos.y, { count: 10, speed: 130, ring: 24, bubbles: 5 });
    }
    return;
  }
  if (species === 'salmon') {
    const turnback = Math.random() < 0.28;
    if (turnback) {
      sp.active = { kind: 'turnback', t: 0, dur: 0.95, side, countered: false, originY: fishPos.y };
      overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 50), '突然回头！按住收线', '#ffe694');
    } else {
      sp.active = { kind: 'longRun', t: 0, dur: 1.85, side, countered: false, originY: fishPos.y };
      overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 52), '长距冲刺！注意控线', '#ffb4a2');
      fx?.burst(overlay, fishPos.x, fishPos.y, { count: 10, speed: 120, ring: 26, bubbles: 6 });
    }
    return;
  }
  if (species === 'culter') {
    const turnback = Math.random() < 0.65;
    if (turnback) {
      sp.active = { kind: 'turnback', t: 0, dur: 0.95, side, countered: false, originY: fishPos.y };
      overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 50), '高速回头！快按住收线', '#ffe694');
      fx?.burst(overlay, fishPos.x, fishPos.y, { count: 8, speed: 135, ring: 22, bubbles: 4 });
    } else {
      sp.active = { kind: 'flashSlash', t: 0, dur: 1.15, side, countered: false, originY: fishPos.y };
      overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 50), '高速横切！稳住线张力', '#a5ebff');
      fx?.burst(overlay, fishPos.x, fishPos.y, { count: 9, speed: 145, ring: 24, bubbles: 4 });
    }
    return;
  }
  if (species === 'mandarin') {
    sp.active = {kind:'bottomRush',t:0,dur:.83,side,countered:false,originY:fishPos.y};
    overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 54), '鳜鱼下钻！过紧时松线', '#e4b858');
    fx?.burst(overlay,fishPos.x,fishPos.y,{count:7,speed:105,ring:18,bubbles:6});
    return;
  }
  // snakehead: blowup + deep dive
  sp.active = { kind: 'deepDive', t: 0, dur: 1.70, side, countered: false, originY: fishPos.y };
  overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 54), '炸水下钻！慎防过紧断线', '#ffcf86');
  fx?.burst(overlay, fishPos.x, fishPos.y, { count: 16, speed: 165, ring: 34, doubleRing: true, bubbles: 9 });
}

function stepSpeciesFight(sp, dt, t, fishPos, anchor, holding, bounds, gearProf, overlay, fx) {
  // Track downward mouse motion for rod-tip-down counterplay.
  if (sp.prevPointerY != null) {
    const dy = anchor.y - sp.prevPointerY;
    sp.downStroke = sp.downStroke * Math.exp(-dt / 0.45) + Math.max(0, dy);
  }
  sp.prevPointerY = anchor.y;

  const res = {
    velAddX: 0,
    velAddY: 0,
    lineOutAdd: 0,
    lineInAdd: 0,
    tensionBias: 0,
    swayBoost: 1,
    slackPenaltyRate: 0,
    poseOverride: null,
    rollOverride: null,
    unhookTriggered: false,
  };

  if (!sp.active) {
    sp.cooldown -= dt;
    sp.unhookRisk = Math.max(0, sp.unhookRisk - dt * 0.45);
    if (sp.cooldown <= 0) {
      triggerSpeciesAction(sp, sp.species, fishPos, bounds, overlay, fx);
      sp.cooldown = 3.4 + Math.random() * 1.8;
    }
    return res;
  }

  const act = sp.active;
  act.t += dt;
  const u = clampAngling(act.t / act.dur, 0, 1);

  if (act.kind === 'headshake') {
    const pressingDown = sp.downStroke >= 20 || anchor.y >= fishPos.y + 36;
    if (pressingDown && !act.countered) {
      act.countered = true;
      overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 44), '压竿稳住！', '#9ff5c4');
    }
    // Upward leap arc safely clamped inside bounds.
    const headroom = Math.max(36, Math.min(130, (fishPos.y - bounds.top) * 0.72 + 40));
    const arcY = -Math.cos(u * Math.PI) * headroom * 2.1;
    res.velAddX = act.side * Math.sin(u * Math.PI * 3) * 140;
    res.velAddY = arcY;
    const thrash = Math.sin(t * Math.PI * 2 * 9.5);
    res.swayBoost = act.countered ? 1.08 : 1.42;
    res.slackPenaltyRate = act.countered ? 0.15 : 0.75 * gearProf.headshakeRisk;
    res.tensionBias = act.countered ? 0.04 : -0.10;
    // Un-countered headshake builds unhook risk (mostly dangerous with barbless/slack).
    const riskGain = (act.countered ? 0.08 : 0.42) * gearProf.headshakeRisk;
    sp.unhookRisk += riskGain * dt;
    if (sp.unhookRisk >= 1.35 && !act.countered && !holding) {
      res.unhookTriggered = true;
    }
    res.poseOverride = {
      freq: 10.4,
      amp: 0.145,
      tailAmp: 0.22,
      dorsal: 1,
      pecSweep: -0.42,
      pecSpread: 0.68,
      mouth: 0.92,
      gill: 1.52,
      pitch: u < 0.45 ? -0.34 : 0.22,
      look: thrash * 0.72,
      curl: thrash * 3.8,
    };
    res.rollOverride = thrash * 0.72;
    if (u > 0.72 && !act.splashDone) {
      act.splashDone = true;
      fx?.burst(overlay, fishPos.x, fishPos.y, { count: 11, speed: 125, ring: 28, bubbles: 6 });
    } else if (Math.random() < 0.35) {
      fx?.wake(overlay, fishPos.x, fishPos.y, act.side * 50, -60, 2);
    }
  } else if (act.kind === 'doubleHopDash') {
    const pressingDown = sp.downStroke >= 20 || anchor.y >= fishPos.y + 36;
    if (pressingDown && !act.countered) {
      act.countered = true;
      overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 44), '压竿控住！', '#9ff5c4');
    }
    if (u < 0.56) {
      // Two quick acrobatic hops.
      const hopU = (u / 0.56) * 2;
      const hopIdx = Math.floor(hopU);
      const frac = hopU - hopIdx;
      res.velAddX = act.side * 155;
      res.velAddY = -Math.cos(frac * Math.PI) * 195;
      res.swayBoost = act.countered ? 1.06 : 1.30;
      res.slackPenaltyRate = act.countered ? 0.10 : 0.45 * gearProf.headshakeRisk;
      if (hopIdx > act.hopsDone) {
        act.hopsDone = hopIdx;
        fx?.burst(overlay, fishPos.x, fishPos.y, { count: 9, speed: 130, ring: 22, bubbles: 4 });
      }
    } else {
      // Fierce lateral dash.
      res.velAddX = act.side * 340;
      res.velAddY = Math.sin(u * Math.PI * 4) * 55;
      res.lineOutAdd = 34 * gearProf.lineOutScale * dt;
      res.tensionBias = 0.10 * gearProf.surgePushScale;
      if (Math.random() < 0.45) fx?.wake(overlay, fishPos.x, fishPos.y, act.side * 240, 0, 2);
    }
    const beat = Math.sin(t * Math.PI * 2 * 8.2);
    res.poseOverride = {
      freq: 9.6,
      amp: 0.135,
      tailAmp: 0.20,
      dorsal: 1,
      pecSweep: -0.35,
      pecSpread: 0.54,
      mouth: 0.65,
      gill: 1.25,
      pitch: u < 0.56 ? beat * 0.26 : 0.04,
      look: beat * 0.50,
      curl: beat * 3.1,
    };
    res.rollOverride = beat * 0.55;
  } else if (act.kind === 'longRun') {
    const awayX = fishPos.x - anchor.x;
    const awayY = fishPos.y - anchor.y;
    const mag = Math.hypot(awayX, awayY) || 1;
    const dirX = awayX / mag || act.side;
    const dirY = clampAngling(awayY / mag, -0.45, 0.45);
    const power = Math.sin(u * Math.PI);
    res.velAddX = (dirX * 265 + act.side * 125) * (0.55 + 0.65 * power);
    res.velAddY = dirY * 140 * power;
    res.lineOutAdd = (54 + 34 * power) * gearProf.lineOutScale * dt;
    res.tensionBias = (0.14 + 0.10 * power) * gearProf.surgePushScale;
    res.swayBoost = 1.15;
    res.poseOverride = {
      freq: 8.6,
      amp: 0.155,
      tailAmp: 0.23,
      dorsal: 0.85,
      pecSweep: -0.38,
      pecSpread: 0.18,
      mouth: 0.42,
      gill: 1.12,
      pitch: dirY * 0.22,
      look: act.side * 0.22,
      curl: act.side * 1.9,
    };
    res.rollOverride = act.side * 0.28;
    if (Math.random() < 0.5) fx?.wake(overlay, fishPos.x, fishPos.y, res.velAddX, res.velAddY, 2);
  } else if (act.kind === 'flashSlash') {
    const zigzag = u < 0.5 ? act.side : -act.side;
    res.velAddX = zigzag * 385;
    res.velAddY = (u < 0.5 ? -85 : 75);
    res.lineOutAdd = 26 * gearProf.lineOutScale * dt;
    res.tensionBias = 0.08 * gearProf.surgePushScale;
    res.swayBoost = 1.24;
    res.poseOverride = {
      freq: 11.2,
      amp: 0.105,
      tailAmp: 0.19,
      dorsal: 0.92,
      pecSweep: -0.42,
      pecSpread: 0.12,
      mouth: 0.50,
      gill: 1.05,
      pitch: u < 0.5 ? -0.14 : 0.12,
      look: zigzag * 0.35,
      curl: zigzag * 2.4,
    };
    res.rollOverride = zigzag * 0.46;
    if (Math.random() < 0.55) fx?.wake(overlay, fishPos.x, fishPos.y, res.velAddX, res.velAddY, 2);
  } else if (act.kind === 'turnback') {
    // Fish darts back toward pointer -> causes sudden slack line unless player holds to reel!
    const toX = anchor.x - fishPos.x;
    const toY = anchor.y - fishPos.y;
    const mag = Math.hypot(toX, toY) || 1;
    res.velAddX = (toX / mag) * 280 + act.side * 65;
    res.velAddY = (toY / mag) * 195;
    if (holding) {
      if (!act.countered) {
        act.countered = true;
        overlay?.floater(fishPos.x, Math.max(bounds.top + 16, fishPos.y - 44), '及时收线！', '#9ff5c4');
      }
      // Timely reeling cancels slack and picks up extra line.
      res.tensionBias = 0.24;
      res.lineInAdd = 58 * gearProf.fightReelSpeed * dt;
      res.swayBoost = 0.92;
    } else {
      // Un-countered turnback creates sudden slack.
      res.tensionBias = -0.34;
      res.slackPenaltyRate = 0.65;
      res.swayBoost = 1.18;
    }
    res.poseOverride = {
      freq: 9.8,
      amp: 0.11,
      tailAmp: 0.18,
      dorsal: 0.88,
      pecSweep: -0.32,
      pecSpread: 0.22,
      mouth: 0.35,
      gill: 0.95,
      pitch: 0.05,
      look: act.side * 0.3,
      curl: act.side * 2.2,
    };
    res.rollOverride = act.side * 0.36;
    if (Math.random() < 0.4) fx?.wake(overlay, fishPos.x, fishPos.y, res.velAddX, res.velAddY, 2);
  } else if (act.kind === 'bottomRush') {
    const pulse = Math.sin(Math.PI*u);
    const room = clampAngling((bounds.bottom-fishPos.y)/60,0,1);
    res.velAddX = act.side * (115 + 145*pulse) * (1-.42*room);
    res.velAddY = (160+150*pulse)*room;
    res.tensionBias = (.08+.12*pulse)*gearProf.surgePushScale;
    res.lineOutAdd = (22+30*pulse)*gearProf.lineOutScale*dt;
    res.poseOverride = {freq:8,amp:.135,tailAmp:.2,dorsal:1,pecSweep:-.26,pecSpread:.52,
      mouth:.48,gill:1.28,pitch:.35*room,look:act.side*.25,curl:act.side*2.4};
    res.rollOverride = act.side*.3;
    if (act.t >= act.dur) {
      sp.active = {kind:'turnback',t:0,dur:.76,side:-act.side,countered:false,originY:fishPos.y};
      overlay?.floater(fishPos.x,Math.max(bounds.top+16,fishPos.y-50),'鳜鱼回头！按住收线','#ffe694');
    }
  } else if (act.kind === 'deepDive') {
    const downRoom = Math.max(0, bounds.bottom - fishPos.y);
    const bulldog = Math.sin(t * Math.PI * 2 * 4.5);
    res.velAddX = act.side * 125 + bulldog * 135;
    res.velAddY = downRoom > 18 ? 275 : bulldog * 45;
    res.lineOutAdd = 42 * gearProf.lineOutScale * dt;
    res.tensionBias = 0.18 * gearProf.surgePushScale;
    res.swayBoost = 1.26;
    res.poseOverride = {
      freq: 6.4,
      amp: 0.168,
      tailAmp: 0.25,
      dorsal: 1,
      pecSweep: -0.25,
      pecSpread: 0.62,
      mouth: 0.68,
      gill: 1.46,
      pitch: downRoom > 20 ? 0.42 : 0.14,
      look: bulldog * 0.46,
      curl: bulldog * 3.4,
    };
    res.rollOverride = bulldog * 0.52;
    if (Math.random() < 0.45) {
      overlay?.bubble(fishPos.x, fishPos.y, { count: 2, spread: 16 });
      fx?.wake(overlay, fishPos.x, fishPos.y, res.velAddX, res.velAddY, 2);
    }
  }

  if (sp.active === act && act.t >= act.dur) {
    sp.active = null;
  }
  return res;
}

// Compact, non-interactive transparent desktop status bar shown only in lure mode.
class LureHud {
  constructor() {
    this.el = null;
    this.lastText = '';
    this.lastNotice = '';
    this.noticeUntil = 0;
    if (typeof document === 'undefined' || !document.body) return;
    if (!document.getElementById('lure-hud-style')) {
      const style = document.createElement('style');
      style.id = 'lure-hud-style';
      style.textContent =
        '#lure-hud{position:fixed;top:14px;left:16px;z-index:1;max-width:320px;pointer-events:none;user-select:none;' +
        'padding:7px 11px;border-radius:12px;background:rgba(12,26,34,.74);border:1px solid rgba(215,244,255,.22);' +
        'box-shadow:0 3px 12px rgba(6,18,28,.24);color:#eef9ff;font:12px/1.4 "Microsoft YaHei UI",-apple-system,sans-serif;}' +
        '#lure-hud[hidden]{display:none;}' +
        '#lure-hud .lh-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}' +
        '#lure-hud .lh-lure{font-weight:600;color:#fff;}' +
        '#lure-hud .lh-gear{color:#b7d5e4;font-size:11px;}' +
        '#lure-hud .lh-pill{padding:1px 6px;border-radius:999px;font-size:11px;background:rgba(160,224,255,.16);color:#c8f0ff;}' +
        '#lure-hud .lh-pill.match{background:rgba(255,214,102,.24);color:#ffe484;}' +
        '#lure-hud .lh-pill.won{background:rgba(68,214,148,.24);color:#9bf7c9;}' +
        '#lure-hud .lh-pill.lost{background:rgba(255,112,112,.24);color:#ffb0b0;}' +
        '#lure-hud .lh-ch{margin-top:4px;padding-top:4px;border-top:1px solid rgba(215,244,255,.14);color:#d7eef9;}' +
        '#lure-hud .lh-time{color:#ffe484;font-variant-numeric:tabular-nums;margin-left:auto;}' +
        '#lure-hud .lh-notice{margin-top:3px;color:#ffe7a8;font-size:11px;}';
      document.head?.appendChild(style);
    }
    const el = document.createElement('div');
    el.id = 'lure-hud';
    el.hidden = true;
    document.body.appendChild(el);
    this.el = el;
  }
  noteSport(sport, now = Date.now()) {
    const notice = sport?.notice || '';
    if (notice && notice !== this.lastNotice) {
      this.lastNotice = notice;
      this.noticeUntil = now + 7500;
    } else if (!notice) {
      this.lastNotice = '';
      this.noticeUntil = 0;
    }
  }
  update(settings, view, overlay, gestureTracker, gameTime, now = Date.now()) {
    if (!this.el) return;
    const show = Boolean(settings && !settings.hidden && view?.mode === 'lure' && !overlay?.polaroidVisible);
    if (!show) {
      if (!this.el.hidden) this.el.hidden = true;
      return;
    }
    if (this.el.hidden) this.el.hidden = false;
    const lureId = settings.lure || 'jig-paddle-tail';
    const lureName = formatLureName(lureId);
    const gear = normalizeGear(settings.sport?.gear);
    const gearText = `${gear.rod}竿 · ${REEL_SPECS[gear.reel].label} · ${LINE_SPECS[gear.line].label} · 泄力${gear.drag} · ${HOOK_SPECS[gear.hook].label}`;
    const gState = gestureTracker ? gestureTracker.displayState(gameTime, lureId) : { label: '', quality: 0 };
    const gestureText = gState.label ? (gState.quality === 2 ? `${gState.label}·契合` : gState.label) : '自由操饵';
    const gestureCls = gState.quality >= 1 ? 'lh-pill match' : 'lh-pill';

    const ch = settings.sport?.challenge || null;
    let chKey = '';
    let chBadge = '';
    let chBadgeCls = 'lh-pill';
    let chText = '';
    let timeText = '';
    if (ch) {
      if (ch.status === 'won') { chBadge = '挑战成功'; chBadgeCls = 'lh-pill won'; }
      else if (ch.status === 'lost') { chBadge = '挑战失败'; chBadgeCls = 'lh-pill lost'; }
      else { chBadge = '挑战中'; chBadgeCls = 'lh-pill'; }
      chText = ch.detail || `${ch.title || '挑战'} ${ch.progress ?? 0}/${ch.goal ?? 0}`;
      if (ch.kind === 'timed' && ch.endsAt > 0 && ch.status === 'active') {
        const rem = Math.max(0, Math.ceil((ch.endsAt - now) / 1000));
        const mm = Math.floor(rem / 60);
        const ss = String(rem % 60).padStart(2, '0');
        timeText = `${mm}:${ss}`;
      }
      chKey = `${chBadge}|${chText}|${timeText}`;
    }
    const notice = settings.sport?.notice || '';
    const showNotice = Boolean(notice && (now <= this.noticeUntil || ch?.status === 'won' || ch?.status === 'lost') && notice !== chText && !(ch && notice.startsWith('已开始挑战')));
    const sig = `${lureName}|${gearText}|${gestureText}|${gestureCls}|${chKey}|${showNotice ? notice : ''}`;
    if (sig === this.lastText) return;
    this.lastText = sig;

    this.el.textContent = '';
    const row1 = document.createElement('div');
    row1.className = 'lh-row';
    const lureSpan = document.createElement('span');
    lureSpan.className = 'lh-lure';
    lureSpan.textContent = lureName;
    const gestSpan = document.createElement('span');
    gestSpan.className = gestureCls;
    gestSpan.textContent = gestureText;
    const gearSpan = document.createElement('span');
    gearSpan.className = 'lh-gear';
    gearSpan.textContent = gearText;
    row1.append(lureSpan, gestSpan, gearSpan);
    this.el.appendChild(row1);

    if (ch) {
      const row2 = document.createElement('div');
      row2.className = 'lh-row lh-ch';
      const badge = document.createElement('span');
      badge.className = chBadgeCls;
      badge.textContent = chBadge;
      const detail = document.createElement('span');
      detail.textContent = chText;
      row2.append(badge, detail);
      if (timeText) {
        const tm = document.createElement('span');
        tm.className = 'lh-time';
        tm.textContent = '剩余 ' + timeText;
        row2.appendChild(tm);
      }
      this.el.appendChild(row2);
    }
    if (showNotice) {
      const row3 = document.createElement('div');
      row3.className = 'lh-notice';
      row3.textContent = notice;
      this.el.appendChild(row3);
    }
  }
}

function getAnglingLureInterest(lureKind, lure) {
  const cat = LURE_CATEGORY[lureKind] || 'soft';
  if (cat === 'finesse') return { interest: 1.83, worm: true, hard: false, vib: false, topwater: false };
  if (cat === 'vib') {
    const motion = lure?.wobble || 0;
    const flash = lure?.flashInterest || 0;
    return { interest: 1.28 + 0.43 * motion + 0.1 * flash, worm: false, hard: true, vib: true, topwater: false };
  }
  if (cat === 'hard' || cat === 'metal') {
    const motion = lure?.wobble || 0;
    const speedBoost = clampAngling((lure?.speed || 0) / 140, 0, 1);
    return { interest: 1.28 + 0.43 * Math.max(motion, speedBoost * 0.55), worm: false, hard: true, vib: false, topwater: false };
  }
  if (cat === 'topwater') {
    const active = clampAngling((lure?.speed || 0) / 110, 0, 1);
    return { interest: 1.32 + 0.36 * active, worm: false, hard: true, vib: false, topwater: true };
  }
  return { interest: 1.18, worm: false, hard: false, vib: false, topwater: false };
}
