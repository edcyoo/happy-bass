(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const results=[];
  try{
    const until=async(fn,desc)=>{for(let i=0;i<1400;i++){if(fn())return;await wait(25);}throw Error(desc);};
    await until(()=>window.__pet,'ready');
    const p=window.__pet,s=p.school,a=window.petAPI,point=new p.THREE.Vector2();
    if(s.settings.sport.challenge?.lure!=='frog'||s.settings.sport.challenge.status!=='active'||s.members.length!==1||s.members[0].species!=='snakehead')throw Error('missing challenge setup');
    const tick=()=>s.update(1/40,s.time+1/40,point);
    for(const g of s.members){
      a.patchSettings({mode:'lure',lure:'frog'});
      await until(()=>s.settings.mode==='lure' && s.settings.lure==='frog','lure change');
      const seen=s.settings.catches.length;
      s.cancelActivity();s.arrange();tick();
      point.copy(g.mouthPos());
      point.x+=(Math.cos(g.fish.heading)<0?1:-1)*54;
      point.y-=13;
      await s.down(point.x,point.y);s.up(point.x,point.y);
      if(p.lure.kind!=='frog'||s.gearProfile().retrieveScale<=1)throw Error('wrong rig');let steps=0;
      while(s.guard?.lurePhase!=='hooked' && ++steps<500){
        // Shake the rod tip while the topwater lure is available for a second look.
        if(g.lurePhase==='out' && p.lure.mode!=='cast')point.x+=steps%2?16:-16;
        tick();
      }
      const winner=s.guard;
      if(winner?.lurePhase!=='hooked'){results.push([g.label,'miss']);continue;}
      for(let k=0;k<8 && winner.lurePhase==='hooked';k++){point.x+=k%2===0?-124:124;tick();}
      const state=await a.getSettings();
      if(winner.lurePhase!=='fight')throw Error('strike '+winner.lurePhase);
      let i=0;
      while(winner.lurePhase==='fight' && i++<1400){
        const meter=winner.fight.meter;
        const down=meter.tension<meter.center;
        if(down!==s.pressed){
          if(down)await s.down(point.x,point.y);
          else s.up(point.x,point.y);
        }
        if(winner.fight.remainingLine<30)point.copy(winner.mouthPos());
        tick();
      }
      if(winner.lurePhase!=='landed' && winner.lurePhase!=='landed-pause'){
        results.push([g.label,'not landed',winner.lurePhase]);continue;
      }
      tick();
      await until(()=>s.settings.catches.length>seen,'photo');
      const c=s.settings.catches.at(-1);
      results.push([g.label,c.info.speciesName,state.school[winner.species].hooks.length,i,winner.lurePhase]);
      document.getElementById('polaroid-release').click();tick();
      if(s.guard||s.anglers.length||p.overlay.polaroidVisible||!g.fish.pivot.visible)throw Error('release');
    }
    a.patchSettings({mode:'tease'});
    await until(()=>s.settings.mode==='tease','return to desktop');
    const final=await a.getSettings();
    const {stats,challenge,gear,achievements}=final.sport;
    const c=final.catches[0]?.info;
    if(!(challenge.status==='won'&&stats.casts===1&&stats.bites===1&&stats.hooks===1&&stats.landed===1&&stats.fastestMs>0&&stats.byLure.frog.landed===1&&stats.bySpecies.snakehead.maxWeight===c?.weight&&final.catches.length===1&&final.school.snakehead.hooks[0]?.hookType==='treble'&&achievements.find(a=>a.id==='first-catch').unlockedAt))throw Error('bad settlement '+JSON.stringify([stats,challenge,c]));
    return {ok:true,results,stats,challenge,gear,unlocked:achievements.filter(a=>a.unlockedAt).map(a=>a.title),gpuError:p.renderer.getContext().getError()};
  }catch(e){return {error:e.message,stack:e.stack,results};}
})()

