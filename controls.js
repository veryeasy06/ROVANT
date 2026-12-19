// Store centre coordinates independently of pixel density and screen orientation.
const key='rovant.controls.v1';
const icons={
  fire:['إطلاق','M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0'],
  aim:['تصويب','M2 9V3h6m8 0h6v6m0 6v6h-6M8 21H2v-6M8 12h8m-4-4v8'],
  jump:['قفز','M12 19V3M5 10l7-7 7 7M4 21h16'],
  crouch:['انحناء','M4 6l8 7 8-7M4 13l8 7 8-7'],
  sprint:['ركض','M3 5l8 7-8 7m9-14 8 7-8 7'],
  reload:['تلقيم','M20 11A8 8 0 1 0 18 18M20 4v7h-7'],
  swap:['تبديل','M3 8h18l-5-5M21 16H3l5 5'],
  camera:['الكاميرا','M3 7h5l2-3h4l2 3h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0']
};
const get=id=>document.getElementById(id);
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const items=[];
for(const [name,[label,path]] of Object.entries(icons)){
  const el=get('btn-'+name);
  el.setAttribute('aria-label',label);
  el.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  items.push([el,label,name==='fire'?72:46]);
}
items.push([get('joystick-zone'),'حركة',130],[get('btn-bag'),'حقيبة',44],[get('btn-medkit'),'علاج',44],
  [get('btn-door'),'باب',60],[get('btn-loot'),'جمع',60],[get('btn-vehicle'),'سيارة',60],[get('btn-pause-match'),'توقّف',40]);
// A CSS transform on the inventory or interaction dock would otherwise
// shift custom coordinates away from the preview. Keep slots for reset.
const slots=new Map();
for(const [el] of items){
  if(!el.matches('.context-btn,.consumable-btn'))continue;
  const slot=document.createComment(el.id);
  el.before(slot);
  slots.set(el,slot);
}
let saved={};
try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}
function place(el,{x,y,size}){
  const r=size/2;
  Object.assign(el.style,{position:'fixed',inset:'auto',width:size+'px',height:size+'px',
    left:clamp(x*innerWidth-r,0,innerWidth-size)+'px',top:clamp(y*innerHeight-r,0,innerHeight-size)+'px'});
}
function apply(){
  for(const [el] of items){
    if(slots.has(el)){
      if(saved[el.id])get('touch-controls').append(el);
      else slots.get(el).after(el);
    }
    if(saved[el.id])place(el,saved[el.id]);
    else for(const prop of ['position','inset','left','top','right','bottom','width','height'])el.style.removeProperty(prop);
  }
}
apply();
const edit=get('layout-editor'),slider=get('pad-size'),field=get('layout-field');
let draft,selected;
function render(){
  field.replaceChildren();
  // Measure the actual HUD even when editing from the lobby.
  const hud=get('battle-hud');
  const wasHidden=hud.classList.contains('hidden');
  hud.classList.remove('hidden');
  const bounds=items.map(([el])=>el.getBoundingClientRect());
  hud.classList.toggle('hidden',wasHidden);
  items.forEach(([el,label,size],i)=>{
    const btn=document.createElement('button');
    btn.className='pad-preview';btn.dataset.key=el.id;
    btn.textContent=label;
    field.append(btn);
    const current=draft[el.id]||{size,x:1-(56+(i%4)*62)/innerWidth,y:1-(56+Math.floor(i/4)*65)/innerHeight};
    if(!draft[el.id]){
      const rect=bounds[i];
      if(rect.width){current.x=(rect.x+rect.width/2)/innerWidth;current.y=(rect.y+rect.height/2)/innerHeight;}
      else {current.x=.5+(i-12)*72/innerWidth;current.y=.39;}
    }
    place(btn,current);
    btn.onpointerdown=e=>{
      Object.assign(current,draft[el.id]||{});
      const bounds=btn.getBoundingClientRect();
      current.x=(bounds.left+bounds.width/2)/innerWidth;
      current.y=(bounds.top+bounds.height/2)/innerHeight;
      selected?.classList.remove('chosen');selected=btn;btn.classList.add('chosen');
      slider.value=current.size;
      btn.setPointerCapture(e.pointerId);
      const x=e.clientX-current.x*innerWidth,y=e.clientY-current.y*innerHeight;
      btn.onpointermove=ev=>{
        if(!btn.hasPointerCapture(ev.pointerId))return;
        current.x=clamp((ev.clientX-x)/innerWidth,0,1);
        current.y=clamp((ev.clientY-y)/innerHeight,0,1);
        draft[el.id]=current;place(btn,current);
      };
      slider.oninput=()=>{current.size=Number(slider.value);draft[el.id]=current;place(btn,current);};
    };
  });
  const first=field.firstChild;
  selected=first;first.classList.add('chosen');
  slider.value=first.offsetWidth;
  slider.oninput=()=>{
    const rect=first.getBoundingClientRect();
    const data={x:(rect.x+rect.width/2)/innerWidth,y:(rect.y+rect.height/2)/innerHeight,size:Number(slider.value)};
    draft[first.dataset.key]=data;place(first,data);
  };
}
for(const opener of document.querySelectorAll('[data-layout]'))opener.onclick=()=>{
  if(document.pointerLockElement)document.exitPointerLock();
  draft=structuredClone(saved);edit.classList.remove('hidden');render();
};
get('pad-save').onclick=()=>{
  saved=draft;apply();
  try{localStorage.setItem(key,JSON.stringify(saved));}catch{get('pad-note').textContent='تعذر الحفظ على الجهاز';return;}
  edit.classList.add('hidden');
};
get('pad-cancel').onclick=()=>{apply();edit.classList.add('hidden');};
get('pad-reset').onclick=()=>{draft={};const old=saved;saved={};apply();saved=old;render();};
window.addEventListener('resize',()=>{apply();if(!edit.classList.contains('hidden'))render();});
