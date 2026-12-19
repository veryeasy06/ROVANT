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
    // Keep opaque mountain silhouettes farther than the skydome radius.
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\ngl_Position.z=gl_Position.w;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      float elevation = max(0.,vMapUv.y-.5);
      vec3 cloud = texture2D(map,vec2(vMapUv.x,.5+elevation)).rgb;
      float cover = smoothstep(.102,.72,cloud.r) * smoothstep(.003,.049,elevation);
      vec3 sky = mix(vec3(.47,.76,1.),vec3(.012,.205,.75),1.-exp(-16.*elevation));
      diffuseColor.rgb = mix(sky,mix(vec3(.52,.66,.83),vec3(1.,.99,.97),cloud.g),cover*.97);
    `);
  };
  return mat;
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
  const shade=w.natureBatch(new THREE.PlaneGeometry(),0x121b0c,n);
  const cvs=document.createElement('canvas');cvs.width=cvs.height=64;
  const ctx=cvs.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'#000a');gradient.addColorStop(.64,'#0006');gradient.addColorStop(1,'#0000');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  shade.material.map=new THREE.CanvasTexture(cvs);
  shade.material.depthWrite=false;shade.material.transparent=true;
  for(const {x,y,z} of points){
    const k=.82+w.terrainNoise(x,z,28)*.48;
    w.plant(x<0?2:3,x,y,z,8.5*k,10*k);
    w.natureInstance(shade,x-.88,y+.055,z-.54,9*k,7*k,1,-Math.PI/2);
    w.natureObstacle(x,y-.36,z,.31*k,5.92*k);
  }
}
