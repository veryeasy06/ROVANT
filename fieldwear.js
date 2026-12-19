import * as T from 'three';
import {parts} from './workshop.js';

// Local bind coordinates keep the pattern attached to the fabric through
// animation. The five authoring masks never include skin, hair or equipment.
function fabric(body){
  const dyes=Array.from({length:5},()=>new T.Color());
  const print={value:0};
  const mat=body.material=body.material.clone();
  mat.onBeforeCompile=s=>{
    s.uniforms.fabric={value:dyes};
    s.uniforms.printType=print;
    s.vertexShader=`
      attribute float _garment;
      uniform vec3 fabric[5];
      varying vec3 clothPoint;
      varying float printed;
    `+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
      clothPoint=position;
      printed=0.;
      if (_garment>0.5) {
        int slot=int(_garment)-1;
        float ref=slot==0?.010:slot==1?.015:slot==2?.029:slot==3?.008:.055;
        vColor.rgb=fabric[slot]*clamp(vColor.g/ref,.32,1.68);
        if(slot==1||slot==2) printed=1.;
      }`);
    s.fragmentShader=`
      varying vec3 clothPoint;
      varying float printed;
      uniform float printType;
      float ink(vec2 p){
        vec2 id=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 n=fract(sin(dot(id,vec2(41.,137.))+vec4(0.,41.,137.,178.))*1325.71);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if (printed>.01) {
        vec2 p=clothPoint.xy+clothPoint.zy*vec2(.72,.25);
        float weave=sin(p.y*840.)*cos(p.x*814.)*(1.-smoothstep(.001,.005,length(fwidth(p))));
        diffuseColor.rgb*=1.+.08*weave;
        if(printType>.5) {
          vec2 uv=p*vec2(14.,23.);
          if(printType>1.5) uv=floor(uv*3.)/3.;
          float tone=ink(uv)*.64+ink(uv*2.9)*.36;
          vec3 shade=tone<.36 ? vec3(.27,.29,.31) : tone<.56 ? vec3(.84) :
                     tone<.69 ? vec3(1.6,1.49,1.23) : vec3(.48,.47,.39);
          diffuseColor.rgb*=mix(vec3(1.),shade,printed);
        }
      }`);
  };
  return outfit=>{
    outfit.colors.forEach((c,i)=>dyes[i].set(c));
    print.value=outfit.print;
  };
}

function webbing(){
  const {box,finish}=parts();
  const dark=0x232933,edge=0x626863;
  box(0x363e41,0,.274,-.133,.321,.338,.119,.048);
  for(const s of [-1,1]){
    box(0x434949,s*.128,.354,-.123,.062,.218,.052,.016,.39,0,-s*.13);
    box(dark,s*.124,.351,-.157,.066,.043,.021,.005,.3);
    box(edge,s*.124,.351,-.169,.047,.01,.006,.001);
    box(0x303438,s*.183,.18,-.079,.044,.172,.154,.018);
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.076;
    box(0x424846,x,.189,-.194,.071,.151,.062,.012);
    box(0x222626,x,.253,-.196,.063,.04,.045,.006);
    box(0x545957,x,.242,-.213,.073,.053,.032,.006,.11);
    box(dark,x,.219,-.228,.024,.038,.007,.003);
    for(let j=0;j<2;j++)box(0x323939,x,.15+j*.03,-.226,.067,.013,.004);
  }
  for(let j=0;j<3;j++)box(0x535752,0,.282+j*.031,-.191,.274,.018,.008,.003);
  box(0x171c21,0,.388,-.188,.145,.058,.012,.005);
  for(const [x,y,w,h,a] of [[-.017,0,.009,.036,0],[0,.014,.032,.008,0],[.015,.006,.008,.019,0],[0,-.002,.036,.007,0],[-.005,-.009,.01,.024,-.7]])
    box(0xffb638,-x,.388+y,-.195,w,h,.002,0,0,0,-a);
  return finish(.84,.09);
}

function glasses(){
  const {box,finish}=parts();
  for(const s of [-1,1]){
    box(0x161c22,s*.037,.132,-.12,.078,.048,.029,.012,0,-.32*s);
    box(0x344c5a,s*.037,.132,-.128,.067,.036,.024,.011,0,-.32*s);
    box(0x93adad,s*.04,.143,-.14,.041,.002,.002,0,0,-.32*s);
    box(0x171d21,s*.077,.137,-.082,.009,.014,.078,.003);
    box(0xfdbc49,s*.067,.14,-.115,.012,.005,.009,.002);
  }
  box(0x15181b,0,.141,-.135,.032,.009,.01,.003);
  return finish(.24,.4);
}

export function fitClothes(rig,outfit){
  const dye=fabric(rig.body);
  const g=glasses(),vest=webbing();
  rig.headGroup.add(g);
  rig.torso.add(vest);
  const pack=rig.pack.material=rig.pack.material.clone();
  // Neutralise the bag's original olive tint on fabric only, leaving the
  // embroidered gold insignia and the dark clips intact.
  const tint={value:new T.Color()};
  pack.onBeforeCompile=s=>{
    s.uniforms.packColor=tint;
    s.fragmentShader='uniform vec3 packColor;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if (diffuseColor.r<.38 && diffuseColor.g>.021)
        diffuseColor.rgb=packColor*diffuseColor.g/.094;`);
  };
  rig.dress=kit=>{
    dye(kit);
    tint.value.set(kit.colors[4]);
    g.visible=kit.glasses;
    vest.visible=kit.vest;
  };
  rig.dress(outfit);
}
