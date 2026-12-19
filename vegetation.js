import * as THREE from 'three';
import {surface} from './surfaces.js';

// Bark and two kinds of foliage share an atlas. Generate the cutouts once,
// using an independent seed so graphics detail cannot change world placement.
function atlas(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d'),wood=surface('bark').image;
  if(wood)ctx.drawImage(wood,0,0,256,512);
  let seed=1987;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let fir=0;fir<2;fir++){
    const center=448+384*fir;
    for(let i=0;i<35;i++){
      const a=i*2.4,r=15+150*rnd()**.55;
      const x=center+Math.sin(a)*r,y=255+Math.cos(a)*r*1.32;
      ctx.strokeStyle='#92816c';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(center,256);ctx.lineTo(x,y);ctx.stroke();
      for(let j=0;j<50;j++){
        const t=rnd(),v=Math.floor(121+100*rnd()+25*t);
        ctx.fillStyle='rgb('+v+','+v+','+v+')';
        const u=center+(x-center)*t+40*(rnd()-.5),b=256+(y-256)*t+55*(rnd()-.5);
        ctx.beginPath();
        ctx.ellipse(u,b,fir?3:5+rnd()*5,10+rnd()*12,-a+rnd()*1.8-.9,0,6.2832);
        ctx.fill();
      }
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

const names=['pine','spruce','oak','broadleaf','sapling','dry','orchard','fir','krummholz','thicket'];
const pigments=[0x588149,0x4a784b,0x759544,0x73a64c,0x92af41,0x947f51,0x98aa4c,0x63934e,0x547660,0x80973f];
const V=THREE.Vector3;
function model(kind,distant){
  const p=[],uv=[],rgb=[],indices=[],normal=[];
  const evergreen=kind<2||kind===7||kind===8,bare=kind===5;
  const colour=new THREE.Color(pigments[kind]);
  const add=(v,n,c,u,t)=>{
    p.push(v.x,v.y,v.z);normal.push(n.x,n.y,n.z);rgb.push(c.r,c.g,c.b);uv.push(u,t);
  };
  function limb(a,b,lo,hi,sides){
    const up=b.clone().sub(a).normalize();
    const right=new V(0,0,1).cross(up).normalize(),front=up.clone().cross(right);
    const c=new THREE.Color(.86,.8,.72);
    for(let i=0;i<=sides;i++){
      const angle=i*6.283185/sides;
      const n=right.clone().multiplyScalar(Math.cos(angle)).addScaledVector(front,Math.sin(angle));
      const k=p.length/3;
      add(a.clone().addScaledVector(n,lo),n,c,.005+.234*i/sides,.002);
      add(b.clone().addScaledVector(n,hi),n,c,.005+.234*i/sides,.998);
      if(i)indices.push(k-2,k,k+1,k-2,k+1,k-1);
    }
  }
  function fan(pos,a,width,height,tilt,light){
    const side=new V(Math.cos(a),0,-Math.sin(a));
    const up=new V(Math.sin(a)*Math.sin(tilt),Math.cos(tilt),Math.cos(a)*Math.sin(tilt));
    const c=colour.clone().multiplyScalar(light),k=p.length/3;
    for(const i of [-1,1])for(const j of [-1,1]){
      const n=new V(side.x*i*.45,.87+j*.18,side.z*i*.45).normalize();
      add(pos.clone().addScaledVector(side,i*width).addScaledVector(up,j*height),n,c,
        (evergreen?.8125:.4375)+i*.164,.5+j*.451);
    }
    indices.push(k,k+2,k+3,k,k+3,k+1);
  }
  const orchard=kind===6, scrub=kind===9, alpine=kind===8;
  const foot=scrub?.08:orchard?.27:kind===7?.16:alpine?.35:evergreen?.29:.43;
  const high=evergreen?.99:scrub?.54:.76,base=new V(0,-.085,0);
  const bend=t=>alpine?.22*t*t:orchard?.063*Math.sin(5*t):0;
  let last=base;
  for(const f of (alpine||orchard?[.4,.7,1]:[1])){
    const top=new V(bend(f*high),f*high,0);
    limb(last,top,(kind===2?.041:.029)*(1-.75*Math.max(0,last.y/high)),.007+.023*(1-f),distant?4:8);
    last=top;
  }
  const rows=evergreen?(distant?5:8):(distant?3:4);
  for(let j=0;j<rows;j++){
    const t=j/(rows-1),y=foot+t*(high-foot-.02);
    const amount=distant?2:evergreen?6:5;
    for(let i=0;i<amount;i++){
      const a=i*6.283/amount+j*2.399;
      const length=(evergreen?(kind===1?.182:kind===7?.315:alpine?.213:.24)*(1-t*.92):(scrub?.39-.21*t:orchard?.39-.24*t:.27-.18*t))*(1+.17*Math.cos(i+5*j));
      const origin=new V(bend(y),y,0);
      const end=new V(bend(y)+Math.sin(a)*length,y+(evergreen?-.048:.14+.04*Math.sin(i*5+j)),Math.cos(a)*length);
      if(!distant||bare)limb(origin,end,evergreen?.006:.015,.002,3);
      if(bare){
        if(!distant)for(const side of [-1,1])limb(end,end.clone().add(new V(.054*side,.085,.036*Math.sin(a))),.004,.001,3);
        continue;
      }
      const center=origin.lerp(end,distant?.2:.83);
      const radius=evergreen?.058+length*.62:scrub?.32:orchard?.234:kind===2?.211:.178;
      fan(center,a,radius*(distant?1.78:1),radius*.97,distant?0:evergreen?-1.02:.51*Math.sin(a),.63+t*.76);
      if(!distant&&(!evergreen||(i+j)%2===0))fan(center,a+1.57,radius*.94,radius*.74,.42,.83+t*.64);
    }
  }
  const g=new THREE.BufferGeometry();
  for(const [key,values] of Object.entries({position:p,normal,color:rgb,uv}))g.setAttribute(key,new THREE.Float32BufferAttribute(values,key==='uv'?2:3));
  g.setIndex(indices);g.name=names[kind]+(distant?'-far':'');
  return g;
}

export function nursery(w,capacity){
  const map=atlas();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,map,alphaTest:.37});
  // Double-sided leaf fans use a common skylight normal on either side.
  mat.onBeforeCompile=s=>{
    s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.x+=.006*max(position.y-.23,0.)*sin(breeze+instanceMatrix[3].x*.48+position.y*4.);`);
    s.uniforms.breeze=w.quality==='low'?{value:0}:w.waterClock;
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      if(vMapUv.x>.25&&!gl_FrontFacing)normal=-normal;`);
  };
  const stock=names.map((name,i)=>{
    const batch=w.natureBatch(model(i,false),0xffffff,capacity,true);
    batch.material=mat;batch.userData.far=model(i,true);
    return batch;
  });
  return (type,x,y,z,height,width=height)=>{
    const n=w.terrainNoise(x,z,103);
    const colour=new THREE.Color().setHSL(.12+n*.17,.21,.74+n*.22);
    w.natureInstance(stock[type],x,y,z,width,height,width,(n-.5)*.1,6.28*n,0,colour);
  };
}
