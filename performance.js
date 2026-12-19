// The monitor is opt-in. Only inspect scene objects once a second while open.
export class PerformanceMonitor {
  constructor(game){
    this.game=game;
    this.panel=document.createElement('pre');
    this.panel.hidden=true;
    this.panel.style.cssText='pointer-events:none;position:fixed;z-index:9997;left:2vw;top:16vh;background:#07121beb;color:#fff6d8;padding:10px;border-left:3px solid #eead45;font:12px/1.55 monospace;direction:ltr;text-align:left';
    document.body.appendChild(this.panel);
    this.frames=[];
    this.losses=0;
    game.canvas.addEventListener('webglcontextlost',()=>{this.losses++;this.last=0;});
    game.canvas.addEventListener('webglcontextrestored',()=>{this.last=0;});
  }
  set(on){
    this.panel.hidden=!on;
    this.frames.length=0;
    this.last=this.refresh=0;
  }
  sample(now){
    if(this.panel.hidden)return;
    const {renderer:r,world,scene}=this.game;
    const ms=now-this.last;
    if(this.last&&ms>0){
      this.frames.push(ms);
      if(this.frames.length>300)this.frames.shift();
    }
    this.last=now;
    if(now<this.refresh||!this.frames.length)return;
    this.refresh=now+1000;
    const mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
    const slow=this.frames.length>=100?[...this.frames].sort((a,b)=>b-a).slice(0,Math.ceil(this.frames.length*.01)):null;
    const textures=new Set(),materials=new Set();
    let objects=0,bytes=0;
    scene.traverseVisible(o=>{
      objects++;
      if(!o.material)return;
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(materials.has(m))continue;
        materials.add(m);
        for(const t of Object.values(m))if(t?.isTexture)textures.add(t);
      }
    });
    for(const t of textures){
      const image=t.image;
      if(image?.width&&image?.height)bytes+=image.width*image.height*4*(t.generateMipmaps?4/3:1);
    }
    const mb=v=>(v/1048576).toFixed(1)+' MiB';
    const {render,memory}=r.info;
    const canvas=r.domElement;
    this.panel.textContent=[
      'ROVANT  /  '+world.quality.toUpperCase()+'   '+this.frames.length+' frames',
      'FPS '+(1000/ms).toFixed(1)+'   avg '+(1000/mean(this.frames)).toFixed(1)+'   1% low '+(slow?(1000/mean(slow)).toFixed(1):'—'),
      'Frame '+ms.toFixed(2)+' ms',
      'Calls '+render.calls+'   triangles '+render.triangles,
      'Terrain '+world.tileMeshes.size+'   queued '+world.terrainPending,
      'Scene nodes '+objects+'   stream queue '+world.streamStats.pending,
      'Textures '+memory.textures+'   geometries '+memory.geometries,
      'Visible maps ≈ '+mb(bytes)+' RGBA8',
      'JS heap '+(performance.memory?mb(performance.memory.usedJSHeapSize):'n/a'),
      canvas.width+'×'+canvas.height+'   DPR '+devicePixelRatio+'   scale '+r.getPixelRatio().toFixed(2),
      'Context losses '+this.losses
    ].join('\n');
  }
}

// Weapon and hand meshes are privately owned. Shared outfits and pickup
// templates must only be released at the end of a match.
export function clearEquipment(mount){
  const resources=new Set();
  for(const child of mount.children)child.traverse(node=>{
    if(node.geometry)resources.add(node.geometry);
    if(node.material)resources.add(node.material);
  });
  mount.clear();
  for(const resource of resources)resource.dispose();
}
