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
    if(!cheap){
      s.uniforms.cloudAtlas={value:w.sky.material.map};
      s.uniforms.skyDrift={value:w.sky.material.map.offset};
    }
    s.uniforms.sunDir={value:w.sunVector.clone().normalize()};
    s.vertexShader='attribute float shelf; varying float bank; varying vec3 waterPoint;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        waterPoint=(modelMatrix*vec4(position,1.)).xyz;
        bank=shelf;`);
    s.fragmentShader='uniform sampler2D cloudAtlas; uniform vec2 skyDrift; varying vec3 waterPoint; varying float bank; uniform vec3 sunDir; uniform float elapsed;\n'+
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
        vec3 mirror=reflect(-viewDirWorld,ripple);
        vec3 sky=mix(vec3(.39,.64,.87),vec3(.043,.23,.59),smoothstep(.01,.53,mirror.y));
        #ifdef USE_MAP
          vec2 sphere=vec2(atan(mirror.z,-mirror.x)*.159155,.5+asin(clamp(mirror.y,0.,1.))*.31831);
          float cloud=texture2D(cloudAtlas,sphere+skyDrift).r;
          sky=mix(sky,vec3(.78,.89,1.),smoothstep(.11,.74,cloud)*.81);
          sky=mix(sky,vec3(.066,.137,.103),bank*.57*(1.-smoothstep(-.06,.15,mirror.y)));
        #endif
        float shallow=smoothstep(.22,1.,bank);
        vec3 tint=mix(vec3(.013,.115,.238),vec3(.052,.319,.287),shallow);
        diffuseColor.rgb=mix(tint,sky,.16+f*.62);
        diffuseColor.a=1.-shallow*.45;
        float sparkle=max(0.,dot(mirror,sunDir));
        diffuseColor.rgb+=vec3(1.,.94,.72)*(pow(sparkle,188.)*1.63+pow(sparkle,32.)*.11);
        float crest=.05*sin(q.x*.98+elapsed*.7+q.y*.52)+slope.x*.45;
        diffuseColor.rgb+=vec3(.33,.49,.53)*smoothstep(.88,1.046,bank+crest);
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

// Irregular clusters at the waterline, independent of gameplay randomness.
export function banks(w,stones){
  const tint=new THREE.Color(0x938b78);
  for(const r of w.streams){
    for(let i=9;i<r.len;i+=w.quality==='low'?17:8){
      for(const sign of [-1,1]){
        const t=w.terrainNoise(r.ax+i,sign*r.az+sign,804);
        if(t<.38)continue;
        const a=sign*(30+13*t);
        const x=r.ax+r.dx*i+r.dz*a,z=r.az+r.dz*i-r.dx*a;
        if(w.isNearRoad(x,z,4)||w.isNearBuildings(x,z,4)||!w.natureClear(x,z,1))continue;
        const y=w.renderedHeight(x,z),level=r.y0+(r.y1-r.y0)*i/r.len;
        if(y<level-1||y>level+3)continue;
        if(y>level+.36&&t>.78)w.plant(9,x,y,z,.92,1.48);
        else w.natureInstance(stones,x,y+.08,z,1.25*t,t*.67,t*1.36,0,i,0,tint);
      }
    }
  }
}
