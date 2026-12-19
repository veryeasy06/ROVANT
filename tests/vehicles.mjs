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
const {RoyalVehicle}=await import('../vehicles.js');
const names=new Set();
for(let id=0;id<7;id++){
  for(const slope of [0,.75]){
    const terrain={getTerrainHeight:(x,z)=>150-z*slope,playerBlocked:()=>false};
    const car=new RoyalVehicle(new Scene(),terrain,0,0,id);
    const driver={position:new Vector3()};
    names.add(car.name);
    assert.equal(car.wheels.length,car.name==='Royal'?6:4);
    if(car.trim){
      car.setDistance(120**2);
      assert.ok(!car.trim.visible&&car.wheels.every(w=>!w.fine.visible&&w.far.visible));
      car.setDistance(98**2);
      assert.ok(!car.trim.visible);
      car.setDistance(75**2);
      assert.ok(car.trim.visible&&car.wheels.every(w=>w.fine.visible&&!w.far.visible));
    }
    car.enter(driver);
    for(let i=0;i<600;i++)car.update(.04,{x:0,y:1});
    assert.ok(car.speed<=car.maxSpeed&&car.maxSpeed<=40);
    if(slope)assert.equal(car.position.z,0);
    else assert.ok(car.speed>20&&car.position.z<0);
    if(!slope)for(const {hub,wheel,radius} of car.wheels){
      assert.ok(Math.abs(hub.position.y-radius)<1e-8);
      assert.ok(Math.abs(wheel.rotation.x*radius-car.position.z)<1e-7);
    }
    car.exit(driver);
    assert.equal(driver.inVehicle,false);
  }
}
assert.equal(names.size,7);
console.log('Seven models passed speed, slope and exit checks.');
