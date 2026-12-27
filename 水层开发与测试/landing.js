(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const results=[];
  try{
    const until=async(fn,desc)=>{for(let i=0;i<1400;i++){if(fn())return;await wait(25);}throw Error(desc);};
    await until(()=>window.__pet,'ready');
    const p=window.__pet,s=p.school,a=window.petAPI,point=new p.THREE.Vector2();
    a.patchSettings({visibleSpecies:['bass','smallmouth','salmon','culter','snakehead','mandarin']});
    await until(()=>s.members.length===6,'all 6 visible');
    const tick=()=>s.update(1/40,s.time+1/40,point);
    // Isolate each species so the nearest surface fish cannot intercept another fish's cast.
    const ids=s.members.map(g=>g.species);
    for(const g of [...s.members]){
      a.patchSettings({mode:'lure',lure:g.traits.favorite,visibleSpecies:[g.species]});
      await until(()=>s.settings.mode==='lure' && s.settings.lure===g.traits.favorite && s.members.length===1 && s.members[0]===g,'lure change');
      const seen=s.settings.catches.length;
      s.cancelActivity();s.arrange();tick();
      point.copy(g.mouthPos());
      point.x+=(Math.cos(g.fish.heading)<0?1:-1)*54;
      point.y-=13;
      await s.down(point.x,point.y);s.up(point.x,point.y);
      let steps=0;
      // A wary fish can inspect a hard bait without attacking. Trigger a genuine
      // twitch on a minnow or a short dash on VIB, through the same mouse inputs.
      let gestureFrame=0;
      while(s.guard?.lurePhase!=='hooked' && ++steps<500){
        if(g.lurePhase==='out' && g.lookInstead && !s.guard && p.lure.mode!=='cast'){
          gestureFrame++;
          if(p.lure.kind==='minnow'){
            if(gestureFrame===1||gestureFrame===8)await s.down(point.x,point.y);
            if(gestureFrame===4||gestureFrame===11)s.up(point.x,point.y);
          }else if(p.lure.kind==='vib'){
            if(gestureFrame===1)await s.down(point.x,point.y);
            if(gestureFrame<=5)point.x+=point.x>1350?-32:32;
            if(gestureFrame===6)s.up(point.x,point.y);
          }
        }else if(s.pressed)s.up(point.x,point.y);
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
    }
    a.patchSettings({mode:'tease',visibleSpecies:ids});
    await until(()=>s.settings.mode==='tease' && s.members.length===6,'return to desktop');
    const final=await a.getSettings();
    return {results,album:final.catches.map(e=>e.info.speciesName),visible:s.members.filter(g=>g.fish.pivot.visible).length};
  }catch(e){return {error:e.message,stack:e.stack,results};}
})()
