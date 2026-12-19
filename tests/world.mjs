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
const {spawnFleet}=await import('../vehicles.js');
const {LootManager}=await import('../inventory.js');
const {EnemyManager}=await import('../enemies.js');
const {WEAPON_CATALOG}=await import('../weapons.js');

// Physics tests do not rasterize the procedural textures.
const ctx=new Proxy({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createRadialGradient:()=>ctx
},{get:(obj,key)=>obj[key]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
assert.equal(Object.keys(WEAPON_CATALOG).length,25);
for(const quality of ['low','medium','high']){
  const scene=new Scene();
  const w=new IslandWorld(scene,quality);
  assert.deepEqual(w.mapBounds,{minX:-4000,maxX:4000,minZ:-4000,maxZ:4000});
  assert.equal(w.settlements.length,22);
  assert.equal(w.bridges.length,12);
  assert.equal(new EnemyManager(scene,w).bots.length,35);
  const loot=new LootManager(scene,w);
  const counts=new Map();
  for(const {house:b,position:p} of loot.crates){
    const x=p.x-b.x,z=p.z-b.z;
    assert.ok(Math.abs(x*Math.cos(b.r)-z*Math.sin(b.r))<b.width/2);
    assert.ok(Math.abs(x*Math.sin(b.r)+z*Math.cos(b.r))<b.depth/2);
    counts.set(b,(counts.get(b)||0)+1);
  }
  for(const b of w.editBuildings){
    assert.ok(counts.get(b)>=3&&counts.get(b)<=5);
    const gate=b.gate,o=gate.collider.obb;
    const inside=new Vector3(o.x-2*o.sn,b.y,o.z-2*o.c);
    const outside=new Vector3(o.x+2*o.sn,b.y,o.z+2*o.c);
    const blocked=()=>w.playerBlocked(o.x,o.z,b.y,.34,1.8,.38,inside.x,inside.z);
    w.updateDoors(.05,inside);
    assert.equal(w.nearestDoor===gate,true);
    assert.ok(blocked());
    gate.open=true;
    w.updateDoors(.6,inside);
    assert.ok(!blocked());
    let y=b.y;
    for(let t=0;t<=b.depth/2+4;t+=.15){
      const x=b.x+o.sn*t,z=b.z+o.c*t;
      const h=w.playerSupport(x,z,y,.38);
      assert.ok(Math.abs(h-y)<=.39&&!w.playerBlocked(x,z,h,.34,1.8,.38,x-o.sn*.15,z-o.c*.15),
        quality+' entrance '+b.id);
      y=h;
    }
    gate.open=false;
    w.updateDoors(.6,inside);
    assert.ok(blocked());
    inside.y+=1.5;
    outside.y+=1.5;
    for(let i=1;i<=6;i++){
      assert.ok(w.damageDoor(inside,outside.clone()));
      assert.equal(gate.hits,i);
      assert.equal(!!gate.collider.disabled,i===6);
    }
  }
  for(const b of w.bridges){
    let last;
    for(let t=-25;t<=b.len+25;t+=.5){
      const x=b.ax+b.dx*t,z=b.az+b.dz*t;
      const y=w.getTerrainHeight(x,z);
      assert.ok(!w.playerBlocked(x,z,y,.34,1.8,.38,x-.5*b.dx,z-.5*b.dz));
      if(last!==undefined)assert.ok(Math.abs(y-last)<.38);
      last=y;
    }
  }
  const fleet=spawnFleet(scene,w);
  assert.equal(new Set(fleet.map(v=>v.zone)).size,w.settlements.length);
  assert.equal(new Set(fleet.map(v=>v.name)).size,7);
  for(const car of fleet){
    const driver={position:new Vector3()};
    const start=car.position.clone();
    car.enter(driver);
    for(let i=0;i<20;i++)car.update(.04,{x:0,y:1});
    assert.ok(car.position.distanceTo(start)>1,quality+' parking '+car.name+' '+car.zone);
    car.exit(driver);
    assert.equal(driver.inVehicle,false);
  }
  console.log(quality,w.editBuildings.length,'homes,',loot.crates.length,'loot items,',fleet.length,'vehicles, 12 bridges passed.');
}
