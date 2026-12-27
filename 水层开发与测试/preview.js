(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  for(let i=0;i<100&&!window.__pet;i++)await wait(100);
  const p=window.__pet, s=p.school,{w,h}=p.view;
  window.petAPI.patchSettings({visibleSpecies:['bass','smallmouth','salmon','culter','snakehead','mandarin']});
  for(let i=0;i<200&&s.members.length!==6;i++)await wait(20);
  // Pause only this test instance, and render its six actual meshes at preview size.
  s.settings.hidden=true;
  document.body.style.background='radial-gradient(ellipse at 36% -18%,#377e86 0%,#175463 32%,#0f394a 66%,#0a2536 100%)';
  const layer=document.createElement('canvas');
  layer.width=w;layer.height=h;layer.style.cssText='position:absolute;inset:0;pointer-events:none';
  document.body.insertBefore(layer,document.getElementById('gl'));
  const c=layer.getContext('2d');
  c.scale(w/1920,h/1040);
  let seed=3457;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<65;i++){
    const x=rand()*1700-100,d=rand()*450+205, width=rand()*74+10;
    const grad=c.createLinearGradient(0,0,0,d);
    grad.addColorStop(0,'rgba(175,249,236,'+(rand()*.043)+')');
    grad.addColorStop(1,'rgba(210,251,247,0)');
    c.fillStyle=grad;
    c.beginPath();c.moveTo(x,0);c.lineTo(x+width,0);c.lineTo(x+width-d*.4,d);c.lineTo(x-d*.63,d);c.fill();
  }
  for(let i=0;i<1000;i++){
    c.fillStyle='rgba(185,235,230,'+(.04+rand()*.22)+')';
    c.beginPath();c.arc(rand()*1920,rand()*1040,rand()**3*1.9+.2,0,2*Math.PI);c.fill();
  }
  c.fillStyle='#f1faf6';c.font='bold 43px Microsoft YaHei UI';c.fillText('开心鲈鲈',78,84);
  c.fillStyle='#96d7d1';c.font='25px Microsoft YaHei UI';c.fillText('透明水层版',282,81);
  c.fillStyle='#b9d6d6';c.textAlign='right';c.font='21px Microsoft YaHei UI';c.fillText('鱼种放大预览    /    实际运行时背景透明',1842,79);
  c.strokeStyle='rgba(194,238,230,.25)';c.beginPath();c.moveTo(78,118);c.lineTo(1842,118);c.stroke();
  const layout=[[490,243,550,1,380],[1430,243,510,-1,380],[490,538,635,1,676],[1430,538,600,-1,676],[490,833,603,1,980],[1430,833,538,-1,980]];
  for(const [i,g] of s.members.entries()){
    const [x,y,len,dir,ly]=layout[i],f=g.fish;
    g.tag.hidden=true;
    f.pos.set(x*w/1920+p.view.origin.x,y*h/1040+p.view.origin.y);
    f.setScale(len*w/1920);
    f.turn=null;f.faceRight=dir===1;f.yaw3d=dir===1?Math.PI:0;
    f.heading=f.yaw3d+(i===2?-.06:.09);f.setPose({dorsal:.98,mouth:.018,pecSpread:.26,tailAmp:.075});
    if(g.species==='bass')f.setAppearance({seed:.26,tone:2,age:.65},false);
    for(let j=0;j<12;j++)f.update(.025,j*.025,p.view.origin.x,p.view.origin.y,h);
    f.pivot.position.z=i*120;
    c.font='500 26px Microsoft YaHei UI';c.textAlign='center';
    c.fillStyle='#e4f1ef';c.fillText(g.label,x+10,ly);
    c.fillStyle=g.traits.color;c.beginPath();c.arc(x-c.measureText(g.label).width*.5-10,ly-10,5,0,Math.PI*2);c.fill();
  }
  p.renderer.render(p.scene,p.camera);
  for(let i=0;i<3;i++)await new Promise(resolve=>requestAnimationFrame(resolve));
  return {size:[w,h]};
})()
