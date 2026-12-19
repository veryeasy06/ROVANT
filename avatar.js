import {fitClothes} from './fieldwear.js';
import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';

let model;
const cloth=new Map(),clips=[];
export async function prepareAvatar(){
  try{
    const asset=await new GLTFLoader().loadAsync(new URL('models/scout.glb',import.meta.url).href);
    model=asset.scene;
    if(!model.getObjectByName('Ranger')?.isSkinnedMesh)throw Error('Missing Ranger skin');
    for(const [name,step,knee,bend] of [['idle',0,0,0],['walk',.45,.66,0],['run',.69,1,0],['duck',.19,.46,.91],['air',0,0,.36]]){
      clips.push(gait(name,step,knee,bend));
    }
  }catch(error){
    model=null;
    console.warn('Scout unavailable. Falling back to the articulated outfit.',error);
  }
}

// Phase is measured in travelled strides, independent of the frame rate.
function gait(name,step,knee,bend){
  const tracks=[],keys=Array.from({length:17},(_,i)=>i/16);
  function track(bone,fn){
    const values=keys.flatMap(t=>new T.Quaternion().setFromEuler(new T.Euler(...fn(t*Math.PI*2))).toArray());
    tracks.push(new T.QuaternionKeyframeTrack(bone+'.quaternion',keys,values));
  }
  for(const [side,d] of [['L',1],['R',-1]]){
    const flex=t=>knee*Math.max(0,d*Math.cos(t));
    track('Thigh'+side,t=>[bend+step*d*Math.sin(t)+.48*flex(t)+(name==='air'?.3*d:0),0,0]);
    track('Calf'+side,t=>[-bend*2-flex(t),0,0]);
    track('Foot'+side,t=>[bend-step*d*Math.sin(t)+.24*flex(t),0,0]);
  }
  track('Spine',t=>[-bend*.26-step*.15+Math.sin(t)*.009,Math.sin(t)*step*.13,0]);
  return new T.AnimationClip(name,1,tracks);
}

function attach(parent,x,y,z){
  const node=new T.Group();
  node.position.set(x,y,z);parent.add(node);return node;
}

// Stitch the pack, webbing and insignia into a single vertex-coloured draw.
function kit(){
  const points=[],colors=[],idx=[];
  function pouch(x,y,z,w,h,d,c,round=.39){
    const color=new T.Color(c);
    const section=a=>Math.sign(a)*Math.pow(Math.abs(a),round);
    for(const [level,r] of [[-.5,.01],[-.496,.73],[-.42,.95],[-.28,1],[.3,1],[.44,.93],[.495,.69],[.5,.01]]){
      const base=points.length/3;
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        points.push(x+w*r*section(Math.cos(a))*.5,y+level*h,z+d*r*section(Math.sin(a))*.5);
        colors.push(color.r,color.g,color.b);
        if(level>-.5){
          const k=base+i,q=base+(i+1)%16;idx.push(k-16,k,q,k-16,q,q-16);
        }
      }
    }
  }
  pouch(0,0,0,.338,.487,.192,0x575738);
  pouch(0,.05,.083,.31,.344,.094,0x3f412c);
  pouch(0,.118,.106,.282,.171,.082,0x686847);
  pouch(0,-.087,.128,.292,.179,.076,0x555538);
  for(const s of [-1,1]){
    pouch(s*.114,-.021,.155,.029,.351,.021,0x353629);
    pouch(s*.115,.018,.171,.036,.055,.018,0x1d201c);
    pouch(s*.17,-.056,.028,.065,.248,.119,0x4e5033);
  }
  for(let i=0;i<3;i++)pouch(0,-.056-i*.039,.168,.261,.017,.008,0x3b3c2a);
  pouch(0,.12,.15,.095,.078,.009,0x282b21);
  for(const [x,y,w,h] of [[-.022,0,.011,.052],[0,.021,.043,.01],[.019,.011,.01,.022],[0,.001,.044,.009],[.009,-.009,.012,.012],[.02,-.019,.013,.012]])
    pouch(x,.12+y,.156,w,h,.005,0xdfb85e);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.91}));
}
let bag;
export function human(config,castShadow){
  if(!model)return null;
  const root=clone(model),bone=n=>root.getObjectByName(n);
  const body=bone('Ranger'),torso=bone('Spine'),headGroup=bone('Skull');
  body.castShadow=castShadow;body.receiveShadow=true;
  if(!cloth.has(config.id)){
    const m=body.material.clone();
    const tint=new T.Color(config.primaryColor);
    m.onBeforeCompile=shader=>{
      shader.uniforms.dye={value:tint};
      shader.vertexShader='varying vec3 bindPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbindPoint=position;');
      shader.fragmentShader='uniform vec3 dye; varying vec3 bindPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        if(bindPoint.y<1.525 && bindPoint.y>1.03 && diffuseColor.r<.05){
          float warp=sin(dot(bindPoint,vec3(492.,781.,311.)));
          diffuseColor.rgb=mix(diffuseColor.rgb,dye,.55)*(.97+.075*warp);
        }`);
    };
    cloth.set(config.id,m);
  }
  body.material=cloth.get(config.id);
  bag??=kit();
  const pack=bag.clone();pack.position.set(0,.214,.164);pack.castShadow=castShadow;torso.add(pack);
  function gear(parent,y,z,w,h,d,color){
    const m=new T.Mesh(new T.SphereGeometry(1,16,10),new T.MeshStandardMaterial({color,roughness:.69}));
    m.scale.set(w,h,d);m.position.set(0,y,z);m.visible=false;parent.add(m);return m;
  }
  const armor=gear(torso,.242,-.026,.216,.24,.167,0x323831);
  const helmet=gear(headGroup,.185,-.031,.133,.117,.156,0x494f3b);
  const weaponMount=attach(torso,.107,.233,-.405);
  weaponMount.scale.setScalar(.79);
  const mixer=new T.AnimationMixer(root);
  const actions=clips.map(clip=>mixer.clipAction(clip).play());
  const rig={root,body,torso,headGroup,pack,armor,helmet,weaponMount,mixer,actions,
    pelvis:bone('Pelvis'),leftArm:bone('ArmL'),rightArm:bone('ArmR'),leftLeg:bone('ThighL'),rightLeg:bone('ThighR'),rightShin:bone('CalfR')};
  if(config.outfit)fitClothes(rig,config.outfit);
  animateHuman(rig,0,0,false,0,false);
  return rig;
}

export function animateHuman(r,phase,stride,sprint,crouch,aim,air=0,prone=0){
  const flat=(1-air)*(1-crouch);
  const weights=[flat*(1-stride),sprint?0:flat*stride,sprint?flat*stride:0,(1-air)*crouch,air];
  for(let i=0;i<weights.length;i++){
    r.actions[i].setEffectiveWeight(weights[i]);
    r.actions[i].time=phase/(Math.PI*2)%1;
  }
  r.mixer.update(0);
  r.pelvis.position.y=.967-.33*crouch-.055*stride*(1-Math.abs(Math.cos(phase)))+.005*Math.sin(phase);
  r.headGroup.rotation.x=-r.torso.rotation.x*.72;
  const reach=(aim?.44:0)+prone*.66;
  r.rightArm.rotation.x=r.leftArm.rotation.x=reach;
  r.weaponMount.position.y=.233+reach*.388;
  r.weaponMount.position.z=-.405+reach*.136;
  r.weaponMount.rotation.x=-r.torso.rotation.x;
}

// Weld only the index stream for small screen projections. Both LODs share
// the immutable bind-pose attributes and use the same animated skeleton.
let distant;
export function botDetail(rig,d2){
  if(!rig.body)return;
  const original=model.getObjectByName('Ranger').geometry;
  if(!distant){
    distant=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(original.attributes))distant.setAttribute(name,attr);
    const cells=new Map(),remap=[],index=[],p=original.attributes.position;
    for(let i=0;i<p.count;i++){
      const key=Math.round(p.getX(i)*26)*65536+Math.round(p.getY(i)*26)*256+Math.round(p.getZ(i)*26);
      if(!cells.has(key))cells.set(key,i);
      remap.push(cells.get(key));
    }
    const triangles=original.index.array;
    for(let j=0;j<triangles.length;j+=3){
      const a=remap[triangles[j]],b=remap[triangles[j+1]],c=remap[triangles[j+2]];
      if(a!==b&&b!==c&&a!==c)index.push(a,b,c);
    }
    distant.setIndex(index);
  }
  rig.body.geometry=d2>(rig.body.geometry===distant?55:68)**2?distant:original;
  rig.body.userData.skinLevels??=[original,distant];
  rig.pack.visible=d2<185**2;
}
