// Clip complementary half-planes in map space before projecting onto terrain.
// Established roads and bridge decks take priority over rural links.
function outside(poly,planes){
  if(planes.some(f=>poly.every(p=>f(p)<=1e-7)))return [poly];
  const pieces=[];
  for(const f of planes){
    const cut=[],inside=[];
    let a=poly.at(-1),u=f(a);
    for(const b of poly){
      const v=f(b);
      if((u<0)!==(v<0)){
        const t=u/(u-v),cross=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        cut.push(cross);inside.push(cross);
      }
      (v<0?cut:inside).push(b);
      a=b;u=v;
    }
    if(cut.length>=3)pieces.push(cut);
    poly=inside;
    if(poly.length<3)break;
  }
  return pieces;
}

function footprint(r){
  const extra=r.bridge||r.connector?0:1;
  const u=([x,z])=>(x-r.ax)*r.dx+(z-r.az)*r.dz;
  const v=([x,z])=>(x-r.ax)*r.dz-(z-r.az)*r.dx;
  return [p=>u(p)+extra,p=>r.len+extra-u(p),p=>r.width/2+v(p),p=>r.width/2-v(p)];
}

export function linkSurfaces(w,emit){
  const nodes=new Map(),bounds=new Map(),claimed=new Set();
  const disks=w.junctions.map(j=>{
    const n=Math.ceil(Math.PI*24),h=j.radius*Math.cos(Math.PI/n);
    const planes=Array.from({length:n},(_,i)=>{
      const angle=(i+.5)*2*Math.PI/n,s=Math.sin(angle),c=Math.cos(angle);
      return ([x,z])=>h-(x-j.x)*c-(z-j.z)*s;
    });
    return {j,planes};
  });
  function paint(r,x,z,polys,cap=false){
    const nearby=w.roadCandidates(x,z).filter(other=>other!==r&&w.roadProjection(other,x,z).d<other.width/2+7);
    const masks=[];
    for(const other of nearby){
      if(other.connector&&!claimed.has(other)&&!cap)continue;
      if(!bounds.has(other))bounds.set(other,footprint(other));
      masks.push(bounds.get(other));
    }
    for(const {j,planes} of disks)if(Math.hypot(x-j.x,z-j.z)<j.radius+7)masks.push(planes);
    for(const m of masks){
      polys=polys.flatMap(poly=>outside(poly,m));
      if(!polys.length)return;
    }
    for(const poly of polys){
      const points=poly.map(([a,b])=>{
        const edge=!cap&&Math.abs(Math.abs((a-r.ax)*r.dz-(b-r.az)*r.dx)-4.1)<.035;
        const clear=edge&&!nearby.some(o=>w.roadProjection(o,a,b).d<o.width/2+1.35);
        return [a,b,clear?2.25:.93];
      });
      emit(points);
    }
  }
  for(const r of w.roads){
    if(!r.connector)continue;
    const n=Math.ceil(r.len/3),lateral=[-4.5,-4.1,-3.95,0,3.95,4.1,4.5];
    const row=t=>lateral.map(a=>[r.ax+t*r.dx+a*r.dz,r.az+t*r.dz-a*r.dx]);
    let prev=row(0);
    for(let j=1;j<=n;j++){
      const next=row(j*r.len/n),t=(j-.5)*r.len/n;
      const polys=lateral.slice(1).map((_,k)=>[prev[k],next[k],next[k+1],prev[k+1]]);
      paint(r,r.ax+t*r.dx,r.az+t*r.dz,polys);
      prev=next;
    }
    for(const t of [0,r.len]){
      const x=r.ax+r.dx*t,z=r.az+r.dz*t;
      nodes.set(x.toFixed(3)+','+z.toFixed(3),[x,z]);
    }
    claimed.add(r);
  }
  // A single round fillet per unique endpoint. Clip it against every
  // incoming carriageway so straight joins produce no extra triangles.
  for(const [x,z] of nodes.values()){
    const rim=i=>[x+4.5*Math.cos(i*Math.PI/8),z-4.5*Math.sin(i*Math.PI/8)];
    paint(null,x,z,Array.from({length:16},(_,i)=>[[x,z],rim(i),rim(i+1)]),true);
  }
}
