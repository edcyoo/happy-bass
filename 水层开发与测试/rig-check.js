(async () => {
  // Render the actual rig of each lure using the game's camera, lighting and materials.
  try {
    const sleep = n => new Promise(r => setTimeout(r,n));
    for(let n=0;n<200 && !document.body.dataset.ready;n++) await sleep(50);
    const {lure,renderer,scene,THREE:T,camera} = window.__pet;
    const groups = [
      ['经典拟饵', [['jig-paddle-tail','铅头钩 + T尾'],['jig-curly-tail','铅头钩 + 卷尾'], ['minnow','米诺'],['wacky','面条虫'],['vib','VIB']]],
      ['水面与泳层', [['frog','雷蛙'],['popper','波爬'],['pencil','铅笔'],['swimbait','大型泳饵']]],
      ['金属与复合钓组', [['spoon','亮片'],['spinner','旋转亮片'],['chatter','胡须佬'],['texas','德州钓组']]]
    ];
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=1920;canvas.height=1040;
    const text=(s,x,y,sz,weight=500,color='#162f36',align='left')=>{
      ctx.font=weight+' '+sz+'px "Microsoft YaHei UI", sans-serif';
      ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(s,x,y);
    };
    ctx.fillStyle='#f4f1ea';ctx.fillRect(0,0,1920,1040);
    ctx.fillStyle='#123d42';ctx.fillRect(0,0,1920,108);
    text('开心鲈鲈   /   路亚增强版',60,69,33,650,'#fff9ee');
    text('拟饵盒     ·     13 款游戏内模型',1860,67,25,500,'#abe2d4','right');
    const c=camera.clone(),rendered=[],source=renderer.domElement;
    const saved=scene.children.map(s=>[s,s.visible]);
    for(const [obj] of saved) if(!obj.isLight && obj!==lure.group)obj.visible=false;
    for(const [r,[group,items]] of groups.entries()){
      const y=108+r*303, w=1816/items.length;
      text('0'+(r+1),60,y+52,24,600,'#a96836');
      text(group,111,y+52,25,650);
      ctx.fillStyle='#cfcabf';ctx.fillRect(58,y+70,1804,1);
      for(const [col,[id,label]] of items.entries()){
        const x=52+w*(col+.5);
        lure.setKind(id);lure.reset();lure.setVisible(true);
        lure.pos.set(500,420);lure.mode='fall';lure.floatY=420;
        lure.gesture='steady';
        const arg={holding:true,anchor:new T.Vector2(1000,415),originX:0,originY:0,viewH:900,bottomY:900,surfaceY:0,onHop(){},onSplash(){}};
        for(let j=0;j<18;j++)lure.update(1/60,j/60,arg);
        lure.angle=0;lure.layout(0,0,900);
        if(lure._fx)lure._fx.group.visible=false;
        lure.group.updateMatrixWorld(true);
        const box = new T.Box3();let count=0;
        lure.group.traverseVisible(o=>{
          if(!o.isMesh)return;
          count++;o.geometry.computeBoundingBox();
          box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
        });
        const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),lp=lure.linePoint();
        if(lure.kind!==id||!count||size.x<8||!Number.isFinite(lp.x+lp.y+size.x+size.y))throw Error(id+' invalid '+size.toArray());
        const wide=Math.max(size.x*1.14,size.y*2.28),high=wide*source.height/source.width;
        c.left=center.x-wide/2;c.right=center.x+wide/2;c.top=center.y+high/2;c.bottom=center.y-high/2;
        c.updateProjectionMatrix();renderer.render(scene,c);
        const scale=Math.min((w-65)/wide,167/high);
        ctx.drawImage(source,x-wide*scale/2,y+160-high*scale/2,wide*scale,high*scale);
        const bytes=ctx.getImageData(x-w/2+12,y+75,w-24,169).data;
        let pixels=0;
        for(let k=0;k<bytes.length;k+=4)if(bytes[k]<211 || bytes[k+1]<207 || bytes[k+2]<203)pixels++;
        if(pixels<180)throw Error(id+' blank image');
        rendered.push([id,count,pixels]);
        text(label,x,y+272,24,600,'#184c51','center');
        if(col){ctx.fillStyle='#dedad2';ctx.fillRect(x-w/2,y+103,1,160)}
      }
    }
    for(const [obj,visible] of saved)obj.visible=visible;
    lure.setVisible(false);
    canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:99;object-fit:contain;background:#f4f1ea';
    document.body.appendChild(canvas);
    await sleep(1600);
    const gpuError=renderer.getContext().getError();
    return {ok:rendered.length===13&&!gpuError,gpuError,rendered};
  }catch(e){return {ok:false,error:String(e),stack:e.stack};}
})()
