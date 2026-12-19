import * as T from 'three';

// Build once in local space. Each finish is a single indexed draw, including
// small trim pieces. A smoothed chamfer catches the daylight on metal edges.
export function parts(){
  const positions=[],indices=[],normals=[],colors=[];
  function add(g,tint,x,y,z,rx=0,ry=0,rz=0){
    const base=positions.length/3,color=new T.Color(tint);
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
    const {position,normal}=g.attributes;
    for(let i=0;i<position.count;i++){
      positions.push(position.getX(i),position.getY(i),position.getZ(i));
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      colors.push(color.r,color.g,color.b);
    }
    for(let i=0;i<(g.index?.count??position.count);i++)indices.push(base+(g.index?g.index.getX(i):i));
    g.dispose();
  }
  function box(color,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0){
    const n=r?3:1,g=new T.BoxGeometry(w,h,d,n,n,n);
    if(r){
      const p=g.attributes.position,a=g.attributes.normal;
      const v=new T.Vector3(),c=new T.Vector3(),size=new T.Vector3(w,h,d).multiplyScalar(.5);
      r=Math.min(r,w*.49,h*.49,d*.49);
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        for(const key of ['x','y','z']){
          const s=Math.sign(v[key]);
          c[key]=s*(size[key]-r);
          v[key]=s*(Math.abs(v[key])<size[key]*.8?size[key]-r:size[key]);
        }
        v.sub(c).normalize();a.setXYZ(i,v.x,v.y,v.z);
        c.addScaledVector(v,r);p.setXYZ(i,c.x,c.y,c.z);
      }
    }
    add(g,color,x,y,z,rx,ry,rz);
  }
  function finish(roughness,metalness){
    const g=new T.BufferGeometry();
    for(const [attr,arr] of Object.entries({position:positions,normal:normals,color:colors}))
      g.setAttribute(attr,new T.Float32BufferAttribute(arr,3));
    g.setIndex(indices);
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({roughness,metalness,vertexColors:true}));
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }
  return {add,box,finish};
}
