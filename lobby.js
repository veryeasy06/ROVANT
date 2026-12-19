import * as T from 'three';
import {animateHuman} from './avatar.js';
import {createWeaponMesh} from './weapons.js';
import {IslandWorld} from './world.js';
import {hangar} from './hangar.js';

const icons={
  home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  wear:'M8 3 2 6l2 6 3-1v10h10V11l3 1 2-6-6-3a4 4 0 0 1-8 0Z',
  guns:'M2 10h3V8h12v1h5v2h-7l2 4-3 1-2-5h-2l-1 5H6l1-5-5 3zM10 6h5',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q6 7 0 14',
  guide:'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.3',
  gear:'M10 2h4l.6 2.5 2 .9 2.3-1.2 2.8 3.6-1.8 2 .2 2.1 2 1.3-1.4 4.2-2.6-.1-1.5 1.4-.1 2.4-4.5 1-1.2-2.1-2.2-.6-2.2 1.2-3-3.4 1.4-2.2-.6-2-2.2-1 .7-4.2 2.6-.4 1.4-1.5-.3-2.4ZM12 8.5a3.5 3.5 0 1 0 .01 0',
  change:'M4 8h16l-4-4m4 12H4l4 4',rank:'M3 5l9 5 9-5M3 11l9 5 9-5M6 18l6 3 6-3',
  play:'M4 5l7 7-7 7m8-14 7 7-7 7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  zoom:'M10 3a7 7 0 1 0 .01 0M15 15l6 6M7 10h6',reset:'M3 5v6h6m-6 0A9 9 0 1 1 5 18',
  sliders:'M3 6h4m4 0h10M3 17h10m4 0h4M7 3h4v6H7Zm6 11h4v6h-4Z',tick:'M4 12l5 5L20 6'
};
function icon(name){
  return `<svg aria-hidden="true" class="glyph" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;
}
const el=id=>document.getElementById(id);
const storeKey='rovant.outfit.v1';
const palette=['#272e38','#687252','#ae895e','#aab7c2','#425777','#8f3832','#50433d'];
const names=['فحمي','زيتوني','رملي','جليدي','أزرق','قرمزي','بنّي'];
const pieces=['القبعة','القميص','البنطال','الحذاء','الحقيبة'];
const prints=['سادة','تمويه','رقمي'];
const presets=[
  ['الظل',[0,0,0,0,1],0,true,true],
  ['الصقر',[2,2,6,6,2],1,true,true],
  ['الغابة',[1,1,1,6,1],1,false,true],
  ['الجليد',[3,3,4,0,4],2,true,false]
];
function preset(i){
  const [,indices,print,glasses,vest]=presets[i];
  return {colors:indices.map(n=>palette[n]),print,glasses,vest};
}
function recover(){
  try{
    const k=JSON.parse(localStorage.getItem(storeKey));
    if(Array.isArray(k?.colors)&&k.colors.length===5&&k.colors.every(c=>palette.includes(c))&&
      Number.isInteger(k.print)&&prints[k.print]&&typeof k.vest==='boolean'&&typeof k.glasses==='boolean')
      return k;
  }catch(error){console.warn('Outfit preference unavailable',error);}
  return preset(0);
}

// Illustrated swatches use the same dye slots as the animated outfit.
function thumbnail(i){
  const {colors:[hat,c,p],vest,print}=preset(i);
  return `<svg class="kit-art" viewBox="0 0 140 97" aria-hidden="true">
    <defs>
      <linearGradient id="sheen${i}"><stop stop-color="#000" stop-opacity=".86"/><stop offset=".3" stop-color="#fff" stop-opacity=".13"/><stop offset=".46" stop-opacity=".24"/><stop offset=".75" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-opacity=".85"/></linearGradient>
      <pattern id="camo${i}" width="24" height="19" patternUnits="userSpaceOnUse">
        <path fill="#17201d" opacity=".55" d="M3 0h14v4l-8 1-2 6H0V8h4Zm11 12h6v-2h4v9H13Z"/>
        <path fill="#ffe3ac" opacity=".43" d="M8 6h6v4h-2v4H6Z"/>
      </pattern>
      <path id="tee${i}" d="M51 9l6-6 13 4 13-4 6 6 26 10 12 33-20 9-6-10 2 43H37l2-43-6 10-20-9 12-33Z"/>
    </defs>
    <use href="#tee${i}" fill="${c}" stroke="#ffffff60"/>
    ${print?`<use href="#tee${i}" fill="url(#camo${i})"/>`:''}
    <use href="#tee${i}" fill="url(#sheen${i})"/>
    <path fill="#12181e" d="M56 4q14 5 28 0L70 22Z"/>
    <path fill="${hat}" stroke="#151a20" d="M52 9l5-6 13 19L83 3l5 6-7 14-11-1-11 1Z"/>
    <path stroke="#12181e" stroke-width="2" fill="none" d="M70 23v68M16 47l18 7M106 54l18-7M40 88h60"/>
    <path fill="${p}" stroke="#ffffff40" d="M20 34l5-11 11 4-3 12Zm84-7 11-4 5 11-13 5Z"/>
    <path d="M46 13l8 35 4 46m36-81-8 35-4 46" fill="none" stroke="#141818" stroke-width="10"/>
    <path d="M46 13l8 35 4 46m36-81-8 35-4 46" fill="none" stroke="#66675a" stroke-width="6"/>
    ${vest?`<path stroke="#161e22" stroke-width="3" fill="#383e40" d="M44 37l9-7h34l9 7v48H44Z"/>
      <path stroke="#161b1a" stroke-width="4" d="M47 53h46M47 60h46"/>
      <path fill="#1b2327" d="M59 34h22v13H59Z"/><text x="70" y="44" text-anchor="middle" fill="#ffbf51" font-size="11" font-weight="bold">R</text>
      ${[42,56,70,84].map(x=>`<path stroke="#171f21" fill="#525951" d="M${x} 64h13v23h-13ZM${x} 71h13"/>`).join('')}`:''}
    <use href="#tee${i}" fill="url(#sheen${i})" opacity=".6"/>
  </svg>`;
}

export class Lobby{
  constructor(game){
    this.game=game;
    this.outfit=recover();
    this.role=game.selectedCharacter;
    this.game.selectedCharacter=this.configure(this.role);
    for(const item of document.querySelectorAll('#main-menu [data-icon]')){
      item.insertAdjacentHTML('afterbegin',icon(item.dataset.icon));
      if(item.ariaLabel)item.title=item.ariaLabel;
    }
    el('shore').innerHTML=new IslandWorld(null,'low',true).outlines.map(poly=>
      `<polygon points="${poly.map(p=>p.join(',')).join(' ')}"/>`).join('');
    el('preset-list').innerHTML=presets.map(([name],i)=>`<button data-set="${i}">${thumbnail(i)}<b>${name}</b>${icon('tick')}</button>`).join('');
    el('pieces').innerHTML=pieces.map((label,i)=>`<div><span>${label}</span>`+
      palette.map((color,j)=>`<button style="--dye:${color}" data-part="${i}" data-swatch="${j}" title="${label} · ${names[j]}" aria-label="${label} · ${names[j]}">${icon('tick')}</button>`).join('')+'</div>').join('');
    el('pattern').innerHTML=prints.map((text,i)=>`<button data-print="${i}">${text}</button>`).join('');
    el('extras').innerHTML='<button data-extra="vest">السترة</button><button data-extra="glasses">النظارات</button>';
    el('home').onclick=()=>this.panel(false);
    el('btn-characters').onclick=()=>this.panel(true);
    el('customize').onclick=()=>this.panel(!this.edit);
    el('locker').addEventListener('click',event=>{
      const btn=event.target.closest('button');
      if(!btn||btn.id==='customize')return;
      const {set,part,swatch,print,extra}=btn.dataset;
      if(btn.id==='reset-kit'||set!=null){
        this.outfit=preset(Number(set||0));this.angle=Math.PI+.32;this.zoom=false;
      }else if(part!=null){
        this.outfit.colors[part]=palette[swatch];
        this.angle=part==='4'?.34:Math.PI+.32;
        if(part==='3'||part==='2')this.zoom=false;
      }else if(print!=null)this.outfit.print=Number(print);
      else if(extra){
        this.outfit[extra]=!this.outfit[extra];this.angle=Math.PI+.32;
      }else return;
      this.apply();
    });
    el('spin-left').onclick=()=>this.angle-=Math.PI/2;
    el('spin-right').onclick=()=>this.angle+=Math.PI/2;
    el('inspect').onclick=()=>{this.zoom=!this.zoom;this.checkZoom();};
    const turn=el('turn');
    let x=0;
    turn.onpointerdown=e=>{turn.setPointerCapture(e.pointerId);x=e.clientX;};
    turn.onpointermove=e=>{
      if(turn.hasPointerCapture(e.pointerId)){
        this.angle+=(e.clientX-x)*.016;x=e.clientX;
      }
    };
    this.panel(false);
    this.refresh();
  }

  configure(role){
    this.role=role;
    const colors=this.outfit.colors;
    return {...role,outfit:this.outfit,primaryColor:parseInt(colors[1].slice(1),16),secondaryColor:parseInt(colors[2].slice(1),16)};
  }

  panel(edit){
    this.edit=edit;
    el('btn-characters').setAttribute('aria-pressed',edit);
    el('home').setAttribute('aria-pressed',!edit);
    el('outfits-label').textContent=edit?'خزانة الملابس':'أطقم الميدان';
    el('preset-list').hidden=edit;
    el('tailor').hidden=!edit;
    el('customize').innerHTML=edit?icon('tick')+'تم':icon('sliders')+'تخصيص الملابس';
    if(!edit){this.angle=Math.PI+.32;this.zoom=false;this.checkZoom();}
  }

  checkZoom(){
    el('inspect').setAttribute('aria-pressed',this.zoom);
    el('main-menu').classList.toggle('closeup',this.zoom);
  }

  refresh(){
    const kit=this.outfit;
    for(const b of document.querySelectorAll('#preset-list button,#tailor button')){
      const {set,part,swatch,print,extra}=b.dataset;
      let active;
      if(set!=null){
        const p=preset(+set);
        active=p.colors.every((c,i)=>c===kit.colors[i])&&p.print===kit.print&&p.glasses===kit.glasses&&p.vest===kit.vest;
      }else if(extra)active=kit[extra];
      else if(part!=null)active=kit.colors[part]===palette[swatch];
      else active=kit.print===Number(print);
      b.setAttribute('aria-pressed',active);
    }
    this.checkZoom();
  }

  apply(){
    this.game.selectedCharacter=this.configure(this.role);
    this.game.lobbyRig?.dress?.(this.outfit);
    this.refresh();
    try{
      localStorage.setItem(storeKey,JSON.stringify(this.outfit));
      el('save-status').textContent='تم حفظ الزي على هذا الجهاز';
    }catch(error){
      console.warn('Cannot save outfit',error);
      el('save-status').textContent='التغييرات لهذه الجلسة فقط';
    }
  }

  show(rig){
    this.panel(false);
    this.rotation=this.angle;this.scale=0;
    const {scene}=this.game;
    scene.background=hangar();
    scene.add(rig.root,new T.HemisphereLight(0xe6f1ff,0xc8b59f,1.68));
    for(const [color,intensity,x,y,z] of [[0xffdfb8,2.35,-4,5,4],[0x9ecfff,2.6,4,2,-1],[0xffbe73,4,-2,2,-4]]){
      const light=new T.DirectionalLight(color,intensity);
      light.position.set(x,y,z);scene.add(light);
    }
    const weapon=createWeaponMesh('m4');
    weapon.rotation.set(-.39,1.04,.08);
    weapon.position.set(-.086,-.022,.089);
    rig.weaponMount.add(weapon);
    if(!rig.dress){
      el('save-status').textContent='تعذّر تحميل المجسّم الكامل';
    }
    this.draw(0);
  }

  draw(now){
    const {camera,lobbyRig:rig}=this.game;
    const fraction=1-Math.exp(-Math.min(.1,(now-(this.last||0))*.001)*12);
    this.last=now;
    this.scale+=(Number(this.zoom)-this.scale)*fraction;
    this.rotation+=Math.atan2(Math.sin(this.angle-this.rotation),Math.cos(this.angle-this.rotation))*fraction;
    this.moving=Math.abs(Math.sin((this.angle-this.rotation)*.5))>.002||Math.abs(Number(this.zoom)-this.scale)>.001;
    rig.root.rotation.y=this.rotation;
    if(rig.mixer){
      animateHuman(rig,now*.0021,0,false,0,false);
      rig.body.skeleton.getBoneByName("ElbowL").rotation.y=.5;
      rig.body.skeleton.getBoneByName("ElbowR").rotation.y=-.13;
    }
    const w=innerWidth,h=innerHeight,t=this.scale;
    const portrait=h>=w;
    const f=portrait?.435:.70;
    const span=(1.83-t*.86)/f;
    camera.fov=2*Math.atan(span/9)*180/Math.PI;
    camera.position.set(0,1.22+.24*t,4.5);
    camera.lookAt(0,.93+.445*t,0);
    camera.setViewOffset(w,h,w*(.5-(portrait?.5:.44)),h*(.5-(portrait?.365:.502)),w,h);
  }
}
