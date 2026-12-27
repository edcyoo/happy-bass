  const isControl = e=>e.composedPath().some(n=>n===deathBubble || n?.id==='polaroid');
  window.addEventListener('mousemove',e=>{
    updatePointer(e);
    school.move(pointerWorld.x,pointerWorld.y);
  });
  window.addEventListener('mouseleave',()=>{
    pointerInside=false;
    school.gesture?.clearPointer();
    if(school.guard?.lurePhase==='hooked')school.guard.pending.samples.length=0;
  });
  window.addEventListener('pointerdown',e=>{
    if(e.button===0 && !isControl(e) && view.mode==='tease' && school.hit(e.screenX,e.screenY,0)){
      e.target.setPointerCapture?.(e.pointerId);
    }
  });
  window.addEventListener('pointercancel',()=>school.cancelPointer());
  window.addEventListener('blur',()=>school.cancelPointer());
  window.addEventListener('beforeunload',()=>school.cancelPointer());
  window.addEventListener('mousedown',e=>{
    if(e.button!==0 || isControl(e))return;
    updatePointer(e);
    school.down(pointerWorld.x,pointerWorld.y).catch(err=>console.error('[interaction]',err));
  });
  window.addEventListener('mouseup',e=>{
    if(e.button!==0)return;
    updatePointer(e);
    school.up(pointerWorld.x,pointerWorld.y);
  });
  window.addEventListener('contextmenu',e=>{
    e.preventDefault();
    updatePointer(e);
    const g=school.hit(pointerWorld.x,pointerWorld.y,8);
    if(g || view.mode!=='tease')api.showFishMenu(g?.species || settings?.activeSpecies);
  });
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape' && view.mode!=='tease')api.patchSettings({mode:'tease'});
  });
