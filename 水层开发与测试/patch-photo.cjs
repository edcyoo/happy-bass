'use strict';

// Run on the five-fish copy, after recreating its bundle from the original.
// --check compiles the result and tests the calculations without writing.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const folder = path.resolve(__dirname, '../开心鲈鲈-透明水层版/resources/app/app');
const file = path.join(folder, 'bundle.js');
const original = fs.readFileSync(file, 'utf8');
const newline = original.includes('\r\n') ? '\r\n' : '\n';
let code = original.replaceAll('\r\n', '\n');

function replaceOnce(before, after) {
  const at = code.indexOf(before);
  assert(at >= 0 && at === code.lastIndexOf(before), 'Expected unique source fragment: '+before.slice(0, 120));
  code = code.slice(0, at) + after + code.slice(at + before.length);
}

// Game balancing values, not biological measurements. Keep the original bass curve.
const schoolCatchProfiles = {
  bass:       { name: '大口黑鲈', min: 28, max: 44, factor: 0.0125 },
  smallmouth: { name: '小口黑鲈', min: 24, max: 38, factor: 0.0135 },
  salmon:     { name: '鲑鱼',     min: 42, max: 68, factor: 0.0105 },
  culter:     { name: '翘嘴',     min: 36, max: 60, factor: 0.0076 },
  snakehead:  { name: '黑鱼',     min: 32, max: 54, factor: 0.0110 },
  mandarin:   { name: '鳜鱼',     min: 30, max: 48, factor: 0.0145 }
};

function schoolCatchStats(species, appearanceData, entries) {
  if (!Object.hasOwn(schoolCatchProfiles, species)) species = 'bass';
  const profile = schoolCatchProfiles[species];
  const { seed, scale } = appearanceData;
  const lengthCm = ((profile.min + seed * (profile.max - profile.min)) * scale).toFixed(1);
  const weight = Math.round(profile.factor * Number(lengthCm) ** 3);
  let prevMax = 0;
  for (const entry of entries) {
    const info = entry?.info;
    if ((info?.species || 'bass') !== species) continue;
    const grams = Number(info?.weight);
    if (Number.isFinite(grams)) prevMax = Math.max(prevMax, grams);
  }
  return { species, speciesName: profile.name, lengthCm, weight, prevMax, isRecord: weight > prevMax };
}

const marker = '  // src/photo-metadata.js';
if (!code.includes('function schoolCatchStats(')) {
  const helper = schoolCatchStats.toString().replaceAll('\n', '\n  ');
  replaceOnce(marker, marker + '\n  const schoolCatchProfiles = ' + JSON.stringify(schoolCatchProfiles) + ';\n  ' + helper);
  replaceOnce(`      const { seed, scale } = appearance(this.settings.fish);
      const lengthCm = ((28 + seed * 16) * scale).toFixed(1);
      const weight = Math.round(0.0125 * Math.pow(parseFloat(lengthCm), 3));
      const prev = this.settings.catches || [];
      const prevMax = prev.reduce((m, c) => Math.max(m, c.info && c.info.weight || 0), 0);
      const isRecord = weight > prevMax;`, `      const prev = this.settings.catches || [];
      const { species, speciesName, lengthCm, weight, prevMax, isRecord } =
        schoolCatchStats(this.settings.fish.species, appearance(this.settings.fish), prev);`);
  replaceOnce('        length: lengthCm,', '        species, speciesName,\n        length: lengthCm,');
  replaceOnce('      photo: photo ?? info.photo,', `      photo: photo ?? info.photo,
      speciesName: info.speciesName || schoolCatchProfiles[info.species]?.name || schoolCatchProfiles.bass.name,
      length: Number(info.length) > 0 ? Number(info.length).toFixed(1) + " cm" : "",`);
  replaceOnce('0123456789. ${card.unit} ${card.lure}', '0123456789. ${card.unit} ${card.speciesName} ${card.length} ${card.lure}');
  replaceOnce('      const label = "\\u65B0\\u7EAA\\u5F55";', '      const label = "同种新纪录";');
  replaceOnce('["lure", "date"]', '["speciesName", "length", "lure", "date"]');
  replaceOnce(`    ctx.translate(413, (402 + HEIGHT) / 2 - 15.5);
    ctx.rotate(-0.07);
    ctx.fillStyle = INK;
    ctx.textAlign = "right";
    ctx.font = \`700 24px \${FONT.handwriting}\`;
    ctx.fillText(card.lure, 0, 0, 172);
    ctx.font = \`700 26px \${FONT.handwriting}\`;
    ctx.fillText(card.date, 0, 31, 172);`, `    ctx.translate(413, 472);
    ctx.rotate(-0.07);
    ctx.textAlign = "right";
    ctx.fillStyle = "#184654";
    ctx.font = \`700 17px \${FONT.handwriting}\`;
    const sizeWidth = card.length ? Math.min(68, ctx.measureText(card.length).width) + 8 : 0;
    ctx.fillText(card.length, 0, -29, 68);
    ctx.font = \`700 23px \${FONT.handwriting}\`;
    ctx.fillText(card.speciesName, -sizeWidth, -29, 172 - sizeWidth);
    ctx.fillStyle = INK;
    ctx.font = \`700 21px \${FONT.handwriting}\`;
    ctx.fillText(card.lure, 0, 2, 172);
    ctx.fillStyle = "#554d43";
    ctx.fillText(card.date, 0, 32, 172);`);
}

new vm.Script(code, { filename: file });
const html = fs.readFileSync(path.join(folder,'index.html'), 'utf8');
for (const key of ['speciesName','length','lure','date']) assert(html.includes('data-card="'+key+'"'));
for (const snippet of ['species, speciesName,','ctx.fillText(card.speciesName,','"speciesName", "length", "lure", "date"']) {
  assert(code.includes(snippet), 'Missing photo integration: '+snippet);
}
const baseline = {seed: .5, scale: 1};
const oldRecord = {info: {weight: 2000}};
const largest = {info: {weight: 100000, species:'salmon'}};
for (const species of Object.keys(schoolCatchProfiles)) {
  const catch1 = schoolCatchStats(species, baseline, [oldRecord,largest]);
  const catch2 = schoolCatchStats(species, baseline, [{info:catch1}]);
  assert.equal(catch1.isRecord, species !== 'bass' && species !== 'salmon');
  assert.equal(catch2.isRecord, false);
  assert.equal(catch2.prevMax, catch1.weight);
  assert.equal(catch1.speciesName,schoolCatchProfiles[species].name);
  assert(catch1.weight > 0 && Number(catch1.lengthCm) > 0);
}
assert.deepEqual(schoolCatchStats(undefined,baseline,[]),schoolCatchStats('bass',baseline,[]));
assert.equal(schoolCatchStats('bass', baseline, []).weight, Math.round(0.0125*36**3));
const result = code.replaceAll('\n', newline);
if (process.argv.includes('--check')) console.log('Photo patch validated (no changes written).');
else if (original === result) console.log('Photo patch already installed.');
else {
  assert.equal(fs.readFileSync(file,'utf8'), original, 'Source file changed while patching');
  fs.writeFileSync(file, result);
  console.log('Installed six-species photo patch.');
}
