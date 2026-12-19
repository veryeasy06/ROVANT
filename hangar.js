import * as T from 'three';

// One static backdrop per lobby visit. Paint in design coordinates instead
// of fetching another full-screen poster or keeping a second scene alive.
export function hangar(){
  const canvas=document.createElement('canvas');
  canvas.width=1600;canvas.height=900;
  const ctx=canvas.getContext('2d');
  let seed=617;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function fill(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
  function line(c,w,x,y,X,Y){
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
  }
  function grad(top,bottom,...colors){
    const g=ctx.createLinearGradient(0,top,0,bottom);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
  }
  function glow(x,y,w,h,c){
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');
    fill(g,-1,-1,2,2);ctx.restore();
  }
  fill(grad(105,572,'#456681','#91a9b6','#edc899','#ffe2b3'),0,0,1600,600);
  for(let j=0;j<190;j++)glow(rand()*1600,160+rand()*245,rand()*190+24,3+rand()*19,j%3?'#ffe8cc2d':'#5458791a');
  for(const [k,c] of ['#aa9791','#8a8486','#696f78','#475763'].entries()){
    let n=0;
    for(let x=0;x<1600;x++){
      n=n*.987+rand()*4-2;
      const y=362+k*59+n+42*Math.sin(x*.012+k*1.21)+15*Math.sin(x*.037+k)+7*Math.cos(x*.083);
      fill(c,x,y,1,620-y);
      if(k>=2&&rand()<.4){
        const h=rand()*k*10;
        for(let l=0;l<h;l++)fill(c,x-l*.146,y-h+l,.7+rand()*l*.32,2);
      }
    }
  }
  for(const x of [380,885]){
    ctx.save();ctx.translate(x,583);ctx.scale(x===885?.82:.52,x===885?.82:.52);
    const c='#3b454c';
    for(let i=0;i<4;i++){
      const y=-54*i;
      for(const d of [-1,1]){
        line(c,6,d*46,y,d*46,y-54);line(c,3,d*46,y,-d*46,y-54);
      }
    }
    fill(c,-65,-227,130,18);fill(c,-53,-280,106,24);fill(c,-52,-247,104,27);
    for(let i=-50;i<55;i+=20)fill(c,i,-258,3,13);
    fill(c,-63,-282,126,5);
    line(c,2,24,-278,24,-336);line(c,2,10,-314,38,-314);
    for(let i=-3;i<=3;i++)line(c,2,i*20,-229,i*20,-252);
    line(c,2,-64,-251,64,-251);
    ctx.restore();
  }
  for(let x=0;x<1600;x+=48){fill('#222e39',x,538,3,60);line('#384956',1,x,538,x+48,538);}
  glow(508,370,490,396,'#ffb359b8');glow(510,368,184,164,'#ffda85');
  glow(510,367,62,56,'#fffbe1');glow(510,367,28,27,'#ffffff');
  glow(610,555,730,100,'#ffdbacb3');
  // Recessed hangar doors, truss beams, guide rails and operating lamps.
  const beam='#141f2a';
  fill(grad(16,183,'#090f17','#273644'),0,0,1600,152);
  for(let x=0;x<1600;x+=24)fill('#0c121d80',x,0,3,152);
  for(let i=0;i<20;i++)line(beam,13,i*86,i%2?142:202,(i+1)*86,i%2?202:142);
  for(const y of [95,117,142,199]){
    fill(beam,0,y,1600,12);fill('#54616a',0,y+11,1600,2);
  }
  for(const x of [282,963]){
    const left=x<500;
    fill(grad(90,590,'#14212e','#374554','#1a2530'),left?0:x,0,left?x:637,603);
    for(let j=0;j<27;j++)fill('#101b25aa',left?x-j*17:x+j*17,100,3,490);
    line(beam,46,x,302,x+(left?154:-154),146);
    fill(beam,x-21,0,55,612);fill('#465361',x+4,0,11,603);
    fill('#111b25',x-38,466,85,140);
    fill('#ba722f',x-37,485,83,9);
    for(let i=0;i<2;i++){
      const y=260+143*i;
      fill('#090f18',x-3,y,19,88);fill('#fff4d7',x+2,y+7,9,74);
      glow(x+6,y+41,64,110,'#ffb25299');
    }
    for(let i=0;i<5;i++)fill('#2c3943',left?0:x+31,168+i*84,left?255:670,5);
  }
  for(let i=0;i<4;i++){
    const x=383+i*163;
    fill('#090f15',x-7,111,100,23);fill('#ffedca',x,124,86,6);
    glow(x+40,128,140,34,'#ffca7088');
  }
  ctx.font='italic 900 115px sans-serif';ctx.fillStyle='#c6caca66';ctx.fillText('43',1051,345);
  fill(grad(578,900,'#9e9688','#535d65','#2e3946','#111b26'),0,578,1600,322);
  glow(500,598,154,308,'#ffcf8caa');
  for(let i=-9;i<10;i++){
    const x=630+i*94,X=630+i*354;
    line('#1c283798',2,x,578,X,900);
    if(Math.abs(i)===2)line('#ecad4ba8',12,x,578,X,900);
  }
  for(const y of [596,635,695,795,897])line('#1c283798',2,0,y,1600,y);
  for(let i=0;i<14500;i++){
    const x=rand()*1600,y=578+rand()*322;
    fill(rand()<.5?'#ffffff12':'#10131924',x,y,rand()*12,1.2);
  }
  function crate(x,y,w,h){
    fill(grad(y,y+h,'#42505b','#172532'),x,y,w,h);
    fill('#131c25',x,y,w,7);
    for(let i=0;i<w;i+=21)fill('#00000047',x+i,y,6,h);
    for(const d of [.12,.84])fill('#161c22',x+d*w,y,9,h);
    fill('#d2b67c99',x+w*.27,y+h*.3,w*.24,h*.2);
    fill('#141a22',x,y+h-8,w,8);
  }
  for(const x of [75,964,1190]){
    crate(x,494,210,140);crate(x+122,552,189,112);crate(x+25,421,131,74);
  }
  crate(864,544,106,72);crate(354,556,68,44);
  for(let j=0;j<420;j++)glow(1600*rand(),195+rand()*610,2,2,'#ffdf9a88');
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
