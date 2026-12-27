(async()=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 for(let n=0;n<500&&!document.body.dataset.ready;n++)await sleep(40);
 const p=window.__pet,s=p.school,a=window.petAPI;
 a.patchSettings({mode:'lure',visibleSpecies:s.allMembers.map(g=>g.species)});
 for(let n=0;n<500&&!(s.members.length===6&&p.view.mode==='lure');n++)await sleep(30);
 s.arrange();
 const failed=[],checked=[];
 for(const g of s.members){
   const f=g.fish,field=g.field();
   for(const size of [132,267,270*g.traits.size])for(const surface of [true,false])for(const dir of [1,-1]){
     const label=g.species+'-'+size+'-'+(surface?'top':'bottom')+'-'+dir;
     g.nextLifeCheck=Infinity;
     f.setScale(size);f.faceRight=dir>0;f.turn=null;f.yaw3d=dir>0?Math.PI:0;
     f.heading=f.yaw3d;g.speed=0;f.surfaceRise=0;
     g.cast=null;g.castLure=surface?'frog':'texas';g.lurePhase='out';
     p.lure.setKind(g.castLure);p.lure.reset();p.lure.setVisible(true);
     const pos=p.lure.pos;
     pos.set(field.x+field.w*.5,field.y+(surface?8:field.h));
     f.pos.set(pos.x-dir*(size*.45+48),surface?field.y+size*.28+58:pos.y-size*.28-48);
     f.update(0,s.time,p.view.origin.x,p.view.origin.y,p.view.h);
     g.queueBurst();
     p.lure.mode='fall';
     const point=new p.THREE.Vector2(pos.x,field.y-80);
     let min=10000;
     for(let i=1;i<64;i++){
       g.frame(.02,s.time+i*.02,point,'lure');
       min=Math.min(min,g.mouthPos().distanceTo(pos));
       if(['hooked','out'].includes(g.lurePhase))break;
     }
     if(g.lurePhase!=='hooked')failed.push([label,Math.round(min)]);
     checked.push(label);
     g.lurePhase='none';
   }
 }
 return {ok:checked.length===72&&failed.length===0,checked:checked.length,failed,gpuError:p.renderer.getContext().getError()};
})()