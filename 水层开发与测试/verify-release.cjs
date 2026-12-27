const fs=require('node:fs'),p=require('node:path'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const dir=p.resolve(__dirname,'../开心鲈鲈-透明水层版'),dev=__dirname;
const folder=fs.mkdtempSync(p.join(require('os').tmpdir(),'lure-qa-'));console.log(folder);
function seedCareer(env,dir,fs,p,assert) {
 const school=require(p.join(dir,'resources/app/shared/school.cjs'));
 const sport=require(p.join(dir,'resources/app/shared/sport.cjs'));
 const profile=env.PET_SCHOOL_TEST_DIR;
 fs.mkdirSync(profile,{recursive:true});
 const state=school.loadSchool(profile,[]);
 school.updateSettings(state,{mode:'lure',visibleSpecies:['snakehead'],activeSpecies:'snakehead'});
 const gear={rod:'MH',reel:'lowprofile',line:'pe',drag:46,hook:'treble'};
 assert(sport.command(state,{type:'gear',gear}).ok);
 assert(sport.command(state,{type:'start',kind:'lure',lure:'frog'}).ok);
 fs.writeFileSync(p.join(profile,'state.json'),JSON.stringify(state),{flag:'wx'});
}
let passed=true;
const tasks=process.argv.slice(2);
for(const name of tasks.length ? tasks : ['selection','selection-resume','rig-check','career-check','career-resume','landing','resume']) {
 if(!['selection','selection-resume','rig-check','career-check','career-resume','landing','resume','smoke','race','water-check','water-preview','water-bites','preview','mandarin-preview','mandarin-check','school-performance'].includes(name))throw Error('Unknown QA scenario '+name);
 const script=p.join(dev,name+'.js');
 const env={...process.env,PET_SCHOOL_TEST_DIR:p.join(folder,'user-'+name.split('-')[0].replace('resume','landing')),PET_SCRIPT:script,PET_CAPTURE:p.join(folder,name+'.png'),PET_EXIT:'1',PET_CAPTURE_DELAY:'2500'};
 if(!fs.existsSync(script))throw Error(script);
 if(name==='career-check')seedCareer(env,dir,fs,p,assert);
 const r=spawnSync(p.join(dir,'开心鲈鲈-透明水层版.exe'),[],{cwd:dir,env,encoding:'utf8',timeout:210000,windowsHide:true});
 const full=r.stdout+'\n'+r.stderr;
 fs.writeFileSync(p.join(folder,name+'.log'),full);
 const result=r.stdout.match(/\[qa\] script= (.+)/);
 try {
 assert.equal(r.status,0);assert(r.stdout.includes('[qa] captured'));assert(result);const data=JSON.parse(result[1]);assert(!data.error && data.ok!==false);
 assert(!/\[qa\] script failed|capture failed|\[renderer gone\]|Uncaught /i.test(full));
 if(name==='selection')assert.equal(data.combosChecked,63);
 if(name==='career-check'||name==='career-resume'){
   assert.equal(data.ok,true);
   const save=JSON.parse(fs.readFileSync(p.join(env.PET_SCHOOL_TEST_DIR,'state.json'),'utf8'));
   assert.equal(save.catches.length,1);
   const shot=save.catches[0];assert.equal(shot.info.lureName,'雷蛙');assert.equal(shot.info.lureId,'frog');
   assert.equal(shot.info.species,'snakehead');
   assert(fs.statSync(p.join(env.PET_SCHOOL_TEST_DIR,'catches',p.basename(shot.file))).size>5000);
 }
 if(name==='landing'){assert.equal(data.visible,6);assert.equal(new Set(data.album).size,6);}
 if(name==='landing'||name==='resume'){
   const save=JSON.parse(fs.readFileSync(p.join(env.PET_SCHOOL_TEST_DIR,'state.json'),'utf8'));
   const s=save.sport.stats;
   assert.equal(s.casts,6);assert.equal(s.landed,6);assert.equal(s.hooks,6);assert.equal(s.bites,6);
   assert.equal(s.bestStreak,6);assert.equal(s.broken+s.escaped,0);
   assert.equal(save.catches.length,6);
   const shot=save.catches.find(c=>c.info.species==='mandarin');
   assert.equal(shot.info.speciesName,'鳜鱼');assert.equal(shot.info.lureId,'texas');
   assert(fs.statSync(p.join(env.PET_SCHOOL_TEST_DIR,'catches',p.basename(shot.file))).size>5000);
   assert.equal(Object.keys(s.bySpecies).length,6);
   assert.equal(Object.keys(s.byLure).length,6);
   for(const id of ['five-slam','six-slam','streak-3','lure-collector'])assert(save.sport.achievements.some(a=>a.id===id&&a.unlockedAt));
 }
 if(data.gpuError!==undefined)assert.equal(data.gpuError,0);
 console.log(name,'PASS',result[1].slice(0,1300));
 }catch(e){console.log(name,'FAILED',e.message,r.error,full.slice(-2300));passed=false;}
}
if(!passed)process.exitCode=1;