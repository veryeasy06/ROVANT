import * as THREE from 'three';

// Decode once per tab. Each world owns and releases its own GPU textures.
const images=new Map();
const files=['bricks','oak','stucco','tiles','road-normal','asphalt','bark','cliff','day','field-normal','terrain'];
export async function prepareSurfaces(){
  await Promise.all(files.map(async name=>{
    const image=new Image();
    image.src=new URL('./textures/'+name+'.webp',import.meta.url).href;
    await image.decode();
    images.set(name,image);
  }));
}

export function surface(name,colour=true){
  const source=images.get(name);
  if(!source&&typeof Image!=='undefined')throw new Error('Missing local material '+name);
  const t=new THREE.Texture(source);
  t.name=name;
  if(colour)t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.needsUpdate=!!source;
  return t;
}
