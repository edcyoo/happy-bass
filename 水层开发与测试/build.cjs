// Build the renderer from the untouched v1.1 release. Fail on source drift.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=path.resolve(__dirname,'..'), web=path.join(base,'开心鲈鲈-透明水层版/resources/app/app');
const read=(name)=>fs.readFileSync(name,'utf8').replaceAll('\r\n','\n');
let src=read(path.join(base,'resources/app/app/bundle.js'));
function at(anchor){
  const i=src.indexOf(anchor);
  if(i<0||i!==src.lastIndexOf(anchor))throw new Error('Expected a single match for '+anchor);
  return i;
}
function sub(a,b){const i=at(a);src=src.slice(0,i)+b+src.slice(i+a.length);}
function between(a,b,repl=''){const start=at(a),end=at(b);if(end<=start)throw new Error(a);src=src.slice(0,start)+repl+src.slice(end);}
between('    async init(settings2) {','    field() {'); // now owned by School and Swimmer
between('    animateReplacement() {','    update(dt, t, pointer) {');
between('      if (this.release) this.updateRelease(dt);','        if (this.drag.active) {','      if (this.condition?.kind === "dead") {\n        this.state = "dead";\n');
between('    pickWanderTarget() {','    setState(next) {');
between('      if (this.lurePhase === "none" && !this.castPending) {','    onPointerMove(x, y) {','    }\n');
sub('Math.min(24, (dist - 12) * 0.46)','Math.min(this.traits.speed, (dist - 12) * 0.52)');
sub('freq: moving ? 1.1 : 0.72,','freq: (moving ? 1.1 : 0.72) * this.traits.beat,');
sub('tailAmp: moving ? 0.092 : 0.035,','tailAmp: (moving ? 0.092 : 0.035) * this.traits.stroke,');
sub('        this.lure.update(dt, t, {\n          anchor,','        if (this.school.driver === this) this.lure.update(dt, t, {\n          anchor,');
sub('if (holding && this.reelFor > 0.38','if (this.school.driver === this && holding && this.reelFor > 0.38');
sub('const range = Math.max(168, appetite.radius * interest);','const range = Math.max(168, appetite.radius * interest * this.attraction());');
sub('      return profile.bite;', '      return Math.min(.97, profile.bite * this.attraction());');
sub('const targetSpeed = firstAttack ? Math.min(260, dist * 1.15) : (dist < 90 ? 12 : 30 * interest) * appetite.approach;', 'const targetSpeed = this.traits.dash * (firstAttack ? Math.min(245, dist * 1.15) : (dist < 90 ? 12 : 36 * interest) * appetite.approach);');
sub('this.api.registerHook(cast).then','this.api.registerHook(cast, this.species).then');
sub('this.overlay.floater(this.fish.pos.x, this.fish.pos.y - 50, "\\u4E2D\\u9C7C\\uFF01"', 'this.overlay.floater(this.fish.pos.x, this.fish.pos.y - 50, this.label + "上钩！"');
sub('this.fight.level = clamp3((this.fish.scalePx / FISH_PX - 0.7) / 0.8, 0, 1);','this.fight.level = clamp3((this.fish.scalePx / (FISH_PX * this.traits.size) - 0.7) / 0.8 + this.traits.fight, 0, 1);');
between('          this.overlay.showToast(\x60\\u5403','        }\n        if (bite > food.swallowTime', '          this.school.creditMeal(this, food);\n');
sub('this.steer(contact.x, contact.y, rush ? 375 : hungry ? 104 : 77,', 'this.steer(contact.x, contact.y, this.traits.dash * (rush ? 345 : hungry ? 116 : 82),');
// A selection change can remove the model while the capture waits for its frame.
sub('      const png = await this.overlay.composePolaroid(photo, info);', '      if (!photo && this.landed !== landed) return;\n      const png = await this.overlay.composePolaroid(photo, info);');
between('        this.settings.catches = this.settings.catches || [];','    releaseFish() {','        this.school.recordCatch(res, info);\n      } else this.overlay.showToast("照片未能保存，请检查磁盘空间", 3200);\n    }\n');
sub('  // src/main.js',read(path.join(__dirname,'mandarin-model.js'))+'\n'+read(path.join(__dirname,'water-overlay.js'))+'\n'+read(path.join(__dirname,'school.js'))+'\n  // src/main.js');
sub('  raiseAgain.addEventListener("click", () => api.replaceDeadFish());','  let deadTarget = null;\n  raiseAgain.addEventListener("click", () => { if (deadTarget) api.replaceDeadFish(deadTarget.species); });');
sub('renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));', 'renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(3800000 / (view.w * view.h))));');
sub('  var fish = new Fish();','');
between('  var game = new Game({','  var settings = null;', '  const school = new School({lure, minnow, overlay, view, api, capture:captureFish});\n');
between('  var lastWindowTarget = "";','  function setIgnore(next) {');
between('  window.addEventListener("mousemove", (e) => {','  async function readFishFrame(center, span) {',read(path.join(__dirname,'input.js'))+'\n');
sub('async function readFishFrame(center, span) {','async function readFishFrame(center, span, subject) {');
sub('        renderer.render(scene, snap);','        school.renderPortrait(subject, () => renderer.render(scene, snap));');
sub('readFishFrame(f.pivot.position, f.scalePx * 0.66)','readFishFrame(f.pivot.position, f.scalePx * 0.70, f)');
sub('readFishFrame(center, Math.max(extent.x, extent.y) * 0.57)','readFishFrame(center, Math.max(extent.x, extent.y) * 0.59, f)');
between('  function tick(now2) {','  boot().catch((err) => {',read(path.join(__dirname,'entry.js'))+'\n');
// The extra pitch is set only when a fish lunges for a surface bait.
sub('this.rotZ = pitchSign * Math.sin(this.heading) * 0.26 * live','this.rotZ = pitchSign * (Math.sin(this.heading) * 0.26 - (this.surfaceRise || 0)) * live');
// Enforce final bounds on dead fish, inspections, spectators and idle pauses too.
sub('      const feedingBite = this.mode === "feed"', '      if (this.view.mode === "lure") this.keepOnScreen();\n      const feedingBite = this.mode === "feed"');
// Share the exact same lure and life rules with the main process.
const life = read(path.join(web,'../shared/life.cjs')).replace("require('./skin-palettes.json')", 'require_skin_palettes()');
between('  // shared/life.cjs','  // src/photo.js',
  '  // shared/life.cjs\n  var require_life = __commonJS({\n    "shared/life.cjs"(exports, module) {\n'+life+'\n    }\n  });\n\n');
for(const patch of ['./patch-rigs.cjs','./patch-angling.cjs'])require(patch)({sub,between,read,at});
new vm.Script(src, {filename:'bundle.js'});
fs.writeFileSync(path.join(web,'bundle.js'),src);
require('./patch-photo.cjs');
