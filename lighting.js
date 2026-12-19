import * as THREE from 'three';

// Stabilise in the two LIGHT-space axes, not by rounding world X/Z.
export function sunRig(world){
  const {sun,quality,scene}=world;
  const hd=quality==='high'||quality==='ultra';
  if(hd){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
    const ctx=canvas.getContext('2d'),source=world.sky.material.map.image;
    if(source){
      ctx.drawImage(source,0,0,256,128);
      ctx.fillStyle='#505744';ctx.fillRect(0,64,256,64);
      const env=new THREE.CanvasTexture(canvas);
      env.mapping=THREE.EquirectangularReflectionMapping;
      env.colorSpace=THREE.SRGBColorSpace;
      scene.environment=env;
    }
  }
  sun.castShadow=quality!=='low';
  const radius=quality==='ultra'?123:hd?89:46;
  const size=quality==='ultra'?4096:hd?2560:1024;
  sun.shadow.mapSize.set(size,size);
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,bottom:-radius,top:radius,near:200,far:1150});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.000038;sun.shadow.normalBias=.026;
  const axis=world.sunVector.clone().normalize();
  const right=new THREE.Vector3().crossVectors(sun.up,axis).normalize();
  const up=new THREE.Vector3().crossVectors(axis,right);
  const unit=2*radius/size;
  const snap=v=>Math.round(v/unit)*unit;
  world.followSun=pos=>{
    const origin=sun.target.position.copy(pos);
    for(const dir of [right,up,axis]){
      const n=origin.dot(dir);origin.addScaledVector(dir,snap(n)-n);
    }
    sun.position.copy(origin).add(world.sunVector);
  };
}

// Low-end contact shading is independent of the depth atlas.
export function contactPatch(){
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#07060999');g.addColorStop(.54,'#120f103c');g.addColorStop(1,'#0000');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.96,.76),new THREE.MeshBasicMaterial({
    map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }));
  m.rotation.x=-Math.PI/2;
  m.position.y=.05;
  return m;
}

// One shared soft grounding decal. Moving vehicles inherit the bank of
// the wheel plane. The contact patch stays independent of the depth pass.
export function fleetOcclusion(fleet,patch){
  for(const car of fleet){
    const shade=patch.clone();
    shade.position.y=.079;
    shade.scale.set(3.58,car.model[1]*1.67,1);
    car.mesh.add(shade);
  }
}
