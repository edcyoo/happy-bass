(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  try{
    for(let i=0;i<200&&!window.__pet;i++)await wait(45);
    const p=window.__pet,s=p.school,a=window.petAPI;
    a.patchSettings({visibleSpecies:['bass','smallmouth','salmon','culter','snakehead']});
    for(let i=0;i<200&&s.members.length!==5;i++)await wait(20);
    const patch=async v=>{a.patchSettings(v);for(let j=0;j<200&&!Object.entries(v).every(([k,v])=>s.settings[k]===v);j++)await wait(20);};
    const q=new p.THREE.Vector2(870,460),tick=()=>s.update(1/30,s.time+1/30,q);
    await patch({mode:'feed',feedKind:'large',showNames:false});
    const missing=[],wins=[],settle=[];
    for(let i=0;i<20;i++){
      const ox=(i%5)*.25,oy=[0,.36,.65,.97][Math.floor(i/5)];
      q.set(s.view.w*ox,s.view.h*oy);
      s.cancelActivity();s.arrange();tick();
      const n=s.members.reduce((z,g)=>z+g.settings.fish.meals,0);
      await s.down(q.x,q.y);s.up(q.x,q.y);
      let active='',f,dist,angle,step=0;
      for(;step<510&&s.feeder;step++){
        const g=s.feeder;
        active=g.species;f=g.food;dist=g.mouthPos().distanceTo(p.minnow.pos);angle=g.fish.heading;
        tick();
      }
      const ck=await a.getSettings();
      const delta=Object.values(ck.school).reduce((z,g)=>z+g.meals,0)-n;
      if(delta!==1)missing.push({ox,oy,active,dist,angle,entry:f?.entry});
      else{wins.push(active);settle.push(step);}
    }
    await patch({mode:'tease',showNames:true});
    return {missing,wins,settle,visible:document.visibilityState,screen:[s.view.w,s.view.h]};
  }catch(e){return {error:e.message,stack:e.stack};}
})()
