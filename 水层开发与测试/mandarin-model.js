// Siniperca chuatsi. Loft the body and articulated lower jaw from measured
// sections. The approved 1672 x 941 study supplies UV coordinates for both
// sides. All parts share the playable skeleton, in its original bind space.
window.installMandarin = async function(fish,T) {
  const texture=await new T.TextureLoader().loadAsync('assets/mandarin-pattern.png');
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const sk=fish.mesh.skeleton;
  const S=1.1798/1622;
  const X=u=>-.532+(u-26)*S, Y=v=>.223+(468-v)*S;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const sat=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{const k=sat(x);return k*k*(3-2*k)};
  function skin(fin){
    const m=new T.MeshStandardMaterial({map:texture,emissiveMap:texture,
      emissive:fin?0x808080:0x858585,color:0xd4d4d4,roughness:fin?.56:.68,
      metalness:.015,side:fin?T.DoubleSide:T.FrontSide});
    m.onBeforeCompile=shader=>{
      shader.uniforms.uDead=fish.uniforms.uDead;
      shader.fragmentShader='uniform float uDead;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.26,.60,.14)))*vec3(.94,.91,.83),uDead*.92);\n#include <opaque_fragment>');
    };
    return m;
  }
  const flesh=skin(false),rays=skin(true);
  const stations=[265,475,652,872,1090,1288,1416];
  function trunk(u){
    let i=0;
    while(i<5 && u>stations[i+1])i++;
    return [i+1,i+2,sat((u-stations[i])/(stations[i+1]-stations[i]))];
  }
  // Each u-section has its own dorsal height, belly curve and half beam.
  // The anterior lower contour follows the upper lip into the jaw hinge.
  const body=[
    [53,464,466,2],[62,455,473,23],[78,452,487,37],[105,445,503,51],
    [137,432,545,61],[180,416,578,73],[222,401,601,87],[262,386,616,99],
    [303,365,634,111],[344,340,643,119],[386,310,653,125],[425,286,662,131],
    [472,254,672,136],[513,239,680,141],[566,225,688,146],[625,216,693,148],
    [690,211,698,149],[747,211,699,148],[804,215,695,144],[853,219,688,138],
    [908,227,676,133],[970,240,659,124],[1014,249,652,116],[1062,260,646,110],
    [1117,282,628,100],[1171,315,596,88],[1212,350,571,74],[1252,375,553,63],
    [1296,387,544,54],[1338,392,540,47],[1362,389,541,39],[1391,376,558,26],
    [1420,357,578,15],[1453,336,602,2]
  ];
  const jaw=[[27,521,524,2],[32,511,535,20],[43,509,544,29],[65,515,555,40],
    [90,520,566,46],[128,526,586,57],[168,541,601,70],[210,561,612,81],
    [251,585,621,91],[285,575,627,98],[325,575,631,98],[364,572,643,67],[401,592,637,8]];
  function grid(cols,rows,sample,flip=false){
    const xyz=[],uv=[],ids=[],weights=[],index=[],fold=[];
    for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
      const v=sample(i/cols,j/rows);
      const {u,y,z,w}=v;
      const [a,b,t]=w||trunk(u);
      const extra=v.extra||0;
      xyz.push(X(u),Y(y),z*S);
      uv.push((v.tx??u)/1672,1-(v.ty??y)/941);
      ids.push(a,b,v.joint||0,0);weights.push((1-t)*(1-extra),t*(1-extra),extra,0);
      if(v.fold)fold.push(X(u+v.fold[0]),Y(y+v.fold[1]),z*S);
      if(i&&j){
        const d=i*(rows+1)+j, c=d-1,b=d-rows-1,a=b-1;
        if(flip)index.push(a,b,d,a,d,c);else index.push(a,d,b,a,c,d);
      }
    }
    const g=new T.BufferGeometry();
    for(const [key,buf,n] of [['position',xyz,3],['uv',uv,2],['skinWeight',weights,4]])
      g.setAttribute(key,new T.Float32BufferAttribute(buf,n));
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
    if(fold.length)g.morphAttributes.position=[new T.Float32BufferAttribute(fold,3)];
    g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  function loft(st,lower){
    return grid((st.length-1)*3,52,(a,b)=>{
      const h=a*(st.length-1),i=Math.min(Math.floor(h),st.length-2);
      const [u,top,base,beam]=st[i].map((v,k)=>lerp(v,st[i+1][k],h-i));
      const t=b*Math.PI*2,co=Math.cos(t),sn=Math.sin(t);
      const y=lerp(top,base,.5-.5*co);
      const side=sn<0?-1:1;
      let z=beam*sn*(1-.10*co);
      const r=Math.hypot(u-255,y-430);
      if(!lower)z+=side*11*ease((40-r)/23);
      const v={u,y,z,ty:lerp(top+Math.min(6,(base-top)*.14),base-Math.min(6,(base-top)*.14),.5-.5*co)};
      if(lower){
        v.w=[15,1,ease((u-186)/139)];
      }else if(u<560){
        v.extra=.42*ease((u-362)/75)*ease((557-u)/48)*ease((y-333)/100)*ease((657-y)/75)*Math.abs(sn);
        v.joint=z>0?18:17;
      }
      return v;
    },true);
  }
  const oldMap=fish.mesh.material.map;
  for(const [node,geo,n] of [[fish.mesh,loft(body,false),'Mandarin body'],[fish.oral,loft(jaw,true),'Mandarin jaw']]){
    node.geometry.dispose();node.material.dispose();
    node.material=flesh;node.geometry=geo;node.name=n;
    node.morphTargetDictionary={};node.morphTargetInfluences=[];
  }
  oldMap?.dispose();
  fish.gillLining?.removeFromParent();fish.gillLining=null;
  fish.upperAnchor.set(X(55),Y(466),0).applyMatrix4(sk.boneInverses[1]);
  fish.lowerAnchor.set(X(30),Y(522),0).applyMatrix4(sk.boneInverses[15]);
  function attach(name,g,m=rays){
    const part=new T.SkinnedMesh(g,m);
    part.name=name;part.frustumCulled=false;
    part.bind(sk,fish.mesh.bindMatrix);
    fish.mesh.parent.add(part);
    return part;
  }
  // Flexible paired cheeks of the oral cavity close the gap at full gape.
  const lining=new T.MeshStandardMaterial({map:texture,color:0x785146,roughness:.72,side:T.DoubleSide});
  for(const side of [-1,1])attach('Mouth lining',grid(22,8,(a,b)=>{
    const u=lerp(69+47*b,292,a), opening=Math.sin(b*Math.PI);
    const z=side*(7+64*a)*(1-.42*opening);
    return {u,y:lerp(454+130*a,550+65*a,b),z,tx:110+24*a+7*b,ty:515+8*a+13*b,
      w:[1,15,b*(1-ease((a-.42)/.45))]};
  }),lining);
  function path(points,t){
    const f=sat(t)*(points.length-1),i=Math.min(points.length-2,Math.floor(f));
    return points[i].map((v,j)=>lerp(v,points[i+1][j],f-i));
  }
  // Each fin is a ruled surface between its roots and the outermost rays.
  function fin(name,root,edge,rayCount,side=0,bone=0,fluted=false){
    return attach(name,grid(Math.max(rayCount*5,(edge.length-1)*3),9,(s,t)=>{
      const [rx,ry,rz=0]=path(root,s),[ex,ey,ez=0]=path(edge,s);
      const u=lerp(rx,ex,t),y=lerp(ry,ey,t);
      const z=side*lerp(rz,ez,t)+t*(Math.sin(s*rayCount*Math.PI*2)*2.35+Math.sin(Math.PI*s)*3.4);
      const v={u,y,z};
      if(bone){
        v.joint=bone;v.extra=.3+.70*ease(t*1.55);
        if(bone===10||bone===12)v.w=[2,3,.15];
      }
      if(fluted)v.fold=[t*(ry-ey)*.33,t*(ry-ey)*.48];
      return v;
    }));
  }
  // Individual hard tips and concave membranes of the anterior dorsal.
  const front=fin('Spiny dorsal',[[460,278],[555,241],[648,227],[759,225],[880,237],[1034,271]],
    [[470,254],[475,237],[480,248],[495,184],[496,209],[507,216],[518,216],
    [535,154],[548,130],[546,157],[553,172],[570,180],
    [598,122],[615,102],[610,133],[614,148],[631,157],
    [661,108],[680,87],[672,112],[676,132],[690,139],
    [719,101],[739,83],[730,110],[733,124],[749,134],
    [779,100],[797,83],[788,111],[792,125],[803,130],
    [831,103],[846,92],[837,115],[839,128],[851,134],
    [881,107],[893,102],[884,124],[887,137],[902,144],
    [925,123],[939,116],[931,137],[937,150],[949,156],
    [969,141],[979,136],[975,154],[981,164],[990,169],
    [1008,158],[1005,175],[1012,184],[1024,185],[1029,204],[1044,213],[1054,226],[1079,228],[1044,256]],12,0,0,true);
  fin('Dorsal fan',[[994,264],[1083,290],[1160,338],[1246,405]],
    [[994,250],[1052,242],[1100,216],[1147,185],[1181,176],[1207,179],[1234,190],[1267,211],[1298,242],[1328,284],[1345,315],[1344,341],[1331,362],[1310,372],[1252,366]],14);
  fin('Anal fan',[[1001,630],[1101,608],[1185,580],[1247,536]],
    [[1009,652],[1023,672],[1029,660],[1066,700],[1055,670],[1129,725],[1126,707],[1181,737],[1220,751],[1252,754],[1274,748],[1303,720],[1324,681],[1339,634],[1333,597],[1310,566],[1247,558]],13,0,9);
  fin('Rounded caudal',[[1355,396],[1340,466],[1355,533]],
    [[1358,391],[1410,358],[1474,312],[1513,290],[1545,279],[1570,277],[1593,284],[1613,310],[1632,355],[1641,399],[1646,449],[1644,508],[1632,571],[1614,619],[1590,649],[1565,657],[1528,654],[1484,635],[1423,589],[1358,541]],19);
  for(const side of [-1,1]){
    fin('Pectoral '+side,[[545,536,127],[544,568,124],[557,596,117]],
      [[550,537,139],[623,513,162],[707,480,182],[763,465,195],[786,467,199],[800,480,201],[799,504,198],[784,543,195],[756,581,184],[715,621,177],[675,645,156],[640,649,145],[594,627,139],[557,597,123]],13,side,side>0?12:10);
    fin('Pelvic '+side,[[531,669,34],[595,676,29]],
      [[534,685,40],[561,735,66],[602,782,83],[652,825,98],[689,844,102],[685,822,103],[699,798,100],[706,764,97],[700,735,91],[678,710,69],[607,692,40]],8,side,side>0?13:11);
  }
  const rotate=fish.rotate;
  fish.rotate=function(n,yaw=0,pitch=0,roll=0){
    if(n==='Jaw')pitch=.78*pitch+.046;
    if(n==='Anal')front.morphTargetInfluences[0]=.75*(1-sat(this.cur.dorsal))+.24*this.deadBlend;
    return rotate.call(this,n,yaw,pitch,roll);
  };
  return fish;
};
