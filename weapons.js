import {parts} from './workshop.js';
import * as THREE from 'three';

export const WEAPON_CATALOG = {
  pistol: {
    id: 'pistol',
    name: 'مسدس ملكي',
    category: 'مسدس',
    damage: 24,
    fireRate: 0.28,
    range: 75,
    magSize: 12,
    reloadTime: 1.1,
    recoil: 0.025,
    spread: 0.018,
    pellets: 1,
    color: 0xd4af37,
    desc: 'سلاح ثانوي خفيف وسريع التلقيم للاشتباكات القريبة.'
  },
  ar: {
    id: 'ar',
    name: 'بندقية هجومية',
    category: 'بندقية',
    damage: 30,
    fireRate: 0.13,
    range: 135,
    magSize: 30,
    reloadTime: 1.7,
    recoil: 0.032,
    spread: 0.022,
    pellets: 1,
    color: 0x2b2b33,
    desc: 'توازن مثالي بين القوة والمدى ومعدل إطلاق النار.'
  },
  smg: {
    id: 'smg',
    name: 'رشاش سريع',
    category: 'رشاش',
    damage: 20,
    fireRate: 0.08,
    range: 85,
    magSize: 35,
    reloadTime: 1.4,
    recoil: 0.024,
    spread: 0.038,
    pellets: 1,
    color: 0x4b5563,
    desc: 'كثافة نيران عالية جداً لتمزيق الدروع عن قرب.'
  },
  shotgun: {
    id: 'shotgun',
    name: 'شوزن مدمر',
    category: 'شوزن',
    damage: 18,
    fireRate: 0.78,
    range: 42,
    magSize: 6,
    reloadTime: 1.9,
    recoil: 0.085,
    spread: 0.095,
    pellets: 6,
    color: 0x7f1d1d,
    desc: 'يطلق 6 شظايا دفعة واحدة بضرر هائل في المسافات القريبة.'
  },
  sniper: {
    id: 'sniper',
    name: 'قناصة الصقر',
    category: 'قناصة',
    damage: 88,
    fireRate: 1.15,
    range: 240,
    magSize: 5,
    reloadTime: 2.1,
    recoil: 0.11,
    spread: 0.003,
    pellets: 1,
    color: 0xf5b942,
    desc: 'دقة فائقة ومدى بعيد لإقصاء الخصوم بطلقة حاسمة.'
  }
};

// Family controls the silhouette and animation. The compact stats are game balance values.
const variants = [
  ['ar','M4',31,30,.105],['ar','AKM',39,30,.135],['ar','SCAR-L',33,30,.12],
  ['ar','AUG',32,30,.11],['ar','G36',30,30,.10],['ar','FAMAS',27,25,.09],
  ['smg','MP5',22,30,.075],['smg','Vector',19,19,.055],['smg','UMP45',27,25,.09],
  ['smg','P90',20,50,.08],['smg','Uzi',18,25,.06],
  ['sniper','AWM',96,5,1.65],['sniper','Kar98k',83,5,1.4],['sniper','M24',88,5,1.5],
  ['sniper','SKS',51,10,.34],['sniper','Mini-14',44,20,.28],
  ['shotgun','S12K',12,5,.42],['shotgun','S686',16,2,.28],
  ['shotgun','M870',14,7,.8],['pistol','P92',23,15,.21]
];
for(const [i,[family,name,damage,magSize,fireRate]] of variants.entries()){
  const id=name.toLowerCase();
  WEAPON_CATALOG[id]={...WEAPON_CATALOG[family],family,id,name,damage,magSize,fireRate,
    color:[0x35444a,0x644436,0x837556,0x475041,0x34323a][i%5],variant:i+1};
}

// Cosmetic meshes only. Keep the gameplay catalogue and the existing
// muzzle socket independent of the finish, stock and optic variants.
function finishWeapon(spec,optic){
  const p=parts(),family=spec.family||spec.id;
  const pistol=family==='pistol',smg=family==='smg',long=family==='sniper',pump=family==='shotgun';
  const variant=spec.variant||0,steel=0x424a50,black=0x1e2328,edge=0x70787c,rubber=0x292a29;
  const wood=['akm','s686','kar98k','m870'].includes(spec.id);
  const wrap=wood?0x80462c:pistol?0x36393a:spec.color;
  const bull=['aug','p90','famas'].includes(spec.id);
  const reach=long?.95:pistol?.2:smg?.36:.5;
  const tube=(c,r,d,y,z)=>p.add(new THREE.CylinderGeometry(r,r,d,12),c,0,y,z,Math.PI/2);
  const box=p.box;
  const end=-reach*1.17;
  if(pistol){
    box(steel,0,.025,-.024,.075,.081,.319,.012);
    box(black,0,-.023,-.019,.068,.053,.28,.011);
    box(rubber,0,-.113,.089,.071,.175,.091,.012,-.21);
    box(edge,0,-.202,.107,.075,.017,.101,.005);
    for(const s of [-1,1]){
      box(wrap,s*.036,-.127,.094,.008,.126,.072,.003,-.21);
      for(let i=0;i<7;i++)box(black,s*.0385,.024,.04+i*.011,.003,.055,.005,0,-.17);
      box(black,s*.026,.073,.096,.017,.023,.034,.003);
      box(0xece6bb,s*.026,.074,.114,.007,.008,.003);
    }
    box(black,0,.071,-.155,.016,.02,.022);
    tube(black,.025,.077,.024,-.191);
    tube(edge,.022,.009,.024,-.232);
    tube(0x08090a,.016,.004,.024,-.237);
  }else{
    const gripZ=smg?.102:.149;
    const nose=long?.53:smg?.285:.36;
    const stock=smg?.292:long?.528:.399;
    box(wrap,0,0,.008,.087,.122,.341,.02);
    box(steel,0,.034,-.008,.083,.069,.358,.013);
    box(rubber,0,-.117,gripZ,.063,.184,.081,.012,-.29);
    box(black,0,-.018,(stock+.169)/2,.061,.07,stock-.16,.015);
    box(wrap,0,-.032,stock-.044,.084,.145,bull?.236:.146,.024,.08);
    box(rubber,0,-.043,stock+.031,.093,.18,.032,.012,.08);
    tube(steel,.023,Math.abs(end)-.122,.019,(end-.122)/2);
    tube(black,.033,.061,.019,end+.031);
    tube(edge,.034,.009,.019,end+.049);
    tube(0x0d0f13,.021,.003,.019,end);
    if(pump){
      tube(black,.027,.352,-.042,-.343);
      if(spec.id==='s686')tube(steel,.024,.435,-.034,-.367);
    }
    box(wrap,0,pump?-.043:.008,-(nose+.14)/2,.094,pump?.081:.105,nose-.13,.021);
    if(!pump||spec.id==='s12k'){
      const z=bull?.216:-.064,lean=spec.id==='akm'?.385:smg?-.16:.121;
      const h=long?.106:smg?.236:.172;
      box(black,0,-.05-h*.46,z,.074,h,.105,.014,lean);
      box(steel,0,-.05-h*.93,z-h*lean*.46,.078,.021,.11,.005,lean);
      for(const s of [-1,1])for(let i=-1;i<=1;i++)
        box(steel,s*.037,-.05-h*.46,z+i*.021,.005,h*.68,.007,0,lean);
    }
    for(const s of [-1,1]){
      box(black,s*.043,.028,.033,.012,.03,.12,.004);
      box(edge,s*.048,.029,.062,.013,.013,.058);
      for(let j=0;j<6+variant%4;j++)
        box(black,s*.047,pump?-.041:.02,-.166-j*(nose-.184)/(5+variant%4),.006,.026,.012,0,-.19);
    }
    for(let j=0;j<13;j++)box(black,0,.075,.121-.022*j,.073,.017,.014);
    if(!long&&!optic){
      box(black,0,.083,-nose+.024,.024,.073,.023);
      box(black,0,.094,.123,.059,.032,.036);
    }
  }
  box(black,0,-.08,pistol?-.05:-.003,.018,.06,.014);
  box(black,0,-.104,pistol?.001:.047,.023,.015,.111);
  if(optic||long){
    const len=long?.324:.085+.026*optic,y=pistol?.122:.145;
    box(black,0,y-.052,0,.057,.06,len*.67,.009);
    tube(black,.039,len,y,0);
    for(const sign of [-1,1]){
      tube(steel,.052,.054,y,sign*len*.45);
      tube(black,.049,.021,y,sign*(len*.45+.026));
      tube(0x296170,.04,.005,y,sign*(len*.45+.036));
    }
    p.add(new THREE.CylinderGeometry(.023,.023,.034,12),steel,0,y+.05,0);
  }
  const frame=p.finish(.45,.43);
  frame.name=spec.id;
  return {frame,end};
}

export function createWeaponMesh(weaponId,optic=0){
  const group=new THREE.Group();
  const {frame,end}=finishWeapon(WEAPON_CATALOG[weaponId]||WEAPON_CATALOG.pistol,optic);
  group.add(frame);
  const flash=new THREE.Mesh(new THREE.OctahedronGeometry(.078),new THREE.MeshBasicMaterial({
    color:0xffc357,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0
  }));
  flash.name='muzzleFlash';flash.scale.set(.63,.63,1.64);
  flash.position.set(0,.02,end);
  group.add(flash);
  return group;
}
