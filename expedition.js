import * as T from 'three';
import {parts} from './workshop.js';

const blackSteel=0x272927;
const iron=0x363839, trim=0x222527, rim=0x626361, rubber=0x292929, bolt=0x969183;
const lamp=0xfff4d7, amber=0xfe9436, canvas=0x6e684b, red=0x9c3626;
export const fieldTypes={
  Royal:{paint:0x656448,radius:.485}, Dune:{paint:0x3b536b,radius:.43},
  Atlas:{paint:0xb19d78,radius:.43}, Ranger:{paint:0x586046,radius:.445},
  Nomad:{paint:0x52563a,radius:.48}
};

// Weathering follows body coordinates, so the mud and paint stay registered
// through steering, suspension travel and changes in vehicle orientation.
function weather(mesh,paint,camo=0,tyre=false){
  const material=mesh.material;
  material.onBeforeCompile=s=>{
    s.uniforms.enamel={value:new T.Color(paint)};
    s.uniforms.camouflage={value:camo};
    s.uniforms.tread={value:Number(tyre)};
    s.vertexShader='varying vec3 coachPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoachPoint=position;');
    s.fragmentShader=`
      varying vec3 coachPoint;
      uniform vec3 enamel;
      uniform float camouflage, tread;
      float grit(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float stain(vec2 p){
        vec2 n=floor(p),a=fract(p);
        a=a*a*(3.-2.*a);
        return mix(mix(grit(n),grit(n+vec2(1.,0.)),a.x),mix(grit(n+vec2(0.,1.)),grit(n+1.),a.x),a.y);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 panel=coachPoint.xy+coachPoint.zy*vec2(.82,.4)+coachPoint.zx*vec2(.12,.33);
      float worn=1.-smoothstep(18.,64.,length(vViewPosition));
      if (worn>0. && diffuseColor.r<.9) {
        float pitting=grit(floor(panel*310.));
        float dust=stain(panel*16.)*.53+.27*stain(panel*49.)+.2*pitting;
        if(distance(diffuseColor.rgb,enamel)<.003 && camouflage>0.){
          float n=.68*stain(panel*2.45)+.24*stain(panel*6.)+.08*stain(panel*21.);
          vec3 mottled=n<.34?vec3(.028,.032,.03):n<.53?vec3(.107,.121,.068):
                       n<.655?vec3(.19,.156,.086):vec3(.052,.066,.046);
          diffuseColor.rgb=mix(diffuseColor.rgb,mottled,camouflage*worn);
        }
        float splash=mix(1.-smoothstep(.34,1.22,coachPoint.y),smoothstep(.14,.38,length(coachPoint.yz)),tread);
        float dirt=smoothstep(.57,.846,dust+.105*splash);
        diffuseColor.rgb*=1.+(dust-.5)*.59*worn;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.225,.155,.095),worn*(.045+.52*splash)*dirt);
        if (pitting>.987 && dust>.76)diffuseColor.rgb+=.21*worn;
      }`).replace('#include <opaque_fragment>',`
      if(diffuseColor.r>.95) outgoingLight+=diffuseColor.rgb*1.65;
      #include <opaque_fragment>`);
  };
  return mesh;
}

function tube(batch,c,r,a,b,n=8){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a));
  const g=new T.CylinderGeometry(r,r,axis.length()+r*.5,n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
  batch.add(g,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
}

// Eight-corner cross sections give the bonnet, wheel surrounds and hull
// distinct profiles without a separate mesh per panel.
function hull(batch,c,sections){
  const vertices=[],index=[];
  for(const [z,w,base,top,chamfer] of sections){
    const k=vertices.length/3,d=chamfer;
    for(const [x,y] of [[-w+d,base],[w-d,base],[w,base+d],[w,top-d],[w-d,top],[-w+d,top],[-w,top-d],[-w,base+d]])vertices.push(x,y,z);
    for(let i=0;k&&i<8;i++){
      const a=k+i,b=k+(i+1)%8;
      index.push(a-8,b-8,b,a-8,b,a);
    }
  }
  const k=vertices.length/3-8;
  for(let i=1;i<7;i++)index.push(0,i+1,i,k,k+i,k+i+1);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(index);
  const flat=g.toNonIndexed();flat.computeVertexNormals();g.dispose();
  batch.add(flat,c,0,0,0);
}

export function fieldWheel(){
  const b=parts();
  const drum=(c,r,w)=>b.add(new T.CylinderGeometry(r,r,w,28),c,0,0,0,0,0,Math.PI/2);
  drum(rubber,.417,.332);drum(iron,.251,.359);
  drum(0x141616,.224,.366);drum(rim,.112,.388);drum(trim,.073,.404);
  for(const s of [-1,1]){
    for(const [radius,thickness,x,c] of [[.334,.076,.111,rubber],[.277,.009,.164,iron],[.243,.013,.178,rim]]){
      b.add(new T.TorusGeometry(radius,thickness,6,28),c,s*x,0,0,0,Math.PI/2);
    }
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      b.box(0x54524e,s*.182,.163*Math.cos(a),.163*Math.sin(a),.024,.139,.04,0,a+.11);
      b.add(new T.CylinderGeometry(.011,.011,.012,6),bolt,s*.198,.092*Math.cos(a),.092*Math.sin(a),0,0,Math.PI/2);
    }
    for(let j=0;j<30;j++){
      const a=(j+.32*s)*Math.PI/15;
      b.box(0x343434,s*.128,.399*Math.cos(a),.399*Math.sin(a),.116,.075,.07,0,a,.26*s);
      b.box(0x393837,s*.038,.423*Math.cos(a+.05),.423*Math.sin(a+.05),.1,.044,.068,0,a+.05,-s*.36);
    }
  }
  return weather(b.finish(.8,.12),0,0,true);
}

function stowage(d,x,y,z,w,h,l,col){
  d.box(col,x,y,z,w,h,l,.039);
  d.box(iron,x,y+h*.31,z,w+.01,.02,l+.01);
  for(const side of [-1,1]){
    d.box(trim,x+w*.31*side,y,z,.038,h+.021,l+.022);
    d.box(rim,x+w*.31*side,y+h*.19,z-l*.5-.016,.055,.065,.018);
  }
}
function jerry(d,x,y,z,col){
  d.box(col,x,y,z,.21,.43,.32,.045);
  d.box(col,x,y+.226,z,.12,.065,.19,.024);
  d.box(trim,x,y+.22,z-.098,.14,.043,.072);
  for(const s of [-1,1]){
    d.box(iron,x,y,z+s*.117,.225,.455,.023);
    d.box(rim,x,y,z,.22,.022,.35,0,s*.9);
  }
}
function rack(d,y,z,l){
  for(const s of [-1,1]){
    tube(d,iron,.024,[.71*s,y,z-l/2],[.71*s,y,z+l/2]);
    for(const k of [-1,1])tube(d,trim,.022,[.66*s,y-.115,z+k*l*.36],[.71*s,y,z+k*l*.36]);
    tube(d,iron,.024,[-.71,y,z+l*s*.5],[.71,y,z+l*s*.5]);
  }
  for(let i=-2;i<=2;i++)d.box(iron,0,y-.064,z+i*l*.23,1.46,.05,.073);
  stowage(d,-.265,y+.105,z-.11,.77,.325,.78,0x4c5042);
  d.add(new T.CylinderGeometry(.146,.146,1.08,14),canvas,.387,y+.092,z,Math.PI/2);
  for(const k of [-1,1])d.add(new T.CylinderGeometry(.155,.155,.045,14),trim,.387,y+.092,z+k*.32,Math.PI/2);
  d.box(trim,0,y,z-l/2-.052,1.21,.126,.13,.027);
  for(let i=-11;i<=11;i++)d.box(lamp,i*.049,y,z-l/2-.122,.039,.069,.012);
}
function windshield(b,d,g,Z,C,H,Y,w,slant,screen,truck,paint){
  const front=Z-C/2,back=Z+C/2,hi=H-.09;
  const shape=new T.BoxGeometry(w*2,hi-Y,C);
  const pos=shape.attributes.position;
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>0){
    pos.setX(i,pos.getX(i)*.915);
    pos.setZ(i,pos.getZ(i)+(pos.getZ(i)<0?slant:-.076));
  }
  shape.computeVertexNormals();
  g.add(shape,0x233444,0,(Y+hi)/2,Z);

  b.box(paint,0,H-.054,Z+(slant-.076)/2,w*1.92,.118,C-slant+.056,.05);
  // Dash and bolsters are visible through smoked glass, especially in profile.
  const chair=front+(truck?.91:1.075);
  b.box(trim,0,Y+.01,front+.198,1.73,.132,.417,.049);
  b.box(trim,0,H-.119,Z,.14,.095,.442);
  d.box(rubber,0,H-.231,front+slant+.056,.328,.104,.056,.015);
  tube(d,trim,.021,[0,H-.095,front+slant+.12],[0,H-.228,front+slant+.053]);
  d.add(new T.TorusGeometry(.16,.018,6,20),iron,-.377,Y+.084,front+.566,-.48);
  tube(d,trim,.048,[-.377,Y-.03,front+.209],[-.377,Y+.08,front+.566]);
  for(const s of [-1,1]){
    const X=s*w;
    b.box(trim,s*.414,Y+.121,chair+.211,.55,.594,.146,.052,.105);
    b.box(iron,s*.414,Y+.451,chair+.236,.307,.212,.153,.05);
    tube(d,trim,.026,[X,Y,front-.013],[X*.915,hi,front+slant-.013]);
    tube(d,trim,.025,[X,Y,front],[X,Y,back]);
    tube(d,trim,.023,[X*.915,hi-.014,front+slant],[X*.915,hi-.014,back]);
    d.box(iron,X*1.039,Y-.189,front+slant+.099,.025,.153,.046);
    for(const h of [Y-.213,Y-.142])d.box(bolt,X*1.056,h,front+slant+.099,.015,.022,.023);
  }
  tube(d,trim,.029,[-w,Y,front-.023],[w,Y,front-.023]);
  tube(d,trim,.039,[-w*.915,hi-.027,front+slant-.044],[w*.915,hi-.027,front+slant-.044]);
  for(const s of [-1,1]){
    const X=s*w;
    for(const [z,off] of [[front,slant],[back,-.076]]){
      tube(b,paint,.065,[X,Y,z],[X*.915,hi,z+off]);
    }
    const count=truck?1:screen?3:2;
    const step=(C-slant)/count;
    for(let j=0;j<count;j++){
      const z=front+slant+step*(j+.5);
      d.box(trim,X*1.044,Y-.24,z-step/2,.015,.48,.014);
      d.box(iron,X*1.053,Y-.096,z+step*.26,.05,.049,.183,.009);
      if(j!==0||screen){
        for(let i=1;i<6;i++){
          const t=i/6;
          d.box(iron,X*(1.035-.083*t),Y+(hi-Y)*t,z,.019,.019,step-.052);
        }
        for(let i=-3;i<=3;i++){
          tube(d,iron,.009,[X*1.034,Y,z+i*step/8],[X*.953,hi,z+i*step/8],5);
        }
      }
      if(j!==0)tube(b,paint,.068,[X,Y,z-step/2],[X*.915,hi,z-step/2]);
    }
    d.box(trim,X+.145*s,Y+.161,front+.25,.19,truck?.321:.156,.116,.033);
    d.box(rim,X+.145*s,Y+.161,front+.31,.141,truck?.271:.112,.012);
    tube(d,iron,.024,[X,Y+.03,front+.33],[X+.146*s,Y+.144,front+.25]);
    tube(d,trim,.014,[s*.743,Y+.072,front-.03],[s*.14,Y+.113,front-.029]);
    if(screen)for(let j=1;j<=8;j++){
      const x=s*j*.095;
      tube(d,iron,.011,[x,Y,front-.04],[x,hi,front+slant-.04],5);
    }
  }
  if(screen||truck)tube(b,paint,.037,[0,Y,front-.018],[0,hi,front+slant-.018]);
  if(screen)for(let j=1;j<=6;j++)d.box(iron,0,Y+(hi-Y)*j/7,front+slant*j/7-.04,1.72,.019,.018);
  for(let j=-2;j<=2;j++)d.box(amber,j*.275,H-.029,front+slant-.073,.096,.042,.029);
}

function frontGuard(b,d,f,y,buggy,truck){
  const z=-f-.062;
  b.box(iron,0,.53,z,buggy?1.21:1.985,.186,.164,.041);
  b.box(trim,0,y-.068,z+.052,.904,truck?.61:.352,.096,.03);
  for(let i=0;i<(truck?8:5);i++)d.box(iron,0,y+.073-i*.059,z-.008,.851,.021,.046);
  for(const s of [-1,1]){
    const x=s*(buggy?.555:.683);
    b.box(trim,x,y,z+.061,.402,.177,.12,.024);
    for(let k=-1;k<=1;k++)d.box(lamp,x+k*.107,y,z-.011,.084,.064,.037);
    if(!buggy)d.box(amber,x+s*.189,y,z-.014,.055,.106,.036);
    tube(d,iron,.043,[s*.465,.464,z-.133],[s*.433,y+.18,z-.133]);
    tube(d,iron,.031,[s*.433,y+.17,z-.124],[s*.915,y+.144,z-.055]);
    tube(d,iron,.033,[s*.914,y+.144,z-.055],[s*.884,.59,z-.084]);
    tube(d,iron,.03,[s*.87,.59,z-.084],[s*.45,.59,z-.13]);
    d.add(new T.TorusGeometry(.071,.014,6,14),bolt,s*.291,.446,z-.154);
    if(truck)for(let j=0;j<4;j++)d.box(iron,x-.132+j*.088,y,z-.055,.012,.259,.015);
  }
  for(const h of [y+.178,y-.122])tube(d,iron,.036,[-.44,h,z-.134],[.44,h,z-.134]);
  d.box(blackSteel,0,.557,z-.119,.455,.219,.17,.017);
  d.box(rim,0,.548,z-.211,.361,.069,.032);
  d.box(trim,0,.547,z-.229,.267,.024,.012);
  d.box(red,0,.49,z-.244,.034,.154,.02,.006,.12,0,.13);
}

function cage(b,d,paint){
  // Separate seat buckets, harnesses and a tubular, open roll cage.
  b.box(trim,0,.637,0,1.59,.109,2.1);
  for(let j=0;j<8;j++)d.box(rim,0,.841-j*.035,-2.124,.763,.012,.016);
  for(const s of [-1,1]){
    tube(d,iron,.024,[s*.289,.82,-2.024],[s*.421,1.108,-.944]);
    for(let k=0;k<3;k++)d.box(bolt,.798*s,.986,-.605+k*.569,.024,.029,.029);
    for(let j=0;j<5;j++)tube(d,iron,.011,[s*.749,1.12,.682+j*.143],[s*.722,1.69-j*.119,.682+j*.143]);
  }
  b.box(iron,0,1.014,-.76,1.44,.251,.224,.056);
  for(const s of [-1,1]){
    const x=s*.75;
    const posts=[[x,1.074,-.969],[s*.684,1.84,-.394],[s*.687,1.84,.695],[x,1.072,1.44]];
    for(let j=1;j<posts.length;j++)tube(b,iron,.052,posts[j-1],posts[j],10);
    tube(b,iron,.045,[x,.661,.64],posts[2]);
    tube(d,rim,.024,[x,.712,.584],[x,1.722,1.07]);
    b.box(paint,x,.892,.007,.082,.425,1.516,.037);
    d.box(iron,x,.996,.895,.067,.61,.152,.011,-.42);
    jerry(d,.862*s,.974,1.051,canvas);
    const c=.377*s;
    b.box(trim,c,.775,.209,.541,.171,.561,.068);
    b.box(trim,c,1.084,.449,.531,.724,.184,.072,.175);
    b.box(rubber,c,1.495,.51,.335,.24,.194,.072,.16);
    for(const k of [-1,1]){
      d.box(iron,c+k*.153,1.148,.349,.071,.626,.054,.018,.17,0,k*.12);
      d.box(rim,c+k*.138,1.031,.293,.079,.067,.038,.01,.17);
    }
    for(let j=0;j<7;j++)tube(d,iron,.009,[x,1.117+j*.092,.64],[x,1.117+j*.092,1.3-j*.09]);
    tube(d,iron,.026,[x,1.31,-.643],[x*1.22,1.33,-.69]);
    d.box(trim,x*1.24,1.337,-.69,.143,.101,.094,.017);
    // Exposed double wishbones and red coilovers.
    for(const a of [-1,1]){
      for(const y of [.391,.561])tube(d,rim,.033,[0,y,a*1.29],[s*.94,y,a*1.29]);
      tube(d,iron,.043,[s*.856,.495,a*1.29],[s*.695,1.019,a*1.29]);
      for(let j=0;j<9;j++)d.add(new T.TorusGeometry(.062,.013,5,10),red,s*(.862-j*.017),.543+j*.049,a*1.29,Math.PI/2,0,s*.44);
    }
  }
  for(const z of [-.39,.691])tube(b,iron,.043,[-.686,1.84,z],[.686,1.84,z]);
  for(let j=-2;j<=2;j++){
    d.box(trim,j*.252,1.937,-.359,.207,.116,.122,.018);
    d.box(lamp,j*.252,1.937,-.424,.16,.066,.013);
  }
  d.add(new T.TorusGeometry(.154,.019,6,22),trim,-.377,1.163,-.249,-.51);
  tube(d,trim,.036,[-.377,1.163,-.249],[-.38,1.056,-.761]);
  tube(d,iron,.012,[.647,1.16,1.155],[.748,2.439,1.378]);
  stowage(d,0,1.235,1.519,1.28,.466,.544,0x4d523e);
}
function flatbed(b,d,paint,f){
  const a=-.127,end=f-.128;
  b.box(iron,0,.813,f-.164,1.77,.476,.307,.03);
  for(const s of [-1,1]){
    b.box(iron,s*.41,.855,.817,.151,.431,4.032);
    d.box(rubber,s*.892,.542,f-.385,.431,.616,.055);
    for(let k=0;k<3;k++)d.box(rim,s*.695,1.243+k*.166,f-.039,.181,.049,.035);
    d.box(trim,s*.182,1.465,f-.036,.051,.537,.053);
  }
  b.box(paint,0,1.111,(end+a)/2,2.026,.195,end-a);
  b.box(paint,0,1.456,end,2.011,.633,.121,.02);
  stowage(d,0,1.551,.694,1.579,.696,1.388,canvas);
  stowage(d,0,1.511,2.067,1.642,.611,.947,0x656749);
  for(const s of [-1,1]){
    b.box(paint,s*.979,1.431,(end+a)/2,.107,.622,end-a,.018);
    b.box(trim,s*.975,1.746,(end+a)/2,.131,.069,end-a);
    for(let j=0;j<5;j++){
      const z=a+j*(end-a)/4;
      d.box(iron,s*1.041,1.441,z,.038,.637,.092);
      tube(d,iron,.026,[s*.96,1.668,z],[s*.96,2.248,z]);
      tube(d,iron,.026,[s*.96,2.248,z],[s*.773,2.429,z]);
      if(s===1)tube(d,iron,.026,[-.773,2.429,z],[.773,2.429,z]);
      for(let k=0;k<3;k++)d.box(bolt,s*1.064,1.244+k*.198,z,.016,.031,.031);
    }
    for(const h of [1.279,1.608,2.044,2.24])tube(d,iron,.022,[s*.963,h,a],[s*.963,h,end]);
    d.box(iron,s*.839,.772,.158,.408,.472,.916,.062);
    for(let j=0;j<3;j++)d.box(rim,s*1.017,.547+j*.158,-.658,.231,.043,.537);
    jerry(d,s*1.002,1.398,-.228,0x616444);
  }
  tube(d,iron,.077,[.849,1.065,-.234],[.849,2.677,-.234]);
  tube(d,iron,.077,[.849,2.677,-.234],[.849,2.742,-.118]);
}

export function expedition([name,L,H]){
  const truck=name==='Royal',van=name==='Atlas',buggy=name==='Nomad',pickup=name==='Dune';
  const {paint,radius}=fieldTypes[name];
  const b=parts(),d=parts(),glass=parts(),f=L/2;
  const cabin=truck?1.496:van?4.031:pickup?2.202:3.129;
  const start=truck?-1.872:van?-1.613:pickup?-1.19:-1.007;
  const end=start+cabin;
  const belt=truck?1.61:van?1.298:1.187;
  const Y=buggy?1.08:belt;
  const nose=truck?1.43:buggy?.908:belt-.125;

  b.box(trim,0,.498,0,1.21,.209,L-.096,.057);
  if(!buggy){
    b.box(paint,0,(belt+.511)/2,(start+end)/2,1.884,belt-.511,cabin,.047);
    windshield(b,d,glass,(end+start)/2,cabin,H,belt,.914,truck?.174:van?.354:.479,van,truck,paint);
    if(!truck)rack(d,H+.124,van?.19:pickup?-.012:.424,van?2.219:1.354);
  }else cage(b,d,paint);
  const hood=buggy?-.895:start+.039;
  hull(b,paint,[[-f,buggy?.582:.842,.526,nose-.094,.065],[-f+.251,buggy?.72:.935,.529,nose,.104],[hood,buggy?.761:.94,.519,Y,.085]]);
  const slope=Math.atan2(Y-nose,hood+f-.251);
  for(let j=0;j<5;j++)d.box(trim,0,Y-.103*Math.tan(slope)-j*.062*Math.tan(slope)+.01,hood-.103-j*.062,.571,.023,.035,0,-slope);
  if(truck)flatbed(b,d,paint,f);
  if(pickup){
    b.box(paint,0,.772,(end+f)/2,1.862,.503,f-end,.032);
    b.box(paint,0,1.125,f-.055,1.913,.389,.109);
    for(const s of [-1,1]){
      b.box(paint,s*.912,1.117,(end+f)/2,.096,.442,f-end);
      tube(d,iron,.033,[s*.876,1.492,end],[s*.876,1.492,f-.083]);
      for(let j=0;j<3;j++)tube(d,iron,.028,[s*.876,1.253,end+j*.623],[s*.876,1.492,end+j*.623]);
    }
    stowage(d,.161,1.211,f-.482,1.098,.407,.704,canvas);
    jerry(d,-.659,1.231,f-.473,red);
  }
  if(van){
    for(const s of [-1,1]){
      b.box(paint,s*.895,1.779,1.682,.104,1.044,1.463,.052);
      d.box(0x484c38,s*.958,1.857,1.514,.073,.676,1.023,.036);
      jerry(d,s*1.01,1.81,2.219,0x555741);
      for(let i=0;i<5;i++)d.box(trim,s*.958,.98+i*.053,1.282,.039,.023,.507);
    }
    b.box(paint,0,1.395,f-.086,1.887,1.693,.18,.067);
  }
  const axles=truck?[-1,.339,1]:[-1,1];
  for(const s of [-1,1]){
    const x=s*.956;
    tube(d,iron,.052,[x,.466,-.836],[x,.466,truck?.335:.91]);
    tube(d,rim,.031,[x*1.115,.503,-.895],[x*1.115,.503,truck?.342:.914]);
    if(!buggy&&!truck){
      tube(d,iron,.057,[x,1.082,start+.096],[x,H+.151,start+.575]);
      d.box(trim,x,H+.136,start+.574,.162,.152,.211,.033);
    }
    for(const axle of axles){
      const z=axle*L*.315;
      // Recess the tyre behind the dark liner, not behind the body panel.
      if(!buggy)b.add(new T.CylinderGeometry(radius+.056,radius+.056,.085,18),trim,x,.446,z,0,0,Math.PI/2);
      for(const k of [-1,0,1]){
        const y=radius*2+.098;
        const color=buggy?paint:iron;
        b.box(color,x,k?y-.17:y,z+k*(radius+.019),.371,.063,k?.43:radius*1.54,0,k*.904);
        if(!buggy)d.box(bolt,s*1.143,k?y-.17:y,z+k*(radius+.019),.012,.023,.023);
      }
    }
    b.box(trim,x*.826,.809,f-.031,.296,.171,.109);
    d.box(0xcf3921,x*.826,.827,f+.028,.232,.087,.017);
    d.box(amber,x*.824,.75,f+.028,.173,.036,.019);
  }
  b.box(iron,0,.546,f,1.877,.164,.154,.034);
  if(van){
    d.box(trim,0,1.508,f+.009,.023,1.456,.019);
    for(const s of [-1,1]){
      d.box(iron,s*.428,1.81,f+.017,.714,.657,.051,.024);
      d.box(0x202931,s*.428,1.81,f+.044,.644,.586,.018);
      for(let j=-2;j<=2;j++){
        d.box(rim,s*.428+j*.103,1.81,f+.061,.015,.568,.023);
        d.box(rim,s*.428,1.81+j*.099,f+.062,.639,.014,.02);
      }
      for(const y of [1.039,2.06])d.box(iron,.868*s,y,f+.014,.131,.088,.062,.012);
      d.box(trim,s*.122,1.31,f+.017,.164,.045,.059,.01);
    }
  }
  if(pickup){
    d.box(iron,0,1.316,f-.041,1.861,.061,.133);
    d.box(trim,0,1.143,f+.014,.327,.092,.031,.011);
    d.box(rim,0,1.16,f+.03,.247,.034,.014);
    for(const s of [-1,1]){
      d.box(rim,s*.606,.935,f+.019,.164,.045,.033);
      d.box(iron,s*.954,.844,-.181,.039,.449,.936,.013);
      for(const x of [-.37,.37])for(const y of [.701,.989])
        d.box(bolt,s*.98,y,x-.181,.022,.038,.038);
    }
  }
  // Rear crossmember, tie downs and stamped registration recess.
  b.box(iron,0,.689,f-.04,1.65,.196,.135,.015);
  d.box(trim,0,.734,f+.043,.525,.178,.038,.012);
  d.box(0xd3c29e,0,.739,f+.066,.437,.103,.02);
  for(let i=-3;i<=3;i++)d.box(iron,i*.05,.739,f+.076,.023,.063,.008);
  for(const s of [-1,1]){
    d.box(rim,s*.542,.524,f+.085,.115,.075,.061);
    d.add(new T.TorusGeometry(.051,.012,5,12),iron,s*.541,.475,f+.106);
    if(!truck&&!buggy){
      tube(d,iron,.017,[s*.622,nose+.024,-f+.258],[s*.633,Y+.024,hood-.031]);
      d.box(trim,s*.656,nose+.021,-f+.388,.078,.032,.155,.01);
    }
  }
  if(buggy)b.box(paint,0,.884,1.525,1.499,.321,.971,.05);
  else if(!truck&&!pickup&&!van){
    b.box(paint,0,.94,f-.113,1.847,.765,.228,.054);
    d.add(new T.CylinderGeometry(.431,.431,.294,24),rubber,.26,1.287,f+.16,Math.PI/2);
    d.add(new T.CylinderGeometry(.226,.226,.317,20),iron,.26,1.287,f+.16,Math.PI/2);
    for(let i=0;i<26;i++){
      const a=i*Math.PI/13;
      d.box(iron,.26+Math.cos(a)*.421,1.287+Math.sin(a)*.421,f+.157,.046,.076,.31,0,0,0,a);
    }
    jerry(d,-.535,1.062,f+.11,red);
  }
  frontGuard(b,d,f,nose-.203,buggy,truck);
  const car=new T.Group();
  // Positions in chassis space. Share the wheel pivot with the driver's IK.
  car.userData.column=buggy?[1.163,-.249]:[belt+.084,start+.566];
  car.userData.seat=buggy?[.928,.164]:[belt-.25,start+(truck?.931:1.028)];
  const camo=truck?1:name==='Ranger'?.44:0;
  const chassis=weather(b.finish(.54,.29),paint,camo);
  const detailing=weather(d.finish(.48,.37),paint,camo);
  detailing.name='field-trim';
  car.add(chassis,detailing);
  if(!buggy){
    const windows=glass.finish(.17,.34);
    windows.material.transparent=true;
    windows.material.opacity=.69;
    windows.material.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 windowPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwindowPoint=position;');
      s.fragmentShader='varying vec3 windowPoint;\n'+s.fragmentShader;
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 sky=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float band=smoothstep(-.16,.97,sky.y);
        float shine=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
        float x=windowPoint.x+windowPoint.z-windowPoint.y*.64;
        float streak=smoothstep(.91,.97,cos(x*4.31+sky.x))*.021;
        outgoingLight=outgoingLight*.37+mix(vec3(.003,.007,.013),vec3(.071,.128,.203),band)+streak;
        outgoingLight+=shine*vec3(.28,.422,.61);
        #include <opaque_fragment>`);
    };
    car.add(windows);
  }
  return car;
}
