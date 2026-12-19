// Run with Node 24. Use the browser build of Three.js and a canvas stub for
// physics, not for assessing rendering quality.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(name,ctx,next){
  return name==='three'?{shortCircuit:true,url:new URL('../vendor/build/three.module.min.js',import.meta.url).href}:next(name,ctx);
}});
const {Scene,Vector3}=await import('three');
const {IslandWorld}=await import('../world.js');
const {PlayerController,CHARACTERS}=await import('../player.js');
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createRadialGradient:()=>ctx},
  {get:(obj,k)=>obj[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const scene=new Scene(),w=new IslandWorld(scene,'medium');
const p=new PlayerController(scene,CHARACTERS[0]);
const step=(x,y,n)=>{
  for(let i=0;i<n;i++){
    p.update(1/60,{x,y},w,null);
    p.rig.root.updateMatrixWorld(true);
    for(const joint of [p.rig.leftLeg,p.rig.rightLeg,p.rig.weaponMount,p.rig.headGroup])assert.ok(joint.matrixWorld.elements.every(Number.isFinite));
    assert.ok(Number.isFinite(p.position.y));
  }
};
p.position.set(0,w.getTerrainHeight(0,24)+.22,24);
step(0,0,30);
const y=p.position.y;
p.jump();step(0,0,15);
assert.ok(p.position.y>y+.3);
step(0,0,90);
assert.ok(p.isGrounded);
p.isSprinting=true;step(0,1,25);p.isSprinting=false;
p.isCrouching=true;step(1,0,30);p.isCrouching=false;
p.isProne=true;step(-1,0,30);p.isProne=false;
p.isAiming=true;step(0,-1,20);
assert.ok(p.position.z<24);
console.log('Jump, landing, sprint, strafe, crouch, prone and aiming transforms OK');
const checkEdges=()=>{
  let edges=0;
  for(const {p,n,cx,cz} of w.terrainTiles.values()){
    const east=w.terrainTiles.get([cx+500,cz].join(','));
    const south=w.terrainTiles.get([cx,cz+500].join(','));
    for(let i=0;i<=n;i++){
      if(east){assert.equal(p.getY(i*(n+1)+n),east.p.getY(i*(n+1)));edges++;}
      if(south){assert.equal(p.getY(n*(n+1)+i),south.p.getY(i));edges++;}
    }
  }
  assert.ok(edges>0);
  return edges;
};
for(const [x,z] of [[0,24],[417,-1115],[2670,-940],[-2650,1340],[0,24]]){
  const pos=new Vector3(x,w.renderedHeight(x,z)+2,z);
  for(let i=0;i<17;i++)w.updateStreaming(pos,true);
  assert.equal(w.terrainPending,0);
  assert.ok(Math.abs(pos.y-w.renderedHeight(x,z)-2)<.001);
  console.log(x,z,w.tileMeshes.size,'tiles',checkEdges(),'edge heights matched');
}
