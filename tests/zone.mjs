import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {HALF_SIZE} from '../atlas.js';
registerHooks({resolve(name,context,next){
  return name==='three'?{shortCircuit:true,url:new URL('../vendor/build/three.module.min.js',import.meta.url).href}:next(name,context);
}});
const {Scene}=await import('three');
const {SafeZone}=await import('../safezone.js');
for(let trial=0;trial<32;trial++){
  const scene=new Scene(),zone=new SafeZone(scene);
  zone.update(89.999);
  for(const x of [-HALF_SIZE,HALF_SIZE])for(const z of [-HALF_SIZE,HALF_SIZE])
    assert(!zone.isOutside({x,z}));
  assert(zone.mesh.scale.x*Math.cos(Math.PI/128)>Math.SQRT2*HALF_SIZE);
  for(let i=0;i<720;i++){
    const prev=zone.center.clone(),r=zone.radius;
    zone.update(1);
    assert(prev.distanceTo(zone.center)+zone.radius<=r+1e-7);
    assert.equal(zone.ring.scale.x,zone.radius);
    assert.equal(zone.mesh.position.z,zone.center.y);
  }
  assert.equal(zone.radius,40);assert.equal(zone.stage,7);
  assert(!zone.isOutside({x:zone.center.x,z:zone.center.y}));
  assert(zone.isOutside({x:zone.center.x+41,z:zone.center.y}));
  zone.dispose();assert.equal(scene.children.length,0);
}
console.log('32 full rounds: all map corners safe, stages nested, radius 40 m at end');
