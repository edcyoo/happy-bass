(async()=>{
 const state=await window.petAPI.getSettings();
 const {stats,challenge,gear,achievements}=state.sport;
 const shot=state.catches[0]?.info;
 const ok=state.visibleSpecies.join(',')==='snakehead'&&challenge?.kind==='lure'&&challenge.lure==='frog'&&challenge.status==='won'&&stats.casts===1&&stats.bites===1&&stats.hooks===1&&stats.landed===1&&stats.bestStreak===1&&stats.byLure.frog.landed===1&&stats.bySpecies.snakehead.maxWeight===shot?.weight&&gear.rod==='MH'&&gear.hook==='treble'&&gear.reel==='lowprofile'&&gear.line==='pe'&&gear.drag===46&&state.catches.length===1&&achievements.some(a=>a.id==='first-catch'&&a.unlockedAt);
 return {ok,stats,challenge,gear,unlocked:achievements.filter(a=>a.unlockedAt).map(a=>a.title)};
})()