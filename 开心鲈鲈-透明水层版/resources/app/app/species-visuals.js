// Species built in bind space, on the supplied bass skeleton. No network resources.
(() => {
  'use strict';
  const species = {
    smallmouth: { index: 1, depth: .97, head: .93, width: .97, tail: 1.02, neck: .94, gape: .77 },
    salmon:     { index: 2, depth: .76, head: .73, width: .84, tail: 1.00, neck: .66, gape: .78 },
    culter:     { index: 3, depth: .665, head: .63, width: .57, tail: 1.08, neck: .55, gape: .72 },
    snakehead:  { index: 4, depth: .615, head: .59, width: .98, tail: .74, neck: .91, gape: .91 }
  };
  const lerp = (a,b,t) => a + (b-a)*t;
  function ease(lo,hi,x) {
    const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
    return t*t*(3-2*t);
  }
  function profile(points,x) {
    for (let i=2;i<points.length;i+=2) {
      if (x<=points[i]) return lerp(points[i-1],points[i+1],Math.max(0,(x-points[i-2])/(points[i]-points[i-2])));
    }
    return points[points.length-1];
  }
  const back=[-.25,.367,-.16,.382,-.09,.388,.005,.38,.10,.366,.18,.346,.255,.315,.312,.290,.37,.281,.415,.286,.46,.297];
  const belly=[-.25,.072,-.16,.069,-.09,.067,-.02,.066,.08,.076,.15,.092,.24,.12,.32,.153,.37,.16,.41,.157,.45,.144];

  // The mouth, lining and gill tissues use the exact same bind-space warp as the body.
  function shape(point,s) {
    const {x,y,z}=point;
    const head=1-ease(-.355,-.07,x);
    const nose=1-ease(-.54,-.367,x);
    const tail=ease(.405,.607,x);
    const fork=Math.min(1,Math.abs(y-.22)/.124);
    const neck=ease(.18,.395,x);
    let depth=lerp(lerp(lerp(s.depth,s.head,head),s.neck,neck),s.tail,tail);
    let width=lerp(s.width,1,tail);
    let cy=.22;
    let xx=x;
    if(s.index===1){
      // Short jaw, high shoulder, and a shallow caudal notch.
      xx+=.035*nose*(1-.24*ease(.23,.31,y))-.012*(1-fork)*tail;
      cy+=.008*(1-ease(-.1,.32,x))-.012*nose;
      depth+=.085*(1-ease(.04,.24,Math.abs(x+.13)));
    }else if(s.index===2){
      // Mature sockeye. Arched shoulder, tapered peduncle and slightly hooked jaws.
      cy+=.018*(1-ease(.04,.32,Math.abs(x+.11)))-.008*head;
      depth+=.12*(1-ease(.06,.29,Math.abs(x+.125)))*ease(.164,.31,y);
      xx+=.012*nose-.058*tail*(1-fork);
      cy+=.021*nose*nose*(1-ease(.204,.258,y));
      width*=1-.13*head;
    }else if(s.index===3){
      // Culter. Project the lower jaw and raise the snout above the eye line.
      const lower=1-ease(.193,.247,y);
      cy+=.074*nose*nose-.008*head+.014*(1-ease(.02,.26,Math.abs(x-.024)));
      xx+=nose*(.031-.041*lower)-.092*tail*(1-fork);
      cy+=tail*(y-.22)*.075;
      width*=1-.12*head;
    }else{
      // Northern snakehead. Broad, low head, cylindrical trunk and paddle tail.
      width*=1+.22*head+.18*neck*(1-tail);
      depth+=.105*ease(.085,.31,x)*(1-tail);
      cy+=.01*head-.006*nose;
      xx+=tail*(.035*(1-fork)-.064*fork*fork);
      xx-=.01*nose;
    }
    let yy=y;
    // The three non-bass species have newly constructed, ray-supported fins.
    if(s.index!==1 && x>-.17 && x<.35){
      const ceiling=profile(back,x), floor=profile(belly,x);
      if(yy>ceiling) yy=ceiling+(yy-ceiling)*.048;
      if(x>.075 && yy<floor) yy=floor+(yy-floor)*.047;
    }
    point.set(xx,cy+(yy-.22)*depth,z*width);
    return point;
  }
  function warpMesh(mesh,s,T,skin) {
    const geometry=mesh.geometry;
    const pos=geometry.attributes.position;
    const p=new T.Vector3();
    if(skin) geometry.setAttribute('aSpeciesPoint',pos.clone());
    for(let i=0;i<pos.count;i++){
      shape(p.fromBufferAttribute(pos,i),s);
      pos.setXYZ(i,p.x,p.y,p.z);
    }
    pos.needsUpdate=true;
    if(skin && s.index!==1){
      delete geometry.morphAttributes.position;
      mesh.morphTargetInfluences=[];
      mesh.morphTargetDictionary={};
    }
    // Preserve the artist's smoothed normals across split UV islands.
    const normal=geometry.attributes.normal;
    if(normal){
      for(let i=0;i<normal.count;i++){
        const x=pos.getX(i), tail=ease(.38,.58,x);
        p.fromBufferAttribute(normal,i);
        p.y/=lerp(s.depth,s.tail,tail);
        p.z/=lerp(s.width,1,tail);
        p.normalize();
        normal.setXYZ(i,p.x,p.y,p.z);
      }
      normal.needsUpdate=true;
    }
    geometry.boundingBox=geometry.boundingSphere=null;
  }

  // Each pair of adjacent rays is connected by a thin, corrugated membrane.
  // Blend the same trunk bones as the skin under the roots, including during U-turns.
  const stations=[-.245,1,-.18,2,-.018,3,.145,4,.301,5,.393,6,.475,7];
  function fin(fish,s,T,bottom,from,to,sweep,rays,outline,pigment,rim){
    const positions=[],colors=[],weights=[],joints=[],indices=[];
    const cols=rays*4, rows=6;
    const p=new T.Vector3(), base=new T.Color(pigment), edge=new T.Color(rim);
    const c=new T.Color(), sign=bottom?-1:1;
    for(let i=0;i<=cols;i++){
      const u=i/cols,x=lerp(from,to,u);
      const ray=.5+.5*Math.cos(i*Math.PI*.5);
      const width=profile(outline,u);
      let ix=2;
      while(ix<stations.length-2 && x>stations[ix]) ix+=2;
      const next=ease(stations[ix-2],stations[ix],x);
      for(let j=0;j<=rows;j++){
        const t=j/rows;
        const vx=x+sweep*t*(.88+.12*u);
        const vy=profile(bottom?belly:back,vx);
        shape(p.set(vx,vy,0),s);
        p.y+=sign*lerp(-.016,width*(.92+.08*ray),t);
        p.z=.0026*Math.sin(Math.PI*i*.5)*Math.sin(t*2.6)+.003*Math.sin(8*u)*t;
        positions.push(p.x,p.y,p.z);
        c.copy(base).lerp(edge,.16*t+.31*ray*t+.42*t**5);
        c.multiplyScalar(.56+.34*t+.18*ray);
        colors.push(c.r,c.g,c.b);
        joints.push(stations[ix-1],stations[ix+1],0,0);
        weights.push(1-next,next,0,0);
        if(i && j){
          const k=i*(rows+1)+j;
          indices.push(k-rows-2,k-1,k,k-rows-2,k,k-rows-1);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.55});
    m.onBeforeCompile=shader=>{
      shader.uniforms.uDead=fish.uniforms.uDead;
      shader.fragmentShader='uniform float uDead;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.37,.35,.31),uDead*.6);');
    };
    const flap=new T.SkinnedMesh(g,m);
    flap.frustumCulled=false;
    flap.name=bottom?'Anal membrane':'Dorsal membrane';
    flap.bind(fish.mesh.skeleton,fish.mesh.bindMatrix);
    fish.mesh.parent.add(flap);
  }
  function addFins(fish,s,T){
    const make=(...args)=>fin(fish,s,T,...args);
    if(s.index===2){
      make(false,-.065,.092,.061,13,[0,0,.08,.088,.18,.095,.47,.065,.76,.046,.94,.041,1,0],0x58262a,0xbe7557);
      make(false,.29,.337,.019,5,[0,0,.22,.02,.54,.029,.88,.027,1,0],0x67262a,0xc47666);
      make(true,.165,.281,.058,11,[0,0,.18,.072,.34,.07,.85,.039,1,0],0x5b292c,0xc08066);
    }else if(s.index===3){
      make(false,.062,.168,.078,10,[0,0,.11,.094,.27,.08,.85,.027,1,0],0x475665,0x9cabb4);
      make(true,.093,.288,.063,22,[0,0,.095,.056,.18,.053,.59,.034,.93,.022,1,0],0x765947,0xdaa983);
    }else if(s.index===4){
      make(false,-.205,.421,.047,45,[0,0,.027,.024,.10,.042,.35,.051,.69,.055,.89,.06,.963,.054,1,0],0x18251f,0xa69961);
      make(true,.037,.402,.047,31,[0,0,.09,.024,.30,.035,.78,.052,.935,.045,1,0],0x273128,0xb2985f);
    }
  }
  function adaptHead(fish,s,T){
    const skel=fish.mesh.skeleton;
    const inverse=name=>skel.boneInverses[skel.bones.indexOf(fish.joints.get(name).bone)];
    const head=inverse('Head'), jaw=inverse('Jaw'), bind=head.clone().invert();
    fish.upperAnchor.copy(shape(new T.Vector3(-.512,.232,0),s)).applyMatrix4(head);
    fish.lowerAnchor.copy(shape(new T.Vector3(-.514,.222,0),s)).applyMatrix4(jaw);
    const point=new T.Vector3();
    fish.gillLining.traverse(node=>{
      if(!node.geometry)return;
      const pos=node.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        shape(point.fromBufferAttribute(pos,i).applyMatrix4(bind),s).applyMatrix4(head);
        pos.setXYZ(i,point.x,point.y,point.z);
      }
      pos.needsUpdate=true;
    });
    const rotate=fish.rotate;
    fish.rotate=function(name,yaw,pitch,roll){
      if(name==='Jaw'||name==='Throat')pitch*=s.gape;
      else if(name==='GillL'||name==='GillR')yaw*=s.gape;
      return rotate.call(this,name,yaw,pitch,roll);
    };
  }
  function fitInteraction(fish,s,T){
    const bones=['Head','Shoulder','Spine01','Spine02','Spine03','Peduncle','Caudal'].map(k=>fish.joints.get(k).bone);
    const radii=[.052*s.head,.152*s.head,.16*s.depth,.149*s.depth,.099*s.depth,.067*s.neck,.071*s.tail,.095*s.tail];
    const tip=new T.Vector3(.599,.22,0).applyMatrix4(fish.mesh.skeleton.boneInverses[7]);
    const p=new T.Vector3();
    const standard=fish.hitTest;
    // A tapered centre line follows the animated bones in screen space. It keeps
    // the empty area above a narrow flank available to desktop applications.
    fish.hitTest=function(x,y){
      if(!this.ready || !Number.isFinite(this.viewH)) return standard.call(this,x,y);
      const px=this.scalePx/1.1798;
      let ax=this.pos.x+this.mouthOffset.x,ay=this.pos.y+this.mouthOffset.y;
      let distance=Infinity;
      for(let i=1;i<=bones.length;i++){
        if(i===bones.length)bones[i-1].localToWorld(p.copy(tip));
        else bones[i].getWorldPosition(p);
        const bx=this.originX+p.x, by=this.originY+this.viewH-p.y;
        const vx=bx-ax, vy=by-ay;
        const t=Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy+1e-6)));
        const d=Math.hypot(x-ax-t*vx,y-ay-t*vy)-px*lerp(radii[i-1],radii[i],t);
        distance=Math.min(distance,d);
        ax=bx;
        ay=by;
      }
      return distance;
    };
    const fins=fish.mesh.parent.children.filter(obj=>obj.isSkinnedMesh && obj!==fish.mesh && obj!==fish.oral);
    if(!fins.length)return;
    const original=fish.posedBounds;
    fish.posedBounds=function(){
      const bounds=original.call(this);
      for(const fin of fins){
        for(let i=0;i<fin.geometry.attributes.position.count;i++){
          bounds.expandByPoint(fin.getVertexPosition(i,p).applyMatrix4(fin.matrixWorld));
        }
      }
      return bounds;
    };
  }

  // Keep the original texture's eyes, lips, scale detail, lighting and death treatment.
  // The pattern is evaluated in undeformed bind coordinates so it follows the skin.
  const pigment = `
    float y = p.y;
    float sideMask = smoothstep(.012,.045,abs(p.z));
    float flankMask = smoothstep(.18,.34,u)*(1.-smoothstep(.80,.91,u));
    float ped = smoothstep(.67,.87,u);
    float h = (y-.222)*(1.+.72*ped);
    float pale = 1.-smoothstep(-.14,-.006,h);
    float cap = smoothstep(.012,.16,h);
    float finMask = clamp(max(smoothstep(.845,.90,u),vGoldRegions.y+vGoldRegions.z+vGoldRegions.w+vGoldDorsal.x+vGoldDorsal.y),0.,1.);
    float eyeR = length(vec3((p.x+.408)/.021,(y-.288)/.024,(abs(p.z)-.056)/.034));
    float eyeMask = 1.-smoothstep(.72,1.17,eyeR);
    float lips = (1.-smoothstep(-.51,-.44,p.x))*softBand(y,.217,.051);
    float dapple = filmNoise(vec2(24.*u,44.*y)+seed*25.);
    float grain2 = filmNoise(vec2(u*134.,y*147.)+seed*7.);
    float crease = softBand(h,-.003+.004*sin(u*10.),.004)*flankMask;
    vec3 pigment;
    vec3 finColor;
    if (uSpecies < 1.5) {
      // Bronze with irregular vertical bars and radiating cheek marks.
      vec3 bronze = mix(vec3(.45,.223,.057),vec3(.39,.293,.098),seed);
      pigment=mix(bronze,vec3(.81,.657,.348),pale);
      pigment=mix(pigment,vec3(.065,.068,.020),cap);
      float cut = u*13.7 + .53*sin(y*24.+u*16.+seed*6.) + .23*dapple+.08*grain2;
      float bars = (1.-smoothstep(.08,.34,abs(fract(cut)-.5))) * flankMask;
      bars*=smoothstep(-.105,.026,h+.059*(dapple-.5));
      float cheeks=softBand(y,.274-(p.x+.402)*.75,.014)+softBand(y,.286-(p.x+.408)*.31,.013);
      cheeks*=smoothstep(-.411,-.384,p.x)*(1.-smoothstep(-.313,-.216,p.x));
      pigment*=1.-clamp(.87*bars+.6*cheeks,0.,.84);
      pigment*=.72+.45*dapple;
      finColor=mix(vec3(.105,.047,.014),vec3(.50,.232,.066),pale+.19);
    } else if (uSpecies < 2.5) {
      // Sockeye spawning colours, dark green head and red flanks.
      float mask = smoothstep(.227,.26,u+h*.17+.032*(dapple-.5));
      vec3 moss=mix(vec3(.077,.124,.052),vec3(.016,.043,.028),cap);
      moss=mix(moss,vec3(.41,.395,.194),pale*.88);
      vec3 red=mix(vec3(.63,.030,.022),vec3(.86,.088,.042),seed);
      red=mix(red,vec3(.131,.025,.019),cap);
      red=mix(red,vec3(.785,.415,.260),pale*.91);
      pigment=mix(moss,red,mask);
      pigment*=.89+.18*dapple;
      finColor=mix(vec3(.071,.035,.026),vec3(.295,.058,.042),pale*.8);
    } else if (uSpecies < 3.5) {
      // Cool, tightly packed silver scales and a dark blue dorsal line.
      pigment=mix(vec3(.39,.508,.61),vec3(.68,.68,.62),pale);
      pigment=mix(pigment,vec3(.025,.082,.134),smoothstep(-.023,.121,h));
      pigment+=vec3(.048,.089,.13)*softBand(h,.008+.011*sin(8.*u),.02);
      pigment*=.83+.26*grain2;
      finColor=mix(vec3(.080,.115,.143),vec3(.42,.231,.126),pale*.85);
    } else {
      // Broken dark blotches, irregular pale edges and a black post-orbital stripe.
      vec2 field=vec2(12.8*u+2.9*y,16.*y)+vec2(11.3,3.4)*seed;
      float mottles=filmNoise(field+vec2(.46*dapple,.15*sin(u*23.)));
      float fieldValue= .65*mottles+.22*dapple+.13*grain2;
      vec3 bark=mix(vec3(.108,.111,.055),vec3(.185,.144,.077),seed);
      bark=mix(bark,vec3(.014,.021,.016),cap);
      bark=mix(bark,vec3(.324,.319,.208),pale);
      float patternMask=smoothstep(.169,.239,u)*(1.-smoothstep(.812,.90,u));
      float dark=smoothstep(.412,.552,fieldValue);
      float border=softBand(fieldValue,.392,.049);
      pigment=bark+vec3(.16,.137,.057)*border*patternMask;
      pigment=mix(pigment,vec3(.009,.014,.011),dark*patternMask*.95);
      float cheek = softBand(y,.284-(p.x+.408)*.306,.016)+.7*softBand(y,.252-(p.x+.408)*.476,.013);
      pigment*=1.-.83*min(cheek,1.)*(1.-smoothstep(.18,.33,u));
      finColor=mix(vec3(.014,.021,.017),vec3(.21,.145,.06),smoothstep(.33,.74,dapple)*.72);
    }
    pigment=mix(pigment,finColor,finMask*.96);
    pigment*=1.-.27*crease;
    float reliefMask = mix(.46,1.,sideMask*flankMask);
    float value = clamp(.4+light*1.57,.35,1.38);
    pigment*=mix(value,.42+.68*value,reliefMask);
    pigment*=mix(1.02,.89,uWild);
    pigment*=.92+.16*grain2;
    // Staggered scale rims follow the body through turns. Fade the pattern
    // before it becomes sub-pixel on small desktop pets.
    vec2 plates=vec2(u*85.,(y-.012*sin(5.*u))*114.);
    float focus=1.-smoothstep(.32,.90,max(fwidth(plates.x),fwidth(plates.y)));
    plates.x+=.5*mod(floor(plates.y),2.);
    vec2 localUV=fract(plates);
    float edgeArc=localUV.x-.68+.39*pow(abs(localUV.y-.5)*2.,2.);
    float seam=softBand(edgeArc,0.,.096);
    float rimGlow=softBand(edgeArc,-.151,.085);
    float flake=mote(floor(plates)+vec2(12.,seed));
    float cover=focus*flankMask*sideMask*(1.-finMask);
    pigment*=1.+cover*(.19*(flake-.5)-.28*seam+.11*rimGlow);
    pigment+=cover*vec3(.036,.044,.049)*rimGlow*flake;
    vec3 eyeTexture=scales;
    if (uSpecies<1.5) eyeTexture=mix(scales,vec3(.75,.103,.016)*value,.76*smoothstep(.29,.47,eyeR)*(1.-smoothstep(.56,.73,eyeR)));
    diffuseColor.rgb=mix(pigment,scales,.065*finMask+.34*lips);
    diffuseColor.rgb=mix(diffuseColor.rgb,eyeTexture,eyeMask);
  `;
  function coat(fish,s) {
    const material=fish.mesh.material;
    const original=material.onBeforeCompile;
    material.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer);
      shader.uniforms.uSpecies={value:s.index};
      shader.vertexShader='attribute vec3 aSpeciesPoint;\n'+shader.vertexShader.replace('vSkinPoint=position;', 'vSkinPoint=aSpeciesPoint;');
      const frag=shader.fragmentShader;
      const a=frag.indexOf('diffuseColor.rgb *= mix(vec3(1.12)');
      const b=frag.indexOf('// A surface-only death finish',a);
      if(a<0||b<0) throw new Error('Unexpected skin shader');
      shader.fragmentShader='uniform float uSpecies;\n'+frag.slice(0,a)+pigment+frag.slice(b);
    };
    material.customProgramCacheKey=()=>'river-species-v1';
    material.needsUpdate=true;
  }
  window.installFishSpecies=function(fish,id,THREE){
    if(id==='mandarin')return window.installMandarin(fish,THREE).then(f=>{fitInteraction(f,{head:1,depth:1.1,neck:.94,tail:1.08},THREE);return f;});
    const s=species[id];
    if(!s || fish.mesh.geometry.attributes.aSpeciesPoint) return fish;
    warpMesh(fish.mesh,s,THREE,true);
    warpMesh(fish.oral,s,THREE,false);
    adaptHead(fish,s,THREE);
    addFins(fish,s,THREE);
    fitInteraction(fish,s,THREE);
    coat(fish,s);
    return fish;
  };
})();
