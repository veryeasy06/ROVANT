import * as THREE from 'three';
import {surface} from './surfaces.js';

// RGB weights measure proximity to shoulders, fresh water, and tilled land.
// Calculate once per terrain vertex, never inside the per-frame loop.
export function habitat(w,x,z,y){
  let road=0,wet=0,field=0;
  for(const r of w.roadCandidates(x,z)){
    if(!r.bridge)road=Math.max(road,1-w.smooth(r.width*.48,r.width*.48+12,w.roadProjection(r,x,z).d));
  }
  for(const [a,b,rx,rz] of w.lakes){
    if(Math.abs(x-a)>rx*1.6||Math.abs(z-b)>rz*1.6)continue;
    wet=Math.max(wet,1-w.smooth(.92,1.34,w.lakeDistance(x,z,a,b,rx,rz)));
  }
  for(const r of w.streams){
    if(Math.abs(x-r.ax)>r.len+60||Math.abs(z-r.az)>r.len+60)continue;
    wet=Math.max(wet,1-w.smooth(28,55,w.roadProjection(r,x,z).d));
  }
  for(const f of w.facilities){
    if(f.type!=='farm'||Math.abs(x-f.x)>f.w)continue;
    field=Math.max(field,1-w.smooth(0,48,Math.max(Math.abs(x-f.x)-f.w*.5,Math.abs(z-f.z)-f.d*.5)));
  }
  return [road,wet,field];
}

// Atlas rows are packed north-to-south. Mirror coordinates across cell
// boundaries so texture derivatives stay bounded as the camera moves.
const sample=`
varying vec3 landPoint;
varying vec3 habitatMask;
varying float inclination; varying vec3 slopeAxis;
vec3 layerAt(vec2 index,vec2 uv){
  vec2 tile=1.-abs(mod(uv,2.)-1.);
  return texture2D(map,(index+.018+.964*tile)*vec2(.25,.5)).rgb;
}
`;
const blend=`
vec2 site=landPoint.xz;
float altitude=landPoint.y;
float cameraRange=distance(cameraPosition,landPoint);
float farMix=smoothstep(27.,118.,cameraRange);
vec2 rotateUV=mat2(.8,-.6,.6,.8)*site;

vec3 macroSample=layerAt(vec2(0.,1.),rotateUV*.014);
float field=sin(site.x*.104+sin(site.y*.21)*.9)+sin(site.y*.083+cos(site.x*.054));
float breakUp=macroSample.g-.37+field*.043;
float dry=clamp(.24+breakUp*1.85+habitatMask.b*.5,.02,.85);
float blade=.9;
if(cameraRange<118.){
  vec2 macroShift=sin(site.yx*.93+sin(site*.67));
  vec3 leaf=layerAt(vec2(0.,1.),site*.24+.03*macroShift);
  vec3 straw=layerAt(vec2(1.,1.),rotateUV*.125);
  blade=mix(leaf.g*2.33,straw.g*1.56,dry);
}
vec3 turf=mix(vec3(.112,.235,.036),vec3(.365,.342,.082),dry);
turf*=mix(clamp((blade-.89)*1.55+.9,.24,1.68),1.,farMix)*(.59+.88*macroSample.g+.09*sin(site.x*.04+sin(site.y*.037)*3.));
float wet=habitatMask.g;
float verge=smoothstep(.25,.94,habitatMask.r+breakUp*.22);
float trail=(1.-smoothstep(.032,.16,abs(field+.11)))*smoothstep(.19,.39,dry);
float soilWeight=max(max(wet,verge),max(habitatMask.b*.46,.61*trail*(1.-farMix)));
turf*=.92+field*.048;
if(soilWeight>.005){
  vec3 soil=layerAt(vec2(2.,1.),site*.235);
  vec3 gravel=layerAt(vec2(3.,1.),rotateUV*.31);
  vec3 bank=mix(soil*soil*1.24,gravel*gravel,mix(.24,.74,verge));
  turf=mix(turf,bank,soilWeight*.96);
}
float cliff=max(1.-smoothstep(.57,.95,inclination+breakUp*.22),smoothstep(115.,293.,altitude+breakUp*121.));
cliff*=.84+.16*smoothstep(162.,323.,altitude);
vec2 rockUV=vec2(landPoint.x-landPoint.z*.47,altitude+.44*landPoint.z);
if(cliff>.005){
  vec3 face=layerAt(vec2(0.,0.),rockUV*.051+rotateUV*.007);
  vec3 scree=layerAt(vec2(0.,0.),vec2(site.y+.24*site.x,altitude-.14*site.x)*.009);
  vec3 axis=pow(slopeAxis,vec3(3.));
  axis/=max(.001,axis.x+axis.y+axis.z);
  vec2 bedding=vec2(site.x*.033,altitude*.045+site.x*.01+breakUp*.6);
  float strata=0.;
  if(axis.z>.005)strata+=layerAt(vec2(0.,0.),bedding).g*axis.z;
  if(axis.x>.005)strata+=layerAt(vec2(0.,0.),vec2(site.y*.027,altitude*.033-site.y*.011)).g*axis.x;
  if(axis.y>.005)strata+=layerAt(vec2(0.,0.),rotateUV*.034).g*axis.y;
  float band=sin(altitude*.047+site.x*.034+breakUp*8.+scree.g*6.);
  float mineral=(.23*face.g+.37*scree.g+.40*strata);
  vec3 stone=mix(vec3(.185,.146,.112),vec3(.135,.153,.18),smoothstep(48.,240.,altitude));
  stone*=clamp(pow(mineral*2.13,3.65)*(.94+band*.046),.23,2.);
  stone+=vec3(.055,.035,.009)*smoothstep(.43,.65,scree.r);
  turf=mix(turf,stone,cliff);
  if(altitude>193.){
    float snow=smoothstep(323.,447.,altitude+68.*breakUp+131.*(strata-.5))*smoothstep(.59,.92,inclination);
    turf=mix(turf,vec3(.86,.94,1.)*layerAt(vec2(2.,0.),rotateUV*.075),snow);
  }
}
if(altitude<10.)turf=mix(turf,layerAt(vec2(1.,0.),site*.18)*vec3(.96,.85,.63),1.-smoothstep(2.,9.,altitude));
diffuseColor.rgb=turf;
`;
export function terrainMaterial(quality){
  const mat=new THREE.MeshStandardMaterial({map:surface('terrain',false,quality==='low'?.5:1),roughness:.93});
  mat.map.anisotropy=quality==='ultra'?8:quality==='high'?4:1;
  if(quality!=='low'){
    mat.roughnessMap=surface('rough',false);
    mat.normalMap=surface('field-normal',false);
    mat.normalScale.setScalar(.38);
  }
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 habitat; varying vec3 landPoint; varying vec3 habitatMask; varying float inclination; varying vec3 slopeAxis;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      landPoint=position; habitatMask=habitat; inclination=normal.y; slopeAxis=abs(normal);`);
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',sample+'\nvoid main() {')
      .replace('#include <map_fragment>',blend)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        #ifdef USE_ROUGHNESSMAP
        vec3 rm=vec3(.74);
        if(cameraRange<140.)rm=mix(texture2D(roughnessMap,site*.234).rgb,rm,farMix);
        roughnessFactor=clamp(mix(mix(rm.r,rm.b,soilWeight),rm.g,cliff)+.13-.29*wet,.42,1.);
        #else
        roughnessFactor=clamp(.93-.36*wet+.12*breakUp,.44,1.);
        #endif
`);
    if(mat.normalMap){
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        if(cameraRange<140.){
        vec3 nMap=texture2D(normalMap,site*.27).xyz;
        if(cliff>.08)nMap=mix(nMap,layerAt(vec2(3.,0.),rockUV*.051),cliff);
        nMap=nMap*2.-1.;
        nMap.xy*=normalScale*(1.-farMix);
        normal=normalize(tbn*nMap);
        }`);
    }
  };
  return mat;
}
