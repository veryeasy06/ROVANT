
import * as THREE from 'three';
import { WEAPON_CATALOG, createWeaponMesh } from './weapons.js';

const LOOT_POOL = [
  { type: 'weapon', id: 'ar', label: 'بندقية هجومية' },
  { type: 'weapon', id: 'smg', label: 'رشاش سريع' },
  { type: 'weapon', id: 'sniper', label: 'قناصة الصقر' },
  { type: 'weapon', id: 'shotgun', label: 'شوزن مدمر' },
  { type: 'medkit', amount: 1, label: 'حقيبة إسعاف' },
  { type: 'shield', amount: 40, label: 'درع ملكي +40' },
  { type: 'ammo', amount: 45, label: 'صندوق ذخيرة +45' }
];

const supplies=[...LOOT_POOL.slice(4),{type:'mag',level:1,label:'مخزن موسّع'},
  ...[2,4,6].map(level=>({type:'scope',level,label:'منظار ×'+level})),
  ...Object.entries({bag:'حقيبة',helmet:'خوذة',armor:'سترة واقية'}).flatMap(([type,label])=>
    [1,2,3].map(level=>({type,level,label:label+' • '+level})))];
const guns=Object.values(WEAPON_CATALOG).map(w=>({type:'weapon',id:w.id,label:w.name}));

function model(item){
  if(item.type==='weapon')return createWeaponMesh(item.id);
  const g=new THREE.Group();
  const color=[0xd49643,0x759570,0x3995ae,0xad77d6][item.level||0]||0x6098aa;
  function piece(geo,x,y,z,paint=color){
    const part=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:paint}));
    part.position.set(x,y,z);g.add(part);return part;
  }
  if(item.type==='helmet'){
    piece(new THREE.SphereGeometry(.27,14,8,0,Math.PI*2,1e-4,1.84),0,0,0);
    piece(new THREE.BoxGeometry(.38,.08,.09),0,.03,-.21,0x212632);
  }else if(item.type==='scope'){
    piece(new THREE.CylinderGeometry(.08,.1,.44,12),0,0,0,0x252e38).rotation.x=Math.PI/2;
    piece(new THREE.SphereGeometry(.083,10,6),0,0,-.22,0x46c4da);
  }else if(item.type==='ammo'){
    for(let i=-2;i<=2;i++)piece(new THREE.CapsuleGeometry(.042,.2,3,7),i*.09,0,0,0xd6a041);
  }else if(item.type==='mag'){
    piece(new THREE.BoxGeometry(.12,.38,.17),0,0,0,0x40454b).rotation.x=.2;
  }else if(item.type==='medkit'){
    piece(new THREE.BoxGeometry(.4,.28,.24),0,0,0,0xdfe7db);
    for(const w of [.06,.21])piece(new THREE.BoxGeometry(w,.27-w,.26),0,0,0,0xba3632);
  }else{
    piece(new THREE.CapsuleGeometry(.22,.18,4,10),0,0,0).scale.z=.64;
    for(const sign of [-1,1])piece(new THREE.CapsuleGeometry(.05,.3,3,8),sign*.14,.05,-.1,0x343f39);
    if(item.type==='bag')piece(new THREE.BoxGeometry(.26,.14,.13),0,-.1,.15);
  }
  return g;
}

export class LootManager {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.crates = [];
    this.medkits = 1;
    this.bagLog = ['مسدس ملكي', 'حقيبة إسعاف ×1'];

    this.seed=crypto.getRandomValues(new Uint32Array(1))[0];
    let state=this.seed;
    const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    const pick=pool=>pool[Math.floor(random()*pool.length)];
    this.templates=new Map();
    for(const b of world.editBuildings){
      const roll=random(), count=3+Math.floor(random()*3);
      for(let i=0;i<count;i++){
        const item=roll<.14?LOOT_POOL[6]:roll<.27?pick(guns):
          i===0?pick(guns):i===1?LOOT_POOL[6]:pick(supplies);
        const key=item.label;
        if(!this.templates.has(key))this.templates.set(key,model(item));
        const mesh=this.templates.get(key).clone();
        mesh.visible=false;scene.add(mesh);
        this.crates.push({mesh,house:b,phase:random()*6.28,offset:(i-(count-1)/2)*1.28,item,position:new THREE.Vector3(),opened:false});
      }
    }
    this.syncHomes();
  }

  syncHomes(){
    for(const c of this.crates){
      if(!c.house||c.opened)continue;
      const b=c.house;
      c.position.set(b.x+c.offset*Math.sin(b.r),b.y,b.z+c.offset*Math.cos(b.r));
      c.baseY=b.y+.53;
      c.mesh.position.copy(c.position);c.mesh.position.y=c.baseY;
    }
  }

  capacity(player){return [120,180,260,360][player.gear.bag];}
  used(player){return this.medkits*12+player.slots.reduce((sum,s)=>sum+(s?.reserve||0),0);}
  describe(player){
    const g=player.gear;
    return ['السعة '+this.used(player)+' / '+this.capacity(player),'حقيبة '+g.bag,'خوذة '+g.helmet,'درع '+g.armor,
      g.scope?'منظار ×'+g.scope:'تصويب عادي',g.mag?'مخزن موسّع':'مخزن عادي',...this.bagLog];
  }

  update(dt,pos,gear) {
    this.equipped=gear;
    if(this.revision!==this.world.houseRevision){this.syncHomes();this.revision=this.world.houseRevision;}
    for (const c of this.crates) {
      if (c.opened) continue;

      c.mesh.visible=!c.house?.deleted&&pos.distanceToSquared(c.position)<3600;
      if(!c.mesh.visible)continue;
      c.mesh.rotation.y += dt * 1.1;
      c.mesh.position.y =
        c.baseY + Math.sin(performance.now() * 0.0018 + c.phase) * 0.09;
    }
  }

  getNearestCrate(pos, maxDist = 3.2) {
    let best = null;
    let bestDist = maxDist;

    for (const c of this.crates) {
      if (c.opened) continue;

      if(c.house?.deleted||Math.abs(pos.y-c.position.y)>1.9)continue;
      const dx = pos.x - c.position.x;
      const dz = pos.z - c.position.z;
      const d = Math.sqrt(dx * dx + dz * dz);

      const b=c.house;
      if(maxDist<4&&Math.abs((pos.x-b.x)*Math.sin(b.r)+(pos.z-b.z)*Math.cos(b.r))>b.depth/2)continue;
      if (d < bestDist && (!(c.item.type in (this.equipped||{}))||this.equipped[c.item.type]<c.item.level)) {
        bestDist = d;
        best = c;
      }
    }

    return best;
  }

  collectCrate(crate, player, sound) {
    if (!crate || crate.opened) return null;

    if(!player.gear){
      if(crate.item.type==='weapon')player.pickupWeapon(crate.item.id);
      else if(['shield','armor'].includes(crate.item.type))player.addShield(25);
      else return null;
      crate.opened=true;crate.mesh.removeFromParent();return crate.item.label;
    }
    const gear=player.gear, free=this.capacity(player)-this.used(player),type=crate.item.type;
    if((type==='medkit'&&free<12)||(type==='ammo'&&free<1))return null;
    if(type in gear&&gear[type]>=crate.item.level)return null;
    crate.opened = true;

    crate.mesh.removeFromParent();
    if(crate.ring){
      crate.ring.removeFromParent();
      crate.mesh.material.dispose();crate.ring.material.dispose();
    }

    if (sound) sound.playLoot();

    const item = crate.item;

    if (item.type === 'weapon') {
      const before=player.slots.map(s=>s?.reserve||0);
      player.pickupWeapon(item.id);
      for(const [i,st] of player.slots.entries()){
        if(st?.id===item.id)st.reserve=Math.min(st.reserve,Math.max(0,before[i]+free));
      }
    } else if(item.type in gear){
      gear[item.type]=item.level;
      if(item.type==='scope')player.equipMesh();
    } else if (item.type === 'medkit') {
      this.medkits++;
    } else if (item.type === 'shield') {
      player.addShield(item.amount);
    } else if (item.type === 'ammo') {
      const state = player.currentWeaponState;
      if (state) state.reserve += Math.min(free,item.amount);
    }

    this.bagLog.unshift(item.label);

    if (this.bagLog.length > 8) {
      this.bagLog.pop();
    }

    return item.label;
  }

  useMedkit(player, sound) {
    if (this.medkits <= 0 || player.hp >= player.maxHp) {
      return false;
    }

    this.medkits--;
    player.heal(45);

    if (sound) sound.playLoot();

    return true;
  }
}
