export function setupPreferences(game){
  const byId=id=>document.getElementById(id);
  const key='rovant.preferences.41';
  let data={};
  try{data=JSON.parse(localStorage.getItem(key))||{};}catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(data));}catch{}};
  const root=document.querySelector('.settings-list');
  const tabs=document.createElement('nav');tabs.className='setting-tabs';root.before(tabs);
  const sections=['الرسوم','الصوت','التحكم','الواجهة'].map(label=>{
    const panel=document.createElement('section'),tab=document.createElement('button');
    tab.textContent=label;tabs.append(tab);root.append(panel);
    tab.onclick=()=>{
      for(const el of tabs.children)el.classList.toggle('chosen',tab===el);
      for(const el of sections)el.hidden=el!==panel;
    };
    return panel;
  });
  for(const [name,i,event] of [['quality',0,'change'],['sound',1,'change'],['sensitivity',2,'input']]){
    const el=byId('setting-'+name);
    sections[i].append(el.closest('.setting-item'));
    if(data[name]!=null){
      el.value=data[name];
      if(name!=='sound'||el.value==='off')el.dispatchEvent(new Event(event));
    }
    el.addEventListener(event,()=>{data[name]=el.value;save();});
  }
  byId('btn-audio-toggle').addEventListener('click',()=>{
    data.sound=byId('setting-sound').value=game.sound.enabled?'on':'off';save();
  });
  const options=[
    [0,'resolution','دقّة العرض',100,60,110,v=>game.renderer.setPixelRatio((game.quality==='low'?.85:Math.min(devicePixelRatio,game.quality==='medium'?1.5:2))*v/100)],
    [0,'shadows','الظلال',1,0,1,v=>game.renderer.shadowMap.enabled=!!v&&game.quality!=='low'],
    [0,'fov','مجال الرؤية',72,60,90,v=>game.fov=v],
    [1,'master','الصوت العام',85,0,100,v=>game.sound.master=v/100],
    [1,'music','الموسيقى',65,0,100,v=>game.sound.music=v/100],
    [1,'effects','المؤثرات',90,0,100,v=>game.sound.effects=v/100],
    [1,'footsteps','الخطوات',90,0,100,v=>game.sound.footsteps=v/100],
    [2,'ads','حساسية المنظار',80,20,160,v=>game.ads=v/100],
    [2,'invert','عكس المحور العمودي',0,0,1,v=>game.invert=v?-1:1],
    [3,'opacity','وضوح أزرار اللمس',95,25,100,v=>byId('touch-controls').style.opacity=v/100],
    [3,'reticle','حجم المؤشّر',100,60,150,v=>byId('crosshair').style.transform='translate(-50%,-50%) scale('+v/100+')'],
    [3,'feed','سجلّ الإقصاءات',1,0,1,v=>byId('kill-feed').style.display=v?'':'none']
  ];
  for(const [section,name,label,defaultValue,min,max,apply] of options){
    const line=document.createElement('label');line.className='setting-item';
    const input=document.createElement('input'),out=document.createElement('output');
    line.append(label,input,out);sections[section].append(line);
    input.id='opt-'+name;input.type=max===1?'checkbox':'range';
    input.min=min;input.max=max;input.value=data[name]??defaultValue;input.checked=!!(data[name]??defaultValue);
    function update(){
      const v=max===1?Number(input.checked):Number(input.value);
      out.textContent=max===1?'':String(v);apply(v);data[name]=v;
    }
    input.oninput=()=>{update();save();};update();
    if(!section)byId('setting-quality').addEventListener('change',update);
  }
  sections[2].append(root.querySelector('[data-layout]'));
  const note=document.createElement('small');
  note.textContent='تُطبّق تفاصيل التضاريس الجديدة في الجولة التالية.';sections[0].append(note);
  byId('pause-settings').onclick=()=>byId('modal-settings').classList.remove('hidden');
  tabs.firstChild.click();
}
