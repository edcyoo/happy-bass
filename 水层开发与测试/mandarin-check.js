(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  async function until(check,label){
    for(let n=0;n<500;n++){if(await check())return;await sleep(25)}
    throw Error('timeout '+label);
  }
  await until(()=>window.__pet,'ready');
  const p=window.__pet,s=p.school,a=window.petAPI;
  a.patchSettings({visibleSpecies:['mandarin'],mode:'feed',feedKind:'small'});
  const g=s.byId.mandarin;
  await until(()=>s.members.length===1&&s.members[0]===g&&s.settings.mode==='feed','show');
  const start=await a.getSettings(),f=g.fish;
  const point=f.pos.clone();
  point.x+=(Math.cos(f.heading)<0?140:-140);
  await s.down(point.x,point.y);s.up(point.x,point.y);
  if(s.feeder!==g)throw Error('feed not started');
  for(let n=0;s.feeder&&n<700;n++)s.update(.025,s.time+.025,point);
  await until(async()=> (await a.getSettings()).school.mandarin.meals===start.school.mandarin.meals+1,'meal');
  a.patchSettings({mode:'tease',visibleSpecies:['bass']});
  await until(()=>!f.pivot.visible&&s.settings.school.mandarin.pausedAt,'pause');
  a.patchSettings({visibleSpecies:['mandarin']});
  await until(()=>f.pivot.visible&&!s.settings.school.mandarin.pausedAt,'resume');
  s.settings.hidden=true;
  const initialDir=f.faceRight;
  f.heading=initialDir?0:Math.PI;
  for(let i=0;i<45;i++){
    f.setPose({mouth:1.38*Math.sin(i/44*Math.PI),dorsal:.92,tailAmp:.13});
    f.update(.025,i*.025,p.view.origin.x,p.view.origin.y,p.view.h);
    if(i%4===0){
      const box=f.posedBounds();
      if(!Number.isFinite(box.max.x+box.min.y+box.max.z+g.mouthPos().x))throw Error('turn geometry');
      p.renderer.render(p.scene,p.camera);
    }
  }
  const end=await a.getSettings();
  return {ok:f.faceRight!==initialDir && !f.turn && end.school.mandarin.id===start.school.mandarin.id && end.school.bass.meals===start.school.bass.meals,
    meals:end.school.mandarin.meals,fullness:end.school.mandarin.fullness,turned:f.faceRight!==initialDir,gpuError:p.renderer.getContext().getError()};
})()
