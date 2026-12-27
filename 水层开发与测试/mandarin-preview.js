(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  for(let i=0;i<240&&!window.__pet;i++)await wait(50);
  if(!window.__pet)throw Error(document.body.dataset.error||'init failed');
  const p=window.__pet, s=p.school,{w,h}=p.view;
  window.petAPI.patchSettings({visibleSpecies:['mandarin'],mode:'tease',showNames:false});
  for(let i=0;i<250&&(s.members.length!==1||s.members[0].species!=='mandarin');i++)await wait(20);
  await wait(175);s.settings.hidden=true;
  document.body.style.background='radial-gradient(ellipse at 37% -8%,#325056,#153039 55%,#0c1e26)';
  const g=s.byId.mandarin,f=g.fish;
  g.tag.hidden=true;g.tag.style.display='none';
  f.pos.set(w*.473+p.view.origin.x,h*.49+p.view.origin.y);
  f.setScale(Math.min(.78*w,1.58*h));
  f.turn=null;f.faceRight=false;f.yaw3d=0;f.heading=0;
  f.setPose({dorsal:1,mouth:.015,pecSpread:.13,tailAmp:.035});
  for(let j=0;j<25;j++)f.update(.025,j*.025,p.view.origin.x,p.view.origin.y,h);
  p.renderer.render(p.scene,p.camera);
  for(let i=0;i<3;i++)await new Promise(resolve=>requestAnimationFrame(resolve));
  const parts=f.mesh.parent.children.filter(m=>m.isSkinnedMesh);
  const bounds=f.posedBounds();
  const ok=s.members.length===1&&s.members[0]===g&&f.pivot.visible&&parts.length>=12&&parts.every(m=>m.skeleton===f.mesh.skeleton)&&Number.isFinite(bounds.max.x);
  return {ok,parts:parts.map(m=>m.name),name:g.label,bounds,triangles:p.renderer.info.render.triangles,gpuError:p.renderer.getContext().getError()};
})()
