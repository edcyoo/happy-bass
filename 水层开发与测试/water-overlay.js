// World space, CSS pixels. No water fill, scene texture, backdrop or tint.
// Draw behind the existing bite cues, tension meter and bubble outlines.
function paintFishingWater(overlay,view,water,t,tip,end,tension,inFlight){
  const c=overlay.ctx, y=water.y, x0=water.x, x1=x0+water.w;
  const stroke=(ink,width)=>{
    c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  };
  c.save();
  c.translate(-view.origin.x,-view.origin.y);
  c.globalCompositeOperation='destination-over';
  c.lineJoin='round';c.lineCap='round';
  const TAU=Math.PI*2;
  // The rod and guides never follow the cursor or the force on the line.
  {
    const span=x1-tip.x+4;
    const bend=(y-tip.y)*.16;
    const lift=(y-tip.y)*.64;
    const rodY=u=>tip.y-3-bend*4*u*(1-u)+lift*u;
    const rodX=u=>tip.x+u*span;
    // Fine graphite blank, tapering toward the tip, with ceramic line guides.
    for(const u of [0,.095,.23,.41,.64,.91]){
      const w=2.1+u*2.6,x=rodX(u),py=rodY(u);
      c.beginPath();
      c.ellipse(x,py+w*1.25,w*.8,w*1.06,0,0,TAU);
      stroke('rgba(31,37,40,.95)',1.35);
      stroke('rgba(255,255,255,.68)',2.5);
      c.beginPath();c.moveTo(x-w,py);c.lineTo(x+w,py);
      stroke('#ac895a',2.65+u*4);
    }
    c.beginPath();
    c.moveTo(tip.x,rodY(0)-1);
    c.quadraticCurveTo(rodX(.5),rodY(0)-2*bend+lift*.5-2,rodX(1),rodY(1)-3.4);
    c.lineTo(rodX(1),rodY(1)+3.4);
    c.quadraticCurveTo(rodX(.5),rodY(0)-2*bend+lift*.5+2,tip.x,rodY(0)+1);
    c.closePath();c.fillStyle='#31353b';c.fill();
    stroke('rgba(255,255,255,.72)',1.4);
  }
  if(end){
    const load=Math.max(0,Math.min(1,tension||0));
    const sy=tip.y,dy=end.y-sy;
    // Evaluate the same curve at the surface as we use to draw the line.
    const slack=-(1-load)*Math.min(23,Math.abs(dy)*.077);
    const lineX=u=>tip.x+(end.x-tip.x)*u+2*slack*u*(1-u);
    c.beginPath();c.moveTo(tip.x,sy);
    c.quadraticCurveTo((tip.x+end.x)*.5+slack,sy+dy*.5,end.x,end.y);
    stroke('rgba(255,255,255,.92)',1);
    stroke('rgba(14,25,31,.59)',2.25);
    if(!inFlight&&end.y>=y&&dy>.1){
      const x=lineX((y-sy)/dy);
      for(let i=0;i<2;i++){
        const age=(t*.66+i*.5)%1;
        c.globalAlpha=(1-age)*.96;
        c.beginPath();c.ellipse(x,y,8+age*40,1.5+age*4,0,0,TAU);
        stroke('rgba(255,255,255,.97)',1.28);stroke('rgba(20,32,37,.56)',2.3);
      }
      c.globalAlpha=1;
    }
  }
  // A narrow two-tone contour remains visible against light or dark wallpaper.
  c.beginPath();
  for(let x=x0;x<=x1+8;x+=8){
    const z=y+1.15*Math.sin(x*.021-t*1.36)+.67*Math.sin(x*.049+t*1.93);
    if(x===x0)c.moveTo(x,z);else c.lineTo(x,z);
  }
  stroke('rgba(255,255,255,.82)',1.25);
  stroke('rgba(22,29,34,.46)',2.9);
  c.restore();
}
