import * as THREE from 'three';
import {surface} from './surfaces.js';

// Use a real sky as cloud cover. Keep the solar disk fixed to the light,
// independent of the slow azimuthal drift of the clouds.
export function daylight(){
  const sky=surface('day');
  sky.wrapT=THREE.ClampToEdgeWrapping;
  const mat=new THREE.MeshBasicMaterial({
    side:THREE.BackSide,map:sky,fog:false,depthWrite:false,toneMapped:false
  });
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      float elevation = max(0.,vMapUv.y-.5);
      vec3 cloud = texture2D(map,vec2(vMapUv.x,.5+elevation)).rgb;
      float cover = smoothstep(.24,.94,cloud.r) * smoothstep(.003,.049,elevation);
      vec3 sky = mix(vec3(.47,.71,.94),vec3(.021,.165,.58),1.-exp(-10.*elevation));
      diffuseColor.rgb = mix(sky,mix(vec3(.52,.66,.83),vec3(1.,.99,.97),cloud.g),cover*.90);
    `);
  };
  return mat;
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
