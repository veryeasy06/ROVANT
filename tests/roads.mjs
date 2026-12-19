// Run with Node 22+ from the repository root. Use the same bundled Three as the browser.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({
  resolve(specifier,context,next){
    if(specifier==='three')return {shortCircuit:true,url:new URL('../vendor/build/three.module.min.js',import.meta.url).href};
    return next(specifier,context);
  }
});
const {Scene,Vector3}=await import('three');
const {IslandWorld}=await import('../world.js');

// Physics tests do not rasterize the procedural textures.
const ctx=new Proxy({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createRadialGradient:()=>ctx
},{get:(obj,key)=>obj[key]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const scene=new Scene(),w=new IslandWorld(scene,'medium');
const seen=new Map();
let triangles=0,samples=0;
for(const {obj} of w.streamEntries){
  if(obj.name!=='RuralLink')continue;
  const g=obj.geometry,p=g.attributes.position,idx=g.index.array;
  for(let i=0;i<idx.length;i+=3){
    const a=[idx[i],idx[i+1],idx[i+2]].map(j=>[p.getX(j),p.getZ(j)]);
    const x=a.reduce((s,v)=>s+v[0]/3,0),z=a.reduce((s,v)=>s+v[1]/3,0);
    triangles++;
    for(const r of w.roadCandidates(x,z)){
      if(r.connector)continue;
      const u=(x-r.ax)*r.dx+(z-r.az)*r.dz,v=(x-r.ax)*r.dz-(z-r.az)*r.dx;
      assert(!(u>.001&&u<r.len-.001&&Math.abs(v)<r.width/2-.001),'Overlap at '+[x,z]);
    }
    for(const j of w.junctions)assert(Math.hypot(x-j.x,z-j.z)>j.radius*.999);
    const key=Math.floor(x/8)+','+Math.floor(z/8);
    if(!seen.has(key))seen.set(key,[]);
    seen.get(key).push(a);
  }
}
assert(triangles>10000);
// Sample off-grid so points on shared triangle edges do not double count.
for(const r of w.roads.filter(r=>r.connector)){
  for(let t=.37;t<r.len;t+=3.7)for(const d of [-4.21,-1.12,.94,4.27]){
    const x=r.ax+t*r.dx+d*r.dz,z=r.az+t*r.dz-d*r.dx;
    if(w.roadCandidates(x,z).some(k=>!k.connector&&w.roadProjection(k,x,z).d<k.width/2+1.1))continue;
    if(w.junctions.some(j=>Math.hypot(x-j.x,z-j.z)<j.radius+.1))continue;
    let hits=0;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      for(const tri of seen.get((Math.floor(x/8)+i)+','+(Math.floor(z/8)+j))||[]){
        const test=tri.map(([u,v],k)=>{const [m,n]=tri[(k+1)%3];return (x-u)*(n-v)-(z-v)*(m-u)});
        if(test.every(q=>q>=0)||test.every(q=>q<=0))hits++;
      }
    }
    assert.equal(hits,1,'Asphalt coverage at '+[x,z]);
    samples++;
  }
}
console.log(triangles,'triangles and',samples,'off-axis samples passed');
