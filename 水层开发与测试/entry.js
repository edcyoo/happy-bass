  function updateHover(){
    if(!settings)return;
    const g=pointerInside?school.hit(pointerWorld.x,pointerWorld.y,6):null;
    const px=pointerWorld.x-view.origin.x,py=pointerWorld.y-view.origin.y;
    if(deadTarget && !school.isVisible(deadTarget))deadTarget=null;
    const r=deathBubble.getBoundingClientRect();
    const inBubble=deadTarget && !deathBubble.hidden && pointerInside && px>=r.left && px<=r.right &&
      py>=r.top && py<=Math.max(r.bottom,deadTarget.fish.pos.y-view.origin.y);
    if(!inBubble)deadTarget=g?.condition.kind==='dead'?g:null;
    if(school.dragging||!school.isVisible(deadTarget)||deadTarget.condition.kind!=='dead'||overlay.polaroidVisible)deadTarget=null;
    deathBubble.hidden=!deadTarget;
    if(deadTarget){
      const f=deadTarget.fish;
      deathBubble.querySelector('strong').textContent=deadTarget.label+'已饿死';
      deathCount.textContent='累计死亡 '+(settings.deathCounts?.[deadTarget.species]||1)+' 条';
      const half=deathBubble.offsetWidth/2+4;
      deathBubble.style.left=clamp3(f.pos.x-view.origin.x,half,view.w-half)+'px';
      deathBubble.style.top=Math.max(deathBubble.offsetHeight+4,f.pos.y-view.origin.y-f.scalePx*.24-8)+'px';
    }
    for(const m of school.allMembers){
      if(school.isVisible(m))m.showTag(g,settings.showNames,time);
      else m.tag.hidden=true;
    }
    setIgnore(view.mode==='tease' && !school.dragging && !g && !deadTarget);
  }
  function tick(now){
    requestAnimationFrame(tick);
    const elapsed=(now-last)*.001;
    if(settings.hidden || (view.mode==='tease' && !school.dragging && elapsed<.029)){
      if(settings.hidden)last=now;
      return;
    }
    last=now;
    const total=Math.min(.15,elapsed),steps=Math.max(1,Math.ceil(total/.034));
    for(let i=0;i<steps;i++){
      time+=total/steps;
      school.update(total/steps,time,pointerWorld);
    }
    const focus=school.guard;
    overlay.setLine(null,null);
    overlay.setOrigin(view.origin.x,view.origin.y,view.h);
    overlay.draw(total);
    if(view.mode==='lure'&&!overlay.polaroidVisible){
      const hooked=focus&&school.isVisible(focus)&&['fight','hooked'].includes(focus.lurePhase);
      const end=hooked?focus.mouthPos():school.anglers.length&&lure.group.visible?lure.linePoint():null;
      const tension=focus?.lurePhase==='fight'?focus.fight.tension:0;
      paintFishingWater(overlay,view,school.waterArea(),time,school.waterTip(),end,tension,lure.mode==='cast');
    }
    school.drawFx(total);
    school.updateHud();
    renderer.render(scene,camera);
    if(now-lastIgnoreAt>30 || school.dragging){lastIgnoreAt=now;updateHover();}
  }
  function switchMode(mode){api.patchSettings({mode});}
  function syncSchool(s){
    const prevKey=school.visibleKey;
    settings=s;
    school.sync(settings);
    if(prevKey && prevKey!==school.visibleKey){
      deadTarget=null;
      deathBubble.hidden=true;
      overlay.setLine(null,null);
      updateHover();
    }
  }
  async function boot(){
    resize();
    const info=await api.qa.ready();
    if(info){
      view.origin={x:info.bounds.x,y:info.bounds.y};
      view.display=info.display;
      view.workArea=info.workArea || info.display;
    }
    await school.load();
    for(const texture of await Promise.all(pendingTextures))if(texture)renderer.initTexture(texture);
    const visibility=new Map();
    for(const obj of [minnow.group,lure.group,...school.allMembers.map(g=>g.fish.pivot)]){
      obj.traverse(o=>{visibility.set(o,o.visible);o.visible=true;});
    }
    const warm=renderer.compileAsync(scene,camera);
    for(const [obj,visible] of visibility)obj.visible=visible;
    await warm;
    api.onBounds(({bounds,display,workArea})=>{
      view.origin={x:bounds.x,y:bounds.y};
      view.display=display;view.workArea=workArea;
      resize();
      if(settings)school.arrange();
    });
    api.onState(syncSchool);
    syncSchool(await api.getSettings());
    school.arrange();
    resize();
    api.onCommand(cmd=>{
      if(cmd.type==='cancel-round' && school.roundState?.round===cmd.round){
        school.cancelActivity();
      }
      if(cmd.type==='reset'){
        school.cancelActivity();
        school.arrange();
        deadTarget=null;
        deathBubble.hidden=true;
        if(settings)updateHover();
      }
    });
    window.__pet={school,scene,camera,renderer,view,overlay,lure,minnow,THREE:three_module_exports,switchMode,
      get game(){return school.guard||school.feeder||school.byId[school.settings.activeSpecies]||school.members[0]||school.allMembers[0];},
      get fish(){return this.game.fish;}};
    requestAnimationFrame(t=>{
      last=t;
      tick(t);
      document.body.dataset.ready='1';
    });
  }
