(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const until=async(check,label)=>{
    for(let n=0;n<550;n++){if(check())return;await sleep(24)}
    throw Error('timeout '+label);
  };
  const ok=(state,reason)=>{if(!state)throw Error(reason)};
  try{
    await until(()=>document.body.dataset.ready==='1','ready');
    const p=window.__pet,s=p.school,a=window.petAPI;
    const ids=s.allMembers.map(g=>g.species);
    const view=p.view,box=view.workArea||view.display;
    const patch=async obj=>{
      a.patchSettings(obj);
      await until(()=>Object.keys(obj).every(k=>JSON.stringify(s.settings[k])===JSON.stringify(obj[k])),JSON.stringify(obj));
    };
    const h=box.height*.45, y=box.y+box.height*.55;
    const pointer=new p.THREE.Vector2(),step=()=>s.update(.025,s.time+.025,pointer);
    await patch({mode:'tease',visibleSpecies:ids});
    s.arrange();
    ok(s.members.some(g=>g.fish.pos.y<y),'roam not fullscreen');
    await patch({mode:'lure'});
    await until(()=>s.members.every(g=>!g.dive),'dive');
    const check=()=>{
      for(const g of s.members){
        const f=g.fish;
        ok(Math.abs(g.field().y-y)<.001,'surface');
        ok(f.pos.y>y&&f.pos.y<y+h,'outside '+g.species+' '+f.pos.y);
        ok(f.pivot.visible,g.species+' hidden');
      }
    };
    check();
    for(let n=0;n<90;n++){step();check()}
    const layers=s.members.slice().sort((a,b)=>a.fish.pos.y-b.fish.pos.y).map(g=>g.species);
    const ctx=p.overlay.ctx;
    const alpha=(x,yy)=>ctx.getImageData(Math.round(x*p.overlay.dpr),Math.round(yy*p.overlay.dpr),1,1).data[3];
    const waterline=y-view.origin.y;
    let samples=0,transparent=0,crest=0;
    for(let x=8;x<box.width-8;x+=68){
      for(const dy of [-24,12,76,Math.min(h-10,209)]){
        samples++;
        if(!alpha(x,waterline+dy))transparent++;
      }
      if(Array.from({length:9},(_,i)=>alpha(x,waterline-4+i)).some(v=>v>0))crest++;
    }
    ok(transparent===samples&&crest>1,'unexpected fill '+transparent+'/'+samples+', line '+crest);
    ok(getComputedStyle(document.body).backgroundColor==='rgba(0, 0, 0, 0)'&&p.renderer.getContext().getContextAttributes().alpha,'opaque renderer');
    for(let count=1;count<=6;count++){
      await patch({visibleSpecies:ids.slice(0,count)});
      ok(s.members.length===count,'selection');
      step();check();
    }
    const cases=['frog','popper','pencil','minnow','vib','wacky','jig-paddle-tail','jig-curly-tail','spoon','spinner','swimbait','chatter','texas'];
    const depths={},tip=s.waterTip();
    let impacts=0;
    ok(tip.side==='right'&&tip.x>box.x+box.width*.5&&tip.y<y,'right guide');
    await patch({visibleSpecies:['bass']});
    for(let i=0;i<cases.length;i++){
      const kind=cases[i];
      await patch({lure:kind});
      const g=s.members[0];s.arrange();
      const x=i===0?box.x+3:i===2?box.x+box.width-4:Math.round(box.x+box.width*(i%2?.09:.90));
      const cy=i===6||i===9 ? box.y+5 : i<4?box.y+box.height-5:Math.round(y+h*(.1+.055*i));
      const target=new p.THREE.Vector2(x,Math.max(y,cy));
      const pending=s.down(x,cy);
      pointer.set(box.x+box.width-(x-box.x),box.y+15);
      s.move(pointer.x,pointer.y);s.up(pointer.x,pointer.y);await pending;
      ok(s.anglers.length===1,'cast '+kind);
      ok(p.lure.castFrom.x===tip.x&&p.lure.castFrom.y===tip.y,'tip moved '+kind);
      ok(target.distanceTo(p.lure.castTo)<.001,'original click lost '+kind);
      // Keep the fish observing for this boundary test. Contact is checked independently.
      g.lookInstead=true;g.inspection={stage:'done'};
      const n=(kind==='vib'||kind==='texas')?Math.ceil((h/85+2)*40):86;
      let impact=false;
      for(let k=0;k<n;k++){
        step();check();
        if(p.lure.mode==='cast')continue;
        const dy=p.lure.pos.y-y;
        ok(dy>=0&&dy<h,'lure bounds '+kind);
        if(!impact){
          ok(target.distanceTo(p.lure.pos)<.001,'missed target '+kind);
          impact=true;impacts++;
        }
      }
      ok(impact,'no impact '+kind);
      depths[kind]=Math.round(p.lure.pos.y-y);
      if(i<3)ok(p.lure.pos.y-y<=12.1,'return to surface '+kind);
      if(kind==='minnow')ok(p.lure.pos.y-y<=g.field().h*.42+.1,'minnow depth');
      if(kind==='vib'||kind==='texas')ok(p.lure.mode==='bottom'&&Math.abs(p.lure.pos.y-g.field().y-g.field().h)<1.5,'bottom '+kind);
    }
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
    await until(()=>p.view.mode==='tease','escape');
    ok(!s.anglers.length&&!p.lure.group.visible&&s.members[0].swimBounds().top<y,'exit');
    await patch({visibleSpecies:ids,mode:'feed'});
    ok(s.members.some(g=>g.fish.pos.y<y),'feeding area');
    await patch({mode:'lure'});
    await until(()=>s.members.every(g=>!g.dive),'return');
    check();
    return {ok:true,tip,impacts,box,surface:y,depth:h,transparent,samples,crest,layers,depths,gpuError:p.renderer.getContext().getError()};
  }catch(e){return {ok:false,error:e.message,stack:e.stack}}
})()
