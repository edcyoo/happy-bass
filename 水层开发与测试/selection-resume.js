(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const ALL=['bass','smallmouth','salmon','culter','snakehead','mandarin'];
  const WANT=['salmon','snakehead'];
  const same=(a,b)=>a.length===b.length && a.every((v,i)=>v===b[i]);
  const assert=(cond,msg)=>{if(!cond)throw Error(msg);};
  const until=async(fn,desc)=>{for(let i=0;i<240;i++){if(fn())return;await wait(25);}throw Error(desc);};
  try{
    await until(()=>window.__pet && document.body.dataset.ready==='1','ready');
    const p=window.__pet, api=window.petAPI, s=p.school;
    await wait(60);
    const state=await api.getSettings();
    assert(same(state.visibleSpecies,WANT),'persisted visibleSpecies mismatch: '+JSON.stringify(state.visibleSpecies));
    assert(WANT.includes(state.activeSpecies),'activeSpecies not in persisted visible: '+state.activeSpecies);
    assert(state.showNames===true,'showNames did not persist');
    assert(Object.keys(state.school).length===6,'all 6 fish records should remain');
    assert(s.allMembers.length===6,'allMembers should be 6');
    assert(same(s.members.map(g=>g.species),WANT),'members mismatch: '+s.members.map(g=>g.species).join(','));

    const pivots=s.allMembers.filter(g=>g.fish.pivot.visible).map(g=>g.species);
    const tags=s.allMembers.filter(g=>!g.tag.hidden).map(g=>g.species);
    assert(same(pivots,WANT),'visible pivots mismatch: '+pivots.join(','));
    assert(same(tags,WANT),'visible tags mismatch: '+tags.join(','));

    const area=p.view.workArea||p.view.display;
    const center=new p.THREE.Vector2(area.x+area.width*.5, area.y+area.height*.5);
    for(const g of s.allMembers){
      const on=WANT.includes(g.species);
      assert(g.fish.ready,'model not ready '+g.species);
      if(on){
        assert(g.fish.pivot.visible,'visible fish hidden '+g.species);
        assert(!g.tag.hidden && g.tag.textContent.includes(g.label),'tag missing '+g.species);
        assert(s.hit(g.fish.pos.x,g.fish.pos.y)===g,'hit failed '+g.species);
        assert(state.school[g.species].pausedAt===undefined,'visible fish paused '+g.species);
      }else{
        assert(!g.fish.pivot.visible,'hidden fish visible '+g.species);
        assert(g.tag.hidden,'hidden tag shown '+g.species);
        const h=s.hit(g.fish.pos.x,g.fish.pos.y);
        assert(h!==g && (!h || WANT.includes(h.species)),'hidden fish hit '+g.species);
        assert(Number.isFinite(state.school[g.species].pausedAt),'hidden fish not paused '+g.species);
      }
    }
    const ranked=s.rankFood(center).map(g=>g.species);
    assert(ranked.length===2 && WANT.every(id=>ranked.includes(id)),'rankFood mismatch: '+ranked.join(','));

    const gl=p.renderer.getContext();
    p.overlay.setOrigin(p.view.origin.x,p.view.origin.y,p.view.h);
    p.overlay.draw(0);
    p.renderer.render(p.scene,p.camera);
    for(let i=0;i<2;i++)await new Promise(r=>requestAnimationFrame(r));
    const paused=Object.fromEntries(ALL.map(id=>[id,Number.isFinite(state.school[id].pausedAt)]));
    const meals=Object.fromEntries(ALL.map(id=>[id,state.school[id].meals]));
    return {
      ok:true,
      visible:state.visibleSpecies,
      active:state.activeSpecies,
      pivots,
      tags,
      ranked,
      paused,
      meals,
      catches:state.catches.length,
      gpuError:gl.getError(),
      positions:s.members.map(g=>[g.species,g.fish.pos.toArray().map(Math.round)])
    };
  }catch(e){return {ok:false,error:e.message,stack:e.stack};}
})()
