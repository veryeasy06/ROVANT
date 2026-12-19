import * as THREE from 'three';

// Decode once per tab. Each world owns and releases its own GPU textures.
const images=new Map();
const files=['rough','bricks','oak','stucco','tiles','road-normal','asphalt','bark','cliff','day','field-normal','terrain'];
export async function prepareSurfaces(){
  await Promise.all(files.map(async name=>{
    const image=new Image();
    image.src=new URL('./textures/'+name+'.webp',import.meta.url).href;
    await image.decode();
    images.set(name,image);
  }));
}

export function surface(name,colour=true,scale=1){
  const source=images.get(name);
  if(!source&&typeof Image!=='undefined')throw new Error('Missing local material '+name);
  let pixels=source;
  if(source&&scale<1){
    pixels=document.createElement('canvas');
    pixels.width=source.width*scale;
    pixels.height=source.height*scale;
    pixels.getContext('2d').drawImage(source,0,0,pixels.width,pixels.height);
  }
  const t=new THREE.Texture(pixels);
  t.name=name;
  if(colour)t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.needsUpdate=!!source;
  return t;
}
