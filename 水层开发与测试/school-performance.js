(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  for(let i=0;i<200&&!window.__pet;i++)await wait(50);
  const p=window.__pet,s=p.school,gl=p.renderer.getContext(),ids=s.allMembers.map(g=>g.species),rows=[];
  const point=new p.THREE.Vector2(),pixel=new Uint8Array(4);
  for(const count of [1,5,6]){
    window.petAPI.patchSettings({visibleSpecies:ids.slice(0,count),mode:'tease'});
    for(let i=0;i<200&&s.members.length!==count;i++)await wait(20);
    if(s.members.length!==count)throw Error('selection missing');
    await wait(1250);
    const start=performance.now(),first=p.renderer.info.render.frame;
    await wait(2050);
    const automatic=(p.renderer.info.render.frame-first)*1000/(performance.now()-start);
    const st=performance.now();
    for(let i=0;i<60;i++){
      s.update(.03,s.time+.03,point);p.renderer.render(p.scene,p.camera);
    }
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    rows.push({count,automatic:+automatic.toFixed(2),renderMs:+((performance.now()-st)/60).toFixed(2),drawCalls:p.renderer.info.render.calls,triangles:p.renderer.info.render.triangles});
  }
  return {ok:rows.every(row=>row.triangles>0),visibility:document.visibilityState,rows,gpuError:gl.getError()};
})()