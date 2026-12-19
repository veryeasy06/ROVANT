import * as THREE from 'three';

// Architectural choices use the plot, never the world or match RNG.
export function housePlan(id,x,z,two){
  const city=Math.hypot(x,z)<180||Math.hypot(x-2673,z+950)<190;
  const shore=x>2000||z>1300||x<-2250;
  const mountain=z<-650&&x<1750;
  const designs=city?['town','terrace','courtyard','loft','town','gable']:
    shore?['courtyard','loft','terrace','gable','courtyard','town']:
    mountain?['lodge','gable','lodge','loft','courtyard','gable']:
    ['gable','courtyard','lodge','terrace','loft','town'];
  const kind=designs[(id+Math.floor(id/7))%designs.length];
  const style=({town:'urban',terrace:'villa',courtyard:'villa',loft:'industrial'})[kind]||'rural';
  const plan=(id+Math.floor(id/11)*3)%6;
  return {kind,style,plan,mirror:!two&&plan%2===1?-1:1};
}

// Sloping roof faces share a single mesh per house. UVs are in metres.
function roofMesh(group,faces,material){
  const vertices=[],uv=[];
  for(const face of faces){
    for(let i=1;i<face.length-1;i++){
      for(const [x,y,z] of [face[0],face[i],face[i+1]]){
        vertices.push(x,y,z);
        uv.push(x/3,z/3);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  const roof=new THREE.Mesh(geo,material);
  roof.castShadow=roof.receiveShadow=true;
  group.add(roof);
}

export function buildExterior({group,part,width,depth,H,two,design,materials,tile,stone,wood,green,rise}){
  const {kind,plan}=design;
  const {trim,dark,accent}=materials;
  const W=width/2,D=depth/2,high=H+.25;
  const beam=(a,b,r,m)=>{
    const [x,y,z]=a,[u,v,w]=b;
    const dir=new THREE.Vector3(u-x,v-y,w-z);
    const mesh=part((u+x)/2,(v+y)/2,(w+z)/2,r,r,dir.length(),m);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir.normalize());
  };
  const chimney=(x,z,top)=>{
    part(x,(H+top)/2,z,.72,top-H,.74,stone);
    part(x,top+.08,z,.9,.16,.94,dark);
    for(const side of [-1,1])part(x+.19*side,top+.27,z,.21,.25,.29,stone);
  };
  part(0,H+.10,0,width+.54,.22,depth+.54,dark);
  for(const side of [-1,1]){
    const pillar=kind==='lodge'?wood:kind==='town'?stone:trim;
    part(side*(W-.13),H/2,D+.04,.31,H,.38,pillar);
    part(side*(W+.2),H/2,-D+.21,.11,H,.14,dark);
    if(two)part(0,3.48,side*(D+.17),width+.42,.17,.22,trim);
  }
  if(kind==='terrace'){
    // Stepped parapet, screened roof room and slatted pergola.
    for(const side of [-1,1]){
      part(0,high+.32,side*D,width+.32,.68,.28,trim);
      part(side*W,high+.32,0,.28,.68,depth,trim);
      part(0,high+.68,side*D,width+.42,.09,.38,dark);
      for(const z of [-.4,D-1])part(-W*.42+side*1.95,high+1.12,z,.14,2.24,.14,wood);
    }
    part(W*.38,high+.99,-D*.4,4.1,2,3.6,materials.body);
    part(W*.38,high+2.04,-D*.4,4.52,.16,4,dark);
    for(let i=0;i<9;i++)part(-W*.42-2+i*.5,high+2.3,D/2-.7,.23,.18,D-.5,wood);
    for(let i=0;i<4;i++)part(W*.38,high+.76+i*.22,-D*.4+1.83,2.6,.12,.12,dark);
  }else if(kind==='courtyard'||kind==='town'){
    const w=W+.60,d=D+.60,h=high+(kind==='town'?rise*.93:rise*.58);
    const ends=kind==='town'?[[-w*.68,h,0],[w*.68,h,0]]:[[0,h,-d*.44],[0,h,d*.44]];
    const [l,r]=ends;
    const A=[-w,high,-d],B=[-w,high,d],C=[w,high,d],E=[w,high,-d];
    const faces=kind==='town'?[[A,B,l],[B,C,r,l],[C,E,r],[E,A,l,r]]:
      [[A,B,r,l],[B,C,r],[C,E,l,r],[E,A,l]];
    roofMesh(group,faces,tile);
    for(const edge of [[A,l],[C,r],[B,kind==='town'?l:r],[E,kind==='town'?r:l],[l,r]])beam(...edge,.17,dark);
    for(const s of [-1,1]){
      part(s*w,high-.09,0,.16,.23,2*d,trim);
      part(0,high-.09,s*d,2*w,.23,.16,trim);
    }
    if(kind==='town'){
      chimney(W*.6,-D*.28,h+.32);
      // Centred dormer, with a paired frame and a projecting cap.
      const z=D*.68;
      part(0,high+.86,z,2.3,1.72,1.2,trim);
      part(0,high+1,z+.62,1.75,1.05,.11,dark);
      part(0,high+1,z+.69,.08,1.1,.09,trim);
      part(0,high+1.79,z,2.7,.18,1.6,dark);
    }
  }else{
    const loft=kind==='loft',lodge=kind==='lodge';
    const apex=loft?W*.49:0;
    const h=high+rise*(loft?.63:lodge?1.18:.9);
    const eave=W+(lodge?1.02:.53);
    const peak=[apex,h,D+.72];
    for(const sign of [-1,1]){
      const dx=sign*eave-apex,dy=h-high;
      const roof=part(apex+dx/2,high+dy/2,0,Math.hypot(dx,dy),.22,depth+1.46,tile);
      roof.rotation.z=-Math.atan(dy/dx);
      part(sign*eave,high-.08,0,.17,.19,depth+1.56,dark);
      for(const side of [-1,1]){
        beam([sign*eave,high,side*peak[2]],[apex,h,side*peak[2]],.23,trim);
      }
      if(!loft)for(let i=1;i<7;i++){
        const t=i/7;
        part(apex+dx*t,h-dy*t+.12,0,.08,.084,depth+1.44,dark);
      }
    }
    part(apex,h+.08,0,.28,.2,depth+1.59,dark);
    const left=high+(h-high)*(eave-W)/(eave+apex);
    const right=high+(h-high)*(eave-W)/(eave-apex);
    const shape=new THREE.Shape();
    shape.moveTo(-W,H);shape.lineTo(W,H);shape.lineTo(W,right);
    shape.lineTo(apex,h);shape.lineTo(-W,left);shape.closePath();
    const geo=new THREE.ShapeGeometry(shape);
    for(const s of [-1,1]){
      const panel=new THREE.Mesh(geo,materials.trim);
      panel.scale.z=s;panel.position.z=s*D;group.add(panel);
      if(s===-1){panel.rotation.y=Math.PI;panel.scale.set(-1,1,1);}
    }
    if(lodge){
      for(let i=-3;i<=3;i++){
        const r=(h-high)*(1-Math.abs(i)*.25);
        part(i*eave*.25,high+r*.5,D+.08,.15,r,.16,wood);
      }
      for(const side of [-1,1])beam([0,high+.12,D+.09],[side*W*.55,high+(h-high)*.5,D+.09],.16,wood);
    }else{
      for(let i=0;i<4;i++)part(apex,high+.52+i*.15,D+.08,1.1,.082,.11,dark);
    }
    chimney(-W*.57,-D*.42,h-(loft?.34:.65));
  }

  // Front canopy spans the columns without narrowing the walkway.
  const porchLamp=new THREE.MeshStandardMaterial({color:0xffe5ac,emissive:0xffd08a,emissiveIntensity:.6});
  const petal=new THREE.MeshStandardMaterial({color:[0xc4492f,0xe7b843,0xf6e1ba][plan%3]});
  for(let k=0;k<4;k++)part(0,-.084,D+.43+k*.64,2.65,.16,.605,k%2?stone:materials.sill);
  const broad=kind==='courtyard'||kind==='lodge';
  const canopy=broad?width-.24:kind==='terrace'?5.9:4.18;
  const cover=part(0,3.04,D+.84,canopy,.19,1.94,kind==='terrace'?trim:tile);
  cover.rotation.x=kind==='terrace'?0:.12;
  part(0,2.93,D+1.79,canopy,.13,.13,dark);
  for(const sign of [-1,1]){
    if(broad)beam([sign*1.65,2.29,D+1.4],[sign*2.45,2.96,D+1.4],.13,wood);
    part(sign*1.47,2.36,D+.28,.19,.44,.22,dark);
    part(sign*1.47,2.36,D+.41,.12,.28,.08,porchLamp);
    if(kind==='loft'||kind==='terrace'){
      for(let f=0;f<=(two?1:0);f++){
        part(sign*width*.29,2.82+3.5*f,D+.42,2.23,.13,.7,dark);
        part(sign*width*.29,1.21+3.5*f,D+.26,2.08,.14,.41,trim);
      }
    }else{
      part(sign*width*.29,1.07,D+.38,1.8,.32,.55,wood);
      for(let j=0;j<5;j++){
        const blossom=part(sign*width*.29+.32*(j-2),1.38+.05*Math.cos(j),D+.43,.116,.127,.128,petal);
        blossom.rotation.z=j*1.2;
      }
      part(sign*width*.29,1.27,D+.38,1.65,.17,.45,green);
      for(let f=0;f<=(two?1:0);f++)for(const edge of [-1,1]){
        part(sign*width*.29+edge*1.05,f*3.5+2,D+.25,.42,1.48,.12,kind==='courtyard'?accent:wood);
      }
    }
  }
  if(two&&plan!==1){
    const w=kind==='town'?width-.86:4.3;
    part(0,3.54,D+.68,w,.18,1.45,trim);
    for(let i=0;i<=Math.ceil(w/.4);i++)part(w*(i/Math.ceil(w/.4)-.5),4.07,D+1.35,.054,.96,.06,dark);
    part(0,4.58,D+1.35,w+.11,.1,.12,dark);
    for(const sign of [-1,1])part(sign*w/2,4.58,D+.73,.11,.1,1.31,dark);
  }
}

// The door slides as a single part. Bake its boards and handles once per side
// while keeping each panel's independent transform and damage state.
export function doorPanel(sign){
  const geometry=new THREE.BufferGeometry();
  const points=[],normals=[],uv=[],colors=[],indices=[];
  const block=(x,y,z,w,h,d,tint)=>{
    const box=new THREE.BoxGeometry(w,h,d).translate(x,y,z);
    const base=points.length/3;
    const colour=new THREE.Color(tint);
    points.push(...box.attributes.position.array);
    normals.push(...box.attributes.normal.array);
    uv.push(...box.attributes.uv.array);
    for(const index of box.index.array)indices.push(base+index);
    for(let j=0;j<box.attributes.position.count;j++)colors.push(colour.r,colour.g,colour.b);
    box.dispose();
  };
  block(0,1.5,0,1.4,3,.11,0xffffff);
  for(const face of [-1,1]){
    for(const y of [.68,2.15])block(0,y,.062*face,1.14,1.08,.04,0xbfb0a7);
    block(-sign*.53,1.25,.105*face,.07,.36,.09,0xffeb9a);
  }
  for(const [k,list] of Object.entries({position:points,normal:normals,color:colors,uv})){
    geometry.setAttribute(k,new THREE.Float32BufferAttribute(list,k==='uv'?2:3));
  }
  geometry.setIndex(indices);
  return geometry;
}
