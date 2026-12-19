import * as THREE from 'three';

// Periodic wave slopes, sampled at two scales. No reflection render target.
function ripples(){
  const n=128,data=new Uint8Array(n*n*4);
  for(let z=0,k=0;z<n;z++)for(let x=0;x<n;x++){
    let a=0,b=0;
    for(let j=1;j<=14;j++){
      const u=Math.round(Math.cos(j*2.4)*j),v=Math.round(Math.sin(j*2.4)*j*1.6);
      const r=Math.cos((x*u+z*v)*Math.PI*2/n+j)*.055/j;
      a+=u*r;b+=v*r;
    }
    data[k++]=128+124*a;data[k++]=128+124*b;data[k++]=245;data[k++]=255;
  }
  const map=new THREE.DataTexture(data,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function waterSurface(w){
  const cheap=w.quality==='low';
  const mat=new THREE.MeshStandardMaterial({map:cheap?null:ripples(),roughness:.31,metalness:.04,
    transparent:!cheap,opacity:1,side:THREE.FrontSide});
  mat.onBeforeCompile=s=>{
    s.uniforms.elapsed=w.waterClock;
    s.uniforms.sunDir={value:w.sunVector.clone().normalize()};
    s.vertexShader='attribute float shelf; varying float bank; varying vec3 waterPoint;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        waterPoint=(modelMatrix*vec4(position,1.)).xyz;
        bank=shelf;`);
    s.fragmentShader='varying vec3 waterPoint; varying float bank; uniform vec3 sunDir; uniform float elapsed;\n'+
      s.fragmentShader.replace('#include <map_fragment>',`
        vec2 q=waterPoint.xz+.43*sin(waterPoint.zx*.25+elapsed*.13);
        vec2 slope;
        #ifdef USE_MAP
          slope=texture2D(map,q*.086+elapsed*vec2(.021,-.014)).xy-.5;
          slope+=.55*(texture2D(map,mat2(.8,-.6,.6,.8)*q.yx*.245+elapsed*vec2(-.021,.026)).xy-.5);
        #else
          slope=.055*sin(q*.94+elapsed+cos(q.yx*.29));
        #endif
        slope*=1.-.72*smoothstep(100.,470.,distance(waterPoint,cameraPosition));
        vec3 viewDirWorld=normalize(cameraPosition-waterPoint);
        vec3 ripple=normalize(vec3(slope.x,1.,slope.y));
        float f=pow(1.-clamp(dot(viewDirWorld,ripple),0.,1.),4.);
        vec3 tint=mix(vec3(.011,.10,.195),vec3(.067,.353,.331),bank);
        diffuseColor.rgb=mix(tint,vec3(.225,.451,.713),f*.79);
        diffuseColor.a=1.-bank*.34;
        float sparkle=max(0.,dot(reflect(-viewDirWorld,ripple),sunDir));
        diffuseColor.rgb+=vec3(1.,.92,.65)*pow(sparkle,175.)*1.6;
        diffuseColor.rgb+=vec3(.43,.55,.58)*smoothstep(.86,1.12,bank+slope.x);
      `).replace('#include <normal_fragment_maps>','normal=normalize(mat3(viewMatrix)*ripple);');
  };
  return mat;
}

export function shoreline(g,weight){
  const p=g.attributes.position;
  const shelf=new Float32Array(p.count);
  for(let i=0;i<p.count;i++)shelf[i]=weight(p.getX(i),p.getZ(i),i);
  g.setAttribute('shelf',new THREE.BufferAttribute(shelf,1));
  return g;
}
