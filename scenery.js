import * as THREE from 'three';

// Bake the daylight gradient and layered cloud noise once, off the frame loop.
export function daylight(world){
  const w=1536,h=512,rgba=new Uint8Array(w*h*4);
  const smooth=(a,b,x)=>world.smooth(a,b,x);
  for(let j=0;j<h;j++){
    const y=Math.sin((j/h-.5)*Math.PI);
    const v=1-Math.exp(-3.45*Math.max(0,y));
    const bottom=[176,220,255],top=[27,108,215];
    const fade=smooth(.04,.2,y)*(1-smooth(.57,.86,y));
    for(let i=0;i<w;i++){
      let cloud=0;
      if(fade>0){
        const noise=(s,t,k)=>{
          const x=i/w*s,z=y*t;
          return x>s-1?THREE.MathUtils.lerp(world.terrainNoise(x,z,k),
            world.terrainNoise(x-s,z,k),smooth(s-1,s,x)):world.terrainNoise(x,z,k);
        };
        const f=noise(21,12,51)*.44+noise(51,31,72)*.27+noise(103,64,37)*.17+
          noise(207,109,18)*.08+noise(427,204,6)*.04;
        cloud=fade*(.28*smooth(.53,.69,f)+.59*smooth(.63,.8,f));
      }
      const k=(j*w+i)*4;
      for(let c=0;c<3;c++)rgba[k+c]=THREE.MathUtils.lerp(bottom[c]+(top[c]-bottom[c])*v,250+c*2,cloud);
      rgba[k+3]=255;
    }
  }
  const tex=new THREE.DataTexture(rgba,w,h);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.minFilter=tex.magFilter=THREE.LinearFilter;
  tex.wrapS=THREE.RepeatWrapping;tex.needsUpdate=true;
  return tex;
}

// Individual leaves share a single cut-out texture across all canopy clusters.
export function leafCard(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=192;
  const ctx=canvas.getContext('2d');
  let seed=6579;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let i=0;i<410;i++){
    const a=rand()*6.283,r=rand()**.68*86*(.87+.13*Math.cos(a*7));
    const x=96+Math.sin(a)*r,y=96+Math.cos(a)*r;
    const val=Math.floor(125+rand()*83+(180-y)*.23);
    ctx.fillStyle='rgb('+val+','+val+','+val+')';
    ctx.beginPath();ctx.ellipse(x,y,3+rand()*4,6+rand()*7,-a+rand()-.5,0,Math.PI*2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

export function plantShadeTrees(w){
  // Cluster branches and leaf fans into spatial batches, including on low quality.
  const anchors=[[-9.8,15.5],[12.3,9.4],[-18,-11],[12,-24],[-52,18],[63,15],
    [-76,-16],[45,-24],[22,44],[-16,54],[-19,-75],[34,-63]];
  const points=[];
  for(const town of w.settlements){
    for(const [u,v] of anchors.slice(0,town.urban?12:6)){
      const x=town.x+u,z=town.z+v;
      if(!w.natureClear(x,z,1.8)||w.isNearRoad(x,z,1.9)||w.isNearBuildings(x,z,.2))continue;
      if(w.facilities.some(f=>Math.abs(x-f.x)<f.w/2+3&&Math.abs(z-f.z)<f.d/2+3))continue;
      const y=w.renderedHeight(x,z);
      if(y>5)points.push({x,y,z});
    }
  }
  const n=points.length;
  const bark=w.natureBatch(new THREE.CylinderGeometry(.55,1,1,8),0x614231,n*6,true);
  const fans=w.natureBatch(new THREE.PlaneGeometry(),0xffffff,n*20,true);
  fans.material.map=leafCard();fans.material.alphaTest=.44;
  const shade=w.natureBatch(new THREE.PlaneGeometry(),0x121b0c,n);
  const cvs=document.createElement('canvas');cvs.width=cvs.height=64;
  const ctx=cvs.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'#000a');gradient.addColorStop(.64,'#0006');gradient.addColorStop(1,'#0000');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  shade.material.map=new THREE.CanvasTexture(cvs);
  shade.material.depthWrite=false;shade.material.transparent=true;
  for(const {x,y,z} of points){
    const k=.82+w.terrainNoise(x,z,28)*.48;
    w.natureInstance(bark,x,y+2.7*k,z,.32*k,5.95*k,.32*k);
    w.natureInstance(shade,x-.88,y+.055,z-.54,9*k,7*k,1,-Math.PI/2);
    w.natureObstacle(x,y-.36,z,.31*k,5.92*k);
    for(let i=0;i<5;i++){
      const a=i*2.4+x,dx=Math.sin(a),dz=Math.cos(a),r=i===4?.24:1.82;
      const h=4.48+i*.72;
      const tilt=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0,1,0),new THREE.Vector3(dx*r,1.65,dz*r).normalize()));
      w.natureInstance(bark,x+dx*r*k*.5,y+(h-.85)*k,z+dz*r*k*.5,.14*k,Math.hypot(r,1.7)*k,.14*k,tilt.x,tilt.y,tilt.z);
      for(let j=0;j<4;j++){
        const b=a+j*1.61;
        const color=new THREE.Color().setHSL(.235+.033*Math.cos(b),.6,.265+i*.037+.035*j);
        w.natureInstance(fans,x+k*(dx*r+.53*Math.cos(b)),y+k*(h+.46*Math.sin(b)),z+k*(dz*r+.57*Math.sin(b)),
          k*(4.6-.22*j),k*3.5,1,-.4-.31*j,b,.18*Math.sin(b),color);
      }
    }
  }
}
