// Run with Node 22+ from the repository root. Use the same bundled Three as the browser.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({
  resolve(specifier,context,next){
    if(specifier==='three')return {shortCircuit:true,url:new URL('../vendor/build/three.module.min.js',import.meta.url).href};
    return next(specifier,context);
  }
});
const {createWeaponMesh,WEAPON_CATALOG}=await import('../weapons.js');
assert.equal(Object.keys(WEAPON_CATALOG).length,25);
for(const id of Object.keys(WEAPON_CATALOG))for(const optic of [0,2,4,6]){
  const group=createWeaponMesh(id,optic);
  const mesh=group.getObjectByName(id);
  assert(mesh?.isMesh&&group.getObjectByName('muzzleFlash')?.position.z<0);
  mesh.geometry.computeBoundingSphere();
  assert(mesh.geometry.boundingSphere.radius>0&&mesh.geometry.boundingSphere.radius<1.2);
  for(const attr of Object.values(mesh.geometry.attributes))assert(attr.array.every(Number.isFinite));
}
console.log('25 weapon models × 4 optic states OK');
