(async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<100&&!window.__pet;i++)await wait(100);
 const p=window.__pet,s=p.school,api=window.petAPI;
 const result={};
 try{
  const state=await api.getSettings();
  result.prevCatches=state.catches.map(c=>c.info.species);
  result.hooks=s.members.map(g=>g.settings.fish.hooks.length);
  result.modelCount=s.members.filter(g=>g.fish.ready&&g.fish.pivot.visible).length;
  if(result.modelCount!==6||new Set(result.prevCatches).size!==6||result.hooks.some(h=>!h))throw Error('Missing record');
  s.arrange();
  const g=s.byId.snakehead,pt=g.fish.pos.clone();
  const send=(type,offset)=>window.dispatchEvent(new MouseEvent(type,{screenX:Math.round(pt.x+offset),screenY:Math.round(pt.y),bubbles:true,button:0}));
  send('mousedown',0);await wait(10);send('mousemove',65);send('mouseup',65);
  result.dragChange=Math.round(g.fish.pos.x-pt.x);
  result.selection=(await api.getSettings()).activeSpecies;
  const gl=p.renderer.getContext();
  const start=performance.now(),sample=new Uint8Array(4);
  for(let i=0;i<30;i++){
    s.update(.03,s.time+.03,pt);
    p.renderer.render(p.scene,p.camera);
  }
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
  result.gpuError=gl.getError();
  result.batchTime=performance.now()-start;
  return result;
 }catch(e){return {...result,error:e.message,stack:e.stack};}
})()
