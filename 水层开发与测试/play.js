(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  try{
    const assert=(v,msg)=>{if(!v)throw Error(msg);};
    const until=async(fn,desc)=>{for(let i=0;i<240;i++){if(fn())return;await wait(30);}throw Error(desc);};
    await until(()=>window.__pet,'ready');
    const p=window.__pet,api=window.petAPI,s=p.school;
    api.patchSettings({visibleSpecies:['bass','smallmouth','salmon','culter','snakehead']});
    await until(()=>s.members.length===5,'all 5 visible');
    const gl=p.renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
    const patch=async data=>{api.patchSettings(data);await until(()=>Object.keys(data).every(k=>s.settings[k]===data[k]),'patch '+JSON.stringify(data));};
    const point=new p.THREE.Vector2(930,410);
    const tick=(n=1)=>{for(let i=0;i<n;i++)s.update(.025,s.time+.025,point);};
    const reset=()=>{s.cancelActivity();s.arrange();tick(2);};
    const hit=[],meals=[],pursuits=[];
    const count=()=>s.members.reduce((val,g)=>val+g.settings.fish.meals,0);
    await patch({mode:'tease',showNames:true});
    reset();
    for(const g of s.members){
      const {x,y}=g.fish.pos;
      assert(s.hit(x,y)===g,'select '+g.species);
      await s.down(x,y);
      s.move(x+44,y-26);point.set(x+44,y-26);tick(2);
      s.up(point.x,point.y);
      hit.push([g.species,Math.round(g.fish.pos.x-x)]);
      assert(Math.abs(g.fish.pos.x-x-44)<1,'drag '+g.species);
    }
    reset();
    s.nextChase=s.time;
    for(let j=0;j<15;j++){
      tick(40);
      if(s.chase)pursuits.push([s.chase.hunter.species,s.chase.runner.species]);
    }
    const natural=s.members.map(g=>g.fish.pos.toArray());
    await patch({mode:'feed',feedKind:'small'});
    for(const g of s.members){
      reset();
      const before=count();
      const spot=g.fish.pos.clone();spot.x+=Math.cos(g.fish.heading)<0?146:-146;
      point.copy(spot);
      await s.down(spot.x,spot.y);s.up(spot.x,spot.y);
      let steps=0;
      while(s.feeder && steps++<680)tick();
      const state=await api.getSettings();
      const total=Object.values(state.school).reduce((sum,f)=>sum+f.meals,0);
      meals.push([g.species,steps,total-before,state.school[g.species].meals]);
      if(total>before)await until(()=>count()===total,'meal ack');
    }
    await patch({mode:'lure',lure:'minnow'});
    reset();
    const g=s.byId.salmon, anchor=g.mouthPos();point.copy(anchor);point.x-=45;point.y-=10;
    await s.down(point.x,point.y); s.up(point.x,point.y);
    const contestants=s.anglers.map(a=>a.species);
    for(let k=0;k<560 && s.guard?.lurePhase!=='hooked';k++)tick();
    const winner=s.guard;
    const stages=[winner?.lurePhase || 'none'];
    if(winner?.lurePhase==='hooked'){
      for(let k=0;k<8 && winner.lurePhase==='hooked';k++){point.x+=(k%2===0?-126:126);tick();}
      stages.push(winner.lurePhase);
      const state=await api.getSettings();
      stages.push(state.school[winner.species].hooks.length);
      if(winner.lurePhase==='fight'){
        // Force only the landing criterion to test export deterministically.
        winner.landFish();tick();
        await until(()=>winner.lurePhase==='landed-pause','photo render');
        await until(()=>s.settings.catches.length>0,'photo export');
        stages.push(winner.lurePhase);
        const c=s.settings.catches.at(-1);
        stages.push([c.info.species,c.info.speciesName,c.info.length,c.info.weight]);
        assert(c.info.species===winner.species,'catch species');
        assert(s.members.filter(a=>a.fish.pivot.visible).length===4,'other fish still visible');
        document.getElementById('polaroid-release').click();tick(3);stages.push(winner.lurePhase);
      }
    }
    await patch({mode:'tease'});reset();
    console.log('play result',JSON.stringify({gpu,hit,meals,pursuits,natural,contestants,winner:winner?.species,stages}));
    return {gpu,hit,meals,pursuits,contestants,winner:winner?.species,stages,visible:s.members.filter(g=>g.fish.pivot.visible).length};
  }catch(e){return {error:e.message,stack:e.stack};}
})()
