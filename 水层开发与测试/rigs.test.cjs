'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const patchRigs = require('./patch-rigs.cjs');
const rigsMeta = require('./rigs.js');

const base = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(name, 'utf8').replaceAll('\r\n', '\n');

function makePatcher(source) {
  let src = source;
  function at(anchor) {
    const i = src.indexOf(anchor);
    if (i < 0 || i !== src.lastIndexOf(anchor)) {
      throw new Error('Expected a single match for ' + anchor);
    }
    return i;
  }
  function sub(a, b) {
    const i = at(a);
    src = src.slice(0, i) + b + src.slice(i + a.length);
  }
  function between(a, b, repl = '') {
    const start = at(a);
    const end = at(b);
    if (end <= start) throw new Error(a);
    src = src.slice(0, start) + repl + src.slice(end);
  }
  return {
    api: { sub, between, read, at },
    get: () => src
  };
}

// 1. In-memory patch & vm.Script compile test on both untouched v1.1 bundle and enhanced bundle
for (const rel of ['resources/app/app/bundle.js', '开心鲈鲈-透明水层版/resources/app/app/bundle.js']) {
  const fullPath = path.join(base, rel);
  const original = read(fullPath);
  const patcher = makePatcher(original);
  patchRigs(patcher.api);
  const patched = patcher.get();

  // Photo metadata anchor must remain unique so patch-photo.cjs still works after patch-rigs.cjs
  patcher.api.at('  // src/photo-metadata.js');
  assert(patched.includes('enhanceLureClass'), 'rigs.js code should be inlined in ' + rel);
  new vm.Script(patched, { filename: rel });
  console.log('[PASS] In-memory patch + vm.Script compile:', rel);
}

// 2. Load real three_module_exports + original Lure + patched rigs.js inside Node vm
function loadRealLureRuntime() {
  const original = read(path.join(base, 'resources/app/app/bundle.js'));
  const patcher = makePatcher(original);
  patchRigs(patcher.api);
  const patched = patcher.get();

  const threeStart = patched.indexOf('  var __defProp = Object.defineProperty;');
  const helperStart = threeStart >= 0 ? threeStart : 0;
  const threeModStart = patched.indexOf('  // ../../../../../../../private/tmp/geng-death-build/node_modules/three/build/three.module.js');
  assert(threeModStart > 0, 'three.module.js marker not found');
  const lureModelsStart = patched.indexOf('  // src/lure-models.js');
  const photoStart = patched.indexOf('  // src/photo-metadata.js');
  assert(lureModelsStart > threeModStart && photoStart > lureModelsStart);

  // Extract the esbuild __export helper + three.module.js + lure-models + lure + rigs
  const preambleEnd = patched.indexOf('\n  // shared/life.cjs');
  const preamble = patched.slice(0, preambleEnd > 0 ? preambleEnd : 240);
  const threeEnd = patched.indexOf('  // ../../../../../../../private/tmp/geng-death-build/node_modules/three/examples/jsm/');
  assert(threeEnd > threeModStart, 'three.module.js end not found');

  const harness = [
    preamble,
    patched.slice(threeModStart, threeEnd),
    patched.slice(lureModelsStart, photoStart),
    '  globalThis.__TEST_EXPORTS = { Lure, THREE: three_module_exports };',
    '})();'
  ].join('\n');

  const sandbox = {
    console,
    Math,
    Date,
    Float32Array,
    Uint16Array,
    Uint32Array,
    Int32Array,
    Uint8Array,
    ArrayBuffer,
    DataView,
    Map,
    Set,
    WeakMap,
    Promise,
    performance: { now: () => Date.now() },
    self: {},
    window: {},
    document: { createElementNS: () => ({ style: {} }) }
  };
  sandbox.self = sandbox;
  sandbox.window = sandbox;
  vm.runInNewContext(harness, sandbox, { filename: 'lure-runtime-harness.js' });
  return sandbox.__TEST_EXPORTS;
}

const { Lure, THREE } = loadRealLureRuntime();
const lure = new Lure(null, null);
assert.equal(lure.retrieveScale, 1);
assert.equal(lure.gesture, '');

const field = { x: 0, y: 40, w: 1200, h: 720 };
const view = { originX: 0, originY: 0, viewH: 800 };

function makeCtx(overrides = {}) {
  return {
    anchor: new THREE.Vector2(180, 300),
    holding: false,
    bottomY: field.y + field.h,
    surfaceY: field.y,
    originX: view.originX,
    originY: view.originY,
    viewH: view.viewH,
    ...overrides
  };
}

// 3. Verify all 13 lures: visibility isolation, non-NaN geometry, distinct 3D silhouettes, linePoint
const fingerprints = new Map();
for (const kind of rigsMeta.ALL_LURE_IDS) {
  lure.setKind(kind);
  lure.reset();
  assert.equal(lure.kind, kind);

  const isOrig = rigsMeta.ORIGINAL_LURE_IDS.includes(kind);
  for (const [id, rig] of Object.entries(lure._rigs)) {
    assert.equal(rig.root.visible, id === kind, `Rig visibility mismatch for ${id} when kind=${kind}`);
  }
  if (!isOrig) {
    assert.equal(lure.jig.visible, false);
    assert.equal(lure.wacky.group.visible, false);
    assert.equal(lure.hardPivot.visible, false);

    // Inspect bounding box & vertex integrity of each new rig
    const rig = lure._rigs[kind];
    rig.root.updateMatrixWorld(true);
    let meshCount = 0;
    let vertCount = 0;
    const box = new THREE.Box3();
    rig.root.traverse((obj) => {
      if (obj.isMesh) {
        meshCount++;
        const pos = obj.geometry.attributes.position;
        assert(pos && pos.count > 0, `Empty geometry on ${kind}`);
        vertCount += pos.count;
        for (let i = 0; i < pos.count; i++) {
          assert(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)), `NaN vertex in ${kind}`);
        }
        obj.geometry.computeBoundingBox();
        const b = obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);
        box.union(b);
      }
    });
    const size = box.getSize(new THREE.Vector3());
    assert(meshCount >= 4, `${kind} should have multi-part 3D geometry, got ${meshCount}`);
    assert(size.x > 30 && size.y > 6 && size.z > 2, `${kind} bounding box too small: ${size.toArray().join(',')}`);
    fingerprints.set(kind, { meshCount, vertCount, sx: +size.x.toFixed(1), sy: +size.y.toFixed(1), sz: +size.z.toFixed(1) });
  }

  lure.startCast(new THREE.Vector2(420, 390), new THREE.Vector2(450, 440));
  lure.layout(0, 0, 800);
  const lp = lure.linePoint();
  assert(Number.isFinite(lp.x) && Number.isFinite(lp.y), `Invalid linePoint for ${kind}`);
  assert(Math.hypot(lp.x - lure.pos.x, lp.y - lure.pos.y) < 35, `linePoint too far from pos for ${kind}`);
}

// Verify all 8 new lures have unique vertex counts / dimensions (not recolors)
const uniqueVertCounts = new Set([...fingerprints.values()].map((f) => f.vertCount));
assert.equal(uniqueVertCounts.size, 8, 'All 8 new lures must have distinct geometry, not recolors');
console.log('[PASS] All 13 lures verified (distinct 3D geometry & linePoint):');
for (const [k, v] of fingerprints) {
  console.log(`  - ${k}: meshes=${v.meshCount}, verts=${v.vertCount}, px=(${v.sx} x ${v.sy} x ${v.sz})`);
}

// 4. Topwater floating test: float near cast landing point (NOT forced to screen top!) & still reelable to length < 38
for (const kind of ['frog', 'popper', 'pencil']) {
  lure.setKind(kind);
  lure.reset();
  let splashes = 0;
  lure.startCast(new THREE.Vector2(500, 410), new THREE.Vector2(530, 460));
  let t = 0;
  for (let i = 0; i < 180; i++) {
    t += 1 / 60;
    lure.update(1 / 60, t, makeCtx({ holding: false, onSplash: () => { splashes++; } }));
  }
  assert(splashes >= 1, `${kind} should call onSplash on landing`);
  assert(Math.abs(lure.pos.y - 460) < 28, `${kind} should float near cast landing y=460, got y=${lure.pos.y.toFixed(1)}`);
  assert(lure.pos.y > field.y + 100, `${kind} must NOT be forced to screen top surfaceY`);
  assert(lure.mode !== 'bottom', `${kind} must NOT sink to bottom`);

  // Reel all the way back to anchor
  for (let i = 0; i < 360; i++) {
    t += 1 / 60;
    lure.update(1 / 60, t, makeCtx({ holding: true, anchor: new THREE.Vector2(180, 300) }));
  }
  assert(lure.length < 38, `${kind} must be reelable to length < 38, got ${lure.length.toFixed(1)}`);
}
console.log('[PASS] Topwater lures float near cast landing point and reel in cleanly');

// 5. Unique moving parts & motion tests
{
  // Spinner blade independently spins 360 deg
  lure.setKind('spinner');
  lure.reset();
  lure.startCast(new THREE.Vector2(500, 300), new THREE.Vector2(540, 350));
  let t = 0;
  let totalSpinDelta = 0;
  let prevSpin = lure._rigs.spinner.bladeOrbit.rotation.x;
  for (let i = 0; i < 90; i++) {
    t += 1 / 60;
    lure.gesture = 'steady';
    lure.update(1 / 60, t, makeCtx({ holding: i > 20 }));
    const cur = lure._rigs.spinner.bladeOrbit.rotation.x;
    let delta = cur - prevSpin;
    if (delta < -Math.PI) delta += Math.PI * 2;
    totalSpinDelta += Math.abs(delta);
    prevSpin = cur;
  }
  assert(totalSpinDelta > 10, `Spinner blade should spin independently, delta=${totalSpinDelta.toFixed(2)}`);

  // Chatter blade vibrates rapidly on retrieve
  lure.setKind('chatter');
  lure.reset();
  lure.startCast(new THREE.Vector2(500, 300), new THREE.Vector2(540, 350));
  let chatterExcursion = 0;
  for (let i = 0; i < 90; i++) {
    t += 1 / 60;
    lure.gesture = 'steady';
    lure.update(1 / 60, t, makeCtx({ holding: i > 20 }));
    chatterExcursion = Math.max(chatterExcursion, Math.abs(lure._rigs.chatter.bladePivot.rotation.y));
  }
  assert(chatterExcursion > 0.35, `Chatter blade should vibrate strongly, max=${chatterExcursion.toFixed(2)}`);

  // Texas bullet sinker slides on fall and clicks back on hop/pull, triggering onHop
  lure.setKind('texas');
  lure.reset();
  lure.startCast(new THREE.Vector2(500, 300), new THREE.Vector2(540, 350));
  let hops = 0;
  for (let i = 0; i < 60; i++) {
    t += 1 / 60;
    lure.gesture = 'drop';
    lure.update(1 / 60, t, makeCtx({ holding: false, onHop: () => { hops++; } }));
  }
  const fallSlide = lure._rigs.texas.bulletGroup.position.x;
  assert(fallSlide < -0.1, `Texas bullet sinker should slide forward on drop, got ${fallSlide}`);
  lure.gesture = 'hop';
  for (let i = 0; i < 20; i++) {
    t += 1 / 60;
    lure.update(1 / 60, t, makeCtx({ holding: true, onHop: () => { hops++; } }));
  }
  assert(hops >= 1, 'Texas hop gesture should invoke ctx.onHop');
  assert(lure._rigs.texas.bulletGroup.position.x > fallSlide, 'Texas bullet sinker should slide back on pull/hop');

  // Swimbait 4-segment progressive joint swing
  lure.setKind('swimbait');
  lure.reset();
  lure.startCast(new THREE.Vector2(500, 300), new THREE.Vector2(540, 350));
  const maxJoint = [0, 0, 0];
  for (let i = 0; i < 90; i++) {
    t += 1 / 60;
    lure.gesture = 'steady';
    lure.update(1 / 60, t, makeCtx({ holding: i > 20 }));
    lure._rigs.swimbait.joints.forEach((j, idx) => {
      maxJoint[idx] = Math.max(maxJoint[idx], Math.abs(j.rotation.y));
    });
  }
  assert(maxJoint[0] > 0.15 && maxJoint[1] > maxJoint[0] && maxJoint[2] > maxJoint[1],
    `Swimbait joint amplitudes should increase toward tail: ${maxJoint.map((v) => v.toFixed(2)).join(', ')}`);

  // Spoon flutters horizontally while falling & produces metallic flashInterest
  lure.setKind('spoon');
  lure.reset();
  lure.startCast(new THREE.Vector2(500, 150), new THREE.Vector2(540, 180));
  let minX = Infinity, maxX = -Infinity, maxFlash = 0;
  for (let i = 0; i < 120; i++) {
    t += 1 / 60;
    lure.gesture = 'drop';
    lure.update(1 / 60, t, makeCtx({ holding: false }));
    if (lure.mode === 'fall') {
      minX = Math.min(minX, lure.pos.x);
      maxX = Math.max(maxX, lure.pos.x);
      maxFlash = Math.max(maxFlash, lure.flashInterest);
    }
  }
  assert(maxX - minX > 10, `Spoon should flutter horizontally on fall, span=${(maxX - minX).toFixed(1)}`);
  assert(maxFlash > 0.25, `Spoon should produce metallic flashInterest, max=${maxFlash.toFixed(2)}`);

  // Pencil alternates walk-the-dog direction on twitch/retrieve
  lure.setKind('pencil');
  lure.reset();
  lure.startCast(new THREE.Vector2(500, 320), new THREE.Vector2(540, 360));
  const seenDirs = new Set();
  for (let i = 0; i < 90; i++) {
    t += 1 / 60;
    lure.gesture = i % 25 === 0 ? 'twitch' : 'steady';
    lure.update(1 / 60, t, makeCtx({ holding: i > 20 }));
    seenDirs.add(lure._dogDir);
  }
  assert(seenDirs.has(1) && seenDirs.has(-1), 'Pencil should alternate walk-the-dog direction');
}
console.log('[PASS] Unique 3D mechanics verified for spinner, chatter, texas, swimbait, spoon, pencil');

// 6. retrieveScale affects ALL 13 lures (both original 5 AND new 8)
for (const kind of rigsMeta.ALL_LURE_IDS) {
  function measureDistance(scale) {
    lure.setKind(kind);
    lure.reset();
    lure.retrieveScale = scale;
    lure.gesture = 'steady';
    lure.pos.set(600, 420);
    lure.mode = 'fall';
    lure.floatY = 420;
    const startX = lure.pos.x;
    for (let i = 0; i < 40; i++) {
      lure.update(1 / 60, i / 60, makeCtx({ holding: true, anchor: new THREE.Vector2(180, 420) }));
    }
    return startX - lure.pos.x;
  }
  const slow = measureDistance(0.6);
  const fast = measureDistance(1.6);
  assert(fast > slow * 1.6, `retrieveScale must speed up ${kind}: slow=${slow.toFixed(1)}, fast=${fast.toFixed(1)}`);
}
console.log('[PASS] retrieveScale scales retrieve speed across all 13 old and new lures');

// 7. All 7 gestures + zero per-frame BufferGeometry allocation check (strictly inside update loop)
const gestures = ['steady', 'twitch', 'hop', 'drag', 'shake', 'dash', 'drop'];
const origSetAttribute = THREE.BufferGeometry.prototype.setAttribute;
const origSetIndex = THREE.BufferGeometry.prototype.setIndex;
let geoAllocDuringUpdate = 0;
let inUpdate = false;
THREE.BufferGeometry.prototype.setAttribute = function (...args) {
  if (inUpdate) geoAllocDuringUpdate++;
  return origSetAttribute.apply(this, args);
};
THREE.BufferGeometry.prototype.setIndex = function (...args) {
  if (inUpdate) geoAllocDuringUpdate++;
  return origSetIndex.apply(this, args);
};
try {
  let t = 0;
  for (const kind of rigsMeta.ALL_LURE_IDS) {
    lure.setKind(kind);
    lure.reset();
    lure.retrieveScale = 1.1;
    lure.pos.set(520, 420);
    lure.mode = 'fall';
    lure.floatY = 420;
    for (const g of gestures) {
      lure.gesture = g;
      for (let f = 0; f < 10; f++) {
        t += 1 / 60;
        inUpdate = true;
        lure.update(1 / 60, t, makeCtx({ holding: g !== 'drop', onSplash: () => {}, onHop: () => {} }));
        inUpdate = false;
        assert(Number.isFinite(lure.pos.x) && Number.isFinite(lure.pos.y), `NaN pos on ${kind}/${g}`);
        assert(Number.isFinite(lure.speed) && Number.isFinite(lure.wobble), `NaN state on ${kind}/${g}`);
      }
    }
  }
} finally {
  THREE.BufferGeometry.prototype.setAttribute = origSetAttribute;
  THREE.BufferGeometry.prototype.setIndex = origSetIndex;
}
assert.equal(geoAllocDuringUpdate, 0, `Expected 0 BufferGeometry allocations during update, got ${geoAllocDuringUpdate}`);
console.log('[PASS] All 7 gestures across all 13 lures passed with 0 per-frame geometry allocations');

for(const kind of rigsMeta.ALL_LURE_IDS){
  const water={x:-2030,y:1190,w:3660,h:906};
  const ctx=makeCtx({water,anchor:new THREE.Vector2(1435,1199),surfaceY:water.y,bottomY:water.y+water.h});
  lure.setKind(kind);lure.reset();
  lure.startCast(new THREE.Vector2(-1640,600),new THREE.Vector2(-1640,1198));
  const top=['frog','pencil','popper'].includes(kind);
  for(let i=0;i<365;i++){
    ctx.holding=i>=300;
    lure.gesture=ctx.holding?'twitch':'';
    lure.update(.04,i*.04,ctx);
    if(lure.mode==='cast')continue;
    assert(lure.pos.y>=water.y&&lure.pos.y<=ctx.bottomY,kind+' escaped the water');
    assert(lure.pos.x>=water.x&&lure.pos.x<=water.x+water.w,kind+' escaped sideways');
    if(top)assert(lure.pos.y<=water.y+12,kind+' must stay at the surface');
    if(kind==='minnow')assert(lure.pos.y<=water.y+.42*water.h+1,kind+' must stay in the upper water');
    if(i===290){
      if(['texas','vib'].includes(kind))assert(Math.abs(lure.pos.y-ctx.bottomY)<2,kind+' should reach the bottom');
      assert(lure.pos.x<0,kind+' snapped to the rod tip');
    }
  }
}
console.log('[PASS] all 13 rigs stay in the fixed lower water on a high-DPI sized desktop');

// Fixed right guide and immersed clicks. Test the actual 3D runtime under a
// desktop offset, including persistent one-shot splashes and margin recovery.
let tests=0;
for(const kind of rigsMeta.ALL_LURE_IDS){
  const water={x:-1874,y:572,w:1828,h:444};
  const from=new THREE.Vector2(-480,364);
  for(const target of [new THREE.Vector2(-1919,1039),new THREE.Vector2(-1,752),
                       new THREE.Vector2(-1050,572),new THREE.Vector2(-1200,900)]){
    const hits=[];
    const ctx=makeCtx({water,originX:-1920,viewH:1040,anchor:new THREE.Vector2(from.x,581),
      surfaceY:572,bottomY:1016,onSplash:pos=>hits.push(pos.clone())});
    lure.setKind(kind);lure.reset();lure.startCast(from,target);
    let t=0;
    while(lure.mode==='cast'&&t<1){
      lure.update(1/60,t+=1/60,ctx);
      const x=from.x+(target.x-from.x)*lure.castT;
      assert(Math.abs(x-lure.pos.x)<1e-5,kind+' cast jumped');
    }
    assert.equal(hits.length,1,kind+' should land once');
    assert(hits[0].equals(target)&&lure.pos.equals(target),kind+' click / splash mismatch');
    for(let i=0;i<90;i++){
      const prior=lure.pos.clone();lure.update(1/60,t+=1/60,ctx);
      assert(lure.pos.distanceTo(prior)<22,kind+' snapped after landing');
    }
    if(['popper','frog','pencil'].includes(kind))assert(lure.pos.y<=584,kind+' buoyancy');
    if(kind==='minnow')assert(lure.pos.y<=572+444*.42+.001);
    assert(lure.pos.y<=1016 && lure.pos.x>=water.x && lure.pos.x<=water.x+water.w);
    ctx.holding=true;
    for(let i=0;i<1800 && lure.length>=38;i++)lure.update(1/40,t+=1/40,ctx);
    assert(lure.length<38,kind+' failed to reel to the point below the fixed guide');
    tests++;
  }
}
console.log('[PASS]',tests,'exact landing, splash and retrieve tests');
