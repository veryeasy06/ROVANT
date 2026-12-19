import {expedition,fieldTypes,fieldWheel} from './expedition.js';
import * as T from 'three';
import {parts} from './workshop.js';

const designs=new Map();
let wheelTemplate,knobby;
const black=0x171b20,satin=0x44484b,alloy=0xabb0b2;

function tyre(){
  const p=parts();
  const drum=(color,r,w)=>p.add(new T.CylinderGeometry(r,r,w,24),color,0,0,0,0,0,Math.PI/2);
  drum(0x222325,.363,.266);
  drum(0x595f62,.241,.283);
  drum(0x1f2429,.213,.292);
  drum(0x9c9fa1,.073,.327);
  for(const s of [-1,1]){
    p.add(new T.TorusGeometry(.312,.078,8,28),0x252627,.074*s,0,0,0,Math.PI/2);
    p.add(new T.TorusGeometry(.228,.014,5,24),alloy,.145*s,0,0,0,Math.PI/2);
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      p.box(alloy,s*.15,.138*Math.cos(a),.138*Math.sin(a),.021,.164,.033,0,a+.13);
    }
  }
  return p.finish(.62,.22);
}

function coach([name,L,H,C,Z,paint]){
  const body=parts(),glass=parts(),f=L/2;
  const sport=name==='Falcon'||name==='Volt';
  const taper=sport?.38:.23;
  const belt=sport?.88:1;
  const roof=H-.075,bottom=Z-C/2,top=Z-C*(1-taper)/2;
  const W=1.84*(1-taper*.43);
  body.box(paint,0,(belt+.41)/2,0,1.97,belt-.41,L,.135);
  body.box(black,0,.414,0,1.91,.168,L-.13,.06);
  body.box(paint,0,belt-.015,(bottom-f)/2,1.75,.107,Math.abs(f+bottom)+.04,.052,.044);
  // Sloping windscreen, quarter lights, roof frame and window divisions.
  const g=new T.BoxGeometry(1.82,roof-belt,C);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)>0){
    p.setX(i,p.getX(i)*W/1.82);
    p.setZ(i,p.getZ(i)*(1-taper));
  }
  g.computeVertexNormals();glass.add(g,0x375363,0,(belt+roof)/2,Z);
  body.box(paint,0,roof+.015,Z,W+.064,.091,C*(1-taper)+.124,.043);
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      const dir=new T.Vector3(s*(W-1.82)/2,roof-belt,-k*(top-bottom));
      const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),'ZYX');
      body.box(paint,s*(1.82+W)/4,(roof+belt)/2,Z+k*C*(2-taper)/4,.09,dir.length()+.036,k===1?.158:.096,.024,e.x,e.y,e.z);
      const z=k*L*.315;
      for(let i=-4;i<=4;i++){
        const a=i*.338;
        body.box(black,s*.989,.396+.45*Math.cos(a),z+.45*Math.sin(a),.087,.061,.163,0,a);
      }
      body.box(satin,0,.493,k*f,1.85,.122,.12,.041);
    }
    body.box(black,s*(W+1.82)/4,(roof+belt)/2,Z,.082,roof-belt,.115,0,0,0,s*Math.atan2((1.82-W)*.5,roof-belt));
    body.box(satin,.925*s,belt,Z,.066,.051,C+.044);
    body.box(black,.988*s,.681,Z,.009,.406,.018);
    body.box(black,.989*s,.584,0,.018,.061,L*.63-.9);
    for(const k of [-1,1])body.box(alloy,.989*s,belt-.118,Z+k*C*.235,.045,.043,.195,.016);
    body.box(black,1.004*s,belt+.13,bottom+.31,.281,.142,.177,.06);
    body.box(alloy,1.031*s,belt+.13,bottom+.4,.192,.087,.012);
    body.box(black,.642*s,belt-.175,-f+.015,.487,.194,.09,.042);
    body.box(0xf4f8ef,.62*s,belt-.169,-f-.036,.36,.079,.044,.021);
    body.box(0xf3ad3f,.84*s,belt-.168,-f-.03,.057,.118,.038);
    body.box(0xb51f21,.677*s,belt-.164,f-.01,.392,.158,.096,.045);
    body.box(0xff6947,.674*s,belt-.137,f+.042,.295,.025,.016);
    body.box(black,.691*s,.506,-f-.047,.245,.063,.069);
    if(!sport)body.box(satin,s*(W/2-.16),H+.018,Z,.049,.067,C*.67,.021);
  }
  body.box(black,0,belt-.192,-f-.024,.807,.247,.093,.044);
  for(let j=-2;j<=2;j++)body.box(satin,0,belt-.192+j*.044,-f-.081,.748,.019,.024);
  body.box(alloy,0,belt-.18,-f-.099,.132,.07,.022,.01);
  body.box(0xeae6d8,0,.66,f+.024,.445,.12,.038);
  if(sport)body.box(paint,0,belt+.102,f-.21,1.74,.082,.235,.035);
  const glazing=glass.finish(.18,.24);
  glazing.material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 reflection=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      outgoingLight+=mix(vec3(.012,.019,.015),vec3(.12,.23,.34),smoothstep(-.12,.24,reflection.y));
      #include <opaque_fragment>`);
  };
  const car=new T.Group();car.add(body.finish(.351,.32),glazing);
  return car;
}

export function vehicleBody(model,wheels){
  const type=fieldTypes[model[0]];
  if(!designs.has(model[0]))designs.set(model[0],type?expedition(model):coach(model));
  wheelTemplate??=tyre();
  if(type)knobby??=fieldWheel();
  const car=designs.get(model[0]).clone();
  const radius=type?.radius??.39;
  // The third axle follows the surface without biasing chassis pitch.
  const axles=model[0]==='Royal'?[-1,1,.339]:[-1,1];
  for(const axle of axles)for(const side of [-1,1]){
    const hub=new T.Group(),wheel=new T.Group();
    const fine=(type?knobby:wheelTemplate).clone();
    fine.scale.setScalar(radius/(type?.445:.39));
    wheel.add(fine);
    const far=type?wheelTemplate.clone():null;
    if(far){
      far.scale.setScalar(radius/.39);far.visible=false;
      wheel.add(far);
    }
    hub.position.set(.94*side,radius,axle*model[1]*.315);
    car.add(hub);hub.add(wheel);
    wheels.push({hub,wheel,axle,side,radius,fine,far});
  }
  return car;
}
