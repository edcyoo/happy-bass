(async ()=>{
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  for(let i=0;i<120&&!window.__pet;i++)await wait(100);
  const p=window.__pet;
  if(!p)return {error:document.body.dataset.error};
  const s=p.school;
  window.petAPI.patchSettings({visibleSpecies:['bass','smallmouth','salmon','culter','snakehead','mandarin']});
  for(let i=0;i<200&&s.members.length!==6;i++)await wait(20);
  s.arrange();
  const frames=p.renderer.info.render.frame;
  await wait(1000);
  return {fps:p.renderer.info.render.frame-frames,time:s.time,positions:s.members.map(g=>[g.species,g.fish.pos.toArray(),g.fish.ready,g.fish.scalePx,g.tag.hidden,g.fish.hitTest(g.fish.pos.x,g.fish.pos.y)])};
})()
