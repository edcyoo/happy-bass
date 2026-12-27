// Re-index only the large skinned mesh. Every surviving vertex keeps its original
// UV, rig weights and all four morph deltas, including hard edges around the fins.
const fs = require('node:fs'), path = require('node:path');
const { MeshoptSimplifier: opt } = require('meshoptimizer');
const source = path.resolve(__dirname,'../resources/app/app/assets/bass-rig.glb');
const target = path.resolve(__dirname,'../开心鲈鲈-透明水层版/resources/app/app/assets/school-rig.glb');
const file = fs.readFileSync(source);
const end = 20 + file.readUInt32LE(12);
const json = JSON.parse(file.subarray(20,end)), bin = file.subarray(end+8);
const data = json.bufferViews.map(v=>bin.subarray(v.byteOffset,v.byteOffset+v.byteLength));
const view = (i,T)=>new T(data[i].buffer,data[i].byteOffset,data[i].length/T.BYTES_PER_ELEMENT);
async function reduce(){
  await opt.ready;
  const idx=view(5,Uint32Array), pos=view(0,Float32Array), uv=view(2,Float32Array);
  const [small,err]=opt.simplifyWithAttributes(idx,pos,3,uv,2,[.028,.028],null,24000*3,.004);
  const [remap,count]=opt.compactMesh(small);
  console.log('triangles',small.length/3,'relative error',err,'vertices',count);
  for (let k of [0,1,2,3,4,6,7,8,9]){
    const a=json.accessors[k], v=a.bufferView, src=data[v], stride=src.length/a.count;
    const dst=Buffer.alloc(count*stride);
    for(let i=0;i<remap.length;i++)if(remap[i]<count)src.copy(dst,remap[i]*stride,i*stride,(i+1)*stride);
    a.count=count; data[v]=dst;
    if (a.min || a.max) {
      const vals=view(v,Float32Array);
      for (let n=0;n<3;n++) {
        let lo=Infinity,hi=-Infinity;
        for (let j=n;j<vals.length;j+=3) {lo=Math.min(lo,vals[j]);hi=Math.max(hi,vals[j]);}
        if(a.min)a.min[n]=lo;if(a.max)a.max[n]=hi;
      }
    }
  }
  const ia=json.accessors[5];
  data[5]=Buffer.from(small.buffer,small.byteOffset,small.byteLength);
  ia.count=small.length; if(ia.max)ia.max=[count-1];
  let cursor=0;
  data.forEach((d,i)=>{Object.assign(json.bufferViews[i],{byteOffset:cursor,byteLength:d.length});cursor+=d.length;});
  json.buffers[0].byteLength=cursor;
  let s=Buffer.from(JSON.stringify(json));
  s=Buffer.concat([s,Buffer.alloc((-s.length)&3,32)]);
  const header=Buffer.from(file.subarray(0,20)),binHeader=Buffer.from(file.subarray(end,end+8));
  header.writeUInt32LE(28+s.length+cursor,8);header.writeUInt32LE(s.length,12);binHeader.writeUInt32LE(cursor,0);
  fs.writeFileSync(target,Buffer.concat([header,s,binHeader,...data]));
}
reduce();
