import {vehicleBody} from './coachwork.js';
import * as THREE from 'three';

// Length, roof height, cabin length, offset, paint, top speed, grade limit.
const models=[
  ['Royal',4.6,1.72,2.5,.15,0x191d23,27,.34],
  ['Dune',4.9,1.95,1.8,-.54,0xbc8544,25,.49],
  ['Falcon',4.4,1.37,2.15,.21,0xa83b32,36,.27],
  ['Ranger',4.7,2.03,3.25,.47,0x475848,26,.5],
  ['Volt',3.76,1.55,2.65,.25,0x437790,30,.32],
  ['Atlas',5.2,2.35,4.12,.32,0xc5c6bb,22,.31],
  ['Nomad',4.1,1.82,2.1,0,0x806d54,24,.52]
];

// The parking search and moving suspension must sample the same wheelbase.
function wheelContact(world,x,z,s,c,L){
  const wheel=(u,v)=>world.getTerrainHeight(x+c*u+s*v,z-s*u+c*v);
  const a=wheel(-.94,-L/2),b=wheel(-.94,L/2),d=wheel(.94,-L/2),e=wheel(.94,L/2);
  return {heights:[a,b,d,e],grade:(a+d-b-e)/(2*L),bank:(d+e-a-b)/3.76,y:(a+b+d+e)/4};
}

export function spawnFleet(scene,world){
  const fleet=[];
  let seed=413;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  for(const [i,c] of world.settlements.entries()){
    let left=c.urban?3:1+Number(rand()<.42);
    for(let k=0;k<90&&left;k++){
      const side=(rand()<.5?-1:1)*(c.urban?9:7);
      const along=(rand()<.5?-1:1)*(21+rand()*(c.length*.45-21));
      const x=c.x+(k%2?side:along),z=c.z+(k%2?along:side);
      const h=world.getTerrainHeight(x,z);
      if(h<3||world.isNearBuildings(x,z,4)||world.isNearRoad(x,z,1.4))continue;
      if(fleet.some(v=>Math.hypot(x-v.position.x,z-v.position.z)<10))continue;
      if([...world.nearby(world.colliderGrid,x-3,z-3,x+3,z+3,world.colliders)]
        .some(o=>!o.rayOnly&&o.maxY>h+.25&&world.colliderDistance(o,x,z)<3))continue;
      // Check the exit lane as well as the parked footprint.
      const id=fleet.length*3%models.length;
      const heading=k%2?0:Math.PI/2;
      const clear=[-2,0,2,4,6].every(t=>{
        const px=x-t*Math.sin(heading),pz=z-t*Math.cos(heading);
        const y=world.getTerrainHeight(px,pz);
        return Math.abs(y-h)<.45&&
          ![...world.nearby(world.colliderGrid,px-2,pz-2,px+2,pz+2,world.colliders)]
            .some(o=>!o.rayOnly&&o.maxY>y+.24&&o.minY<y+1.6&&world.colliderDistance(o,px,pz)<1.6);
      });
      if(!clear)continue;
      const s=Math.sin(heading),cos=Math.cos(heading),L=models[id][1]*.63;
      const contact=wheelContact(world,x,z,s,cos,L);
      const safeStart=[0,.5,1,1.5,2,2.5,3,4].every(t=>{
        const px=x-t*s,pz=z-t*cos;
        const {grade,bank,y}=wheelContact(world,px,pz,s,cos,L);
        return Math.hypot(grade,bank)<Math.min(.24,models[id][7])&&
          !world.playerBlocked(px,pz,y,1,1.6,.24);
      });
      if(!safeStart)continue;
      const car=new RoyalVehicle(scene,world,x,z,id);
      car.position.y=car.mesh.position.y=contact.y;
      car.mesh.rotation.order='YXZ';
      car.mesh.rotation.x=Math.atan(contact.grade);
      car.mesh.rotation.z=Math.atan(contact.bank);
      car.yaw=heading;car.mesh.rotation.y=car.yaw;
      car.zone=i;fleet.push(car);left--;
    }
  }
  return fleet;
}

export class RoyalVehicle {
  constructor(scene, world, x = 14, z = 18, model=0) {
    this.scene = scene;
    this.world = world;
    this.position = new THREE.Vector3(x, world.getTerrainHeight(x, z), z);
    this.yaw = 0;
    this.speed = 0;
    this.model=models[model];
    this.name=this.model[0];this.maxSpeed=this.model[6];
    this.wheels=[];this.steer=0;
    this.driver = null;

    this.mesh = this.buildCarMesh();
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  buildCarMesh() {
    return vehicleBody(this.model,this.wheels);
  }

  enter(player, sound) {
    player.isAiming=player.isProne=player.isCrouching=false;
    this.driver = player;
    player.inVehicle = true;
    if (sound) sound.playCarEnter();
  }

  exit(player) {
    if (!this.driver) return;
    for(const d of [2.35,-2.35,3.4,-3.4]){
      const x=this.position.x+Math.cos(this.yaw)*d,z=this.position.z-Math.sin(this.yaw)*d;
      const h=this.world.getTerrainHeight(x,z);
      if(Math.abs(h-this.position.y)>1.5||this.world.playerBlocked(x,z,h,.34,1.8,.38))continue;
      player.position.set(x,h,z);player.inVehicle=false;
      this.driver=null;this.speed=0;return;
    }
    return;
  }

  update(dt,input){
    if(!this.driver)return;
    const clamp=THREE.MathUtils.clamp,damp=THREE.MathUtils.damp;
    const throttle=clamp(input.y,-1,1);
    this.steer=damp(this.steer,-input.x*.55,8,dt);
    const braking=throttle*this.speed<0;
    this.speed=clamp(this.speed+throttle*(braking?16:this.maxSpeed*.3)*dt,-9,this.maxSpeed);
    this.speed*=Math.exp(-(throttle?.105:1.5)*dt);
    const L=this.model[1]*.63;
    this.yaw+=this.speed*dt*Math.tan(this.steer)/(L+.012*this.speed**2);
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw),pos=this.position;
    const x=pos.x-s*this.speed*dt,z=pos.z-c*this.speed*dt;
    const {heights,grade,bank,y}=wheelContact(this.world,x,z,s,c,L);
    const blocked=[-L/2,0,L/2].some(v=>this.world.playerBlocked(x+s*v,z+c*v,y,1,1.6,.24,pos.x+s*v,pos.z+c*v));
    if(blocked||y<.2||Math.abs(y-pos.y)>1.15||Math.hypot(grade,bank)>this.model[7]){
      this.speed=0;
    }else{
      pos.set(x,y,z);this.speed-=grade*9.8*dt;
      this.mesh.rotation.order='YXZ';
      this.mesh.rotation.x=damp(this.mesh.rotation.x,Math.atan(grade),11,dt);
      this.mesh.rotation.z=damp(this.mesh.rotation.z,Math.atan(bank),10,dt);
      this.wheels.forEach(({hub,wheel,axle,side},i)=>{
        hub.position.y=.39+clamp(heights[i]-y+grade*axle*L/2-bank*.94*side,-.14,.14);
        if(axle<0)hub.rotation.y=this.steer;
        wheel.rotation.x-=this.speed*dt/.39;
      });
    }
    this.mesh.position.copy(pos);this.mesh.rotation.y=this.yaw;
    this.driver.position.copy(pos);this.driver.yaw=this.yaw;
  }
}
