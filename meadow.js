import * as THREE from 'three';

// Arched, intersecting ribbons per tussock. Dozens of cut-out
// blades per ribbon keep silhouettes dense at low triangle cost.
export function meadow(w){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d');
  let seed=4986;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<114;j++){
    const x=75+rand()*362,lean=(x-256)*.26+(rand()-.5)*66;
    const height=52+rand()*177*(1-Math.abs(x-256)/482);
    const base=2+rand()*2.9;
    const value=148+Math.floor(rand()*106);
    ctx.beginPath();
    ctx.moveTo(x-base,256);
    ctx.quadraticCurveTo(x+lean*.2,256-height*.68,x+lean,256-height);
    ctx.quadraticCurveTo(x+lean*.24+base,256-height*.68,x+base,256);
    ctx.fillStyle='rgb('+value+','+value+','+value+')';
    ctx.fill();
  }
  const positions=[],uv=[],colors=[],index=[];
  const blades=w.quality==='high'||w.quality==='ultra'?3:2;
  for(let j=0;j<blades;j++){
    const a=j*Math.PI/blades,dx=Math.cos(a),dz=Math.sin(a);
    for(let i=0;i<=2;i++){
      const t=i*.5;
      for(const side of [-1,1]){
        const radius=.63*side,k=positions.length/3;
        positions.push(dx*radius-dz*t*t*.13,t*(.53-j*.058),dz*radius+dx*t*t*.13);
        uv.push((side+1)/2,t);
        colors.push(.31+t*.88,.34+.66*t,.21+.59*t);
        if(i&&side===1)index.push(k-3,k-2,k,k-3,k,k-1);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  for(const [key,values] of Object.entries({position:positions,uv,color:colors}))geo.setAttribute(key,new THREE.Float32BufferAttribute(values,key==='uv'?2:3));
  geo.setIndex(index);geo.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(canvas),side:THREE.DoubleSide,
    vertexColors:true,alphaTest:.4,alphaToCoverage:true});
  mat.onBeforeCompile=s=>{
    s.uniforms.meadowTime=w.waterClock;
    s.vertexShader='uniform float meadowTime;\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 base=instanceMatrix[3].xyz;
        float d=distance(cameraPosition,base);
        float visible=1.-smoothstep(9.,18.,d);
        transformed.x+=position.y*position.y*.29*sin(meadowTime*1.47+base.x*.71+base.z*.53);
        transformed.y*=visible;
      `);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nif(!gl_FrontFacing)normal=-normal;');
  };
  const grass=new THREE.InstancedMesh(geo,mat,w.profile.near);
  grass.frustumCulled=false;grass.count=0;grass.receiveShadow=true;
  grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return grass;
}
