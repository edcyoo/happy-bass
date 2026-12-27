'use strict';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const DEFAULT_HUNGER = 42;
const SCALE_VERSION = 2;
const PER_HOUR = 20;
const MEAL = 26;
const HOUR = 3_600_000;

function normalizeHunger(record, now = Date.now()) {
  const value = record?.value;
  const at = record?.at;
  if (!Number.isFinite(value) || !Number.isFinite(at) || at <= 0) {
    return { value: DEFAULT_HUNGER, at: now, version: SCALE_VERSION };
  }
  // Old saves store hunger as a rising score. Preserve their equivalent fullness.
  const fullness = record.version === SCALE_VERSION ? value : 100 - value;
  return { value: clamp(fullness, 0, 100), at: Math.min(at, now), version: SCALE_VERSION };
}

function hungerValue(record, now = Date.now()) {
  const h = normalizeHunger(record, now);
  return clamp(h.value - (Math.max(0, now - h.at) / HOUR) * PER_HOUR, 0, 100);
}

function hungerStage(value) {
  if (value < 25) return '强烈饥饿';
  if (value < 50) return '觅食';
  if (value < 75) return '平常';
  return '饱食';
}

function hungerLabel(value) {
  const shown = Math.floor(clamp(value, 0, 100));
  return `饥饿值 ${shown}/100 · ${hungerStage(shown)}`;
}

function afterFeeding(record, now = Date.now()) {
  return { value: Math.min(100, hungerValue(record, now) + MEAL), at: now, version: SCALE_VERSION };
}

function feedingProfile(value) {
  if (value < 25) return { radius: 280, approach: 1.22, bite: 1.27, burst: .69, wait: .46 };
  if (value < 50) return { radius: 240, approach: 1, bite: 1, burst: .17, wait: 1.16 };
  if (value < 75) return { radius: 190, approach: .88, bite: .70, burst: 0, wait: 1.88 };
  return { radius: 140, approach: .71, bite: .36, burst: 0, wait: 2.9 };
}

module.exports = { normalizeHunger, hungerValue, hungerStage, hungerLabel, afterFeeding, feedingProfile };
