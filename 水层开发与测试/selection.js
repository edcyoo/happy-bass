(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const ALL=['bass','smallmouth','salmon','culter','snakehead','mandarin'];
  const same=(a,b)=>a.length===b.length && a.every((v,i)=>v===b[i]);
  const assert=(cond,msg)=>{if(!cond)throw Error(msg);};
  const until=async(fn,desc)=>{for(let i=0;i<240;i++){if(await fn())return;await wait(25);}throw Error(desc);};
  try{
    await until(()=>window.__pet && document.body.dataset.ready==='1','ready');
    const p=window.__pet, api=window.petAPI, s=p.school;
    const area=p.view.workArea||p.view.display;
    const center=new p.THREE.Vector2(area.x+area.width*.5, area.y+area.height*.5);
    const point=center.clone();
    const tick=(n=1)=>{for(let i=0;i<n;i++)s.update(.025,s.time+.025,point);};
    const draw=()=>{p.overlay.setOrigin(p.view.origin.x,p.view.origin.y,p.view.h);p.overlay.draw(0);p.renderer.render(p.scene,p.camera);};
    const patch=async(data, expectedVisible)=>{
      api.patchSettings(data);
      await until(()=>{
        if(!s.settings)return false;
        for(const [k,v] of Object.entries(data)){
          if(k==='visibleSpecies'){
            const want=expectedVisible||ALL.filter(id=>v.includes(id));
            if(!same(s.settings.visibleSpecies||[],want) || !same(s.members.map(g=>g.species),want))return false;
          }else if(s.settings[k]!==v)return false;
        }
        return true;
      },'patch '+JSON.stringify(data));
    };

    // 1. Fresh startup: single fish (bass)
    const initState=await api.getSettings();
    assert(same(initState.visibleSpecies,['bass']),'fresh visibleSpecies should be [bass], got '+JSON.stringify(initState.visibleSpecies));
    assert(initState.activeSpecies==='bass','fresh activeSpecies should be bass');
    assert(s.allMembers.length===6,'allMembers should be 6');
    assert(same(s.members.map(g=>g.species),['bass']),'fresh members should be [bass]');
    const initPivots=s.allMembers.filter(g=>g.fish.pivot.visible).map(g=>g.species);
    assert(same(initPivots,['bass']),'fresh visible pivots should be [bass], got '+JSON.stringify(initPivots));
    assert(s.byId.bass.fish.ready,'bass model not ready');
    for(const id of ALL.slice(1)){
      assert(!s.byId[id].fish.pivot.visible,'hidden pivot on boot: '+id);
      assert(s.byId[id].tag.hidden,'hidden tag on boot: '+id);
      assert(Number.isFinite(initState.school[id].pausedAt),'hidden fish should be paused on boot: '+id);
    }
    assert(initState.school.bass.pausedAt===undefined,'visible bass should not be paused');
    assert(s.hit(s.byId.bass.fish.pos.x,s.byId.bass.fish.pos.y)===s.byId.bass,'fresh hit bass');
    const bootBassPos=s.byId.bass.fish.pos.toArray().map(Math.round);

    // 2. Iterate all 63 non-empty combinations
    await patch({mode:'lure',lure:'minnow',showNames:true});
    const comboStats=[];
    for(let mask=1;mask<64;mask++){
      const combo=ALL.filter((_,i)=>mask&(1<<i));
      const input=(mask%2===1 && combo.length>1)?combo.slice().reverse():combo;
      await patch({visibleSpecies:input},combo);
      draw();
      // Previous cast/lure/line must be cleared on list change
      assert(s.anglers.length===0,'anglers not cleared on switch '+combo.join(','));
      assert(s.guard===null,'guard not cleared on switch '+combo.join(','));
      assert(!p.lure.group.visible,'lure still visible on switch '+combo.join(','));
      assert(p.overlay.lineState===null,'line not cleared on switch '+combo.join(','));
      assert(combo.includes(s.settings.activeSpecies),'activeSpecies not visible '+s.settings.activeSpecies);
      assert(Object.keys(s.settings.school).length===6,'school record count must stay 6');
      // Actual 3D pivots, tags, bounds, paused state
      const visPivots=s.allMembers.filter(g=>g.fish.pivot.visible).map(g=>g.species);
      assert(same(visPivots,combo),'pivot mismatch for '+combo.join(',')+': '+visPivots.join(','));
      for(const g of s.allMembers){
        const on=combo.includes(g.species);
        assert(g.fish.ready,'model not ready '+g.species);
        assert(g.fish.pivot.visible===on,'pivot flag mismatch '+g.species);
        if(on){
          assert(g.fish.pos.x>=area.x && g.fish.pos.x<=area.x+area.width,'pos.x out of area '+g.species);
          assert(g.fish.pos.y>=area.y && g.fish.pos.y<=area.y+area.height,'pos.y out of area '+g.species);
          assert(!g.tag.hidden && g.tag.textContent.includes(g.label),'tag not shown for '+g.species);
          assert(s.settings.school[g.species].pausedAt===undefined,'visible fish paused '+g.species);
          assert(s.hit(g.fish.pos.x,g.fish.pos.y)===g,'hit failed for visible '+g.species+' in '+combo.join(','));
        }else{
          assert(g.tag.hidden,'tag leaked for hidden '+g.species+' in '+combo.join(','));
          assert(Number.isFinite(s.settings.school[g.species].pausedAt),'hidden fish not paused '+g.species);
          const hHit=s.hit(g.fish.pos.x,g.fish.pos.y);
          assert(hHit!==g && (!hHit || combo.includes(hHit.species)),'hidden fish hit '+g.species);
        }
      }
      // Feed ranking only includes visible fish
      const ranked=s.rankFood(center).map(g=>g.species);
      assert(ranked.length===combo.length && combo.every(id=>ranked.includes(id)),'rankFood mismatch for '+combo.join(','));
      // Lure cast only recruits visible fish
      await s.down(center.x,center.y);
      s.up(center.x,center.y);
      const anglers=s.anglers.map(g=>g.species);
      assert(same(anglers,combo),'lure anglers mismatch for '+combo.join(',')+': '+anglers.join(','));
      assert(p.lure.group.visible,'lure should be visible after cast '+combo.join(','));
      comboStats.push(combo.length);
    }
    s.cancelActivity();

    // 3. Normal settings do NOT rearrange; drag cleanup & continued usability
    await patch({mode:'tease',showNames:true,visibleSpecies:['bass','smallmouth','salmon']});
    draw();
    const bass=s.byId.bass;
    const beforeDrag=bass.fish.pos.clone();
    await s.down(beforeDrag.x,beforeDrag.y);
    s.move(beforeDrag.x+60,beforeDrag.y-24);point.set(beforeDrag.x+60,beforeDrag.y-24);tick(2);
    assert(s.dragging===bass && bass.drag.active && bass.state==='drag','bass drag active');
    s.up(point.x,point.y);
    const settledPos=bass.fish.pos.clone();
    await patch({muted:true});
    assert(bass.fish.pos.distanceTo(settledPos)<25,'normal setting muted should not rearrange');
    await patch({muted:false});

    // Switch visibleSpecies mid-drag (keep bass, remove smallmouth/salmon, add culter)
    await s.down(bass.fish.pos.x,bass.fish.pos.y);
    s.move(bass.fish.pos.x+35,bass.fish.pos.y+12);point.set(bass.fish.pos.x+35,bass.fish.pos.y+12);tick(2);
    assert(s.dragging===bass && bass.drag.active,'mid-drag started');
    await patch({visibleSpecies:['bass','culter']});
    draw();
    assert(s.dragging===null && !bass.drag.active && !bass.pointer.down && bass.state==='idle','drag not cleared on list change');
    assert(!s.byId.smallmouth.fish.pivot.visible && !s.byId.salmon.fish.pivot.visible,'removed fish not hidden');
    assert(bass.fish.pivot.visible && s.byId.culter.fish.pivot.visible,'kept+added fish visible');
    // Kept bass must still be draggable right after
    const b2=bass.fish.pos.clone();
    await s.down(b2.x,b2.y);
    s.move(b2.x+44,b2.y);point.set(b2.x+44,b2.y);tick(2);
    s.up(point.x,point.y);
    assert(Math.abs(bass.fish.pos.x-b2.x-44)<2,'kept bass drag failed after list change');

    // 4. Chase cleanup on visibleSpecies change
    await patch({mode:'tease',visibleSpecies:['salmon','smallmouth']});
    s.nextChase=s.time;
    for(let i=0;i<40 && !s.chase;i++)tick(5);
    const chaseStarted=s.chase?[s.chase.hunter.species,s.chase.runner.species]:null;
    assert(chaseStarted!==null,'expected chase between salmon and smallmouth');
    await patch({visibleSpecies:['salmon','culter']});
    draw();
    assert(s.chase===null,'chase not cleared on list change');
    assert(!s.byId.smallmouth.intent && !s.byId.smallmouth.fish.pivot.visible && s.byId.smallmouth.tag.hidden,'runner not cleaned');

    // 5. Feed cleanup on list change + real meal on subset
    await patch({mode:'feed',feedKind:'small',visibleSpecies:['culter','snakehead']});
    const culterPos=s.byId.culter.fish.pos;
    const foodSpot=new p.THREE.Vector2(culterPos.x+120,culterPos.y);
    await s.down(foodSpot.x,foodSpot.y);s.up(foodSpot.x,foodSpot.y);
    assert(s.feeder && ['culter','snakehead'].includes(s.feeder.species) && p.minnow.group.visible,'feed started');
    await patch({visibleSpecies:['salmon','snakehead']});
    draw();
    assert(s.feeder===null && !p.minnow.group.visible && !s.byId.culter.food && !s.byId.culter.intent,'feed not cleared on switch');

    // Complete one real feeding in [salmon, snakehead]
    const beforeFeedState=await api.getSettings();
    const mealsBefore=Object.fromEntries(ALL.map(id=>[id,beforeFeedState.school[id].meals]));
    const salPos=s.byId.salmon.fish.pos;
    const drop=new p.THREE.Vector2(salPos.x+(Math.cos(s.byId.salmon.fish.heading)<0?140:-140),salPos.y);
    point.copy(drop);
    await s.down(drop.x,drop.y);s.up(drop.x,drop.y);
    let feedSteps=0;
    while(s.feeder && feedSteps++<680)tick();
    await until(async()=>{
      const st=await api.getSettings();
      return st.school.salmon.meals+st.school.snakehead.meals > mealsBefore.salmon+mealsBefore.snakehead;
    },'wait meal');
    const afterFeedState=await api.getSettings();
    const mealDelta=Object.fromEntries(ALL.map(id=>[id,afterFeedState.school[id].meals-mealsBefore[id]]));
    assert(mealDelta.salmon+mealDelta.snakehead===1,'expected exactly 1 visible meal, got '+JSON.stringify(mealDelta));
    assert(mealDelta.bass===0 && mealDelta.smallmouth===0 && mealDelta.culter===0,'hidden fish meals changed');

    // 6. Landed / async showCatch & polaroid cleanup on list change (kept salmon recovers visibility & hit)
    await patch({mode:'lure',lure:'vib',visibleSpecies:['salmon','snakehead']});
    await s.down(center.x,center.y);s.up(center.x,center.y);
    // Let the fish finish entering the water before simulating a landing.
    // Even a cast on the first frame must get them there within the bait's flight.
    for(let i=0;i<26 && p.lure.mode==='cast';i++)tick();
    assert(s.members.every(g=>!g.dive) && s.anglers.length===2 && p.lure.mode!=='cast','immediate cast on entry');
    const sal=s.byId.salmon;
    s.guard=sal;sal.mode='lure';sal.landFish();tick(1);
    assert(p.overlay.polaroidVisible && sal.lurePhase==='landed' && sal.landed.done,'async showCatch started');
    // Simulate landed-pause (fish hidden behind polaroid) before switching visibleSpecies
    sal.lurePhase='landed-pause';sal.fish.pivot.visible=false;
    await patch({visibleSpecies:['bass','salmon']});
    draw();
    assert(!p.overlay.polaroidVisible,'polaroid not hidden on list change');
    assert(s.guard===null && s.anglers.length===0,'lure state not cleared on list change');
    assert(sal.lurePhase==='none' && sal.fish.pivot.visible,'kept landed salmon did not recover');
    assert(s.hit(sal.fish.pos.x,sal.fish.pos.y)===sal,'kept salmon not hittable after landed cleanup');
    assert(!s.byId.snakehead.fish.pivot.visible,'snakehead not hidden');
    // Hidden fish releaseFish must not make it reappear
    s.byId.snakehead.lurePhase='landed-pause';
    s.byId.snakehead.releaseFish();
    assert(!s.byId.snakehead.fish.pivot.visible && s.byId.snakehead.lurePhase==='none','hidden releaseFish leaked');

    // 7. Final selection: salmon + snakehead for restart verification & screenshot
    await patch({mode:'tease',showNames:true,visibleSpecies:['salmon','snakehead']});
    draw();
    for(let i=0;i<2;i++)await new Promise(r=>requestAnimationFrame(r));
    draw();
    const finalState=await api.getSettings();
    assert(same(finalState.visibleSpecies,['salmon','snakehead']),'final visibleSpecies mismatch');
    const finalPivots=s.allMembers.filter(g=>g.fish.pivot.visible).map(g=>g.species);
    const finalTags=s.allMembers.filter(g=>!g.tag.hidden).map(g=>g.species);
    assert(same(finalPivots,['salmon','snakehead']),'final pivots mismatch '+finalPivots.join(','));
    assert(same(finalTags,['salmon','snakehead']),'final tags mismatch '+finalTags.join(','));
    const paused=Object.fromEntries(ALL.map(id=>[id,Number.isFinite(finalState.school[id].pausedAt)]));
    assert(!paused.salmon && !paused.snakehead && paused.bass && paused.smallmouth && paused.culter && paused.mandarin,'final pause state mismatch');
    return {
      ok:true,
      boot:{visible:initState.visibleSpecies,active:initState.activeSpecies,bassPos:bootBassPos},
      combosChecked:comboStats.length,
      chaseStarted,
      feedSteps,
      mealDelta,
      final:{visible:finalState.visibleSpecies,active:finalState.activeSpecies,pivots:finalPivots,tags:finalTags,paused}
    };
  }catch(e){return {ok:false,error:e.message,stack:e.stack};}
})()
