// ROVANT field symbols. Keep silhouettes legible at phone sizes.
const get=id=>document.getElementById(id);
const svg=(art,box='0 0 40 40')=>`<svg aria-hidden="true" viewBox="${box}" fill="currentColor" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
const line=(d,w=2,paint='currentColor')=>`<path fill="none" stroke="${paint}" stroke-width="${w}" d="${d}"/>`;
const fill=(d,color='currentColor')=>`<path fill="${color}" d="${d}"/>`;
const circle=(x,y,r,color='currentColor')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const soldier=(x,y,body,arm,legs)=>circle(x,y,4)+line(body,8)+line(arm,3.6)+line(legs,4.5);
const symbols={
  fire:fill('M4 27 22 9Q29 3 37 3Q37 11 31 18L13 36Z M2 29 11 38 8 38 2 32Z')+line('M20 11l9 9m-6-12 9 9M6 25l9 9',1.4,'#101317'),
  aim:line('M20 1v9m0 20v9M1 20h9m20 0h9M35 20a15 15 0 1 1-30 0 15 15 0 1 1 30 0',1.8)+circle(20,20,1.9),
  jump:soldier(16,6,'M17 14l4 7','M18 14 10 17 6 11M20 15l8 3 3-11','M21 21l9 4-6 10M21 21l-6 7-7-3')+line('M26 5l8 20',2),
  sprint:soldier(25,6,'M22 14l-6 9','M21 12l-8-1-6 7m15-5 6 6 7-5','M16 23l9 4-3 10m-6-14-4 8-10 3'),
  crouch:soldier(22,8,'M19 16l-3 9','M17 16l6 5 7-5M20 15l9 3','M16 25l10 1 2 10h5M16 25l1 10H6')+line('M20 15h17m-12 0 2 4',2.8)+fill('M9 10h6v12H8Z'),
  prone:soldier(25,15,'M21 22l-9 1','M21 22l4 5 6-6','M13 23l-6 4H2m11-4-6-2-3-4')+line('M25 20h14m-9 0v4',2.6)+fill('M12 14h8v6h-8Z'),
  reload:line('M32 18A13 13 0 1 0 29 30M32 7v11H21',3.8),
  swap:line('M4 13h31l-8-8M36 27H5l8 8',3.5),
  camera:fill('M3 11h8l3-5h12l3 5h8v22H3Z')+circle(20,21,9,'#19202b')+circle(20,21,6),
  'pause-match':fill('M17 2h6l2 6 4 1 5-2 3 5-4 4v7l4 4-3 6-6-2-4 2-1 5h-6l-2-6-4-1-5 2-3-6 4-4v-6l-4-5 3-5 6 2 4-2Z')+circle(20,20,7,'#202b35'),
  sound:fill('M3 14h7l10-8v28l-10-8H3Z')+line('M25 13q8 7 0 14m5-20q14 13 0 26',3),
  muted:fill('M3 14h7l10-8v28l-10-8H3Z')+line('M25 14l12 12m-12 0 12-12',3),
  bag:line('M14 9V4h12v5M5 19v13m30-13v13',3)+fill('M8 15Q8 7 17 7h6q9 0 9 8v20H8Z')+line('M11 23h18m-14-8h10m-8 0v4m6-4v4M12 29h16',2.3,'#141817'),
  medkit:line('M14 11V6h12v5',3)+fill('M2 10H38V34H2Z','#ae212a')+fill('M6 10H34V31H6Z','#ebeff3')+fill('M17 12h6v6h6v6h-6v6h-6v-6h-6v-6h6Z','#de2328'),
  grenade:line('M17 12l4-6 9 3 6 11M21 6q-2-7-7 0l-2 4',2.6)+circle(17,24,12)+line('M7 17l20 9M5 22l20 9M19 13 10 34m14-18-9 20',1.5,'#20221f')
};
export function fieldIcons(){
  for(const [id,body] of Object.entries(symbols))get('btn-'+id)?.insertAdjacentHTML('afterbegin',svg(body));
  const audio=get('round-sound'),setting=get('setting-sound');
  const update=()=>{
    const enabled=setting.value!=='off';
    audio.innerHTML=svg(enabled?symbols.sound:symbols.muted);
    audio.setAttribute('aria-pressed',enabled);
  };
  audio.onclick=()=>{setting.value=setting.value==='off'?'on':'off';setting.dispatchEvent(new Event('change'));};
  setting.addEventListener('change',update);
  get('btn-audio-toggle').addEventListener('click',update);
  update();
}
const guns={
  pistol:'M25 8h52l5 8-4 3H59l-6 6H42l-5 11H24l7-17h-6ZM46 19h8l-4 4h-6Z',
  ar:'M1 14h18l7-4h27l4-3h11v4h12l2-5h2v7h14v4H68v5H53l7 11-10 2-7-13h-8l-4 10h-7l3-11h-9L5 27H1ZM32 6h16v3H32Z',
  sniper:'M1 16h17l5-3h34l6 2h34v3H63l-4 3H45v7h-9v-7h-7l-4 7h-6l2-7-19 8ZM24 4h6l3 2h15l7-3v9l-7-3h-6v4H32V9h-8Z',
  shotgun:'M3 14h18l9-4h67v5H69v6H49v-4H32l-7 10h-6l4-9-20 11Z',
  smg:'M7 12h19V9h36v4h12v3h16v3H71v3H60v10h-8V22H38l-2 12H25l3-13h-9L8 26Z'
};
export function gunArt(spec){
  const path=guns[spec?.family||spec?.id];
  return path?svg(`<path fill-rule="evenodd" d="${path}"/>`,'0 0 100 40'):'';
}
export function heading(yaw){
  const canvas=get('compass'),degrees=(360-yaw*180/Math.PI%360)%360;
  const tick=Math.round(degrees*4);
  if(canvas.lastTick===tick)return;
  canvas.lastTick=tick;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,490,40);
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.direction='ltr';
  ctx.shadowColor='#08121d';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
  for(let d=Math.floor(degrees/5)*5-80;d<degrees+85;d+=5){
    const x=245+(d-degrees)*3.52,n=(d+360)%360;
    ctx.fillRect(x-1,4,2,n%15?5:10);
    if(n%15)continue;
    ctx.font=n%45?'bold 15px Arial':'bold 19px Arial';
    ctx.fillText(['N','NE','E','SE','S','SW','W','NW'][n/45]||n,x,32);
  }
  ctx.fillStyle='#ffd538';ctx.beginPath();ctx.moveTo(239,0);ctx.lineTo(245,10);ctx.lineTo(251,0);ctx.fill();
  canvas.setAttribute('aria-label','الاتجاه '+Math.round(degrees)%360+'°');
}
