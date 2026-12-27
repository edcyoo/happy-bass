// Schools share the physical prey, lure and camera. Each fish has a separate
// Game instance, skeleton, controls, animation clock and persistent life record.
const traitsById = {
  bass:       {size:1,    speed:28, dash:1,    beat:1,    stroke:1,    fight:0,   depth:.50, color:'#a3cf80', favorite:'jig-paddle-tail'},
  smallmouth: {size:.88,  speed:35, dash:1.08, beat:1.12, stroke:.92,  fight:.06, depth:.65, color:'#edbe78', favorite:'jig-curly-tail'},
  salmon:     {size:1.28, speed:42, dash:1.13, beat:1.05, stroke:1.14, fight:.16, depth:.30, color:'#ff9284', favorite:'vib'},
  culter:     {size:1.16, speed:48, dash:1.27, beat:1.18, stroke:.88,  fight:.04, depth:.17, color:'#91dfff', favorite:'minnow'},
  snakehead:  {size:1.20, speed:21, dash:1.21, beat:.78,  stroke:1.32, fight:.21, depth:.82, color:'#ddd093', favorite:'wacky'},
  mandarin:   {size:1.08, speed:20, dash:1.24, beat:.82, stroke:1.12, fight:.14, depth:.74, color:'#e4b858', favorite:'texas'}
};
class Swimmer extends Game {
  constructor(school, species, index) {
    super({ ...school.shared, fish:new Fish() });
    this.school=school;
    this.species=species;
    this.label=schoolCatchProfiles[species].name;
    this.traits=traitsById[species];
    this.index=index;
    this.fish.phase=index * 1.743;
    this.gestureReengageUsed=false;
    this.tag=document.createElement('div');
    this.tag.className='school-tag';
    this.tag.style.setProperty('--fish-color',this.traits.color);
    this.tag.hidden=true;
    document.body.appendChild(this.tag);
    this.announceUntil=6;
  }
  field(){
    if(this.view.mode!=='lure')return super.field();
    const water=this.school.waterArea(),pad=Math.min(water.w*.08,46);
    return {x:water.x+pad,y:water.y,w:water.w-2*pad,h:water.h-Math.min(24,water.h*.10)};
  }
  swimBounds(){
    const b=super.swimBounds();
    if(this.view.mode!=='lure')return b;
    const w=this.school.waterArea(),f=this.fish;
    // The center stays under the surface. Give an approaching mouth room to
    // take a floating lure, and keep the tail inside the desktop when turning.
    const attack=this.lurePhase==='strike'||this.lurePhase==='windup';
    const yPad=Math.min(w.h*.39,f.scalePx*(attack ? .165:.265)+3);
    const xPad=Math.min(w.w*.4,f.scalePx*(attack ? .46:.55)+3);
    const leap=this.lurePhase==='fight'?this.breach||0:0;
    return {left:w.x+xPad,right:w.x+w.w-xPad,top:w.y+yPad-leap,bottom:w.y+w.h-yPad};
  }
  layerY(w=this.school.waterArea(),jitter=0){
    const b=this.swimBounds();
    return clamp3(w.y+(this.traits.depth+jitter)*w.h,b.top,b.bottom);
  }
  diveStep(dt,t,point,mode){
    const f=this.fish,d=this.dive;
    this.t=t;this.pointer.x=point.x;this.pointer.y=point.y;
    // An immediate cast shortens the transition to match the flight of the bait.
    if(mode==='lure'&&this.lurePhase==='out')this.updateLure(dt,t);
    d.t=Math.min(1,d.t+dt/(this.school.anglers.length ? .28:d.span));
    const u=d.t*d.t*(3-2*d.t);
    f.pos.x=d.fromX+(d.endX-d.fromX)*u;
    f.pos.y=d.fromY+(d.destY-d.fromY)*u;
    const pitch=Math.sin(d.t*Math.PI)*Math.atan2(d.destY-d.fromY,Math.max(1,Math.abs(d.endX-d.fromX)));
    f.heading=d.dir>0?Math.PI-pitch:pitch;
    f.roll=0;
    f.setPose({freq:2.3*this.traits.beat,amp:.043,tailAmp:.124,pecSpread:.46,pecSweep:.12,dorsal:.5,mouth:.04,gill:.28,pitch:.05,look:0,curl:0});
    f.update(dt,t,this.view.origin.x,this.view.origin.y,this.view.h);
    if(d.t>=1){
      this.dive=null;this.speed=this.traits.speed;this.resetPatrol();this.pickWanderTarget();
    }
  }
  refreshLife() {
    const f=this.settings.fish;
    this.condition=lifeStatus(f,f.pausedAt);
    const marks=appearance(f,f.pausedAt);
    const area=this.view.workArea || this.view.display;
    const cap=Math.min(area.width*.29,area.height*.43);
    this.fish.setScale(Math.min(cap,FISH_PX*marks.scale*this.traits.size));
    this.fish.setAppearance(marks,this.condition.kind==='dead');
  }
  sync(s) {
    const prev=this.settings?.fish, f=s.school[this.species];
    this.settings={...s,fish:f};
    this.refreshLife();
    if (prev && prev.id !== f.id) {
      const visible=this.school.isVisible(this);
      this.cast=this.food=null;
      this.lurePhase='none';
      this.landed={t:0,done:false};
      this.fish.pivot.visible=visible;
      this.fish.deadBlend=0;
      this.speed=12;
      this.drag.active=this.pointer.down=false;
      this.setState('idle');
      this.resetPatrol();
      if (visible) {
        this.announceUntil=this.t+3;
        this.overlay.bubble(this.fish.pos.x,this.fish.pos.y,{count:8,spread:18});
      } else {
        this.announceUntil=0;
        this.tag.hidden=true;
      }
    }
  }
  attraction(){
    const base=lureSpeciesAttraction(this.castLure,this.species);
    const bonus=this.school.gesture ? this.school.gesture.currentBonus(this.t,this.castLure).attract : 1;
    return base*bonus;
  }
  biteProbability(){
    const profile=catchProfile(this.settings.fish,this.castLure || LURE_ID);
    const gear=this.school.gearProfile();
    const gBonus=this.school.gesture.currentBonus(this.t,this.castLure || LURE_ID);
    const stealthBoost=Math.pow(gear.stealthScale,.35);
    return Math.min(.97,profile.bite * lureSpeciesAttraction(this.castLure,this.species) * gBonus.bite * stealthBoost);
  }
  queueBurst(territorial=false){
    super.queueBurst(territorial);
    if(this.species==='culter')this.windupDuration*=.62;
    else if(this.species==='snakehead')this.windupDuration*=1.16;
    else if(this.species==='mandarin')this.windupDuration*=.72;
  }
  startStrike(burst=false,territorial=false){
    this.burstStrike=burst;
    this.lurePhase='strike';
    this.lureTimer=0;
    const p=this.lure.pos;
    if(this.species==='snakehead'){
      this.overlay.floater(this.fish.pos.x,this.fish.pos.y-60,'伏击炸水！','#ffd28a');
      this.school.fx.burst(this.overlay,p.x,p.y,{count:14,speed:155,ring:34,doubleRing:true,bubbles:8});
    }else if(this.species==='culter'){
      this.overlay.floater(this.fish.pos.x,this.fish.pos.y-60,'高速截击！','#9fe9ff');
      this.school.fx.burst(this.overlay,p.x,p.y,{count:8,speed:140,ring:24,bubbles:4});
    }else{
      this.overlay.floater(this.fish.pos.x,this.fish.pos.y-60,territorial?'驱逐口！':'有口！','#bfe9ff');
      if(burst)this.school.fx.burst(this.overlay,p.x,p.y,{count:7,speed:110,ring:22,bubbles:4});
    }
  }
  updateLure(dt,t){
    const f=this.fish;
    const field=this.field();
    const anchor=this.pointer;
    const holding=this.pointer.down && (this.lurePhase==='out' || this.lurePhase==='fight');
    if(this.lurePhase==='out' || this.lurePhase==='windup'){
      this.castAge+=dt;
      this.reelFor=holding && this.lure.mode!=='cast' ? this.reelFor+dt : 0;
      if(this.school.driver===this){
        const gear=this.school.gearProfile();
        this.lure.retrieveScale=gear.retrieveScale;
        if(this.lurePhase==='out' && this.lure.mode!=='cast'){
          this.lure.gesture=this.school.gesture.update(dt,t,anchor,holding,this.lure,field,this.castLure || LURE_ID,this.overlay);
        }else{
          this.lure.gesture='';
        }
        this.lure.update(dt,t,{
          anchor:this.school.reelTarget(field),water:field,
          holding,
          bottomY:field.y+field.h,
          surfaceY:field.y,
          originX:this.view.origin.x,
          originY:this.view.origin.y,
          viewH:this.view.h,
          onSplash:(p)=>{
            this.overlay.ring(p.x,p.y,18);
            this.overlay.bubble(p.x,p.y+4,{count:4,spread:12});
          },
          onHop:(p)=>{
            this.overlay.ring(p.x,p.y+6,16);
            this.overlay.bubble(p.x,p.y,{count:3,spread:10});
          }
        });
      }
      if(this.school.driver===this && holding && this.reelFor>0.38 && this.lure.mode!=='cast' && this.lure.length<38){
        this.school.emitSportEvent({type:'miss',round:this.cast?.round});
        this.lure.setVisible(false);
        this.lurePhase='none';
        return;
      }
    }else if(this.lurePhase==='fight'){
      this.updateFight(dt,t,anchor);
      return;
    }else if(this.lurePhase==='strike'){
      this.updateStrike(dt);
      return;
    }else if(this.lurePhase==='hooked'){
      this.updateHooked(dt,t,anchor);
      return;
    }else if(this.lurePhase==='spit' || this.lurePhase==='escape'){
      this.updateSpit(dt,t,field);
      return;
    }else if(this.lurePhase==='landed'){
      this.updateLanded(dt,t);
      return;
    }else if(this.lurePhase==='landed-pause')return;

    if(this.dive)return;
    const mouth=this.mouthPos();
    const lurePos=this.lure.pos;
    const inWater=this.lurePhase==='out' && this.lure.mode!=='cast';
    const dist=inWater ? Math.hypot(lurePos.x-mouth.x,lurePos.y-mouth.y) : 9999;
    if(this.lurePhase==='windup'){
      this.lureTimer+=dt;
      this.trackBurst(this.lure.pos,dt,Math.max(0,this.windupDuration-this.lureTimer));
      if(this.species==='snakehead'){
        this.fish.setPose({freq:.75,amp:.022,tailAmp:.05,dorsal:1,mouth:.22,gill:.65,pecSweep:.52,pecSpread:.72,pitch:-.20,look:0,curl:2.8});
      }
      if(this.species==='mandarin'){
        this.fish.setPose({freq:.65,amp:.016,tailAmp:.045,dorsal:1,mouth:.14,gill:.55,pecSweep:.30,pecSpread:.55,pitch:-.14,look:0,curl:1.8});
      }
      if(this.lureTimer>=this.windupDuration)this.startStrike(true,this.territorialBurst);
      return;
    }
    if(this.condition?.recovery===0 && this.castLure!=='wacky'){
      this.updateTease(dt,t);
      return;
    }
    const fullness=this.condition?.value ?? 60;
    const appetite=feedingProfile(fullness);
    const lureId=this.castLure || LURE_ID;
    const profile=this.cast ? catchProfile(this.settings.fish,lureId) : null;
    const gear=this.school.gearProfile();
    const gBonus=this.school.gesture.currentBonus(this.t,lureId);
    const {interest,worm,hard,vib}=getAnglingLureInterest(lureId,this.lure);
    const motion=hard ? (this.lure.wobble || 0) : 0;
    const flash=vib ? (this.lure.flashInterest || 0) : 0;
    const range=Math.max(168,appetite.radius * interest * this.attraction() * gBonus.range);
    const cautious=fullness>=80 || this.condition?.kind==='alert' || (profile?.familiarity ?? 0)>=5;
    if(inWater && this.cast && this.lookInstead==null && dist<range){
      const baseObserve=worm ? (cautious ? 0.5 : 0) : hard ? (cautious ? 1 : 0.12+0.23*motion) : Number(cautious);
      const observe=clamp3(baseObserve / gear.stealthScale,0,1);
      this.lookInstead=observe>=1 || (observe>0 && Math.random()<observe);
    }
    let watchOnly=this.lookInstead ?? cautious;
    // Matched gesture grants a watch-only fish a single extra bite attempt per cast.
    if(inWater && this.cast && watchOnly && !this.gestureReengageUsed && gBonus.quality>=1 && dist<range*1.15){
      this.gestureReengageUsed=true;
      this.lookInstead=false;
      this.inspection=null;
      this.peckTimer=Math.min(this.peckTimer,0.55);
      watchOnly=false;
      this.overlay.floater(this.fish.pos.x,this.fish.pos.y-42,'手法诱口！','#ffe694');
    }
    if(inWater && this.cast && (this.inspection || watchOnly)){
      if(!this.inspection && dist<range)this.inspection={stage:'approach',time:0};
      if(this.inspection && this.inspection.stage!=='done')this.inspectLure(dt,dist);
      else this.updateTease(dt,t);
      return;
    }
    const firstAttack=this.cast?.early && !this.earlyRolled && this.condition?.recovery!==0;
    if(inWater && firstAttack && dist<=Math.max(120,this.fish.scalePx*0.58)){
      this.earlyRolled=true;
      this.queueBurst(false);
      return;
    }
    const territoryRange=this.fish.scalePx*(vib ? 0.84+0.2*flash : hard ? 0.65+0.1*motion : 0.52);
    if(inWater && this.cast && !firstAttack && !this.territoryRolled && dist<=territoryRange && t>=(this.territoryReadyAt || 0) && t>this.avoidUntil){
      this.territoryRolled=true;
      const territoryBoost=gBonus.quality>=2 ? 1.16 : gBonus.quality===1 ? 1.08 : 1;
      if(Math.random()<Math.min(0.95,profile.territory * (0.63+0.37*fullness/100) * territoryBoost)){
        this.territoryReadyAt=t+7;
        this.queueBurst(true);
        return;
      }
    }
    this.attention=clamp3(this.attention+(dist<range ? dt*0.5 : -dt*0.35),0,1);
    if(inWater && (firstAttack || dist<range)){
      const stalking=this.species==='mandarin' && !firstAttack && dist<120;
      const targetSpeed=stalking ? (dist<90?5:30) : this.traits.dash*(firstAttack ? Math.min(245,dist*1.15) : (dist<90 ? 12 : 36*interest)*appetite.approach);
      this.steer(this.lure.pos.x,this.lure.pos.y+10,targetSpeed,dt,2);
      const flash2=Math.min(1,(this.peckFlash || 0)/0.34);
      f.setPose({
        freq:2+flash2*2.6,
        amp:0.035,
        tailAmp:0.045,
        dorsal:0.55+flash2*0.45,
        pecSweep:-0.06,
        pecSpread:0.3,
        mouth:0.05+flash2*0.62,
        gill:0.28+flash2*0.62,
        look:clamp3(Math.atan2(-(this.lure.pos.y-f.pos.y),-(this.lure.pos.x-f.pos.x))-f.heading,-0.25,0.25),
        pitch:-0.05
      });
      const wait=appetite.wait*(worm ? 0.68 : 1);
      if(dist>=92)this.peckTimer=Math.min(this.peckTimer,wait);
      if(dist<92 && this.t>this.avoidUntil){
        this.peckTimer=Math.min(this.peckTimer,wait);
        this.peckFlash=Math.max(0,(this.peckFlash || 0)-dt);
        this.peckTimer-=dt;
        if(this.peckTimer<=0){
          this.peckTimer=wait*(0.68+Math.random()*0.32);
          this.overlay.bubble(mouth.x,mouth.y,{count:2,spread:4});
          this.peckFlash=0.34;
          const p=this.biteProbability();
          if(Math.random()<p){
            if(Math.random()<Math.max(0.69,appetite.burst))this.queueBurst();
            else this.startStrike();
          }
        }
      }
    }else{
      if(this.t>this.wander.nextAt){
        this.pickWanderTarget();
      }
      const d2=Math.hypot(this.wander.target.x-f.pos.x,this.wander.target.y-f.pos.y);
      this.steer(this.wander.target.x,this.wander.target.y,d2<40 ? 6 : 16,dt,2);
      f.setPose({
        freq:1.1,
        amp:0.028,
        tailAmp:0.05,
        dorsal:0.35,
        pecSpread:0.22,
        mouth:0.03,
        gill:0.2,
        look:0
      });
    }
    this.keepOnScreen();
  }
  updateStrike(dt){
    this.lureTimer+=dt;
    const target=this.lure.pos;
    const burst=this.burstStrike;
    const mouth=this.mouthPos();
    const distance=mouth.distanceTo(target);
    const spMult=this.species==='mandarin' ? 1.31 : this.species==='culter' ? 1.35 : this.species==='snakehead' ? 1.18 : this.species==='salmon' ? 1.15 : this.species==='smallmouth' ? 1.12 : 1;
    const tx=target.x;
    const ty=this.species==='bass' && burst ? target.y-8*Math.sin(Math.min(1,this.lureTimer/0.2)*Math.PI) : target.y;
    const spd=distance<24 ? 12 : Math.min((burst ? 1350 : 390)*spMult,(distance*(burst ? 19 : 9)+28)*spMult);
    this.steer(tx,ty,spd,dt,this.species==='culter' ? 15 : 12);
    // Finish the lunge with the actual jaw, rather than steering the
    // center of a long fish past a small lure on the surface.
    if(!this.fish.turn && distance<Math.max(88,this.fish.scalePx*.6)){
      const at=this.mouthPos(),follow=Math.min(.66,dt*18);
      this.fish.pos.x+=(target.x-at.x)*follow;
      this.fish.pos.y+=(target.y-at.y)*follow;
      this.speed*=Math.exp(-dt*12);
    }
    this.fish.setPose({
      freq:this.species==='culter' ? 10.5 : 7.5*this.traits.beat,
      amp:this.species==='salmon' ? 0.14 : 0.12,
      tailAmp:(this.species==='snakehead' ? 0.18 : 0.14)*this.traits.stroke,
      dorsal:0.94,
      pecSweep:-0.4,
      pecSpread:this.species==='culter' ? 0.10 : 0.16,
      mouth:this.species==='snakehead' ? 1.65 : (burst ? 1.58 : 0.66),
      gill:this.species==='snakehead' ? 1.75 : (burst ? 1.72 : 0.81),
      pitch:this.species==='bass' ? -0.14 : 0.06
    });
    this.keepOnScreen();
    if(this.species==='culter' || this.species==='salmon'){
      this.school.fx.wake(this.overlay,this.fish.pos.x,this.fish.pos.y,-Math.cos(this.fish.heading)*240,Math.sin(this.fish.heading)*240,2);
    }else{
      this.overlay.bubble(this.mouthPos().x,this.mouthPos().y,{count:2,spread:8});
    }
    this.lure.layout(this.view.origin.x,this.view.origin.y,this.view.h);
    const contact=this.mouthPos().distanceTo(target)<Math.max(burst ? 27 : 20,this.fish.scalePx*.10);
    if(this.lureTimer>=(burst ? 0.075 : 0.105) && contact){
      const gear=this.school.gearProfile();
      this.lure.setVisible(false);
      this.lure.gesture='';
      this.school.gesture.reset();
      this.lurePhase='hooked';
      this.lureTimer=0;
      this.pending.startAt=this.t;
      this.pending.holdSeconds=(3+Math.random()*3)*gear.holdSecondsScale;
      this.pending.samples=[];
      this.school.emitSportEvent({type:'bite',round:this.cast?.round,species:this.species});
      if(this.species==='snakehead'){
        this.school.fx.burst(this.overlay,target.x,target.y,{count:16,speed:175,ring:36,doubleRing:true,bubbles:9});
      }else if(this.species==='bass' || this.species==='culter'){
        this.school.fx.burst(this.overlay,target.x,target.y,{count:10,speed:135,ring:26,bubbles:5});
      }
      this.overlay.floater(this.fish.pos.x,this.fish.pos.y-40,'吞了！甩一下鼠标刺鱼','#ffe9a8');
    }else if(this.lureTimer>=(burst ? 0.56 : 0.74)){
      this.lurePhase='out';
      this.peckTimer=1.4;
      this.avoidUntil=this.t+0.65;
    }
  }
  updateHooked(dt,t,anchor){
    this.lureTimer+=dt;
    if(this.t>this.wander.nextAt){
      const f=this.field();
      this.wander.target.set(f.x+80+Math.random()*(f.w-160),f.y+80+Math.random()*(f.h-160));
      this.wander.nextAt=this.t+1.2+Math.random();
    }
    this.steer(this.wander.target.x,this.wander.target.y,90,dt,3);
    this.keepOnScreen();
    this.fish.setPose({
      freq:5.5,
      amp:0.07,
      tailAmp:0.09,
      dorsal:0.65,
      pecSweep:-0.2,
      pecSpread:0.22,
      mouth:this.lureTimer<0.052 ? (this.burstStrike ? 1.26 : 0.62) : 0.12,
      gill:this.burstStrike && this.lureTimer<0.085 ? 1.42 : 0.75,
      pitch:0.02
    });
    this.pending.samples.push({x:this.pointer.x,y:this.pointer.y,t:this.t});
    this.pending.samples=this.pending.samples.filter(s=>this.t-s.t<0.5);
    let travel=0;
    for(let i=1;i<this.pending.samples.length;i++){
      travel+=Math.hypot(
        this.pending.samples[i].x-this.pending.samples[i-1].x,
        this.pending.samples[i].y-this.pending.samples[i-1].y
      );
    }
    const gear=this.school.gearProfile();
    const threshold=catchProfile(this.settings.fish,this.castLure || LURE_ID).hookDistance * gear.hookThreshold;
    if(travel>=threshold){
      this.startFight();
      return;
    }
    if(this.lureTimer>=this.pending.holdSeconds){
      this.startSpit();
    }
  }
  startSpit(){
    this.school.emitSportEvent({type:'escaped',round:this.cast?.round,species:this.species});
    this.overlay.floater(this.fish.pos.x,this.fish.pos.y-46,'未及时刺鱼，跑了','#ffb0b0');
    super.startSpit();
  }
  updateSpit(dt,t,field){
    this.lureTimer+=dt;
    const k=this.lureTimer;
    const escape2=this.lurePhase==='escape';
    const snap=Math.sin(k*TAU2*5)*(1-Math.min(1,k/0.48));
    this.fish.setPose({
      freq:escape2 ? 8 : 4,
      amp:escape2 ? 0.15 : 0.055,
      tailAmp:escape2 ? 0.18 : 0.07,
      dorsal:escape2 ? 1 : 0.8,
      pecSweep:snap*0.67,
      pecSpread:0.66,
      mouth:k<0.18 ? 1.58 : 0.19,
      gill:k<0.23 ? 1.82 : 0.48,
      pitch:snap*0.55,
      look:snap*0.75,
      curl:snap*3.5
    });
    this.fish.roll=snap*0.64;
    if(escape2){
      this.fish.pos.x-=Math.cos(this.fish.heading)*115*dt;
      this.fish.pos.y+=Math.sin(this.fish.heading)*115*dt;
      this.keepOnScreen();
    }
    if(k>=0.15 && !this.spitOut){
      this.spitOut=true;
      const mouth=this.mouthPos();
      this.lure.pos.copy(mouth);
      this.lure.vel.set(-Math.cos(this.fish.heading)*155,Math.sin(this.fish.heading)*155-40);
      this.lure.mode='fall';
      this.lure.setVisible(!escape2);
      this.overlay.bubble(mouth.x,mouth.y,{count:8,spread:18});
      this.overlay.ring(mouth.x,mouth.y,20);
      this.avoidUntil=this.t+(escape2 ? 4 : 2.5);
    }
    if(this.spitOut && !escape2){
      this.lure.gesture='';
      this.lure.retrieveScale=this.school.gearProfile().retrieveScale;
      this.lure.update(dt,t,{
        anchor:this.school.reelTarget(field),water:field,
        holding:false,
        bottomY:field.y+field.h,
        surfaceY:field.y,
        originX:this.view.origin.x,
        originY:this.view.origin.y,
        viewH:this.view.h
      });
    }
    if(k>=0.47){
      this.spitOut=false;
      this.lure.setVisible(false);
      // Both escape and missed hookset settle the round cleanly.
      this.lurePhase='none';
      this.setState('idle');
    }
  }
  startFight(){
    if(this.lurePhase!=='hooked')return;
    this.lurePhase='fight';
    this.breach=0;
    const cast=this.cast;
    this.api.registerHook(cast,this.species).then(accepted=>{
      if(!accepted && this.cast===cast && this.lurePhase==='fight')this.escapeFish();
    });
    const gear=this.school.gearProfile();
    this.fight.level=clamp3((this.fish.scalePx/(FISH_PX*this.traits.size)-0.7)/0.8+this.traits.fight+gear.levelDelta,0,1);
    const alert=Number(this.condition?.kind==='alert');
    this.fight.meter=createAnglingMeter(this.fight.level,alert,gear);
    this.fight.tension=this.fight.meter.tension;
    this.fight.reeling=false;
    const mouth=this.mouthPos();
    this.fight.line=Math.hypot(this.pointer.x-mouth.x,this.pointer.y-mouth.y);
    this.fight.remainingLine=Math.max(LANDING_LINE_PX,this.fight.line);
    this.fight.run=true;
    this.fight.surgeWait=0.8+Math.random()*1.2;
    this.fight.surgeTime=0;
    this.fight.surgeDuration=0;
    this.fight.surgeSide=1;
    this.fight.surgeForce=0;
    this.fight.startAt=this.t;
    this.fight.endAt=null;
    this.fight.escape=false;
    this.fight.greenTime=0;
    this.fight.perfect=true;
    this.fight.speciesState=createSpeciesFightState(this.species);
    this.fight.fishVel.set(0,0);
    this.overlay.floater(this.fish.pos.x,this.fish.pos.y-50,this.label+'上钩！','#ffd666');
    this.overlay.showToast('按住增加力量，松开减小 · 黄框内收线',2600);
  }
  updateFight(dt,t,anchor){
    const f=this.fish;
    const fight=this.fight;
    const holding=this.pointer.down;
    const level=fight.level;
    const gear=this.school.gearProfile();
    fight.surgeWait-=dt;
    if(fight.surgeWait<=0){
      fight.surgeDuration=0.4+Math.random()*0.39;
      fight.surgeTime=fight.surgeDuration;
      fight.surgeSide=Math.random()<0.5 ? -1 : 1;
      fight.surgeForce=0.75+Math.random()*0.25;
      fight.surgeWait=fight.surgeDuration+(1.75-0.65*level)+Math.random()*2.05;
    }
    fight.surgeTime=Math.max(0,fight.surgeTime-dt);
    const surgePhase=fight.surgeTime>0 ? 1-fight.surgeTime/fight.surgeDuration : 0;
    const surge=Math.sin(surgePhase*Math.PI)*fight.surgeForce;
    const swing=Math.sin((t-fight.startAt)*TAU2*(1.3+0.24*level));
    const lunge=surge*Math.cos(surgePhase*TAU2*1.23)*fight.surgeSide;
    if(!fight.speciesState)fight.speciesState=createSpeciesFightState(this.species);
    this.breach=0;
    const bounds=this.swimBounds();
    const spRes=stepSpeciesFight(fight.speciesState,dt,t,f.pos,anchor,holding,bounds,gear,this.overlay,this.school.fx);
    const act=fight.speciesState.active;
    // Only near-surface bass headshakes can break the surface. A deep fight
    // remains submerged and a successful downward stroke suppresses the leap.
    this.breach=0;
    if(act && (act.kind==='headshake'||act.kind==='doubleHopDash')){
      const u=act.t/act.dur, single=act.kind==='headshake';
      if(act.atSurface==null)act.atSurface=f.pos.y-bounds.top<Math.max(64,f.scalePx*.58);
      if(act.atSurface && !act.countered && (single||u<.56)){
        const peak=Math.max(0,Math.sin(Math.PI*(single?u:(u/.28)%1)));
        this.breach=peak*Math.min(f.scalePx*.42,95);
        if(peak>.88&&!act.surfaceSplash){
          act.surfaceSplash=true;
          this.school.fx.burst(this.overlay,f.pos.x,this.field().y,{count:9,speed:135,ring:24,bubbles:4});
        }
      }
    }
    const {outcome,dragSlip}=stepAnglingMeter(fight.meter,dt,holding,lunge,gear,spRes);
    const {phase,tension,zone}=fight.meter;
    fight.tension=tension;
    if(zone!=='perfect')fight.perfect=false;
    fight.run=Boolean(spRes.poseOverride) || phase==='struggle' || (phase==='steady' && (surge>0.25 || swing>0.22));
    if(outcome || spRes.unhookTriggered){
      this.escapeFish(outcome==='broken');
      return;
    }
    const reeling=zone==='perfect';
    fight.reeling=reeling;
    if(reeling){
      fight.greenTime+=dt;
      fight.remainingLine=Math.max(LANDING_LINE_PX,fight.remainingLine-(220-45*level)*gear.fightReelSpeed*dt*FIGHT_PACE);
    }
    if(spRes.lineInAdd>0){
      fight.remainingLine=Math.max(LANDING_LINE_PX,fight.remainingLine-spRes.lineInAdd);
    }
    const pull=phase==='exhausted' ? surge*0.24 : surge;
    if(pull>0.34)fight.remainingLine+=pull*(36+30*level)*gear.lineOutScale*dt*FIGHT_PACE;
    if(spRes.lineOutAdd>0)fight.remainingLine+=spRes.lineOutAdd*FIGHT_PACE;
    if(dragSlip>0){
      fight.remainingLine+=dragSlip*120*gear.lineOutScale*dt;
      if(t-fight.speciesState.dragHintAt>2.2){
        fight.speciesState.dragHintAt=t;
        this.overlay.floater(anchor.x,anchor.y-34,'泄力出线','#bde8ff');
      }
    }
    const mouth=this.mouthPos();
    const toward=new Vector2(anchor.x-mouth.x,anchor.y-mouth.y);
    const distance=toward.length();
    if(distance>0.001)toward.divideScalar(distance);
    const across=new Vector2(-toward.y,toward.x);
    const shake=Math.sin(t*TAU2*5)*Math.max(pull,fight.run ? 1 : 0.2);
    const close=clamp3(distance/90,0.12,1);
    const forward=reeling ? Math.min(255,distance*7)*(0.6+0.4*(phase==='exhausted')) : (fight.run ? -82 : -24);
    const motion=toward.clone().multiplyScalar(forward-pull*(290+165*level));
    motion.addScaledVector(across,swing*(fight.run ? (reeling ? 82*close : 176) : 34*close)*(1+0.65*level)+lunge*(phase==='exhausted' ? 0.24 : 1)*(260+155*level));
    motion.x+=spRes.velAddX;
    motion.y+=spRes.velAddY;
    fight.fishVel.lerp(motion,1-Math.exp(-dt*6));
    f.pos.addScaledVector(fight.fishVel,dt);
    this.keepOnScreen();
    const facing=surge<0.25 && !spRes.poseOverride && (reeling || (holding && fight.tension>0.54)) ? toward : fight.fishVel;
    if(facing.lengthSq()>0.1){
      const want=Math.atan2(facing.y,-facing.x);
      const delta=MathUtils.euclideanModulo(want-f.heading+Math.PI,TAU2)-Math.PI;
      f.heading+=clamp3(delta,-5.2*dt,5.2*dt);
    }
    if(spRes.poseOverride){
      f.setPose(spRes.poseOverride);
      f.roll=spRes.rollOverride ?? shake*0.58;
    }else{
      f.setPose({
        freq:fight.run ? 6.8 : 2.5,
        amp:fight.run ? 0.13 : 0.04,
        tailAmp:fight.run ? 0.17 : 0.061,
        dorsal:fight.run ? 1 : 0.6,
        pecSweep:fight.run ? -0.31 : 0.14,
        pecSpread:fight.run ? 0.62 : 0.3,
        mouth:fight.run ? 0.45+0.22*Math.abs(shake) : 0.27,
        gill:fight.run ? 1.15 : 0.68,
        pitch:shake*0.4,
        look:shake*0.59,
        curl:shake*3.3
      });
      f.roll=shake*0.58;
    }
    if(fight.run && Math.random()<0.25){
      this.overlay.bubble(f.pos.x,f.pos.y,{count:1,spread:18});
    }
    this.overlay.gauge(anchor.x,anchor.y,fight.meter);
  }
  escapeFish(lineBroke=false){
    this.school.emitSportEvent({
      type:lineBroke ? 'broken' : 'escaped',
      round:this.cast?.round,
      species:this.species,
    });
    if(this.fight)this.fight.speciesState=null;
    super.escapeFish(lineBroke);
    this.breach=0;
    this.keepOnScreen();
  }
  landFish(){
    this.fight.endAt=this.t;
    this.fight.speciesState=null;
    super.landFish();
  }
  onCatchInfo(info){
    const fightMs=Math.max(1,Math.round(((this.fight?.endAt ?? this.t)-(this.fight?.startAt ?? this.t))*1000));
    this.school.emitSportEvent({
      type:'land',
      round:this.cast?.round,
      species:info?.species || this.species,
      weight:Math.round(Number(info?.weight) || 0),
      length:Number(info?.length) || 0,
      fightMs,
      perfect:Boolean(this.fight?.perfect),
    });
  }
  pickWanderTarget() {
    const {left,right,top,bottom}=this.swimBounds();
    const w=right-left,h=bottom-top, origin=this.patrolOrigin || this.fish.pos;
    const horizontal=(Math.cos(this.fish.heading)>0?-1:1);
    const sign=Math.random()>.24 ? horizontal : -horizontal;
    const stride=this.traits.speed*(3.4+Math.random()*6.8);
    let x=this.fish.pos.x+sign*stride;
    if (x<left || x>right) x=this.fish.pos.x-sign*stride;
    if(this.view.mode==='lure'){
      const y=this.layerY(this.school.waterArea(),(Math.random()-.5)*.138);
      this.wander.target.set(clamp3(x,left,right),y);
      this.wander.nextAt=this.t+3.2+Math.random()*4;
      return;
    }
    const depth=top+h*this.traits.depth;
    let y=origin.y*.46+depth*.54+(Math.random()-.5)*Math.min(220,.48*h);
    if (Math.random()<.18) {x=left+Math.random()*w;y=top+Math.random()*h;}
    this.wander.target.set(clamp3(x,left,right),clamp3(y,top,bottom));
    this.wander.nextAt=this.t+4.5+Math.random()*5;
  }
  updateTease(dt,t) {
    if (this.state!=='idle' || this.drag.active) return super.updateTease(dt,t);
    const plan=this.intent;
    if(!plan) return super.updateTease(dt,t);
    const d=this.fish.pos.distanceTo(plan.dest);
    const speed=Math.min(plan.speed,Math.max(0,d-plan.stop)*2.4);
    this.steer(plan.dest.x,plan.dest.y,speed,dt,plan.rate,5.2);
    const k=Math.min(1,this.speed/160);
    this.fish.setPose({freq:(1.3+k*3.6)*this.traits.beat,amp:.026+k*.065,
      tailAmp:(.07+k*.084)*this.traits.stroke,pecSpread:.25,pecSweep:.04,
      dorsal:.56,mouth:.035+k*.055,gill:.24+k*.18,look:0,pitch:0,curl:0});
    this.keepOnScreen();
  }
  frame(dt,t,point,mode) {
    this.mode=mode;
    // Rotate the jaw toward a floating lure without lifting the entire body out of the water.
    const f=this.fish;
    const aiming=mode==='lure' && (this.lurePhase==='windup'||this.lurePhase==='strike');
    const lift=aiming ? clamp3((this.field().y+f.scalePx*.27-this.lure.pos.y)/(f.scalePx*.25),0,1) : 0;
    const pitch=lift*clamp3(f.scalePx*.0011,.16,.30);
    f.surfaceRise=this.view.mode==='lure' ? (f.surfaceRise||0)+(pitch-(f.surfaceRise||0))*Math.min(1,dt*18) : 0;
    if(this.dive && this.view.mode==='lure')this.diveStep(dt,t,point,mode);
    else this.update(dt,t,point);
    // Separate depth planes keep crossing fish from cutting through one another.
    this.fish.pivot.position.z=this.index*120;
  }
  async showCatch() {
    if (!this.school.isVisible(this)) return;
    return super.showCatch();
  }
  releaseFish() {
    if (!this.school.isVisible(this)) {
      this.lurePhase='none';
      this.cast=null;
      this.landed={t:0,done:false};
      this.fish.pivot.visible=false;
      this.overlay.hidePolaroid();
      return;
    }
    super.releaseFish();
  }
  showTag(focus, names, t){
    const dead=this.condition.kind==='dead', hover=focus===this;
    const visible=this.school.isVisible(this) && this.fish.pivot.visible && !this.overlay.polaroidVisible &&
      (hover || names || t<this.announceUntil) && !(dead && hover);
    this.tag.hidden=!visible;
    if(!visible)return;
    let label=this.label;
    if(dead)label+='  ·  已饿死';
    else if(hover)label+='  ·  饱腹 '+Math.ceil(this.condition.value)+'/100  ·  '+this.condition.label;
    if(this.tag.textContent!==label)this.tag.textContent=label;
    const x=this.fish.pos.x-this.view.origin.x, y=this.fish.pos.y-this.view.origin.y;
    const half=hover?110:47;
    const top=y-this.fish.scalePx*.23-34;
    this.tag.style.transform='translate3d('+Math.round(clamp3(x,half,this.view.w-half))+'px,'+
      Math.round(top<4?y+this.fish.scalePx*.19+7:top)+'px,0) translateX(-50%)';
  }
}

class School {
  constructor(shared) {
    this.shared=shared;
    Object.assign(this,shared);
    this.allMembers=Object.keys(traitsById).map((id,i)=>new Swimmer(this,id,i));
    this.members=[];
    this.byId=Object.fromEntries(this.allMembers.map(g=>[g.species,g]));
    this.visibleSet=new Set();
    this.visibleKey='';
    this.anglers=[];
    this.epoch=0;
    this.pressed=false;
    this.time=0;
    this.nextChase=7;
    this.gesture=new GestureTracker();
    this.fx=new SplashFX();
    this.hud=new LureHud();
    this.roundState=null;
    this._gearCacheKey='';
    this._gearCache=computeGearProfile(DEFAULT_GEAR);
  }
  // The desktop work area excludes the taskbar, including a side or top taskbar.
  waterArea(){
    const a=this.view.workArea||this.view.display;
    const y=a.y+a.height*.55;
    return {x:a.x,y,w:a.width,h:a.y+a.height-y};
  }
  waterTip(){
    // Fixed rod geometry in desktop CSS pixels. Only scale down on small displays.
    const a=this.view.workArea||this.view.display;
    const scale=Math.min(1,a.width/1280,a.height/720);
    return {x:a.x+a.width-480*scale,y:a.y+a.height*.55-208*scale,side:'right'};
  }
  reelTarget(field){
    // The lure reels to the surface below the guide. The pointer is still
    // independent for gestures, setting the hook, headshakes and landing.
    return new Vector2(this.waterTip().x,field.y+9);
  }
  castTarget(x,y){
    // Match the actual screen-space click, including clicks inside the
    // edge padding used for swimming. Air clicks project onto the water.
    const w=this.waterArea();
    return new Vector2(clamp3(x,w.x,w.x+w.w-1),clamp3(y,w.y,w.y+w.h-1));
  }
  beginWaterEntry(){
    const w=this.waterArea();
    for(const g of this.members){
      const f=g.fish, b=g.swimBounds(), dir=f.faceRight?1:-1;
      const destY=g.layerY(w);
      const glide=Math.min(w.w*.12,36+Math.abs(destY-f.pos.y)*.25);
      const endX=clamp3(f.pos.x+dir*glide,b.left,b.right);
      g.dive={t:0,span:.74+.58*Math.min(1,Math.abs(destY-f.pos.y)/w.h),
        fromX:f.pos.x,fromY:f.pos.y,endX,destY,dir};
      g.wander.nextAt=0;
    }
  }
  gearProfile(){
    const raw=this.settings?.sport?.gear;
    const key=gearKey(raw);
    if(key!==this._gearCacheKey){
      this._gearCacheKey=key;
      this._gearCache=computeGearProfile(raw);
    }
    return this._gearCache;
  }
  emitSportEvent(payload){
    const round=payload?.round || this.roundState?.round;
    if(!round)return false;
    const type=payload.type;
    // Renderer never sends 'hook'; main process owns registerHook -> hook.
    if(type!=='bite' && type!=='land' && type!=='broken' && type!=='escaped' && type!=='miss')return false;
    const rs=this.roundState && this.roundState.round===round ? this.roundState : null;
    if(type==='bite'){
      if(rs?.biteSent || rs?.ended)return false;
      if(rs)rs.biteSent=true;
    }else{
      if(rs?.ended)return false;
      if(rs)rs.ended=true;
    }
    if(typeof this.api?.sportEvent==='function'){
      this.api.sportEvent({...payload,round});
      return true;
    }
    return false;
  }
  drawFx(dt){
    this.fx.draw(this.overlay,dt);
  }
  updateHud(now=Date.now()){
    this.hud.update(this.settings,this.view,this.overlay,this.gesture,this.time,now);
  }
  isVisible(target) {
    if(!target)return false;
    return this.visibleSet.has(typeof target==='string'?target:target.species);
  }
  visibleIds(s) {
    const raw=Array.isArray(s?.visibleSpecies)?s.visibleSpecies:null;
    const picked=raw?Object.keys(traitsById).filter(id=>raw.includes(id)):[];
    if(picked.length)return picked;
    return [s?.activeSpecies && this.byId[s.activeSpecies]?s.activeSpecies:'bass'];
  }
  async load() {
    await Promise.all(this.allMembers.map(async g=>{
      await g.fish.load('assets/school-rig.glb');
      await window.installFishSpecies(g.fish,g.species,three_module_exports);
      g.fish.pivot.visible=false;
      scene.add(g.fish.pivot);
    }));
    // Share the base scales among the original five rigs.
    const map=this.byId.bass.fish.mesh.material.map;
    for(const g of this.allMembers.slice(1)){
      if(g.species==='mandarin')continue;
      const m=g.fish.mesh.material;
      if(map && m.map && m.map!==map && m.map.image?.width===map.image.width && m.map.image?.height===map.image.height){
        const old=m.map;
        m.map=map; old.dispose();
        if(old.image!==map.image)old.image?.close?.();
      }
    }
  }
  arrange() {
    const area=this.view.workArea||this.view.display;
    const water=this.view.mode==='lure'?this.waterArea():null;
    const presets={
      1:[[.50,.50,1]],
      2:[[.34,.36,1],[.66,.64,-1]],
      3:[[.66,.28,-1],[.28,.50,1],[.64,.72,-1]],
      4:[[.32,.24,1],[.68,.38,-1],[.28,.62,1],[.64,.78,-1]],
      5:[[.32,.17,1],[.70,.32,-1],[.26,.49,1],[.64,.65,-1],[.35,.83,1]],
      6:[[.30,.16,1],[.70,.24,-1],[.26,.45,1],[.68,.53,-1],[.32,.76,1],[.72,.83,-1]],
    };
    this.chase=null;
    const list=this.members.slice().sort((a,b)=>a.traits.depth-b.traits.depth);
    const slots=presets[list.length];
    list.forEach((g,slot)=>{
      const f=g.fish,[x,y,dir]=slots[slot];
      g.t=this.time;
      g.dive=null;
      g.refreshLife();
      f.pos.set(area.x+x*area.width, water?g.layerY(water):area.y+y*area.height);
      f.heading=dir===1?Math.PI:0;
      f.turn=null;f.faceRight=dir===1;f.yaw3d=f.faceRight?Math.PI:0;
      f.roll=0;
      g.keepOnScreen();
      g.speed=12;
      g.resetPatrol();
      const {left,right}=g.swimBounds();
      g.wander.target.x=clamp3(f.pos.x+dir*area.width*.22,left,right);
      g.wander.nextAt=g.t+4+slot*.72;
      g.announceUntil=g.t+5.5;
      f.update(0,g.t,this.view.origin.x,this.view.origin.y,this.view.h);
      f.pivot.position.z=g.index*120;
    });
  }
  sync(next) {
    const old=this.settings, modeChanged=!old || old.mode!==next.mode;
    const changedLure=old && old.lure!==next.lure;
    const gearChanged=Boolean(old && gearKey(old.sport?.gear)!==gearKey(next.sport?.gear));
    const nextIds=this.visibleIds(next), nextKey=nextIds.join(',');
    const visibleChanged=!!old && this.visibleKey!==nextKey;
    const replaced=g=>old && old.school[g.species].id!==next.school[g.species].id;
    this.visibleKey=nextKey;
    this.visibleSet=new Set(nextIds);
    this.members=nextIds.map(id=>this.byId[id]);
    if(modeChanged || (changedLure && this.view.mode==='lure') || (gearChanged && this.view.mode==='lure') || visibleChanged){
      this.cancelActivity();
    }else{
      if(next.hidden && !old?.hidden)this.cancelPointer();
      if(this.feeder && replaced(this.feeder))this.clearFood();
      if(this.guard && replaced(this.guard))this.clearCast();
      if(this.dragging && replaced(this.dragging))this.cancelPointer();
      if(this.anglers.some(replaced)){
        for(const g of this.anglers.filter(replaced))g.lurePhase='none';
        this.anglers=this.anglers.filter(g=>!replaced(g));
        if(!this.anglers.length)this.clearCast();
      }
    }
    this.settings=next;
    this.view.mode=next.mode;
    this.hud.noteSport(next.sport);
    for(const g of this.allMembers){
      if(!this.isVisible(g)){
        g.fish.pivot.visible=false;
        g.tag.hidden=true;
        g.announceUntil=0;
      }else if(!old || visibleChanged){
        g.t=this.time;
        g.nextLifeCheck=0;
        g.fish.pivot.visible=true;
      }
      g.sync(next);
    }
    if(modeChanged){
      for(const g of this.allMembers){g.dive=null;g.breach=0;}
      if(old && next.mode==='lure'&&!visibleChanged)this.beginWaterEntry();
      if(old?.mode==='lure'&&next.mode!=='lure'){
        // Release the depth preference as soon as desktop mode resumes.
        for(const g of this.members){
          g.resetPatrol();
          const b=g.swimBounds();
          g.wander.target.y=b.top+(b.bottom-b.top)*g.traits.depth;
          g.wander.nextAt=this.time+6+g.index*.5;
        }
      }
    }
    if(visibleChanged)this.arrange();
    if(old && old.activeSpecies!==next.activeSpecies){
      const active=this.byId[next.activeSpecies];
      if(this.isVisible(active))active.announceUntil=this.time+3;
    }
    if(modeChanged){
      setIgnore(next.mode==='tease');
      if(next.mode==='feed')this.overlay.showToast('点击投食，鱼群会追逐食物  ·  右键返回巡游',3300);
      if(next.mode==='lure')this.overlay.showToast('点击水中落点  ·  按住向竿梢收线  ·  吞饵后甩鼠标刺鱼  ·  Esc 退出',4400);
    }
    this.updateHud();
  }
  recordCatch(res,info) {
    const entries=this.settings.catches;
    if(!entries.some(c=>c.file===res.file))entries.push({file:res.file,at:Date.now(),info});
  }
  renderPortrait(f,render){
    const others=this.allMembers.filter(g=>g.fish!==f).map(g=>g.fish.pivot);
    others.push(this.lure.group,this.minnow.group);
    const flags=others.map(o=>o.visible);
    try{others.forEach(o=>o.visible=false);render();}
    finally{others.forEach((o,i)=>o.visible=flags[i]);}
  }
  clearFood(){
    for(const g of this.allMembers){g.food=null;g.intent=null;}
    this.feeder=null;
    this.minnow.hide();
  }
  clearCast(){
    this.epoch++;
    this.casting=false;
    this.guard=null;this.driver=null;
    this.anglers=[];
    this.roundState=null;
    this.gesture.reset();
    this.fx.clear();
    for(const g of this.allMembers){
      g.lurePhase='none';g.breach=0;g.cast=null;g.fish.pivot.visible=this.isVisible(g);
      g.landed={t:0,done:false};
      g.inspection=null;g.lookInstead=null;g.gestureReengageUsed=false;
      if(g.fight)g.fight.speciesState=null;
    }
    this.lure.gesture='';
    this.lure.retrieveScale=this.gearProfile().retrieveScale;
    this.lure.reset();this.lure.setVisible(false);
    this.overlay.setLine(null,null);
    this.overlay.gauge();this.overlay.hidePolaroid();
  }
  cancelPointer() {
    this.pressed=false;
    this.gesture.clearPointer();
    if(this.gesture.holding)this.gesture.onUp(this.time,NaN,NaN,this.lure,this.anglers[0]?.field());
    for(const g of this.allMembers){
      g.pointer.down=false;
      g.drag.active=false;
      if(g.state==='drag'){g.setState('idle');g.resetPatrol();}
    }
    this.dragging=null;
  }
  cancelActivity(){
    this.cancelPointer();this.clearFood();this.clearCast();
    this.chase=null;
    this.overlay.hideToast();
    this.overlay.floaters.length=0;
    for(const g of this.allMembers){g.setState('idle');g.resetPatrol();}
  }
  hit(x,y,margin=6){
    for(let i=this.members.length-1;i>=0;i--){
      const g=this.members[i];
      if(g.fish.pivot.visible && g.fish.hitTest(x,y)<margin)return g;
    }
    return null;
  }
  async creditMeal(g,food){
    const prev=g.condition.value;
    const success=await this.api.feedFish(food.kind,g.species);
    if(!success || !this.isVisible(g)) return;
    const gain=Math.min(FEED_FISH[food.kind].gain,Math.max(0,100-Math.ceil(prev)));
    this.overlay.showToast(g.label+'吃下'+FEED_FISH[food.kind].label+'  ·  饱腹值 +'+gain,1750);
    g.announceUntil=g.t+1.9;
  }
  async down(x,y){
    if(!this.settings || this.overlay.polaroidVisible)return;
    this.pressed=true;
    const p=new Vector2(x,y);
    if(this.view.mode==='tease'){
      const g=this.hit(x,y);
      if(!g)return;
      g.mode='tease';
      this.chase=null;
      await g.onPointerDown(x,y);
      if(!this.isVisible(g) || !this.pressed || this.view.mode!=='tease'){
        g.drag.active=g.pointer.down=false;
        return;
      }
      if(g.drag.active)this.dragging=g;
      if(this.settings.activeSpecies!==g.species)this.api.selectFish(g.species);
      return;
    }
    if(this.view.mode==='feed'){
      if(this.feeder)return;
      const ranking=this.rankFood(p);
      if(!ranking.length)return this.overlay.showToast('没有能进食的鱼，请查看鱼群状态',2200);
      const lead=ranking[0];
      this.feeder=lead;
      lead.mode='feed';
      await lead.onPointerDown(x,y);
      if(this.feeder!==lead || !this.isVisible(lead) || this.view.mode!=='feed' || !lead.food)this.clearFood();
      return;
    }
    for(const g of this.anglers)g.pointer.down=true;
    if(this.anglers.length && !this.guard && this.lure.mode!=='cast'){
      this.gesture.onDown(this.time,x,y,this.lure,this.anglers[0].field());
    }
    if(this.casting || this.anglers.length)return;
    this.casting=true;
    const now=++this.epoch;
    const ids=this.members.filter(g=>g.condition.kind!=='dead').map(g=>g.species);
    let casts;
    try{casts=await this.api.beginSchoolCast(ids);}
    finally{if(this.epoch===now)this.casting=false;}
    if(this.epoch!==now || this.view.mode!=='lure')return;
    this.anglers=this.members.filter(g=>casts?.[g.species]?.fishId===g.settings.fish.id);
    if(!this.anglers.length)return this.overlay.showToast('暂无可咬饵的鱼，请查看鱼群状态',2300);
    const sharedRound=this.anglers.map(g=>casts[g.species]?.round).find(Boolean) || null;
    this.roundState=sharedRound ? {round:sharedRound,biteSent:false,ended:false} : null;
    this.gesture.reset();
    const to=this.castTarget(x,y);
    const start=this.waterTip();
    this.lure.setKind(this.settings.lure);
    this.lure.reset();
    this.lure.gesture='';
    this.lure.retrieveScale=this.gearProfile().retrieveScale;
    this.lure.startCast(new Vector2(start.x,start.y),to);
    this.lure.layout(this.view.origin.x,this.view.origin.y,this.view.h);
    for(const g of this.anglers){
      Object.assign(g,{cast:casts[g.species],castLure:this.settings.lure,castAge:0,reelFor:0,earlyRolled:false,
        territoryRolled:false,inspection:null,lookInstead:null,gestureReengageUsed:false,lurePhase:'out',peckTimer:1.2});
      g.pointer.down=this.pressed;
    }
  }
  move(x,y){if(this.dragging && this.isVisible(this.dragging))this.dragging.onPointerMove(x,y);}
  up(x,y){
    this.pressed=false;
    if(this.view.mode==='lure' && this.anglers.length && !this.guard && this.lure.mode!=='cast'){
      this.gesture.onUp(this.time,x,y,this.lure,this.anglers[0].field());
    }
    for(const g of this.members)if(g.pointer.down||g.drag.active)g.onPointerUp(x,y);
    this.dragging=null;
  }
  // The first mouth near a prey endpoint locks the bite. Until then faster or
  // hungrier pursuers can overtake the initial leader, without duplicating food.
  rankFood(p){
    const score=g=>g.mouthPos().distanceTo(p) / (g.traits.dash*(1.28-.006*g.condition.value));
    return this.members.filter(g=>g.condition.recovery>0)
      .sort((a,b)=>score(a)-score(b));
  }
  pursue(){
    let lead=this.feeder;
    if(!lead)return;
    const food=lead.food;
    if(!food || !this.isVisible(lead) || lead.condition.recovery===0)return this.clearFood();
    if(food.biteAt!=null)return;
    const pos=this.minnow.pos, ranking=this.rankFood(pos);
    const next=ranking[0];
    if(!next)return this.clearFood();
    const d=lead.mouthPos().distanceTo(pos);
    if(!food.entry && next!==lead && (next.mouthPos().distanceTo(pos)+14<d || next.mouthPos().distanceTo(pos)<42)){
      lead.food=null;
      this.feeder=lead=next;
      lead.food=food;
      food.windupUntil=null;
    }
    for(const g of ranking){
      if(g===lead)continue;
      const dist=g.fish.pos.distanceTo(pos);
      if(dist<550 || ranking.indexOf(g)<3){
        g.intent={dest:pos,speed:(food.windupUntil?198:114)*g.traits.dash,
          stop:g.fish.scalePx*(food.entry ? .96 : .46)+8,rate:4.7};
      }
    }
  }
  // A short, non-lethal pursuit. Smaller pets get a head start and steer away.
  socialize(t) {
    if(this.view.mode!=='tease' || this.dragging){this.chase=null;return;}
    if(!this.chase && t>=this.nextChase){
      const pairs=[];
      for(const a of this.members)for(const b of this.members){
        if(a===b || a.condition.recovery<=0 || b.condition.recovery<=0 ||
          a.fish.scalePx < b.fish.scalePx*1.12 || a.state!=='idle' || b.state!=='idle')continue;
        const d=a.fish.pos.distanceTo(b.fish.pos);
        if(d<Math.max(520,this.view.w*.5))pairs.push([a,b,d*(.75+Math.random()*.5)]);
      }
      pairs.sort((u,v)=>u[2]-v[2]);
      this.nextChase=t+13+Math.random()*14;
      if(pairs.length)this.chase={hunter:pairs[0][0],runner:pairs[0][1],end:t+3.8};
    }
    if(!this.chase)return;
    const {hunter:a,runner:b,end}=this.chase;
    if(t>end || !this.isVisible(a) || !this.isVisible(b) || a.condition.recovery<=0 || b.condition.recovery<=0 || a.state!=='idle'||b.state!=='idle'){
      this.chase=null;
      a.resetPatrol();b.resetPatrol();
      return;
    }
    const p=b.fish.pos,q=a.fish.pos,dist=p.distanceTo(q);
    a.intent={dest:p,speed:137*a.traits.dash,stop:(a.fish.scalePx+b.fish.scalePx)*.48,rate:3.4};
    if(dist<Math.max(310,a.fish.scalePx*1.8)){
      const bounds=b.swimBounds();
      const dir=p.clone().sub(q).normalize();
      let dest=p.clone().addScaledVector(dir,236);
      dest.x=clamp3(dest.x,bounds.left,bounds.right);
      dest.y=clamp3(dest.y,bounds.top,bounds.bottom);
      if(dest.distanceTo(p)<90){
        dest.x=(bounds.left+bounds.right)*.5;
        dest.y=(bounds.top+bounds.bottom)*.5;
      }
      b.intent={dest,speed:171*b.traits.dash,stop:12,rate:5.6};
    }
  }
  separate(dt){
    for(const a of this.members)for(const b of this.members){
      if(a.dive||b.dive||a.index>=b.index||!a.fish.pivot.visible||!b.fish.pivot.visible)continue;
      const dx=a.fish.pos.x-b.fish.pos.x,dy=a.fish.pos.y-b.fish.pos.y;
      const total=a.fish.scalePx+b.fish.scalePx;
      const gap=Math.hypot(dx/(.51*total),dy/(.226*total));
      if(gap>=1)continue;
      const fixed=g=>g===this.guard||g===this.feeder||g===this.dragging||g.condition.kind==='dead';
      const v=(1-gap)*Math.min(1,dt*6);
      for(const [g,sign] of [[a,1],[b,-1]]){
        if(fixed(g))continue;
        g.fish.pos.x+=sign*(dx||1)*v*.22;
        g.fish.pos.y+=sign*(dy>=0?1:-1)*v*total*.135;
        g.keepOnScreen();
      }
    }
  }
  update(dt,t,point){
    this.time=t;
    for(const g of this.members){
      g.intent=null;
      if(t>=(g.nextLifeCheck||0)){g.refreshLife();g.nextLifeCheck=t+.55;}
    }
    this.pursue();
    this.socialize(t);
    this.separate(dt);
    const done=new Set();
    if(this.anglers.length){
      this.anglers=this.anglers.filter(g=>this.isVisible(g) && g.condition.kind!=='dead');
      if(!this.anglers.length || (this.guard && !this.anglers.includes(this.guard)))this.clearCast();
    }
    if(this.guard?.lurePhase==='none')this.clearCast();
    if(this.anglers.length){
      const score=g=>g.mouthPos().distanceTo(this.lure.pos)/g.attraction();
      const ordered=this.guard?[this.guard]:this.anglers.slice().sort((a,b)=>score(a)-score(b));
      this.driver=ordered[0];
      for(const g of ordered){
        g.pointer.down=this.pressed;
        g.frame(dt,t,point,'lure');
        done.add(g);
        if(g.lurePhase==='none'){this.clearCast();break;}
        if(g.lurePhase!=='out'){this.guard=g;break;}
        this.guard=null;
      }
    }
    for(const g of this.members){
      if(done.has(g))continue;
      // Suspend other contenders while a single fish strikes or fights.
      const saved=g.lurePhase;
      g.lurePhase='none';
      g.frame(dt,t,point,g===this.feeder?'feed':'tease');
      g.lurePhase=saved;
    }
    if(this.feeder && !this.feeder.food)this.clearFood();
  }
}
