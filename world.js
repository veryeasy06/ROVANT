import {daylight,plantShadeTrees} from './scenery.js';
import {housePlan,buildExterior} from './housing.js';
import {routes} from './routes.js';

import {sites, crossings, villages, riverSegments} from './atlas.js';
import * as THREE from 'three';

// Transform V39 geographic anchors uniformly. Local dimensions stay in metres.
const SCALE = 0.27;
const HALF_SIZE = 4000;
const peaks = [
  [-1450,-6100,1150,950,540], [-1000,-4100,1100,950,780],
  [1600,-4050,1250,950,920], [3600,-2400,900,800,360],
  [-6500,-1200,850,1000,240]
].map(row => row.map(value => value * SCALE));

export class IslandWorld {
  constructor(scene, quality = 'medium', deferred = false) {
    this.scene = scene;
    this.quality = quality;
    this.colliders = [];
    this.terrainTiles = new Map();
    this.cellSize = 32;
    this.buildingLocations = [];
    this.editBuildings=[];
    this.islandRadius = HALF_SIZE;
    this.mapBounds={minX:-HALF_SIZE,maxX:HALF_SIZE,minZ:-HALF_SIZE,maxZ:HALF_SIZE};
    this.outlines=[[[-8360, -3960], [-7150, -5060], [-5170, -5940], [-3960, -7370], [-2090, -7810], [-1650, -9240], [-440, -9680], [1320, -9416], [2970, -10054], [4180, -9680], [4620, -8250], [5500, -7260], [5060, -6270], [6270, -6270], [7260, -5280], [9240, -5060], [10560, -4400], [12320, -3740], [11660, -2310], [10780, -1540], [10560, -330], [10890, 990], [10120, 2200], [8360, 2970], [7040, 2860], [6050, 3630], [6160, 4290], [4620, 4620], [3080, 4180], [2310, 3410], [1430, 3960], [1650, 5060], [220, 4730], [-1320, 4620], [-2640, 5170], [-3740, 5940], [-4400, 5060], [-3960, 4180], [-5500, 3630], [-6380, 2860], [-7810, 3080], [-8800, 1980], [-10120, 1540], [-11110, 880], [-10670, -440], [-10340, -1430], [-9020, -2310]], [[-11770, -7480], [-11000, -8030], [-9020, -8470], [-7920, -9636], [-6710, -9900], [-5390, -9350], [-4400, -8580], [-4510, -7700], [-5500, -7040], [-6270, -6380], [-7810, -6380], [-9130, -7040], [-10780, -6710], [-11660, -6930]], [[-13420, -3960], [-12540, -5170], [-11440, -5940], [-10010, -5830], [-9460, -5060], [-9680, -3630], [-9350, -3190], [-10450, -2640], [-11220, -1870], [-12320, -2420], [-13530, -2970]], [[5610, -9240], [6600, -10010], [7920, -9790], [9240, -10076], [10560, -9570], [11660, -8800], [12760, -7920], [13420, -6600], [12540, -5720], [11220, -5280], [9900, -5830], [8360, -6380], [7260, -7040], [6380, -8030]], [[-13750, 3190], [-12320, 2420], [-10670, 2420], [-9240, 2970], [-8140, 3740], [-7040, 4400], [-5940, 5610], [-5390, 6600], [-6600, 7480], [-8360, 7370], [-9680, 6710], [-10780, 5720], [-11990, 4950], [-13200, 4400]], [[-4510, 7480], [-3520, 6710], [-2530, 5940], [-1320, 5280], [0, 5280], [1210, 5940], [1870, 6710], [660, 7700], [-440, 8140], [-660, 9130], [-1980, 10230], [-3080, 10450], [-4290, 9680], [-3740, 8580]], [[7040, 3960], [8140, 3080], [9900, 2750], [11440, 2860], [12540, 3740], [12320, 4950], [12870, 5940], [11880, 6820], [10340, 7480], [9020, 7150], [7700, 6490], [6930, 5280]], [[-13860, -990], [-12870, -1540], [-12100, -990], [-11990, -330], [-11220, 220], [-11990, 880], [-12760, 1430], [-13640, 880], [-14190, 110]], [[-3740, -10450], [-2860, -10890], [-1870, -10890], [-1430, -10340], [-2200, -9240], [-3080, -9130], [-3740, -9680]], [[-10010, 8580], [-9240, 8030], [-8140, 8030], [-7260, 8690], [-7370, 9570], [-8470, 9790], [-9460, 9460]], [[1540, 8580], [2420, 7700], [3520, 7590], [4290, 8140], [3960, 8910], [4510, 9900], [3520, 10670], [2420, 10450], [1320, 9900]], [[6820, 9020], [7700, 8360], [9020, 8140], [10340, 8580], [11000, 9350], [10120, 10010], [8360, 10230], [7150, 9790]], [[-12760, -5720], [-12958, -5258], [-13420, -5060], [-13882, -5258], [-14080, -5720], [-13882, -6182], [-13420, -6380], [-12958, -6182]], [[12760, -9944], [12562, -9636], [12100, -9504], [11638, -9636], [11440, -9944], [11638, -10252], [12100, -10384], [12562, -10252]], [[13134, -1870], [13002, -1430], [12650, -1254], [12298, -1430], [12166, -1870], [12298, -2310], [12650, -2486], [13002, -2310]], [[13266, 880], [12958, 1628], [12210, 1936], [11462, 1628], [11154, 880], [11462, 132], [12210, -176], [12958, 132]], [[6270, 5940], [5918, 6402], [5060, 6600], [4202, 6402], [3850, 5940], [4202, 5478], [5060, 5280], [5918, 5478]], [[7150, 7810], [6952, 8206], [6490, 8360], [6028, 8206], [5830, 7810], [6028, 7414], [6490, 7260], [6952, 7414]], [[-4664, 8580], [-4818, 9020], [-5170, 9196], [-5522, 9020], [-5676, 8580], [-5522, 8140], [-5170, 7964], [-4818, 8140]], [[-9944, 7150], [-10186, 7502], [-10780, 7634], [-11374, 7502], [-11616, 7150], [-11374, 6798], [-10780, 6666], [-10186, 6798]], [[-12320, 5830], [-12474, 6182], [-12870, 6336], [-13266, 6182], [-13420, 5830], [-13266, 5478], [-12870, 5324], [-12474, 5478]], [[4840, -10274], [4774, -10164], [4620, -10120], [4466, -10164], [4400, -10274], [4466, -10384], [4620, -10428], [4774, -10384]], [[-4004, -10076], [-4048, -9922], [-4180, -9856], [-4312, -9922], [-4356, -10076], [-4312, -10230], [-4180, -10296], [-4048, -10230]], [[11088, -10274], [11022, -10142], [10890, -10098], [10758, -10142], [10692, -10274], [10758, -10406], [10890, -10450], [11022, -10406]], [[3960, 6600], [3894, 6732], [3740, 6798], [3586, 6732], [3520, 6600], [3586, 6468], [3740, 6402], [3894, 6468]], [[13090, 1980], [13002, 2134], [12760, 2200], [12518, 2134], [12430, 1980], [12518, 1826], [12760, 1760], [13002, 1826]]];
    this.outlines = this.outlines.map(poly => poly.map(([x,z]) => [x*SCALE,z*SCALE]));
    this.islands=this.outlines.map((p,i)=>{const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs);return [(a+b)/2,(c+d)/2,(b-a)/2,(d-c)/2,i===0?.3:i,i===0?0:i<8?1:2];});
    this.facilities=sites.map(([type,x,z,w,d])=>({type,x,z,w,d,y:Math.max(6,this.baseLandHeight(x,z))}));
    this.streams=riverSegments();
    this.bridges=[];this.floors=[];this.upperSurfaces=[];
    this.lakes=[[-2970, -5060, 550, 440, 28], [-3520, -660, 660, 418, 18], [4070, -3080, 616, 418, 45], [9790, 4290, 770, 484, 18], [4840, -4180, 396, 264, 95]];
    this.lakes = this.lakes.map(([x,z,rx,rz,h]) => [x*SCALE,z*SCALE,rx*SCALE,rz*SCALE,h*.5]);
    this.lakes.push([-1110,-1070,85,75,6],[-733,180,95,80,4],[660,-470,110,88,36]);
    this.terrainN=quality==='low'?24:quality==='high'?48:36;
    this.tileMeshes=new Map();
    this.terrainLast=0;
    this.dummy = new THREE.Object3D();
    this.randomSeed = 82731;

    if (!deferred) for (const _ of this.buildStages()) { /* synchronous build */ }
  }

  *buildStages() {
    yield [6, 'تجهيز التضاريس والمياه'];
    this.textures = this.createSurfaceTextures();
    this.setupLighting();
    this.planRoadNetwork();
    this.planJunctions();
    this.buildTerrainAndWater();
    // Reuse grid samples during placement, then start a smaller runtime cache.
    this.samples=new Map();
    yield [18, 'ربط الطرق والجسور'];
    this.buildRoadsAndBridges();
    this.buildJunctions();
    this.buildFacilities();
    yield [32, 'تجهيز المدن والقرى'];
    this.buildZones();
    this.roadsideDetails();
    this.lineBoulevards();
    this.prepareRelief();
    yield [50, 'تجهيز البيوت والمداخل'];
    this.batchBuildingParts();
    this.buildSpatialIndex();
    yield [63, 'توزيع الأشجار والصخور'];
    this.buildFoliageInstanced();
    this.buildNaturalDetails();
    yield [74, 'تجهيز المزارع والأعشاب'];
    this.buildGroundDetails();
    this.buildGroves();
    plantShadeTrees(this);
    // Bound cached heights for distant bots once map placement is complete.
    this.samples = new Map();
    this.sampleLimit = 4096;
    yield [83, 'تجهيز المشهد'];
    this.splitNatureBatches();
    this.initStreaming();
  }

  createSurfaceTextures() {
    // Shared seamless procedural textures; no external downloads.
    const make = (kind) => {
      const canvas = document.createElement('canvas');
      const n = this.quality === 'low' ? 128 : 256;
      canvas.width = canvas.height = n;
      const ctx = canvas.getContext('2d');
      const image = ctx.createImageData(n, n);
      let seed = 137;
      const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const u = x / n, v = y / n;
          const waves = Math.sin(u * Math.PI * 8) * Math.cos(v * Math.PI * 6);
          let a = 215 + waves * 12 + (rand() - 0.5) * 38;
          if(kind==='ground'){
            const fleck=this.terrainNoise(u*28,v*33,9)+.5*this.terrainNoise(u*67,v*88,74);
            a=188+(fleck-.75)*59+waves*11+(rand()-.5)*55;
          }
          if (kind === 'asphalt') a = 205 + (rand() - 0.5) * 65;
          if (kind === 'brick') {
            const row = Math.floor(v * 8);
            const bx = (u * 4 + (row % 2) * 0.5) % 1;
            const by = (v * 8) % 1;
            if (bx < 0.035 || by < 0.075) a = 125;
            else a += Math.sin(row * 7 + Math.floor(u * 4)) * 12;
          }
          if(kind==='planks'||kind==='roof'){
            const roof=kind==='roof',rows=roof?10:22;
            const row=Math.floor(v*rows),grain=Math.sin(u*16+row*2+v*330);
            const section=(u*(roof?12:3)+row*.5)%1;
            a=roof?180+40*Math.sin(section*Math.PI)+22*(v*rows%1):
              206+Math.sin(row*21)*16+grain*8+(rand()-.5)*16;
            if(section<.025||(v*rows)%1<.08)a*=.65;
          }
          const i = (y * n + x) * 4;
          image.data[i] = a;
          image.data[i + 1] = a;
          image.data[i + 2] = a;
          image.data[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = this.quality === 'low' ? 2 : 4;
      return tex;
    };
    return { roof:make('roof'),planks:make('planks'),concrete: make('concrete'), brick: make('brick'), ground: make('ground'), asphalt: make('asphalt') };
  }

  random() {
    this.randomSeed = (this.randomSeed * 16807) % 2147483647;
    return (this.randomSeed - 1) / 2147483646;
  }

  randomRange(min, max) {
    return min + this.random() * (max - min);
  }

  smooth(a, b, x) {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  gauss(x, z, cx, cz, sx, sz, height) {
    const dx = (x - cx) / sx;
    const dz = (z - cz) / sz;
    return height * Math.exp(-(dx * dx + dz * dz));
  }

  setupLighting() {
    this.scene.background = new THREE.Color(0xb0dcff);
    this.scene.fog = new THREE.Fog(0xa5c8ed,80,1950);
    this.scene.add(new THREE.HemisphereLight(0xe4f1ff,0xb5a790,1.79));
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(2650,64,48),new THREE.MeshBasicMaterial({
      side:THREE.BackSide,map:daylight(this),fog:false,depthWrite:false
    }));
    this.sky.renderOrder=-10;
    this.scene.add(this.sky);

    const sun = new THREE.DirectionalLight(0xffefce, 2.28);
    this.sun=sun;
    this.sunVector=new THREE.Vector3(570,365,310);
    sun.position.copy(this.sunVector);
    this.scene.add(sun.target);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d'),halo=ctx.createRadialGradient(64,64,0,64,64,64);
    halo.addColorStop(0,'#fffef3');halo.addColorStop(.19,'#fff5c9');
    halo.addColorStop(.22,'rgba(255,231,163,.55)');halo.addColorStop(1,'rgba(255,211,135,0)');
    ctx.fillStyle=halo;ctx.fillRect(0,0,128,128);
    this.sunDisk=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),depthWrite:false,fog:false}));
    this.sunDisk.scale.setScalar(265);this.scene.add(this.sunDisk);
    sun.castShadow = this.quality !== 'low';

    if (sun.castShadow) {
      const size = this.quality === 'high' ? 4096 : 2048;
      sun.shadow.mapSize.set(size, size);
      sun.shadow.camera.left = -500;
      sun.shadow.camera.right = 500;
      sun.shadow.camera.top = 500;
      sun.shadow.camera.bottom = -500;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 1400;
      sun.shadow.bias = -0.0003;
      sun.shadow.normalBias = 0.08;
    }

    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0x8bbcff, 0.3);
    fill.position.set(-350, 180, -250);
    this.scene.add(fill);
  }

  getTerrainHeight(x, z, feet = -Infinity, step = .38) {
    let h = this.renderedHeight(x,z);
    for (const b of this.bridges) {
      const t = ((x-b.ax)*b.dx+(z-b.az)*b.dz)/b.len;
      if(t<0 || t>1) continue;
      if(Math.abs((x-b.ax)*b.dz-(z-b.az)*b.dx)<b.width/2) h=Math.max(h,THREE.MathUtils.lerp(b.y0,b.y1,t));
    }
    for(const f of this.nearby(this.floorGrid,x,z,x,z,this.floors)){
      const dx=x-f.x,dz=z-f.z;
      if(Math.abs(dx)>(f.w+f.d)/2 || Math.abs(dz)>(f.w+f.d)/2)continue;
      const u=dx*Math.cos(f.r)-dz*Math.sin(f.r),v=dx*Math.sin(f.r)+dz*Math.cos(f.r);
      if(Math.abs(u)<=f.w/2 && Math.abs(v)<=f.d/2){
        const t=0;
        h=Math.max(h,f.y);
      }
    }
    for(const f of this.nearby(this.surfaceGrid,x,z,x,z,this.upperSurfaces)){
      if(feet===-Infinity && !f.groundEntry)continue;
      const dx=x-f.x,dz=z-f.z,u=dx*Math.cos(f.r)-dz*Math.sin(f.r),v=dx*Math.sin(f.r)+dz*Math.cos(f.r);
      if(u<f.u0-.08||u>f.u1+.08||v<f.v0-.08||v>f.v1+.08)continue;
      const y=f.y+(f.rise||0)*(f.v1-v)/(f.v1-f.v0);
      if(y<=feet+step || (feet===-Infinity && f.groundEntry))h=Math.max(h,y);
    }
    return h;
  }

  playerSupport(x,z,feet,step=0){
    let h=this.getTerrainHeight(x,z,feet,step);
    // The road markings and asphalt are raised above the terrain mesh.
    for(const r of this.roadCandidates(x,z)){
      if(r.bridge)continue;
      const along=(x-r.ax)*r.dx+(z-r.az)*r.dz;
      const across=(x-r.ax)*r.dz-(z-r.az)*r.dx;
      if(along>=0&&along<=r.len&&Math.abs(across)<r.width/2)
        h=Math.max(h,this.renderedHeight(x,z)+(r.connector?.14:.22));
    }
    for(const j of this.junctions){
      if(Math.abs(x-j.x)>j.radius||Math.abs(z-j.z)>j.radius)continue;
      const d=Math.hypot(x-j.x,z-j.z);
      if(d<j.radius)h=Math.max(h,this.renderedHeight(x,z)+(j.round&&d<4.65?.42:.34));
    }
    const limit=feet+step;
    // Match the horizontal player capsule (.34 m) at walkable edges.
    // Keep stair support unchanged to preserve the existing stair transitions.
    const edgeRadius=.36;
    for(const c of this.nearby(this.colliderGrid,x-edgeRadius,z-edgeRadius,x+edgeRadius,z+edgeRadius,this.colliders)){
      if(!c.walkTop || !Number.isFinite(c.maxY) || c.maxY>limit+.001)continue;
      if(this.colliderDistance(c,x,z)>(c.stair?.08:edgeRadius))continue;
      h=Math.max(h,c.maxY);
    }
    return h;
  }

  lakeDistance(x,z,cx,cz,rx,rz) {
    const u=(x-cx)/rx,v=(z-cz)/rz;
    const a=Math.atan2(v,u), seed=cx*.013+cz*.017;
    const outline=1+.15*Math.sin(3*a+seed)+.09*Math.cos(5*a-seed)+.045*Math.sin(9*a+seed);
    return Math.hypot(u,v)/outline;
  }

  baseLandHeight(x,z){
    let best=-18;
    for(let i=0;i<this.outlines.length;i++){
      const [cx,cz,rx,rz]=this.islands[i];if(Math.abs(x-cx)>rx+100||Math.abs(z-cz)>rz+100)continue;
      const p=this.outlines[i];let inside=false,d=Infinity;
      for(let j=0,k=p.length-1;j<p.length;k=j++){
        const [a,b]=p[k],[c,f]=p[j],dx=c-a,dz=f-b,t=THREE.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
        d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));if((b>z)!==(f>z)&&x<(c-a)*(z-b)/(f-b)+a)inside=!inside;
      }
      if(!inside)continue;
      const inland=this.smooth(0,Math.min(105,rx*.6,rz*.6),d);
      let h=7+this.terrainNoise(x/240,z/240,17)*16;
      let relief=0;
      if(i===0){
        for(const peak of peaks) relief+=this.gauss(x,z,...peak);
      } else {
        relief=this.gauss(x,z,cx,cz,rx*.6,rz*.6,Math.min(i===3?22:55,rx*.18,rz*.18));
      }
      const ridge=1-Math.abs(2*this.terrainNoise(x/95,z/95,42)-1);
      h+=relief*(.94+.12*ridge)+(this.terrainNoise(x/52,z/52,83)-.5)*4;
      best=Math.max(best,-2+(h+2)*inland);
    }return best;
  }

  terrainNoise(x,z,seed=0) {
    const ix=Math.floor(x), iz=Math.floor(z);
    const fx=x-ix, fz=z-iz;
    const a=fx*fx*(3-2*fx), b=fz*fz*(3-2*fz);
    const hash=(i,j)=>{
      let n=Math.imul(i+seed*101,374761393)^Math.imul(j+seed*59,668265263);
      n=Math.imul(n^(n>>>13),1274126177);
      return ((n^(n>>>16))>>>0)/4294967295;
    };
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix,iz),hash(ix+1,iz),a),THREE.MathUtils.lerp(hash(ix,iz+1),hash(ix+1,iz+1),a),b);
  }

  naturalLandHeight(x,z){
    let h=this.baseLandHeight(x,z);
    for(const c of this.settlements||[]){const d=Math.hypot(x-c.x,z-c.z);if(d<c.length*.85&&h>0)h=THREE.MathUtils.lerp(c.y,h,this.smooth(c.length*.55,c.length*.85,d));}
    for(const [cx,cz,rx,rz,level] of this.lakes){if(Math.abs(x-cx)>rx*1.5||Math.abs(z-cz)>rz*1.5)continue;const d=this.lakeDistance(x,z,cx,cz,rx,rz);if(d<1.35)h=THREE.MathUtils.lerp(level-7,Math.max(h,level+2),this.smooth(.75,1.2,d));}
    for(const r of this.streams){
      if(Math.abs(x-r.ax)>r.len+65||Math.abs(z-r.az)>r.len+65)continue;
      const p=this.roadProjection(r,x,z);
      if(p.d<65)h=THREE.MathUtils.lerp(p.y-5,h,this.smooth(22,65,p.d));
    }
    return h;
  }

  roadCandidates(x,z) {
    return this.roadGrid?.get(`${Math.floor(x/64)},${Math.floor(z/64)}`)||[];
  }
  roadProjection(r,x,z) {
    const t=THREE.MathUtils.clamp(((x-r.ax)*r.dx+(z-r.az)*r.dz)/r.len,0,1);
    // Leave one full terrain cell level at each bridge joint, even on low quality.
    const start=r.flatStart||0,end=r.flatEnd||0;
    const grade=THREE.MathUtils.clamp((t*r.len-start)/(r.len-start-end),0,1);
    return {d:Math.hypot(x-r.ax-r.dx*r.len*t,z-r.az-r.dz*r.len*t),y:THREE.MathUtils.lerp(r.y0,r.y1,grade)};
  }
  landHeight(x,z) {
    let h=this.naturalLandHeight(x,z), best=Infinity, target=h, weight=0;
    for(const r of this.roadCandidates(x,z)){
      const p=this.roadProjection(r,x,z);
      if(r.bridge){ // Cut only terrain protruding into the bridge deck, not the sea.
        const w=1-this.smooth(12,34,p.d);
        if(h>p.y-.35)h=THREE.MathUtils.lerp(h,p.y-.35,w);
        continue;
      }
      const w=1-this.smooth(r.width/2+9,r.width/2+32,p.d);
      if(w>0 && p.d<best){best=p.d;target=p.y-.12;weight=w;}
    }
    h=THREE.MathUtils.lerp(h,target,weight);
    for(const j of this.junctions||[]){const d=Math.hypot(x-j.x,z-j.z);if(d<j.radius+12)h=THREE.MathUtils.lerp(j.y,h,this.smooth(j.radius,j.radius+12,d));}
    // Airport grading takes precedence over road grading, including mesh-cell margins.
    for(const f of this.facilities){
      const d=Math.max(Math.abs(x-f.x)-f.w/2,Math.abs(z-f.z)-f.d/2);
      if(d<52)h=THREE.MathUtils.lerp(f.y,h,this.smooth(12,52,d));
    }
    return this.reliefGrid?this.sculpt(x,z,h):h;
  }
  // Freeze the authored routes and building foundations before sculpting.
  // Reserve at least a low-quality grid diagonal beyond every footprint.
  prepareRelief(){
    this.reliefGrid=new Map();
    const reserve=(x,z,w,d)=>{
      const pad=95;
      this.indexItem(this.reliefGrid,{x,z,w,d},x-w-pad,z-d-pad,x+w+pad,z+d+pad);
    };
    for(const b of this.editBuildings)reserve(b.x,b.z,b.location.radius,b.location.radius);
    for(const f of this.facilities)reserve(f.x,f.z,f.w/2+10,f.d/2+10);
    for(const c of this.settlements)reserve(c.x,c.z,c.length*.55,c.length*.55);
    this.samples.clear();
  }

  sculpt(x,z,h){
    if(h<3)return h;
    let mask=this.smooth(3,12,h);
    for(const f of this.nearby(this.reliefGrid,x,z,x,z,[])){
      const gap=Math.max(Math.abs(x-f.x)-f.w,Math.abs(z-f.z)-f.d);
      if(gap<33)return h;
      mask=Math.min(mask,this.smooth(33,94,gap));
    }
    for(const r of this.roadCandidates(x,z)){
      const gap=this.roadProjection(r,x,z).d;
      if(gap<40)return h;
      mask=Math.min(mask,this.smooth(40,82,gap));
    }
    for(const [a,b,w,d] of this.lakes){
      const dist=Math.hypot((x-a)/w,(z-b)/d);
      if(dist<1.25)return h;
      mask=Math.min(mask,this.smooth(1.25,1.85,dist));
    }
    for(const r of this.streams){
      if(Math.abs(x-r.ax)>r.len+100||Math.abs(z-r.az)>r.len+100)continue;
      mask=Math.min(mask,this.smooth(52,100,this.roadProjection(r,x,z).d));
    }
    const noise=(a,b,k)=>this.terrainNoise(a,b,k)-.5;
    const warp=73*noise(x/204,z/204,211);
    const u=x+warp,v=z+54*noise(x/168,z/168,88);
    // Several overlapping spurs north of the capital and above the western farms.
    const ridge=(a,b,seed)=>1-2*Math.abs(noise(a,b,seed));
    const ridges=ridge(u/174,v/102,211)*.51+ridge(u/79,v/61,194)*.31+ridge(u/35,v/38,61)*.18;
    const upland=this.smooth(32,156,h);
    const crags=Math.max(0,1-Math.hypot((u+295)/220,(v+1120)/245),
      1-Math.hypot((u-417)/213,(v+1115)/228),1-Math.hypot((u+480)/195,(v+1490)/217),
      1-Math.hypot((u-90)/185,(v+995)/188),1-Math.hypot((u+1770)/173,(v+321)/195));
    const swells=11*noise(u/245,v/150,122)+4*noise(x/71,z/68,95)+1.3*noise(x/30,z/29,138);
    const height=swells+upland*((ridges-.44)*94+noise(u/116,v/110,84)*21)+crags*(68+100*ridges);
    return h+mask*height;
  }

  planRoadNetwork(){
    this.roads=[];this.roadGrid=new Map();this.settlements=[];this.bridgePlans=[];
    const locations=[[0, 0, true], [9900, -3520, true], [-4510, -4950, false], [-6380, -1980, false], [4510, -2640, false], [4070, 1210, false], [-5610, 880, false], [-9020, 4840, false], [-7810, -7920, false], [9900, 5280, false]];
    for(const [x,z] of villages)locations.push([x/SCALE,z/SCALE,false]);
    for(const [oldX,oldZ,urban] of locations){
      const x=oldX*SCALE,z=oldZ*SCALE;const y=Math.max(8,this.baseLandHeight(x,z)),length=urban?240:144;this.settlements.push({x,z,y,urban,length,seed:0});
      for(const [dx,dz] of [[1,0],[0,1]]){
        this.registerRoad({ax:x-dx*length/2,az:z-dz*length/2,dx,dz,len:length,
          width:urban?12:8,y0:y,y1:y,bridge:false,style:urban?'modern':this.settlements.length%3?'old':'damaged'});
      }
    }

    // Fixed crossing between the western island and the main coast.
    const az=-4000*SCALE, west=-9830*SCALE, east=-8100*SCALE;
    const deck=25, approach=310;
    const road={az,dx:1,dz:0,width:16,style:'modern',bridge:false};
    this.registerRoad({...road,ax:west-approach,len:approach,flatEnd:25,
      y0:this.baseLandHeight(west-approach,az),y1:deck});
    this.registerRoad({...road,ax:west,len:east-west,y0:deck,y1:deck,bridge:true});
    this.registerRoad({...road,ax:east,len:approach,flatStart:25,
      y0:deck,y1:this.baseLandHeight(east+approach,az)});
    for(const [ax,az,bx,bz] of crossings){
      const len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len;
      const level=Math.max(9,(this.naturalLandHeight(ax,az)+this.naturalLandHeight(bx,bz))/2);
      this.registerRoad({ax,az,dx,dz,len,y0:level,y1:level,width:16,bridge:true});
      for(const [x,z,sign] of [[ax,az,-1],[bx,bz,1]]){
        const reach=90;
        this.registerRoad({ax:x,az:z,dx:sign*dx,dz:sign*dz,len:reach,width:16,
          y0:level,y1:level,bridge:false,style:'modern'});
      }
    }
    // Freeze the original profile before grading the connector network.
    const network=routes.map(path=>path.map(([x,z])=>[x,z,this.landHeight(x,z)]));
    for(const path of network){
      for(let i=1;i<path.length;i++){
        const [ax,az,y0]=path[i-1],[x,z,y1]=path[i],len=Math.hypot(x-ax,z-az);
        this.registerRoad({ax,az,y0,y1,dx:(x-ax)/len,dz:(z-az)/len,len,width:9,connector:true,style:'old'});
      }
    }
  }

  registerRoad(r){
    this.roads.push(r);
    if(r.bridge)this.bridgePlans.push(r);
    const bx=r.ax+r.dx*r.len,bz=r.az+r.dz*r.len;
    const cell=v=>Math.floor(v/64);
    for(let i=cell(Math.min(r.ax,bx)-84);i<=cell(Math.max(r.ax,bx)+84);i++){
      for(let j=cell(Math.min(r.az,bz)-84);j<=cell(Math.max(r.az,bz)+84);j++){
        const key=i+','+j;
        if(!this.roadGrid.has(key))this.roadGrid.set(key,[]);
        this.roadGrid.get(key).push(r);
      }
    }
  }

  planJunctions(){
    this.junctions=[];
    for(const c of this.settlements){
      const {x,z}=c;
      if(this.facilities.some(f=>Math.abs(x-f.x)<f.w/2+30&&Math.abs(z-f.z)<f.d/2+30))continue;
      const n=this.terrainNoise(x/120,z/120,177);
      const round=c.urban||n>.57, radius=round?15:8;
      if(this.naturalLandHeight(x,z)<5||this.lakes.some(([a,b,r,d])=>this.lakeDistance(x,z,a,b,r+radius+15,d+radius+15)<1.2))continue;
      const y=this.landHeight(x,z);
      this.junctions.push({x,z,y,radius,round,kind:round?(n<.62?'damaged':'modern'):(n>.5?'stone':'old')});
    }
  }
  buildJunctions(){
    const group=new THREE.Group();this.scene.add(group);
    const mats=new Map();
    const material=c=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.95}));return mats.get(c);};
    const ring=(j,inner,outer,offset,mat,start=0,end=Math.PI*2)=>{
      const p=[],uv=[],idx=[],n=Math.max(4,Math.ceil((end-start)*12));
      for(let i=0;i<=n;i++){const a=start+(end-start)*i/n;for(const r of [inner,outer]){const x=j.x+Math.cos(a)*r,z=j.z+Math.sin(a)*r;p.push(x,this.renderedHeight(x,z)+offset,z);uv.push(x/5,z/5);}}
      for(let i=0;i<n;i++){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;group.add(m);
    };
    const paint=new THREE.MeshBasicMaterial({color:0xd3cbb4,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
    const curb=new THREE.MeshStandardMaterial({color:0x9c9789,side:THREE.DoubleSide,roughness:1});
    const soil=new THREE.MeshStandardMaterial({color:0x777b50,side:THREE.DoubleSide,roughness:1});
    for(const j of this.junctions){
      const road=this.roadSurfaceMaterial(j.kind).clone();road.vertexColors=false;
      ring(j,0,j.radius,.34,road);
      if(j.round){
        ring(j,0,4.2,.39,soil);ring(j,4.2,4.65,.46,curb);
        for(let i=0;i<16;i++){if(j.kind==='damaged'&&i%3===0)continue;ring(j,9.2,9.38,.39,paint,i*Math.PI/8,i*Math.PI/8+.19);}
        const y=this.renderedHeight(j.x,j.z);
        if(j.x===0&&j.z===0){
          this.buildCapital(j,y,group,material);
          continue;
        }
        const h=j.kind==='damaged'?1.05:1.8;
        this.createBuildingPart(group,j.x,y+h/2,j.z,2.4,h,2.4,material(0x99958a));
        this.colliders.push({minX:j.x-1.2,maxX:j.x+1.2,minZ:j.z-1.2,maxZ:j.z+1.2,minY:y,maxY:y+h,height:h,walkTop:true});
        if(j.kind==='damaged')for(let i=0;i<5;i++){const a=i*2.4,r=2.5+i*.23,x=j.x+Math.cos(a)*r,z=j.z+Math.sin(a)*r;const m=this.createBuildingPart(group,x,this.renderedHeight(x,z)+.15,z,.65,.3,.42,material(0x82796b),a);m.rotation.z=.2;}
      }else if(j.kind==='old'){
        for(let i=0;i<4;i++){const a=i*Math.PI/2;for(let k=-2;k<=2;k++){const x=j.x+Math.cos(a)*5.5-Math.sin(a)*k*.85,z=j.z+Math.sin(a)*5.5+Math.cos(a)*k*.85;const m=this.createBuildingPart(group,x,this.renderedHeight(x,z)+.39,z,.38,.025,.65,paint,a);m.castShadow=false;}}
      }
    }
  }

  buildCapital(j,y,group,material){
    const bronze=material(0xd29a46),iron=material(0x253442),stone=material(0x9e9889);
    const disk=(bottom,top,h,base,mat)=>{
      const m=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,h,24),mat);
      m.position.set(j.x,y+base+h/2,j.z);
      m.castShadow=m.receiveShadow=true;
      group.add(m);
    };
    disk(1.23,1.18,.38,.33,stone);
    disk(1.11,.92,.95,.71,iron);
    disk(.94,.94,.08,1.6,bronze);
    disk(.95,.83,.16,1.68,stone);
    // Two crossed fins and a gold ring frame the city's crest.
    const hoop=new THREE.Mesh(new THREE.TorusGeometry(1,.079,8,40),bronze);
    hoop.position.set(j.x,y+2.92,j.z);
    group.add(hoop);
    for(const sign of [-1,1]){
      const fin=this.createBuildingPart(group,j.x+sign*.33,y+2.62,j.z,.22,1.86,.29,iron);
      fin.rotation.z=-sign*.41;
    }
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=256;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#14202c';ctx.fillRect(0,0,512,256);
    ctx.strokeStyle='#ce9c52';ctx.lineWidth=6;ctx.strokeRect(9,9,494,238);
    ctx.textAlign='center';ctx.fillStyle='#ffe1a4';
    ctx.font='bold 70px sans-serif';ctx.fillText('المدينة الكبرى',256,112);
    ctx.font='italic 700 54px sans-serif';ctx.fillText('R O V A N T',256,196);
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const plaque=new THREE.MeshBasicMaterial({map:texture});
    for(let i=0;i<4;i++){
      const face=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.8),plaque);
      face.rotation.y=i*Math.PI/2;
      face.position.set(j.x+1.12*Math.sin(face.rotation.y),y+1.16,j.z+1.12*Math.cos(face.rotation.y));
      group.add(face);
    }
    this.colliders.push({minX:j.x-1.2,maxX:j.x+1.2,minZ:j.z-1.2,maxZ:j.z+1.2,minY:y,maxY:y+4,height:4});
  }

  lineBoulevards(){
    const group=new THREE.Group();
    this.scene.add(group);
    const steel=new THREE.MeshStandardMaterial({color:0x303c46});
    const glass=new THREE.MeshStandardMaterial({color:0xe3c795,emissive:0x7c623f});
    const bark=new THREE.MeshStandardMaterial({color:0x564332});
    const leaves=new THREE.IcosahedronGeometry(1,1);
    const greens=[0x40572b,0x63773a,0x536c39].map(color=>new THREE.MeshStandardMaterial({color}));
    for(const c of this.settlements){
      if(!c.urban)continue;
      for(let i=-5;i<=5;i++)for(const side of [-1,1])for(const across of [true,false]){
        if(!i)continue;
        const tree=Math.abs(i)%2===0;
        const x=c.x+(across?i*22:side*(tree?11:8));
        const z=c.z+(across?side*(tree?11:8):i*22);
        if(this.isNearRoad(x,z,tree?3:1)||this.isNearBuildings(x,z,6))continue;
        if(this.facilities.some(f=>Math.abs(x-f.x)<f.w/2+4&&Math.abs(z-f.z)<f.d/2+4))continue;
        const y=this.renderedHeight(x,z);
        if(y<4)continue;
        if(tree){
          const h=4+this.terrainNoise(x,z,11)*2;
          this.createBuildingPart(group,x,y+h/2,z,.31,h,.31,bark);
          for(let n=0;n<4;n++){
            const a=n*2.1+i;
            const m=new THREE.Mesh(leaves,greens[n%3]);
            m.position.set(x+(n===3?0:Math.cos(a)),y+h+(n===3?1.3:0),z+(n===3?0:Math.sin(a)));
            m.scale.set(1.65,1.72,1.65);
            m.castShadow=true;
            group.add(m);
          }
        }else{
          this.createBuildingPart(group,x,y+2.98,z,.128,6,.128,steel);
          this.createBuildingPart(group,x,y+.41,z,.27,.84,.27,steel);
          const dx=across?0:-side,dz=across?-side:0;
          this.createBuildingPart(group,x+dx*.83,y+6,z+dz*.83,across?.12:1.8,.13,across?1.8:.12,steel);
          this.createBuildingPart(group,x+dx*1.5,y+5.9,z+dz*1.5,across?.39:.9,.16,across?.9:.39,glass);
        }
        this.natureObstacle(x,y,z,tree?.18:.14,5.8);
      }
    }
  }

  buildTerrainAndWater(){
    const waterMat=new THREE.MeshStandardMaterial({color:0x206fa6,roughness:.28,metalness:.08});
    const water=new THREE.Mesh(new THREE.PlaneGeometry(2*HALF_SIZE,2*HALF_SIZE),waterMat);water.rotation.x=-Math.PI/2;this.scene.add(water);
    this.waterClock={value:0};
    waterMat.onBeforeCompile=shader=>{
      shader.uniforms.elapsed=this.waterClock;
      shader.vertexShader='varying vec3 waterPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nwaterPoint=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='varying vec3 waterPoint; uniform float elapsed;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 q=waterPoint.xz;
        float ripple=sin(q.x*.52+elapsed+sin(q.y*.7))+sin(q.y*.67-elapsed*.7+sin(q.x*.37));
        float crest=sin(q.y*6.+elapsed*2.+ripple*4.)*sin(q.x*2.1+elapsed*.55+sin(q.y*1.4));
        float fresnel=pow(1.-abs(normalize(cameraPosition-waterPoint).y),3.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.41,.71),fresnel*.77);
        diffuseColor.rgb+=vec3(.055,.11,.16)*(ripple*.24+crest*.3)+vec3(.4,.54,.56)*smoothstep(.86,1.,crest);
        vec3 reflected=normalize(vec3(-570.,365.+ripple*50.,-310.));
        float glint=max(dot(normalize(cameraPosition-waterPoint),reflected),0.);
        diffuseColor.rgb+=vec3(1.,.82,.46)*pow(glint,95.)*(.48+.22*ripple);`);
    };
    for(const r of this.streams){
      const g=new THREE.PlaneGeometry(75,r.len+4);
      g.rotateX(-Math.PI/2);
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const a=p.getX(i),b=p.getZ(i)+r.len/2;
        p.setXYZ(i,r.ax+r.dx*b+r.dz*a,r.y0+(r.y1-r.y0)*b/r.len,r.az+r.dz*b-r.dx*a);
      }
      g.computeVertexNormals();
      this.scene.add(new THREE.Mesh(g,waterMat));
      if(r.fall){
        const foam=new THREE.Mesh(new THREE.SphereGeometry(1,16,6),new THREE.MeshStandardMaterial({color:0xb6ebe9}));
        foam.position.set(r.ax+r.dx*r.len,r.y1+.1,r.az+r.dz*r.len);
        foam.scale.set(20,.75,4);foam.rotation.y=Math.atan2(r.dx,r.dz);
        this.scene.add(foam);
      }
    }
    this.terrainMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,map:this.textures.ground,
      bumpMap:this.quality==='low'?null:this.textures.ground,bumpScale:.045});
    // Break up the smooth vertex shading on rock faces at medium distance.
    this.terrainMaterial.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 landPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nlandPoint=position;');
      shader.fragmentShader='varying vec3 landPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 patchUV=vec2(landPoint.x+.33*landPoint.z,landPoint.y+.17*landPoint.z);
        float patchTone=texture2D(map,patchUV*.006).g+texture2D(map,patchUV*.019).g-1.48;
        float cliff=smoothstep(43.,145.,landPoint.y);
        float streak=sin(landPoint.y*.31+landPoint.x*.04+patchTone*3.);
        diffuseColor.rgb*=1.+patchTone*(.52+cliff*1.07)+cliff*.075*streak;`);
    };
    for(const [x,z,rx,rz,y] of this.lakes){
      const g=new THREE.BufferGeometry(), vertices=[x,y-2,z], indices=[];
      const count=160;
      for(let i=0;i<count;i++){
        const a=i/count*Math.PI*2,ux=Math.cos(a),uz=Math.sin(a);
        const r=1.08/this.lakeDistance(x+ux*rx,z+uz*rz,x,z,rx,rz);
        vertices.push(x+ux*rx*r,y-2,z+uz*rz*r);
        indices.push(0,1+(i+1)%count,1+i);
      }
      g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
      this.scene.add(new THREE.Mesh(g,waterMat));
    }
  }

  tilePossible(cx,cz){return this.islands.some(([x,z,rx,rz])=>Math.abs(cx-x)<rx+250&&Math.abs(cz-z)<rz+250);}
  makeTile(cx,cz){
    const n=this.terrainN,g=new THREE.PlaneGeometry(500,500,n,n);g.rotateX(-Math.PI/2);g.translate(cx,0,cz);const p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      p.setY(i,this.landHeight(x,z));
      uv.setXY(i,x/9,z/9);
    }
    g.computeVertexNormals();
    const grass=new THREE.Color(0x8fac48),dry=new THREE.Color(0xb5b75c);
    const rock=new THREE.Color(0x827e77),snow=new THREE.Color(0xf3f7ff),sand=new THREE.Color(0xe2cd98);
    const shale=new THREE.Color(0x423e42),pine=new THREE.Color(0x537834);
    const c=new THREE.Color(),rgb=new Uint8Array(p.count*3);
    for(let i=0;i<p.count;i++){
      const h=p.getY(i),up=g.attributes.normal.getY(i);
      c.copy(grass).lerp(dry,this.terrainNoise(p.getX(i)/65,p.getZ(i)/65,71));
      const x=p.getX(i),z=p.getZ(i);
      const patch=this.terrainNoise(x/148,z/120,315);
      const flank=1-this.smooth(.61,.93,up);
      const layer=.5+.5*Math.sin(h*.18+x*.034+patch*7);
      c.lerp(pine,.48*patch);
      c.lerp(rock,Math.max(this.smooth(84,191,h),flank));
      c.lerp(shale,(.14+.53*layer)*Math.max(flank,this.smooth(117,223,h)));
      c.lerp(snow,this.smooth(253,381,h+74*(patch-.5))*this.smooth(.52,.92,up));
      c.lerp(sand,1-this.smooth(2,8,h));
      rgb[i*3]=Math.round(c.r*255);
      rgb[i*3+1]=Math.round(c.g*255);
      rgb[i*3+2]=Math.round(c.b*255);
    }
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3,true));
    const mesh=new THREE.Mesh(g,this.terrainMaterial);mesh.receiveShadow=true;this.scene.add(mesh);const key=`${cx},${cz}`;this.tileMeshes.set(key,mesh);this.terrainTiles.set(key,{p,n,cx,cz});
  }
  streamTerrain(pos,force){
    const now=performance.now();if(!force&&now-this.terrainLast<60)return;this.terrainLast=now;
    const range=this.quality==='low'?1500:2200, radius=range+Math.min(1500,Math.max(0,pos.y-80));const pending=[];
    for(const [key,mesh] of this.tileMeshes){const [x,z]=key.split(',').map(Number);if(Math.hypot(x-pos.x,z-pos.z)>radius+800){mesh.removeFromParent();mesh.geometry.dispose();this.tileMeshes.delete(key);this.terrainTiles.delete(key);}}
    for(let x=Math.floor((pos.x-radius)/500)*500;x<=pos.x+radius;x+=500)for(let z=Math.floor((pos.z-radius)/500)*500;z<=pos.z+radius;z+=500){const d=Math.hypot(x-pos.x,z-pos.z);if(d<=radius&&this.tilePossible(x,z)&&!this.tileMeshes.has(`${x},${z}`))pending.push({x,z,d});}
    pending.sort((a,b)=>a.d-b.d);for(const q of pending.slice(0,force?9:2))this.makeTile(q.x,q.z);
  }

  getFootprintHeights(x, z, width, depth, rotation = 0) {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    const samples = [
      [-0.5, -0.5], [0, -0.5], [0.5, -0.5],
      [-0.5, 0], [0, 0], [0.5, 0],
      [-0.5, 0.5], [0, 0.5], [0.5, 0.5]
    ];

    let min = Infinity;
    let max = -Infinity;

    for (const [sx, sz] of samples) {
      const lx = sx * width;
      const lz = sz * depth;

      const wx = x + lx * cos + lz * sin;
      const wz = z - lx * sin + lz * cos;

      const h = this.getTerrainHeight(wx, wz);

      min = Math.min(min, h);
      max = Math.max(max, h);
    }

    return { min, max };
  }

  getRoadSegments() { return this.roads || []; }

  isNearRoad(x,z,extra=0){return (this.junctions||[]).some(j=>Math.hypot(x-j.x,z-j.z)<j.radius+extra)||this.roadCandidates(x,z).some(r=>this.roadProjection(r,x,z).d<r.width/2+extra);}
  getRoadFacingRotation(x,z){return this.getRoadFacingRotationForBuilding(x,z,0,0);}
  getRoadFacingRotationForBuilding(x,z,width,depth){
    const reach=depth/2+1;
    const angles=[0,Math.PI/2,Math.PI,-Math.PI/2];
    const closest=roads=>{
      let best=Infinity,rotation=0;
      for(const r of roads)for(const a of angles){
        const d=this.roadProjection(r,x+Math.sin(a)*reach,z+Math.cos(a)*reach).d;
        if(d<best){best=d;rotation=a;}
      }
      return {best,rotation};
    };
    // The road index includes an 84 m buffer. Preserve tie order beyond it.
    const local=closest(this.roadCandidates(x,z));
    return local.best+reach<84 ? local.rotation : closest(this.roads).rotation;
  }
  roadStyle(r) {
    if(r.style)return r.style;
    const x=r.ax+r.dx*r.len/2,z=r.az+r.dz*r.len/2;
    const island=this.islands.slice(0,8).reduce((a,b)=>Math.hypot((x-b[0])/b[2],(z-b[1])/b[3])<Math.hypot((x-a[0])/a[2],(z-a[1])/a[3])?b:a);
    const k=island[4], local=r.width<=8, n=this.terrainNoise(x/170,z/170,83);
    if(k===1)return local?'concrete':'modern';
    if(k===2||k===3||Math.hypot(x-750,z-450)<230)return 'concrete';
    if(k===4)return 'damaged';
    if(k===6||k===7)return local?'dirt':'gravel';
    if(k===5)return local?'stone':'old';
    if(local)return n>.55?'stone':n>.30?'dirt':'old';
    return n>.76?'modern':n<.28?'damaged':'old';
  }
  roadSurfaceMaterial(kind) {
    this.roadMaterials ||= new Map();
    if(this.roadMaterials.has(kind))return this.roadMaterials.get(kind);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');let seed=1937;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const palette={modern:[70,73,75],old:[91,88,83],damaged:[83,79,72],concrete:[139,136,125],dirt:[145,111,72],gravel:[126,119,103],stone:[119,116,106]};
    const base=palette[kind],im=ctx.createImageData(256,256);
    for(let i=0;i<im.data.length;i+=4){const n=(rand()-.5)*(kind==='gravel'?75:35);for(let j=0;j<3;j++)im.data[i+j]=base[j]+n;im.data[i+3]=255;}ctx.putImageData(im,0,0);
    if(kind!=='dirt'){
      for(let i=0;i<12;i++){
        const x=rand()*240,y=rand()*240;
        ctx.fillStyle='rgba(19,21,19,.5)';ctx.beginPath();ctx.arc(x,y,1+rand()*1.6,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='rgba(215,209,181,.3)';ctx.fillRect(x-1,y+2,3,1);
      }
    }
    if(kind==='stone'){for(let y=0;y<256;y+=24)for(let x=-24;x<256;x+=32){const xx=x+(Math.floor(y/24)%2)*16;ctx.fillStyle=`rgba(210,200,178,${.08+rand()*.23})`;ctx.fillRect(xx+2,y+2,28,20);ctx.strokeStyle='#55534c';ctx.strokeRect(xx,y,32,24);}}
    if(kind==='concrete'){ctx.strokeStyle='#77746d';ctx.lineWidth=2;ctx.strokeRect(0,0,128,128);ctx.strokeRect(128,128,128,128);ctx.strokeRect(128,0,128,128);ctx.strokeRect(0,128,128,128);}
    if(kind==='old'||kind==='damaged'){for(let i=0;i<(kind==='damaged'?18:5);i++){let x=rand()*256,y=rand()*256;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<5;j++){x+=(rand()-.5)*35;y+=(rand()-.5)*35;ctx.lineTo(x,y);}ctx.strokeStyle='#393632';ctx.lineWidth=.7+rand()*1.7;ctx.stroke();}if(kind==='damaged')for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(rand()*256,rand()*256,5+rand()*15,4+rand()*9,rand()*3,0,Math.PI*2);ctx.fillStyle='#51483c';ctx.fill();ctx.strokeStyle='#aaa08d';ctx.lineWidth=1.4;ctx.stroke();}}
    if(kind==='gravel'||kind==='dirt'){for(let i=0;i<350;i++){ctx.fillStyle=rand()<.5?'#a79b81':'#756b58';ctx.globalAlpha=.35;ctx.fillRect(rand()*256,rand()*256,1+rand()*3,1+rand()*2);}ctx.globalAlpha=1;}
    const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=this.quality==='low'?2:4;if(THREE.SRGBColorSpace)tex.colorSpace=THREE.SRGBColorSpace;
    const mat=new THREE.MeshStandardMaterial({map:tex,roughness:.98,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});this.roadMaterials.set(kind,mat);return mat;
  }
  addRoad(x,z,width,length,rotation=0,kind='old',source=null) {
    const segments=Math.max(2,Math.ceil(length/2)),positions=[],indices=[],uv=[],colors=[];
    const cos=Math.cos(rotation),sin=Math.sin(rotation),cols=8;
    const rough=kind==='dirt'||kind==='gravel'||kind==='stone';
    for(let i=0;i<=segments;i++){
      const along=-length/2+length*i/segments;
      for(let j=0;j<=cols;j++){
        const f=j/cols*2-1,edge=1;
        const across=f*width/2*edge,wx=x+across*cos+along*sin,wz=z-across*sin+along*cos;
        positions.push(wx,this.renderedHeight(wx,wz)+.22,wz);uv.push(wx/5,wz/5);
        const track=rough?1-.16*Math.exp(-(((Math.abs(f)-.48)/.17)**2)):1;
        const tone=track*(.88+.12*this.terrainNoise(wx/18,wz/18,92));colors.push(tone,tone,tone);
      }
    }
    for(let i=0;i<segments;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,b,a+1,a+1,b,b+1);}
    // Subtract already-owned road footprints, retaining exact intersection boundaries.
    if(source){
      const blockers=new Set();
      for(let t=0;t<=source.len+16;t+=16){const q=Math.min(t,source.len);for(const r of this.roadCandidates(source.ax+source.dx*q,source.az+source.dz*q))if(r!==source&&!r.bridge&&r.drawOrder<source.drawOrder)blockers.add(r);}
      const out=[],outUV=[],outColors=[],outIdx=[];
      const clip=(poly,fn,inside)=>{const result=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],fa=fn(a),fb=fn(b),ia=inside?fa>=0:fa<0,ib=inside?fb>=0:fb<0;if(ia)result.push(a);if(ia!==ib){const t=fa/(fa-fb);result.push(a.map((v,k)=>v+(b[k]-v)*t));}}return result;};
      const subtract=(poly,r)=>{const u=p=>(p[0]-r.ax)*r.dx+(p[1]-r.az)*r.dz,v=p=>(p[0]-r.ax)*r.dz-(p[1]-r.az)*r.dx;const planes=[p=>u(p)+1,p=>r.len+1-u(p),p=>v(p)+r.width/2,p=>r.width/2-v(p)];if(planes.some(fn=>poly.every(p=>fn(p)<0)))return [poly];const result=[];let rest=poly;for(const fn of planes){const outside=clip(rest,fn,false);if(outside.length>=3)result.push(outside);rest=clip(rest,fn,true);if(rest.length<3)break;}return result;};
      for(let i=0;i<indices.length;i+=3){let polys=[indices.slice(i,i+3).map(k=>[positions[k*3],positions[k*3+2],colors[k*3]])];for(const r of blockers){polys=polys.flatMap(poly=>subtract(poly,r));if(!polys.length)break;}for(const poly of polys){const start=out.length/3;for(const [wx,wz,tone] of poly){out.push(wx,this.renderedHeight(wx,wz)+.22,wz);outUV.push(wx/5,wz/5);outColors.push(tone,tone,tone);}for(let j=1;j<poly.length-1;j++)outIdx.push(start,start+j,start+j+1);}}
      positions.length=uv.length=colors.length=indices.length=0;
      for(const v of out)positions.push(v);for(const v of outUV)uv.push(v);for(const v of outColors)colors.push(v);for(const v of outIdx)indices.push(v);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
    const mat=this.roadSurfaceMaterial(kind);mat.vertexColors=true;const road=new THREE.Mesh(g,mat);road.receiveShadow=true;this.scene.add(road);
    if(width>=10&&(kind==='modern'||kind==='old'||kind==='damaged'))this.addRoadMarkings(x,z,length,rotation,kind,source);
    return road;
  }

  addRoadMarkings(x, z, length, rotation = 0, kind = 'modern', source=null) {
    const positions = [];
    const indices = [];

    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    const dashLength = 3.2;
    const dashWidth = 0.22;
    const spacing = 10;

    const addVertex = (along, across) => {
      const wx = x + across * cos + along * sin;
      const wz = z - across * sin + along * cos;

      positions.push(
        wx,
        this.renderedHeight(wx, wz) + 0.27,
        wz
      );
    };

    for (
      let along = -length / 2 + 5;
      along < length / 2 - 2;
      along += spacing
    ) {
      if(this.facilities.some(f=>f.type==='airport'&&[along,along+1.6,along+3.2].some(t=>Math.abs(x+t*sin-f.x)<301&&Math.abs(z+t*cos-(f.z-43))<18)))continue;
      if((this.junctions||[]).some(j=>Math.hypot(x+(along+1.6)*sin-j.x,z+(along+1.6)*cos-j.z)<j.radius+3))continue;
      if(source&&[along,along+1.6,along+3.2].some(t=>{const wx=x+t*sin,wz=z+t*cos;return this.roadCandidates(wx,wz).some(r=>r!==source&&!r.bridge&&this.roadProjection(r,wx,wz).d<r.width/2+.3&&(r.drawOrder<source.drawOrder||Math.abs(r.dx*source.dx+r.dz*source.dz)<.95));}))continue;
      if(kind!=='modern' && this.terrainNoise((x+along)/13,z/13,81)<(kind==='damaged'?.65:.28))continue;
      const start = positions.length / 3;

      addVertex(along, -dashWidth / 2);
      addVertex(along, dashWidth / 2);
      addVertex(along + dashLength, -dashWidth / 2);
      addVertex(along + dashLength, dashWidth / 2);

      indices.push(
        start, start + 2, start + 1,
        start + 1, start + 2, start + 3
      );
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const markings = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: kind==='modern'?0xe8e4ce:0xada58b,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      })
    );

    this.scene.add(markings);
  }

  roadsideDetails(){
    const group=new THREE.Group();this.scene.add(group);
    const cement=new THREE.MeshStandardMaterial({color:0x989385});
    const stripe=new THREE.MeshStandardMaterial({color:0xdbc063});
    const pit=new THREE.MeshStandardMaterial({color:0x3b342d});
    for(const [i,r] of this.roads.entries()){
      if(!r.connector||i%13||r.len<36)continue;
      const x=r.ax+r.dx*r.len/2+r.dz*7,z=r.az+r.dz*r.len/2-r.dx*7;
      if(this.isNearRoad(x,z,1.4)||this.isNearBuildings(x,z,7))continue;
      const y=this.renderedHeight(x,z),a=Math.atan2(r.dx,r.dz);
      if(y<3)continue;
      this.createBuildingPart(group,x,y+.43,z,.52,.86,3.1,cement,a);
      for(const side of [-1,1]){
        this.createBuildingPart(group,x+r.dx*side,y+.46,z+r.dz*side,.54,.82,.26,stripe,a);
        for(let k=0;k<4;k++){
          const offset=.38*Math.sin(k*7+i);
          this.createBuildingPart(group,x+r.dz*.27*side+r.dx*offset,y+.33+k*.1,z-r.dx*.27*side+r.dz*offset,.025,.06,.07,pit,a);
        }
      }
      this.colliders.push({minX:x-1.7,maxX:x+1.7,minZ:z-1.7,maxZ:z+1.7,minY:y,maxY:y+.86,height:.86,
        obb:{x,z,c:r.dz,sn:r.dx,hx:.26,hz:1.55}});
    }
  }

  buildConnectors(){
    const chunks=new Map();
    for(const r of this.roads){
      if(!r.connector)continue;
      const key=Math.floor(r.ax/320)+','+Math.floor(r.az/320);
      if(!chunks.has(key))chunks.set(key,{vertices:[],uv:[],indices:[],colors:[]});
      const {vertices,uv,indices,colors}=chunks.get(key);
      const n=Math.ceil((r.len+7)/3);
      for(let i=0;i<=n;i++){
        const t=-3.5+i*(r.len+7)/n;
        for(const a of [-4.5,-4.1,-3.95,0,3.95,4.1,4.5]){
          const x=r.ax+t*r.dx+a*r.dz,z=r.az+t*r.dz-a*r.dx;
          const k=vertices.length/3;
          vertices.push(x,this.renderedHeight(x,z)+.14,z);
          uv.push(x/6,z/6);
          const tone=Math.abs(a)===4.1?2.4:.93;
          colors.push(tone,tone,tone*.95);
          if(i&&a!==-4.5)indices.push(k-8,k-1,k-7,k-7,k-1,k);
        }
      }
    }
    const mat=this.roadSurfaceMaterial('old');mat.vertexColors=true;
    for(const {vertices,uv,indices,colors} of chunks.values()){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      g.setIndex(indices);g.computeVertexNormals();
      const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;this.scene.add(mesh);
    }
  }

  buildRoadsAndBridges() {
    this.buildConnectors();
    const ordered=this.roads.filter(r=>!r.bridge&&!r.connector).sort((a,b)=>b.width-a.width);ordered.forEach((r,i)=>r.drawOrder=i);
    for(const r of ordered)this.addRoad(r.ax+r.dx*r.len/2,r.az+r.dz*r.len/2,r.width,r.len+2,Math.atan2(r.dx,r.dz),this.roadStyle(r),r);
    const mat=new THREE.MeshStandardMaterial({color:0x66686a,side:THREE.DoubleSide});
    for(const plan of this.bridgePlans){
      const {ax,az,dx,dz,len,y0,y1}=plan,bx=ax+dx*len,bz=az+dz*len;
      this.bridges.push(plan);
      const group=new THREE.Group();this.scene.add(group);
      const variant=this.bridges.length-1;
      const rail=new THREE.MeshStandardMaterial({color:[0x90989b,0x975339,0x427080,0xb29363,0x59615c,0xa4a8a5][variant%6],roughness:.65});
      const paint=new THREE.MeshStandardMaterial({color:0xe6d5a4});
      const angle=Math.atan2(dx,dz);
      const spans=2+variant%4, rise=6+variant*1.2;
      for(const side of [-1,1]){
        for(let j=0;j<=spans*8;j++){
          const t=j/(spans*8),h=1+rise*Math.pow(Math.abs(Math.sin(t*spans*Math.PI)),variant%3===0?1:.65);
          const px=ax+dx*len*t+dz*7.65*side,pz=az+dz*len*t-dx*7.65*side;
          this.createBuildingPart(group,px,y0+h/2,pz,.32,h,.35,rail,angle);
          if(j){
            const prev=1+rise*Math.pow(Math.abs(Math.sin((j-1)*Math.PI/8)),variant%3===0?1:.65);
            const step=len/(spans*8);
            const m=this.createBuildingPart(group,px-dx*step/2,y0+(h+prev)/2,pz-dz*step/2,.5,.5,Math.hypot(step,h-prev)+.2,rail,angle);
            m.rotation.order='YXZ';m.rotation.x=-Math.atan2(h-prev,step);
          }
        }
      }
      for(let q=0;q<len;q+=6){const l=Math.min(6,len-q),t=(q+l/2)/len,y=THREE.MathUtils.lerp(y0,y1,t),px=ax+dx*len*t,pz=az+dz*len*t;
        for(const side of [-1,1]){const xx=px+dz*7.65*side,zz=pz-dx*7.65*side;
          const m=this.createBuildingPart(group,xx,y+.65,zz,.32,.9,l+.03,rail,angle);m.rotation.x=-Math.atan2(y1-y0,len);
          const hx=.16,hz=(l+.03)/2, c=Math.cos(angle),sn=Math.sin(angle),ex=Math.abs(c)*hx+Math.abs(sn)*hz,ez=Math.abs(sn)*hx+Math.abs(c)*hz;
          this.colliders.push({minX:xx-ex,maxX:xx+ex,minZ:zz-ez,maxZ:zz+ez,minY:y+.08,maxY:y+1.1,height:1.02,rail:true,obb:{x:xx,z:zz,c,sn,hx,hz}});
          if(Math.floor(q/6)%5===0){this.createBuildingPart(group,xx,y+2.7,zz,.22,5.4,.22,rail);this.createBuildingPart(group,xx-dz*side*.65,y+5.4,zz+dx*side*.65,1.3,.18,.4,paint,angle);}
        }
        this.createBuildingPart(group,px,y+.10,pz,.18,.035,Math.min(3,l),paint,angle);
      }
      const g=new THREE.BufferGeometry(); const v=[];
      for(const [px,pz,y] of [[ax,az,y0],[bx,bz,y1]]) for(const side of [-1,1]) v.push(px+dz*8*side,y+.08,pz-dx*8*side);
      g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();this.scene.add(new THREE.Mesh(g,mat));
      for(let t=0;t<1;t+=80/len){const y=THREE.MathUtils.lerp(y0,y1,t);const m=new THREE.Mesh(new THREE.BoxGeometry(3,y+10,3),mat);m.position.set(ax+dx*len*t,(y-10)/2,az+dz*len*t);this.scene.add(m);}
    }
  }

  addBoxObstacle(x, z, width, depth, height, color = 0x777777, options = {}) {
    const rotation = options.rotation || 0;

    const footprint = this.getFootprintHeights(
      x, z, width, depth, rotation
    );

    // Use the actual rendered triangles, not only the procedural height function.
    let peak=footprint.max;
    const extent=Math.hypot(width,depth)/2+1;
    for(const t of this.terrainTiles.values()){
      if(Math.abs(t.cx-x)>250+extent||Math.abs(t.cz-z)>250+extent)continue;
      const step=500/t.n;
      for(let j=Math.max(0,Math.floor((z-extent-t.cz+250)/step));j<=Math.min(t.n,Math.ceil((z+extent-t.cz+250)/step));j++)
      for(let i=Math.max(0,Math.floor((x-extent-t.cx+250)/step));i<=Math.min(t.n,Math.ceil((x+extent-t.cx+250)/step));i++)peak=Math.max(peak,t.p.getY(j*(t.n+1)+i));
    }
    const baseY = peak + 0.28;

    if (options.foundation !== false) {
      const foundationHeight = Math.max(
        0.35,
        baseY - footprint.min + 0.12
      );

      const foundation = new THREE.Mesh(
        new THREE.BoxGeometry(
          width + 0.8,
          foundationHeight,
          depth + 0.8
        ),
        new THREE.MeshStandardMaterial({
          color: options.foundationColor || 0x55585a,
          roughness: 0.95
        })
      );

      foundation.position.set(
        x,
        baseY - .18 - foundationHeight / 2,
        z
      );

      foundation.rotation.y = rotation;
      foundation.castShadow = true;
      foundation.receiveShadow = true;
      this.scene.add(foundation);
    }

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85,
        metalness: 0.05
      })
    );

    mesh.position.set(x, baseY + height / 2, z);
    mesh.rotation.y = rotation;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    mesh.userData.baseY = baseY;
    mesh.userData.buildingHeight = height;

    if (options.collide !== false) {
      const halfX =
        Math.abs(Math.cos(rotation)) * width / 2 +
        Math.abs(Math.sin(rotation)) * depth / 2;

      const halfZ =
        Math.abs(Math.sin(rotation)) * width / 2 +
        Math.abs(Math.cos(rotation)) * depth / 2;

      this.colliders.push({
        minX: x - halfX,
        maxX: x + halfX,
        minZ: z - halfZ,
        maxZ: z + halfZ,
        height: baseY + height - footprint.min
      });
    }

    return mesh;
  }

  createBuildingPart(group, x, y, z, width, height, depth, material, rotation = 0) {
    this.partGeometry ??= new THREE.BoxGeometry(1,1,1);
    const mesh = new THREE.Mesh(this.partGeometry,material);
    mesh.scale.set(width,height,depth);

    mesh.position.set(x, y, z);
    mesh.rotation.y = rotation;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    return mesh;
  }

  addWindow(group, x, y, z, width, height, rotation, materials) {
    const { frame, glass, sill } = materials;

    this.createBuildingPart(
      group, x, y, z,
      width + 0.28, height + 0.28, 0.2,
      frame, rotation
    );

    this.createBuildingPart(
      group,
      x + Math.sin(rotation) * 0.13,
      y,
      z + Math.cos(rotation) * 0.13,
      width,
      height,
      0.22,
      glass,
      rotation
    );

    this.createBuildingPart(
      group,
      x + Math.sin(rotation) * 0.2,
      y - height / 2 - 0.12,
      z + Math.cos(rotation) * 0.2,
      width + 0.45,
      0.16,
      0.42,
      sill,
      rotation
    );
    this.createBuildingPart(group,
      x + Math.sin(rotation) * 0.26, y,
      z + Math.cos(rotation) * 0.26,
      0.07, height, 0.07, frame, rotation);
  }

  addBuildingDetails(g,w,d,h,style,m) {
    const part=(x,y,z,a,b,c,mat)=>this.createBuildingPart(g,x,y,z,a,b,c,mat);
    const front=d/2;
    const floors=Math.max(1,Math.floor(h/3.6));
    for(let f=0;f<floors;f++){
      const y=(f+.58)*h/floors;
      for(const side of [-1,1]){
        const n=Math.max(2,Math.floor(w/4));
        for(let j=0;j<n;j++){
          const x=(j+.5)*w/n-w/2;
          if(side===1 && f===0 && Math.abs(x)<2.2)continue;
          this.addWindow(g,x,y,side*(front+.1),Math.min(2.4,w/n*.68),1.65,side===1?0:Math.PI,m);
        }
        const k=Math.max(1,Math.floor(d/5));
        for(let j=0;j<k;j++)this.addWindow(g,side*(w/2+.1),y,(j+.5)*d/k-d/2,1.8,1.65,side*Math.PI/2,m);
      }
      if(f>0)part(0,f*h/floors,0,w+.35,.16,d+.35,m.trim);
    }
    part(0,1.35,front+.13,2.2,2.7,.22,m.dark);
    part(0,2.85,front+.2,2.8,.24,.5,m.trim);
    part(0,3.1,front+.8,3.6,.2,1.8,m.accent);
    for(const x of [-1.5,1.5])part(x,1.5,front+.18,.22,3,.3,m.trim);
    if(style==='rural'||style==='industrial'){
      const rise=style==='rural'?w*.22:w*.10;
      const angle=Math.atan2(rise,w/2+.5);
      const span=Math.hypot(w/2+.5,rise);
      for(const side of [-1,1]){
        const roof=part(side*(w/4+.25),h+rise/2,0,span,.28,d+1.2,m.accent);
        roof.rotation.z=-side*angle;
      }
      const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,rise);shape.closePath();
      const geo=new THREE.ShapeGeometry(shape);
      for(const side of [-1,1]){const mesh=new THREE.Mesh(geo,m.body);mesh.position.set(0,h,side*d/2);mesh.rotation.y=side===1?0:Math.PI;g.add(mesh);}
      if(style==='rural')part(w*.24,h+rise*.65,-d*.25,.85,2.8,.85,m.trim);
      else part(0,2.3,front+.25,w*.55,4.6,.35,m.dark);
    }else{
      part(0,h+.2,0,w+.8,.4,d+.8,m.roof);
      for(const side of [-1,1]){
        part(0,h+.65,side*d/2,w+.6,.65,.22,m.trim);
        part(side*w/2,h+.65,0,.22,.65,d+.6,m.trim);
      }
      for(let f=1;f<floors;f++){
        const y=f*h/floors;
        part(0,y,front+.8,w*.65,.22,1.7,m.trim);
        part(0,y+.6,front+1.6,w*.65,1,.09,m.glass);
      }
      part(-w*.25,h+.9,-d*.25,2.4,1.4,2.4,m.dark);
      if(style==='urban'){
        for(const side of [-1,1])part(side*w*.27,1.55,front+.25,w*.32,2.6,.2,m.glass);
        part(0,3.25,front+.55,w*.9,.35,1.1,m.accent);
      }
    }
  }

  getBuildingMaterials(type, color) {
    const palettes = {
      rural: {
        trim: 0xd8c5a2,
        dark: 0x493b2d,
        accent: 0x984c36,
        roof: 0x8d7258
      },
      villa: {
        trim: 0xe1ded4,
        dark: 0x30383d,
        accent: 0xc6a56c,
        roof: 0x555c60
      },
      urban: {
        trim: 0xc2c6c8,
        dark: 0x30383d,
        accent: 0x3c7188,
        roof: 0x41474b
      },
      industrial: {
        trim: 0x8d9699,
        dark: 0x343b40,
        accent: 0xb87936,
        roof: 0x454c50
      }
    };

    const palette = palettes[type] || palettes.rural;

    return {
      body: new THREE.MeshStandardMaterial({
        color,
        map: type === 'rural' ? this.textures.brick : this.textures.concrete,
        bumpMap: this.quality === 'low' ? null : (type === 'rural' ? this.textures.brick : this.textures.concrete),
        bumpScale: 0.07,
        roughness: type === 'industrial' ? 0.9 : 0.82
      }),
      trim: new THREE.MeshStandardMaterial({
        color: palette.trim,
        roughness: 0.8
      }),
      dark: new THREE.MeshStandardMaterial({
        color: palette.dark,
        roughness: 0.82
      }),
      accent: new THREE.MeshStandardMaterial({
        color: palette.accent,
        roughness: 0.78
      }),
      roof: new THREE.MeshStandardMaterial({
        color: palette.roof,
        roughness: 0.9
      }),
      frame: new THREE.MeshStandardMaterial({
        color: 0x34383b,
        roughness: 0.75
      }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x9fcedb,transparent:true,opacity:.17,depthWrite:false,side:THREE.DoubleSide,
        emissive: 0x101b22,
        metalness: 0.15,
        roughness: 0.3
      }),
      sill: new THREE.MeshStandardMaterial({
        color: 0x777b7d,
        roughness: 0.9
      })
    };
  }

  isNearBuildings(x, z, extra = 0) {
    for(const b of this.buildingLocations){
      const dx=x-b.x,dz=z-b.z,r=b.radius+extra;
      if(dx*dx+dz*dz<r*r)return true;
    }
    return false;
  }

  canPlaceBuilding(x, z, width, depth, rotation = 0) {
    if (Math.max(Math.abs(x),Math.abs(z)) > HALF_SIZE - 170) return false;
    if(this.facilities.some(f=>Math.abs(x-f.x)<f.w/2+width+(f.type==='industry'?110:12)&&Math.abs(z-f.z)<f.d/2+depth+(f.type==='industry'?110:12)))return false;

    // هامش يمنع تلاصق المباني.
    if (this.isNearBuildings(
      x,
      z,
      Math.max(width, depth) * 0.72 + 5
    )) {
      return false;
    }

    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    // فحص مساحة المبنى بالكامل على شبكة نقاط.
    const grid = 8;

    for (let ix = 0; ix <= grid; ix++) {
      for (let iz = 0; iz <= grid; iz++) {
        const lx = (ix / grid - 0.5) * width;
        const lz = (iz / grid - 0.5) * depth;

        const px = x + lx * cos + lz * sin;
        const pz = z - lx * sin + lz * cos;

        if (this.isNearRoad(px, pz, 2.5)) return false;
      }
    }

    const heights = this.getFootprintHeights(
      x, z, width, depth, rotation
    );

    if (heights.min < 4 || heights.max > 75) return false;
    const margin=Math.hypot(width,depth)/2+4;
    if(this.lakes.some(([cx,cz,rx,rz])=>this.lakeDistance(x,z,cx,cz,rx+margin,rz+margin)<1.4))return false;
    if(this.bridges.some(b=>{const t=(x-b.ax)*b.dx+(z-b.az)*b.dz;return t>-margin&&t<b.len+margin&&Math.abs((x-b.ax)*b.dz-(z-b.az)*b.dx)<b.width/2+margin;}))return false;

    // تجنب الأراضي شديدة الانحدار.
    if (heights.max - heights.min > 1.2) return false;

    // لا نسمح بأن تكون واجهة المدخل على حافة منحدر شديد.
    const frontX = x + Math.sin(rotation) * (depth / 2 + 0.55);
    const frontZ = z + Math.cos(rotation) * (depth / 2 + 0.55);

    const frontHeight = this.getTerrainHeight(frontX, frontZ);
    for(const u of [-1.8,0,1.8])for(const v of [depth/2+1.5,depth/2+3.65]){
      const px=x+u*cos+v*sin,pz=z-u*sin+v*cos;
      if(this.isNearRoad(px,pz,.3)||Math.abs(this.landHeight(px,pz)-heights.max)>1.2)return false;
    }

    if (Math.abs(heights.max - frontHeight) > 0.9) return false;

    return true;
  }

  placeRandomBuilding(x, z, type = 'rural', forcedRotation = null) {
    const two=this.random()<.38;
    const layout=this.editBuildings.length;
    const design=housePlan(layout,x,z,two);
    const {style,plan,mirror}=design;
    const width=this.randomRange(10,15), depth=this.randomRange(10,15);
    const level=3.5, height=two?7:3.5;
    const palette=x<-1300?[0xd1b494,0xb98c72,0xe5d7bd,0xb39885]:
      z>600?[0xaac2bb,0xc6d1cb,0xe0bc8c,0x78928f]:[0xb6a28a,0xd8c5a5,0xa69a86,0xc7b39c];
    const finish=design.kind==='courtyard'?[0xf0e6ce,0xf4ce99,0xe0bd93,0xd0dfd4]:
      design.kind==='town'?[0xc2c4bc,0xa66d53,0xb99372,0x7e9da2]:
      design.kind==='loft'?[0x829398,0x906655,0xad8266,0xb6ac95]:
      design.kind==='terrace'?[0xeae3cc,0xddd5bb,0xd8e1dc,0xcfbea9]:palette;
    const color=finish[Math.floor(this.random()*4)];
    const rotation = forcedRotation !== null
      ? forcedRotation
      : this.getRoadFacingRotationForBuilding(x, z, width, depth);

    if (!this.canPlaceBuilding(x, z, width, depth, rotation)) {
      return false;
    }

    const marks=[this.colliders.length,this.floors.length,this.upperSurfaces.length];
    const footprint = this.getFootprintHeights(
      x, z, width, depth, rotation
    );

    // Use the actual rendered triangles, not only the procedural height function.
    let peak=footprint.max;
    const extent=Math.hypot(width,depth)/2+1;
    for(const t of this.terrainTiles.values()){
      if(Math.abs(t.cx-x)>250+extent||Math.abs(t.cz-z)>250+extent)continue;
      const step=500/t.n;
      for(let j=Math.max(0,Math.floor((z-extent-t.cz+250)/step));j<=Math.min(t.n,Math.ceil((z+extent-t.cz+250)/step));j++)
      for(let i=Math.max(0,Math.floor((x-extent-t.cx+250)/step));i<=Math.min(t.n,Math.ceil((x+extent-t.cx+250)/step));i++)peak=Math.max(peak,t.p.getY(j*(t.n+1)+i));
    }
    const baseY = peak + 0.28;

    const foundationHeight = Math.max(
      0.4,
      baseY - footprint.min + 0.65
    );

    const foundation = new THREE.Mesh(
      new THREE.BoxGeometry(
        width + 0.9,
        foundationHeight,
        depth + 0.9
      ),
      new THREE.MeshStandardMaterial({
        color: 0x55585a,
        roughness: 0.95
      })
    );

    foundation.position.set(
      x,
      baseY - .18 - foundationHeight / 2,
      z
    );

    foundation.rotation.y = rotation;
    foundation.castShadow = true;
    foundation.receiveShadow = true;
    this.scene.add(foundation);

    // كل تفاصيل المبنى تدور مع المجموعة.
    const group = new THREE.Group();

    group.position.set(x, baseY, z);
    group.rotation.y = rotation;

    this.scene.add(group);

    const materials = this.getBuildingMaterials(style, color);

    // Architecture and furniture use a stable plot identity across matches.
    const door=2.8, wall=.32,H=height;
    const mat=(color)=>new THREE.MeshStandardMaterial({color,roughness:.9});
    const wood=mat([0x65452e,0x50372b,0x79533b][plan%3]),linen=mat(0xe1d6bc),green=mat(0x647b56),stone=mat(0x8c887d);
    const roofColors=style==='urban'||design.kind==='lodge'?[0x384450,0x4e595a,0x464a50,0x685c50]:[0xa94529,0x874d3c,0x635b52,0xb45f37];
    const tile=mat(roofColors[Math.floor(this.random()*4)]);
    tile.map=this.textures.roof;
    tile.side=THREE.DoubleSide;
    const parquet=mat([0x96744f,0xb38c68,0x875f49][plan%3]);
    parquet.map=this.textures.planks;
    const textile=mat([0x546e66,0x854c3d,0x455e79,0x907442,0x6d7d57,0x7d5849][plan]);
    if(design.kind==='courtyard')materials.accent.color.setHex(0x346c77);
    const part=(lx,y,lz,w,h,d,m,solid=false)=>{
      const mesh=this.createBuildingPart(group,lx,y,lz,w,h,d,m);
      if(solid){const c=Math.cos(rotation),sn=Math.sin(rotation),wx=x+lx*c+lz*sn,wz=z-lx*sn+lz*c;
        const hx=Math.abs(c)*w/2+Math.abs(sn)*d/2,hz=Math.abs(sn)*w/2+Math.abs(c)*d/2;
        this.colliders.push({minX:wx-hx,maxX:wx+hx,minZ:wz-hz,maxZ:wz+hz,height:h,minY:baseY+y-h/2,maxY:baseY+y+h/2,obb:{x:wx,z:wz,c,sn,hx:w/2,hz:d/2},walkTop:h<=1.1 && w>=.45 && d>=.4});}
      return mesh;
    };
    this.shrubGeometry??=new THREE.IcosahedronGeometry(.5,0);
    const foliage=(x,y,z,w,h,d,m,angle)=>{
      const bush=part(x,y,z,w,h,d,m);
      bush.geometry=this.shrubGeometry;
      bush.rotation.y=angle;
    };
    const frame=new THREE.Group();
    frame.position.z=depth/2;
    group.add(frame);
    const panels=[];
    for(const sign of [-1,1]){
      const leaf=new THREE.Group();
      leaf.position.x=sign*door/4;frame.add(leaf);panels.push(leaf);
      this.createBuildingPart(leaf,0,1.5,0,door/2,3,.11,wood);
      for(const face of [-1,1]){
        for(const y of [.68,2.15])this.createBuildingPart(leaf,0,y,.062*face,1.14,1.08,.04,tile);
        this.createBuildingPart(leaf,-sign*.53,1.25,.105*face,.07,.36,.09,stone);
      }
    }
    const gate={frame,panels,progress:0,open:false,hits:0};
    const blocker=part(0,1.5,depth/2,door,3,.13,wood,true);
    group.remove(blocker);
    gate.collider=this.colliders.at(-1);gate.collider.door=true;
    part(0,-.08,0,width,.16,depth,parquet);
    this.floors.push({x,z,w:width,d:depth,r:rotation,y:baseY});
    // Real window apertures, with a solid glass pane and trim on both faces.
    const facade=(axis,side,span,centers,ww,doorway=false)=>{
      const emit=(a,b,lo,hi,m=materials.body)=>{
        if(b-a<.001||hi-lo<.001)return;
        if(axis==='x')part((a+b)/2,(lo+hi)/2,side*depth/2,b-a,hi-lo,wall,m,true);
        else part(side*width/2,(lo+hi)/2,(a+b)/2,wall,hi-lo,b-a,m,true);
      };
      for(let f=0;f<(two?2:1);f++){
        const lo=f*level,hi=lo+level, holes=centers.map(c=>({a:c-ww/2,b:c+ww/2,l:lo+1.3,h:lo+2.7,window:true}));
        if(doorway&&f===0)holes.push({a:-door/2,b:door/2,l:0,h:3});
        if(doorway&&f===1&&plan!==1)holes.push({a:-1,b:1,l:lo+.28,h:lo+2.7,window:true});
        holes.sort((a,b)=>a.a-b.a);let cursor=-span/2;
        for(const o of holes){emit(cursor,o.a,lo,hi);emit(o.a,o.b,lo,o.l);emit(o.a,o.b,o.h,hi);cursor=o.b;
          if(!o.window)continue;
          const c=(o.a+o.b)/2,cy=(o.l+o.h)/2,pw=o.b-o.a,ph=o.h-o.l;
          const pane=materials.glass;
          if(axis==='x')part(c,cy,side*depth/2,pw,ph,.08,pane,true);
          else part(side*width/2,cy,c,.08,ph,pw,pane,true);
          for(const face of [-1,1]){
            const fixed=side*(axis==='x'?depth:width)/2+face*.19;
            const trim=(u,y,a,b)=>axis==='x'?part(u,y,fixed,a,b,.12,wood):part(fixed,y,u,.12,b,a,wood);
            for(const sign of [-1,1]){
              trim(c,cy+sign*(ph/2+.05),pw+.2,.12);
              trim(c+sign*pw/2,cy,.12,ph+.1);
            }
            trim(c,cy,.07,ph);
            if(ph>2)trim(c,cy+.5,pw,.07);
          }
        }emit(cursor,span/2,lo,hi);
      }
    };
    const windowWidth=design.kind==='terrace'||design.kind==='loft'?2.18:1.65;
    facade('x',-1,width,[-width*.29,width*.29],windowWidth);
    facade('x',1,width,[-width*.29,width*.29],windowWidth,true);
    for(const side of [-1,1])facade('z',side,depth,[-depth*.25,depth*.25],1.6);
    part(0,3.05,depth/2+.22,door+.5,.24,.4,wood);
    
    const rise=width*this.randomRange(.22,.35);
    buildExterior({group,part,width,depth,H,two,design,materials,tile,stone,wood,green,rise});

    // Mirror furnishings separately from the stairs, door and editor coordinates.
    const fraction=((layout*137)%251)/251;
    const furniture=(u,...args)=>part(mirror*u,...args);
    const bx=-width/2+1.24+fraction*.58,bz=-depth/2+1.64;
    const roomEnd=Math.max(bx+1.97,-1.38-fraction*.72);
    const partitionDepth=bz+1.55;
    if(!two){
      const partition=plan<2?wood:materials.trim;
      furniture((-width/2+roomEnd)/2,1.55,partitionDepth,width/2+roomEnd,3.1,.15,partition,true);
      if(plan>=2){
        // Side entry into the bedroom, at least 1.65 m wide.
        furniture(roomEnd,1.55,-depth/2+.68,.14,3.1,1.36,partition,true);
        furniture(roomEnd,2.86,-depth/2+2.27,.14,.5,1.82,partition,true);
      }
      furniture(width/2-.7,1.1,-depth/2+1.5,1.05,2.2,2.4,wood,true);
      for(const sign of [-1,1])furniture(width/2-1.27,1.06,-depth/2+1.5+sign*.12,.08,.4,.05,materials.trim);
      furniture(width/2-.72,.48,depth*.15,1.15,.96,2.5,wood,true);
      furniture(width/2-.72,1.01,depth*.15,1.25,.12,2.6,stone,true);
    }
    if(!two||plan<2){
      furniture(bx,.28,bz,1.8,.56,2.4,wood,true);
      furniture(bx,.65,bz,1.7,.2,2.25,linen,true);
      furniture(bx,.79,bz-.72,1.5,.18,.55,linen);
      furniture(bx,.8,bz+.38,1.72,.12,1.3,textile,true);
    }else{
      // Study with a wall desk and bookshelves, separate from the landing.
      furniture(bx,.44,bz,1.9,.88,.8,wood,true);
      for(let i=0;i<3;i++)furniture(bx,1.22+i*.37,bz-.28,1.9,.08,.32,wood);
      for(let j=0;j<10;j++)furniture(bx-.77+j*.17,1.39,bz-.27,.13,.28,.25,j%2?textile:linen);
      furniture(bx,.38,bz+.84,.59,.76,.6,textile,true);
    }
    const tx=-width*(.22+.05*fraction),tz=depth*(.05+.04*fraction);
    if(plan<4){
      furniture(tx,.78,tz,1.55,.16,1.15,wood,true);
      for(const sx of [-1,1])for(const sz of [-1,1])furniture(tx+sx*.62,.35,tz+sz*.43,.12,.7,.12,wood,true);
      for(const side of [-1,1]){
        const cz=tz+side*1.05;
        furniture(tx,.45,cz,.65,.15,.65,textile,true);
        furniture(tx,.85,cz+side*.26,.65,.75,.12,wood,true);
        this.colliders.at(-1).walkTop=true;
        for(const a of [-1,1])for(const b of [-1,1])furniture(tx+a*.25,.1875,cz+b*.25,.09,.375,.09,wood,true);
      }
      furniture(tx,.875,tz,1.28,.028,.38,textile);
      furniture(tx+.24,.934,tz,.36,.08,.25,linen);
    }else{
      furniture(-width/2+.49,.61,tz,.64,1.22,2.6,wood,true);
      furniture(-width/2+.5,1.32,tz,.36,.2,1.58,materials.dark);
      furniture(tx,.26,tz,1.04,.52,1.65,wood,true);
      furniture(tx,.55,tz,1.17,.09,1.82,stone,true);
    }
    const rugV=(fraction-.5)*1.5;
    part(0,.016,rugV,2.42,.032,3.25,textile);
    for(const sign of [-1,1]){
      part(sign*1.08,.035,rugV,.052,.012,3.08,linen);
      part(0,.035,rugV+sign*1.46,2.25,.012,.055,linen);
    }
    // Interior details and functional staircase with an open stairwell.
    const surface=(u0,u1,v0,v1,y,rise=0)=>this.upperSurfaces.push({x,z,r:rotation,u0,u1,v0,v1,y:baseY+y,rise});
    const cloth=mat(0x927b62), white=mat(0xe5e1d6), metal=mat(0x484b49);
    // Walkable front landing and stone steps, following the actual terrain.
    const front=depth/2, porchW=3.6, porchEnd=front+1.55;
    const worldAt=(u,v)=>[x+u*Math.cos(rotation)+v*Math.sin(rotation),z-u*Math.sin(rotation)+v*Math.cos(rotation)];
    const groundAt=(u,v)=>{const [wx,wz]=worldAt(u,v);return this.renderedHeight(wx,wz)-baseY;};
    const platform=(a,b,top,w)=>{const bottom=Math.min(top-.22,...[-w/2,0,w/2].flatMap(u=>[a,b,(a+b)/2].map(v=>groundAt(u,v)-.3)));part(0,(top+bottom)/2,(a+b)/2,w,top-bottom,b-a,stone,true);const c=this.colliders[this.colliders.length-1];c.walkTop=true;c.stair=true;surface(-w/2,w/2,a,b,top);this.upperSurfaces[this.upperSurfaces.length-1].groundEntry=true;};
    platform(front,porchEnd,0,porchW);
    for(const side of [-1,1])part(side*1.65,1.425,front+1.38,.22,2.85,.22,wood,true);
    const end=porchEnd+2.1;
    const low=Math.min(0,Math.max(...[-1.6,0,1.6].map(u=>groundAt(u,end)))+.06);
    const count=Math.max(3,Math.ceil(-low/.16));
    let previous=0;
    for(let i=0;i<count;i++){
      const a=porchEnd+2.1*i/count,b=porchEnd+2.1*(i+1)/count;
      let terrain=-Infinity;
      for(const u of [-1.6,-.8,0,.8,1.6])for(const v of [a,(a+b)/2,b])terrain=Math.max(terrain,groundAt(u,v));
      const top=Math.min(0,Math.max(low*(i+1)/count,terrain+.10,previous-.17));
      platform(a,b,top,porchW-.4);previous=top;
    }
    for(const side of [-1,1]){
      part(side*1.72,.48,front+.78,.14,.96,.14,wood,true);
      part(side*1.72,.92,front+.78,.15,.13,1.5,wood);
      part(side*1.72,.48,front+1.45,.14,.96,.14,wood,true);
      if(!['loft','terrace'].includes(design.kind)){
        for(let j=0;j<5;j++){
          const u=side*width*.29+(j-2)*.33;
          foliage(u,1.4,front+.43,.53,.33,.4,green,j*1.7);
          foliage(u,1.52+.06*(j%2),front+.53,.16,.18,.16,j%2?textile:linen,j);
        }
      }
      part(side*(width+door)/4,.23,front+.19,(width-door)/2,.46,.12,stone);
      // Small beds of low shrubs hug the facade, away from stairs and parking.
      for(let j=0;j<(plan%3===0?3:5);j++){
        const u=side*(width/2-.48-j*.56),v=front+.82+.13*Math.sin(j*8);
        const h=.58+.34*Math.cos(layout+j*2);
        foliage(u,groundAt(u,v)+h*.34,v,1.08,h,.93,green,j*.76+layout);
      }
    }
    part(0,1.3,-depth/2+.32,1.6,.12,.38,wood);
    for(let j=0;j<5;j++)part((j-2)*.23,1.52,-depth/2+.32,.15,.32,.22,mat([0x73553c,0x526b63,0xa57a43][j%3]));
    const sx=-width/2+1.0, sz=depth/2-1.45;
    furniture(sx,.25,sz,1.35,.5,1.95,wood,true);
    furniture(sx,.56,sz,1.28,.18,1.82,textile,true);
    furniture(sx-.58,.86,sz,.18,.78,1.95,cloth,true);
    for(const side of [-1,1])furniture(sx,.72,sz+side*.88,1.3,.32,.18,cloth,true);
    furniture(sx+.15,.72,sz-.42,.35,.16,.45,linen);
    furniture(sx+.15,.72,sz+.42,.35,.16,.45,green);

    // A small framed mountain print above the shelf.
    const backWall=-depth/2;
    part(0,2.29,backWall+.23,1.54,.96,.12,wood);
    part(0,2.29,backWall+.30,1.40,.82,.03,linen);
    part(0,2.29,backWall+.32,1.26,.68,.02,textile);
    for(const side of [-1,1]){
      const art=part(.22*side,2.19,backWall+.35,.40,.40,.02,side>0?green:stone);
      art.rotation.z=Math.PI/4;
    }
    part(0,2.02,backWall+.37,1.26,.15,.02,materials.dark);
    part(0,1.91,backWall+.39,1.54,.12,.03,wood);
    if(!two){
      furniture(width/2-.72,1.09,depth*.15,.65,.05,.55,metal);
      for(const off of [-.8,0,.8])furniture(width/2-1.32,.72,depth*.15+off,.07,.07,.32,metal);
    }
    if(!two)furniture(width/2-.72,2.98,depth*.15,.8,.55,1.5,wood,true);
    
    const plaster=mat(0xf6eada);
    plaster.emissive.setHex(0x5e5246);
    const lamp=mat(0xfff1b8);
    lamp.emissive.setHex(0xffe6a0);
    part(0,H-.037,0,width-.3,.05,depth-.3,plaster);
    for(const y of two?[level-.24,H-.063]:[H-.063]){
      part(0,y-.04,0,.82,.08,.82,metal);
      part(0,y-.113,0,.70,.08,.70,lamp);
    }
    for(const side of [-1,1]){part(side*(width*.29+windowWidth/2-.08),2.1,depth/2-.24,.45,1.65,.08,cloth);}
    if(two){
      const u0=width/2-2.65,u1=width/2-.25,v0=-depth/2+2.15,v1=v0+5.0;
      const slab=(a,b,c,d)=>{if(b-a<.05||d-c<.05)return;part((a+b)/2,level-.12,(c+d)/2,b-a,.24,d-c,parquet,true);this.colliders[this.colliders.length-1].rayOnly=true;this.colliders[this.colliders.length-1].ceiling=true;surface(a,b,c,d,level);};
      slab(-width/2+.16,u0,-depth/2+.16,depth/2-.16);
      slab(u1,width/2-.16,-depth/2+.16,depth/2-.16);
      slab(u0,u1,-depth/2+.16,v0);slab(u0,u1,v1,depth/2-.16);
      const steps=20, run=v1-v0;
      for(let i=0;i<steps;i++){
        const a=v1-(i+1)*run/steps,b=v1-i*run/steps,h=(i+1)*level/steps;
        part((u0+u1)/2,h-.09,(a+b)/2,u1-u0,.18,b-a,wood);
        // Solid stair volume: no horizontal entry beneath a tread while airborne.
        const c=Math.cos(rotation),sn=Math.sin(rotation),u=(u0+u1)/2,v=(a+b)/2;
        const wx=x+u*c+v*sn,wz=z-u*sn+v*c;
        const hx=Math.abs(c)*(u1-u0)/2+Math.abs(sn)*(b-a)/2;
        const hz=Math.abs(sn)*(u1-u0)/2+Math.abs(c)*(b-a)/2;
        this.colliders.push({minX:wx-hx,maxX:wx+hx,minZ:wz-hz,maxZ:wz+hz,minY:baseY,maxY:baseY+h,height:h,obb:{x:wx,z:wz,c,sn,hx:(u1-u0)/2,hz:(b-a)/2},walkTop:true,stair:true});
        surface(u0,u1,a,b,h);
      }
      for(let i=0;i<=10;i++){const t=i/10;part(u0+.08,level*t+.45,v1-run*t,.09,.9,.09,wood);}
      const rail=part(u0+.08,level/2+.92,(v0+v1)/2,.12,.12,Math.hypot(run,level),wood);rail.rotation.x=Math.atan2(level,run);
      // Continuous collision along the sloped handrail, including gaps between posts.
      // Match each tread height; do not block the entrance or upstairs landing.
      for(let i=0;i<steps;i++){
        const a=v1-(i+1)*run/steps,b=v1-i*run/steps;
        const u=u0+.08,v=(a+b)/2,w=.12,d=b-a;
        const c=Math.cos(rotation),sn=Math.sin(rotation);
        const wx=x+u*c+v*sn,wz=z-u*sn+v*c;
        const hx=Math.abs(c)*w/2+Math.abs(sn)*(d/2+.025);
        const hz=Math.abs(sn)*w/2+Math.abs(c)*(d/2+.025);
        const bottom=i*level/steps-.25,top=(i+1)*level/steps+1.02;
        this.colliders.push({minX:wx-hx,maxX:wx+hx,minZ:wz-hz,maxZ:wz+hz,minY:baseY+bottom,maxY:baseY+top,height:top-bottom,obb:{x:wx,z:wz,c,sn,hx:w/2,hz:d/2+.025},rail:true,walkTop:false});
      }
      // Guard the long edge and the low end of the stairwell; leave the
      // high end (v0) completely open for access to the upstairs landing.
      // Solid guard bodies and walkable caps, with matching visible heights.
      const guard=(u,v,w,d,cw,cd)=>{
        part(u,level+.5,v,w,1,d,wood,true);
        part(u,level+1.06,v,cw,.12,cd,wood,true);
        this.colliders[this.colliders.length-1].walkTop=true;
        surface(u-cw/2,u+cw/2,v-cd/2,v+cd/2,level+1.12);
      };
      guard(u0-.12,(v0+v1)/2,.12,v1-v0,.24,v1-v0+.16);
      guard((u0+u1)/2-.06,v1+.08,u1-u0+.24,.16,u1-u0+.24,.24);
      // Wider corridor: 2.05 m nominal, about 1.78 m between solid faces.
      const left=-width/2+.16, right=u0-2.05, back=-depth/2+.16, frontRoom=depth/2-.16;
      const partition=mat(0xd6c8b2), ph=level-.12;
      const wallX=(a,b,v)=>{if(b>a)part((a+b)/2,level+ph/2,v,b-a,ph,.18,partition,true);};
      const split=(fraction-.5)*1.35;
      wallX(left,right,split);
      for(const [a,b] of [[back,split],[split,frontRoom]]){
        const mid=(a+b)/2, opening=1.60;
        for(const [lo,hi] of [[a,mid-opening/2],[mid+opening/2,b]])if(hi>lo)part(right,level+ph/2,(lo+hi)/2,.18,ph,hi-lo,partition,true);
        // Plaster above the opening; timber lining overlaps the jamb without
        // sharing coplanar faces with the plaster or the lintel.
        const doorH=2.35, trimW=.08, reveal=.015;
        if(ph>doorH)part(right,level+(doorH+ph)/2,mid,.18,ph-doorH,opening,partition,true);
        for(const side of [-1,1]){
          part(right,level+(doorH-trimW)/2,mid+side*(opening/2+reveal),.26,doorH-trimW,.12,wood);
        }
        part(right,level+doorH-trimW/2,mid,.26,trimW,opening+2*reveal+.12,wood);
        // Headboard against the end wall, with a clear route from the door.
        const rear=a===back, sign=rear?1:-1;
        const endWall=rear?a:b;
        const bedX=left+1.08, bedZ=endWall+sign*1.38;
        part(bedX,level+.28,bedZ,1.65,.56,2.25,wood,true);
        part(bedX,level+.65,bedZ,1.57,.18,2.15,linen,true);
        part(bedX,level+.82,bedZ-sign*.72,1.4,.16,.48,white);
        part(bedX,level+.80,bedZ+sign*.38,1.55,.12,1.15,green,true);
        part(bedX,level+.63,bedZ-sign*1.13,1.7,1.26,.12,wood,true);
        // Keep the doorway approach clear, even in the smallest cottages.
        const free=right-(bedX+.825);
        if(free>1.55){
          const nx=bedX+1.17,nz=endWall+sign*.65;
          part(nx,level+.30,nz,.55,.60,.55,wood,true);
          part(nx,level+.64,nz,.59,.08,.59,wood,true);
          part(nx,level+.81,nz,.20,.26,.20,white);
        }
        const rugW=Math.min(1.2,free-.30);
        if(rugW>.35)part(bedX+.825+free/2,level+.025,mid,rugW,.05,1.6,cloth);
        // Storage against the partition between bedrooms, away from door.
        const storageZ=(rear?b:a)-sign*.48;
        if(Math.abs(storageZ-bedZ)>1.65)part(left+.42,level+.8,storageZ,.65,1.6,.75,wood,true);
      }

    }

    const location={x,z,radius:Math.hypot(width,depth)/2+4};
    this.buildingLocations.push(location);
    const record={gate,design,two,level,id:this.editBuildings.length,x,z,y:baseY,r:rotation,width,depth,group,foundation,location,instances:[],colliders:this.colliders.slice(marks[0]),floors:this.floors.slice(marks[1]),surfaces:this.upperSurfaces.slice(marks[2])};
    group.userData.editId=record.id;foundation.userData.editId=record.id;
    this.editBuildings.push(record);

    return true;
  }

  updateDoors(dt,pos){
    this.nearestDoor=null;
    for(const b of this.editBuildings){
      const g=b.gate;
      if(b.deleted||g.hits>=6)continue;
      const o=g.collider.obb;
      const distance=Math.hypot(pos.x-o.x,pos.z-o.z);
      if(distance<2.65&&Math.abs(pos.y-b.y)<1.6)this.nearestDoor=g;
      const target=Number(g.open);
      if(target===g.progress)continue;
      if(!g.open&&this.colliderDistance(g.collider,pos.x,pos.z)<.52&&Math.abs(pos.y-b.y)<2){
        g.open=true;continue;
      }
      g.progress=THREE.MathUtils.clamp(g.progress+(g.open?1:-1)*dt*2,0,1);
      const t=g.progress*g.progress*(3-2*g.progress);
      g.panels.forEach((panel,i)=>panel.position.x=(i?1:-1)*(.7+1.42*t));
      g.collider.disabled=t>.76;
    }
  }

  damageDoor(start,end){
    const ray=new THREE.Ray(start,end.clone().sub(start).normalize());
    let gate=null,dist=start.distanceTo(end);
    for(const b of this.editBuildings){
      const g=b.gate,o=g.collider.obb;
      if(b.deleted||g.collider.disabled)continue;
      const dot=ray.direction.x*o.sn+ray.direction.z*o.c;
      if(Math.abs(dot)<1e-6)continue;
      const t=((o.x-start.x)*o.sn+(o.z-start.z)*o.c)/dot;
      if(t<=0||t>=dist)continue;
      const point=ray.at(t,new THREE.Vector3());
      if(point.y<b.y||point.y>b.y+3||Math.abs((point.x-o.x)*o.c-(point.z-o.z)*o.sn)>1.4)continue;
      gate=g;dist=t;
    }
    if(!gate)return false;
    const hit=ray.at(dist,new THREE.Vector3());
    if(this.checkRayBlocked(start,hit,gate.collider))return false;
    end.copy(hit);
    if(++gate.hits===6){
      gate.frame.visible=false;gate.collider.disabled=true;this.nearestDoor=null;
    }
    return true;
  }

  editorGround(b,x,z,r){
    let min=Infinity,max=-Infinity;const c=Math.cos(r),s=Math.sin(r),W=b.width+.9,D=b.depth+.9;
    for(let i=0;i<=Math.ceil(W);i++)for(let j=0;j<=Math.ceil(D);j++){
      const u=W*(i/Math.ceil(W)-.5),v=D*(j/Math.ceil(D)-.5),h=this.renderedHeight(x+u*c+v*s,z-u*s+v*c);min=Math.min(min,h);max=Math.max(max,h);
    }return {min,max};
  }
  editHouse(id,x,z,r,deleted=false,force=false){
    const b=this.editBuildings[id];if(!b||![x,z,r].every(Number.isFinite))return false;
    const old={x:b.x,z:b.z,r:b.r,y:b.y,deleted:!!b.deleted};
    const own=new Set(b.colliders), fs=new Set(b.floors), ss=new Set(b.surfaces);
    const otherC=this.colliders.filter(c=>!own.has(c)),otherF=this.floors.filter(c=>!fs.has(c)),otherS=this.upperSurfaces.filter(c=>!ss.has(c));
    const otherL=this.buildingLocations.filter(c=>c!==b.location);
    let y=b.y, ground=null;
    if(!deleted){
      const bounds=this.mapBounds, radius=Math.hypot(b.width+.9,b.depth+.9)/2;
      if(x-radius<bounds.minX||x+radius>bounds.maxX||z-radius<bounds.minZ||z+radius>bounds.maxZ)return false;
      if(!force){const saved=this.buildingLocations;this.buildingLocations=otherL;let ok;try{ok=this.canPlaceBuilding(x,z,b.width,b.depth,r);}finally{this.buildingLocations=saved;}if(!ok)return false;}
      ground=this.editorGround(b,x,z,r);y=ground.max+.28;
    }
    this.houseRevision=(this.houseRevision||0)+1;
    const angle=r-b.r,c=Math.cos(angle),s=Math.sin(angle),dy=y-b.y;
    const point=(u,v)=>[x+(u-b.x)*c+(v-b.z)*s,z-(u-b.x)*s+(v-b.z)*c];
    const delta=new THREE.Matrix4().makeTranslation(x,y,z).multiply(new THREE.Matrix4().makeRotationY(angle)).multiply(new THREE.Matrix4().makeTranslation(-b.x,-b.y,-b.z));
    const matrix=new THREE.Matrix4(),zero=new THREE.Matrix4().makeScale(0,0,0), touched=new Set();
    for(const item of b.instances){if(!item.matrix){item.mesh.getMatrixAt(item.i,matrix);item.matrix=matrix.clone();}item.matrix.premultiply(delta);item.mesh.setMatrixAt(item.i,deleted?zero:item.matrix);touched.add(item.mesh);}
    for(const mesh of touched){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.computeBoundingBox();}
    for(const obj of [b.group,b.foundation]){obj.applyMatrix4(delta);obj.visible=!deleted;obj.updateMatrixWorld(true);}
    if(ground){const height=Math.max(.4,y-ground.min+.65);b.foundation.geometry.dispose();b.foundation.geometry=new THREE.BoxGeometry(b.width+.9,height,b.depth+.9);b.foundation.position.set(x,y-.18-height/2,z);b.foundation.rotation.set(0,r,0);b.foundation.updateMatrixWorld(true);}
    for(const q of b.colliders){const o=q.obb||{x:(q.minX+q.maxX)/2,z:(q.minZ+q.maxZ)/2,c:1,sn:0,hx:(q.maxX-q.minX)/2,hz:(q.maxZ-q.minZ)/2};const [u,v]=point(o.x,o.z),a=Math.atan2(o.sn,o.c)+angle;Object.assign(o,{x:u,z:v,c:Math.cos(a),sn:Math.sin(a)});q.obb=o;const ex=Math.abs(o.c)*o.hx+Math.abs(o.sn)*o.hz,ez=Math.abs(o.sn)*o.hx+Math.abs(o.c)*o.hz;Object.assign(q,{minX:u-ex,maxX:u+ex,minZ:v-ez,maxZ:v+ez,minY:q.minY+dy,maxY:q.maxY+dy});}
    for(const f of [...b.floors,...b.surfaces]){[f.x,f.z]=point(f.x,f.z);f.r+=angle;f.y+=dy;}
    Object.assign(b,{x,z,y,r,deleted});Object.assign(b.location,{x,z});
    this.colliders=deleted?otherC:[...otherC,...b.colliders];this.floors=deleted?otherF:[...otherF,...b.floors];this.upperSurfaces=deleted?otherS:[...otherS,...b.surfaces];this.buildingLocations=deleted?otherL:[...otherL,b.location];this.buildSpatialIndex();this.refreshStreamingBounds();return true;
  }

  batchBuildingParts() {
    const batches=new Map();
    const unit=this.partGeometry ?? new THREE.BoxGeometry(1,1,1);
    for(const g of this.scene.children){
      if(!g.isGroup)continue;
      g.updateMatrixWorld(true);
      for(const m of [...g.children]){
        if(!m.isMesh||(m.geometry!==unit&&m.geometry!==this.shrubGeometry&&m.geometry.type!=='BoxGeometry')||!m.material.isMeshStandardMaterial)continue;
        const geo=m.geometry===this.shrubGeometry?m.geometry:unit;
        const key=[geo.id,Math.floor(m.matrixWorld.elements[12]/160),Math.floor(m.matrixWorld.elements[14]/160),m.material.color.getHex(),m.material.roughness,m.material.metalness,m.material.emissive.getHex(),m.material.map?.uuid,m.material.bumpMap?.uuid,m.material.bumpScale,m.material.transparent,m.material.opacity,m.material.side,m.material.depthWrite,m.material.alphaTest].join(':');
        if(!batches.has(key))batches.set(key,{geo,mat:m.material,items:[]});
        const p=m.geometry.parameters;
        batches.get(key).items.push({matrix:m.geometry===geo?m.matrixWorld.clone():m.matrixWorld.clone().multiply(new THREE.Matrix4().makeScale(p.width,p.height,p.depth)),id:g.userData.editId});
        g.remove(m);if(m.geometry!==geo)m.geometry.dispose();
      }
    }
    for(const {geo,mat,items} of batches.values()){
      const mesh=new THREE.InstancedMesh(geo,mat,items.length);
      items.forEach((item,i)=>{mesh.setMatrixAt(i,item.matrix);if(item.id!==undefined)this.editBuildings[item.id].instances.push({mesh,i});});
      mesh.userData.editIds=items.map(item=>item.id);
      mesh.castShadow=this.quality==='high';mesh.receiveShadow=true;
      mesh.instanceMatrix.needsUpdate=true;this.scene.add(mesh);
    }
  }

  buildZones() {
    this.buildingLocations=[];
    const settlements=this.settlements;
    for(const c of settlements){
      const n=c.urban?33:8;
      let placed=0;
      for(let j=0;j<160&&placed<n;j++){
        const axis=j%2,side=j%4<2?-1:1;
        const along=this.randomRange(-c.length*.46,c.length*.46);
        const offset=side*this.randomRange(22,40);
        const x=c.x+(axis?along:offset),z=c.z+(axis?offset:along);
        const type='rural';
        if(this.placeRandomBuilding(x,z,type))placed++;
      }
    }
    for(let j=0,placed=0;j<1500&&placed<35;j++){
      const [cx,cz,rx,rz]=this.islands[Math.floor(this.random()*8)];
      const x=cx+this.randomRange(-.65,.65)*rx,z=cz+this.randomRange(-.65,.65)*rz;
      if(this.placeRandomBuilding(x,z,'rural'))placed++;
    }
  }

  buildFacilities(){
    const mats=new Map();
    const mat=c=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.85}));return mats.get(c);};
    const group=new THREE.Group();this.scene.add(group);
    const box=(x,z,w,d,h,c,solid=true,base=null)=>{
      const y=base??this.renderedHeight(x,z);
      this.createBuildingPart(group,x,y+h/2,z,w,h,d,mat(c));
      if(solid)this.colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY:y,maxY:y+h,height:h,walkTop:true});
    };
    const slab=(x,z,w,d,c)=>{
      const y=this.renderedHeight(x,z)+.06;
      box(x,z,w,d,.12,c,false,y-.12);
    };
    const shed=(x,z,w,d,h)=>{
      box(x,z,w,d,h,0x929b9e);box(x,z,w+1,d+1,.55,0x48565e,true,this.renderedHeight(x,z)+h);
      for(let i=-1;i<=1;i++)box(x+i*w*.27,z+d/2+.08,w*.18,.15,h*.6,0x3b474e,false);
      this.buildingLocations.push({x,z,radius:Math.hypot(w,d)/2});
    };
    const factory=(x,z,w,d,h,two,variant)=>{
      const ground=this.getFootprintHeights(x,z,w,d,0), y=ground.max+.04;
      const g=new THREE.Group();g.position.set(x,y,z);this.scene.add(g);
      const styles=[{steel:0x697b80,roof:0x53636b,trim:0x39464c},{steel:0xa29a80,roof:0x797365,trim:0x51483d},{steel:0x82969d,roof:0x526d79,trim:0x35464c},{steel:0x8b7869,roof:0x73574a,trim:0x493e37}];
      const style=styles[variant%styles.length],steel=style.steel,trim=style.trim,concrete=0x777a75;
      const part=(u,v,k,a,b,c,color,solid=false,top=false,ceiling=false)=>{
        const m=this.createBuildingPart(g,u,v,k,a,b,c,mat(color));
        if(solid)this.colliders.push({minX:x+u-a/2,maxX:x+u+a/2,minZ:z+k-c/2,maxZ:z+k+c/2,minY:y+v-b/2,maxY:y+v+b/2,height:b,walkTop:top,ceiling});
        return m;
      };
      const surf=(u0,u1,v0,v1,level)=>this.upperSurfaces.push({x,z,r:0,u0,u1,v0,v1,y:y+level,rise:0});
      const wallH=h-1.65, door=9, dh=5.2;
      part(0,-(y-ground.min+.2)/2,0,w,y-ground.min+.2,d,concrete);
      this.floors.push({x,z,w,d,r:0,y});
      const entryZ=z+d/2, entryGround=this.renderedHeight(x,entryZ+5), rampRise=Math.max(0,y-entryGround);
      if(rampRise>.03){
        const run=Math.max(5,rampRise*8), endZ=entryZ+run, low=this.renderedHeight(x,endZ);
        const gRamp=new THREE.BufferGeometry();
        gRamp.setAttribute('position',new THREE.Float32BufferAttribute([-4.4,y,entryZ-z,4.4,y,entryZ-z,-4.4,low,endZ-z,4.4,low,endZ-z].map((v,i)=>i%3===1?v-y:v),3));
        gRamp.setIndex([0,2,1,1,2,3]);gRamp.computeVertexNormals();g.add(new THREE.Mesh(gRamp,mat(concrete)));
        this.upperSurfaces.push({x,z,r:0,u0:-4.4,u1:4.4,v0:d/2,v1:d/2+run,y:low,rise:y-low,groundEntry:true});
      }
      for(const side of [-1,1]){
        part(side*(w/2-.18),wallH/2,0,.36,wallH,d,steel,true);
        part(side*(door/2+(w-door)/4),wallH/2,d/2-.18,(w-door)/2,wallH,.36,steel,true);
        part(side*(door/2+.15),dh/2,d/2+.03,.3,dh,.45,trim,true);
        for(let k=-d/2+3;k<d/2-2;k+=5){part(side*(w/2-.42),wallH/2,k,.35,wallH,.35,trim,true);part(side*(w/2+.04),wallH*.74,k,.08,1.25,2.7,0x526c78);}
      }
      part(0,wallH/2,-d/2+.18,w,wallH,.36,steel,true);
      part(0,(wallH+dh)/2,d/2-.18,door,wallH-dh,.36,steel,true);
      // Segmented barrel roof, closed end panels and visible steel ribs.
      const n=16, rise=1.65, roofY=u=>wallH+rise*(1-(2*u/w)**2);
      for(let i=0;i<n;i++){
        const a=-w/2+i*w/n,b=a+w/n,ya=roofY(a),yb=roofY(b),len=Math.hypot(b-a,yb-ya);
        const roof=part((a+b)/2,(ya+yb)/2,0,len+.045,.18,d+1,style.roof);roof.rotation.z=Math.atan2(yb-ya,b-a);
        for(const k of [-d/2+.12,d/2-.12]){const hh=Math.min(ya,yb)-wallH;if(hh>.02)part((a+b)/2,wallH+hh/2,k,b-a+.02,hh,.25,steel);}
        for(let k=-d/2+2;k<d/2;k+=10){const rib=part((a+b)/2,(ya+yb)/2-.24,k,len+.03,.24,.22,trim);rib.rotation.z=roof.rotation.z;}
      }
      // Corrugated wall ribs, door tracks, weathered panels and task-specific interiors.
      for(const side of [-1,1]){
        for(let k=-d/2+1;k<d/2;k+=1.5)part(side*(w/2+.045),wallH*.48,k,.09,wallH*.88,.09,trim);
        part(side*(door/2+.36),dh+.16,d/2+.08,.18,.32,.28,trim);
        part(side*(door/2+1.8),dh/2,d/2+.14,2.5,dh,.18,style.roof);
        for(let k=-d/2+6;k<d/2-7;k+=10){
          const u=side*(w/2-5);
          if(two&&side<0&&k>-5&&k<12)continue;
          if(variant%4===1||variant%4===2){
            for(const du of [-1.5,1.5])for(const dk of [-1.8,1.8])part(u+du,1.9,k+dk,.16,3.8,.16,trim,true);
            for(const level of [.3,1.8,3.3]){part(u,level,k,3.2,.18,3.8,trim,true,true);for(const dk of [-.9,.9])part(u,level+.52,k+dk,2.3,.85,1.5,0x9b805b,true,true);}
          }else{
            part(u,1.15,k,3.4,2.3,4.2,variant%4===3?0x80664e:0x48646a,true,true);
            part(u,2.45,k,2.7,.3,3.5,trim,true,true);part(u-side*1.8,1.55,k,.25,.75,1.2,0xb49b50);
            part(u,3.1,k,.28,1.2,.28,trim);part(u,3.7,k,.35,.35,5.5,0x98714a);
            part(u-side*2.6,.55,k+2.7,1.4,1.1,.8,0x655c4b,true,true);
          }
          part(u,wallH-.8,k,2.2,.12,.38,0xd9d9c2);
        }
      }
      for(let k=-d/2+3;k<d/2-3;k+=4)for(const side of [-1,1])part(side*4.8,.018,k,.12,.025,2.4,0xb6a34e);
      if(two){
        const level=4.1, left=-w/2+.65,right=-3.5, back=-d/2+.65,front=-2;
        const stairW=2.4, su=right-stairW/2, run=8, end=front, begin=end+run;
        part((left+right)/2,level-.16,(back+front)/2,right-left,.32,front-back,trim,true,true,true);surf(left,right,back,front,level);
        for(let i=0;i<20;i++){const a=begin-(i+1)*run/20,b=a+run/20,top=(i+1)*level/20;part(su,top/2,(a+b)/2,stairW,top,b-a,concrete,true,true);this.colliders.at(-1).stair=true;surf(su-stairW/2,su+stairW/2,a,b,top);for(const side of [-1,1]){part(su+side*stairW/2,top+.55,(a+b)/2,.12,1.1,b-a+.02,trim,true);this.colliders.at(-1).rail=true;}}
        for(const [u,k,a,c] of [[right,(back+front)/2,.14,front-back],[(left+right-stairW)/2,front,right-left-stairW,.14]]){part(u,level+.55,k,a,1.1,c,trim,true);this.colliders.at(-1).rail=true;}
        for(let k=back+3;k<front-2;k+=5)part(left+1.4,level+.75,k,1.7,1.5,2.5,0x8a795b,true,true);
      }
      this.buildingLocations.push({x,z,radius:Math.hypot(w,d)/2});
    };
    for(const f of this.facilities){
      const {x,z,w,d,type}=f;
      if(type==='beacon'){
        for(let i=0;i<6;i++)box(x,z,8-i*.65,8-i*.65,4,i%2?0xb64f36:0xeee5ce,true,f.y+4*i);
        box(x,z,8,8,.6,0x282e36,true,f.y+24);
        box(x,z,4,4,3,0xffce67,true,f.y+24.6);
        box(x,z,6,6,.8,0x9c423c,true,f.y+27.6);
      }else if(type==='hospital'){
        factory(x,z,44,32,9,true,1);
        for(const [a,b] of [[2,6],[6,2]])box(x,z+16.3,a,.35,b,0xdb292b,false,f.y+7-b/2);
      }else if(type==='fuel'){
        box(x,z,28,14,1,0xcd5536,false,f.y+5);
        for(const u of [-10,0,10]){
          box(x+u,z,.5,.5,5,0x333739);
          box(x+u,z+1,1.6,1,2,0xe0d7cb);
          box(x+u,z+1.55,1,.1,.55,0x203440,false,f.y+1);
        }
      }else if(type==='power'){
        factory(x,z,46,34,11,false,0);
        for(const dx of [-48,48])for(let j=0;j<5;j++){
          const g=new THREE.CylinderGeometry(10-j,11-j,9,20);
          const tower=new THREE.Mesh(g,mat(j===4?0xb55039:0x889291));
          tower.position.set(x+dx,f.y+4.5+j*9,z);this.scene.add(tower);
          if(!j)this.natureObstacle(x+dx,f.y,z,11,45);
        }
      }else if(type==='airport'){
        // Runway on one side of the central access road.
        const runwayTop=f.y+.34;
        box(x,z-43,600,34,.34,0x41474b,false,f.y);
        this.floors.push({x,z:z-43,w:600,d:34,r:0,y:runwayTop});
        for(let i=-270;i<=270;i+=24)box(x+i,z-43,12,.65,.025,0xf1f0db,false,runwayTop+.008);
        for(const side of [-1,1])box(x,z-43+side*15,590,.45,.025,0xf1f0db,false,runwayTop+.008);
        for(const dx of [-180,-80,80,180])shed(x+dx,z+43,42,30,10);
        box(x+250,z+42,9,9,22,0xaab4b8);box(x+250,z+42,14,14,5,0x405d70,true,this.renderedHeight(x+250,z+42)+22);
      }else if(type==='industry'){
        // Two matched pairs, with different roles per industrial estate.
        const kind=x>1500?0:2;
        for(const side of [-1,1])for(const dz of [-55,55])factory(x+side*78,z+dz,side<0?40:44,side<0?62:68,12,side>0,kind+(side>0?1:0));
        // Loading yards at the outside of each pair; central access remains clear.
        for(const side of [-1,1]){
          const cx=x+side*121;
          for(const dz of [-55,55]){
            const cz=z+dz;
            slab(cx,cz,30,44,0x777974);
            for(let i=0;i<3;i++){
              const zz=cz-14+i*8,xx=cx+side*3;
              const yy=this.renderedHeight(xx,zz)+.08,col=[0x985746,0x536d7b,0x9b8a60][i];
              box(xx,zz,12,2.8,2.9,col,true,yy);
              for(let k=-5.5;k<=5.5;k+=.65)for(const sign of [-1,1])box(xx+k,zz+sign*1.42,.08,.09,2.65,0x62635c,false,yy+.12);
              for(const sign of [-1,1])box(xx+sign*5.8,zz, .12,2.9,.16,0x454b4b,false,yy+2.8);
            }
            for(let i=0;i<3;i++){const xx=cx-side*10,zz=cz-12+i*5;box(xx,zz,2.5,2.2,.2,0x77664d);box(xx,zz,2.2,1.9,1.25,0x9c8968,true,this.renderedHeight(xx,zz)+.2);}
            // Fixed loading gantry, with a clear opening beneath its crossbeam.
            const gy=this.renderedHeight(cx,cz+19);
            for(const dx of [-6,6])box(cx+dx,cz+19,.55,.65,6.4,0xb39a4e,true,gy);
            box(cx,cz+19,13,.65,.65,0xb39a4e,false,gy+6.4);
          }
          // Boundary fence sections, leaving both road approaches open.
          for(let dz=-98;dz<=98;dz+=7){if(Math.abs(dz)<12)continue;const xx=x+side*146,zz=z+dz;box(xx,zz,.22,.22,2.4,0x555b59);box(xx,zz,.10,6.7,.12,0x737a76,false,this.renderedHeight(xx,zz)+1.2);box(xx,zz,.10,6.7,.12,0x737a76,false,this.renderedHeight(xx,zz)+2.1);}
        }
        for(const dx of [-120,120]){box(x+dx,z+100,4,4,25,0x9b6650);box(x+dx,z+100,4.4,4.4,3,0xe4e2d8,true,this.renderedHeight(x+dx,z+100)+22);}
      }else if(type==='port'){
        for(const dx of [-58,58])for(const dz of [-48,48])shed(x+dx,z+dz,34,24,9);
        for(const dx of [-70,70])for(let i=0;i<3;i++)box(x+dx,z+10+i*7,12,3,3,[0xa84937,0x477b9b,0xbda15b][i]);
        // Shore-side quay: find the northern coastline, outside the road corridor.
        let shore=z;while(shore>z-600&&this.renderedHeight(x+65,shore)>2)shore-=5;
        const inland=shore+35,yy=4;
        box(x+65,inland-25,24,65,1,0x85888a,true,yy-1);
        for(const dx of [55,75])box(x+dx,inland-35,2,2,18,0xb18b3b,true,yy);
      }else if(type==='military'){
        for(const dx of [-52,52])for(const dz of [-42,42])shed(x+dx,z+dz,32,22,7);
        for(const dx of [-78,78])for(const dz of [-62,62])box(x+dx,z+dz,5,5,13,0x68735a);
      }else if(type==='farm'){
        for(const side of [-1,1])for(let i=0;i<9;i++){
          const row=x+side*(25+i*12);
          slab(row,z-40,7,48,i%2?0x858c39:0xa7a24b);
          for(let k=-2;k<=2;k++)box(row+k*1.3,z-40,.66,47,.42,i%2?0xbda34b:0x64803f,false,f.y+.1);
        }
        for(const dx of [-80,80])shed(x+dx,z+40,32,20,7);
      }else if(type==='resort'){
        for(const dx of [-50,50])for(const dz of [-38,38])shed(x+dx,z+dz,24,20,7);
        slab(x+55,z+10,24,12,0x4a9ebc);
      }else{for(const dx of [-45,45])shed(x+dx,z+35,24,18,6);}
    }
  }

  naturePoint(clearance, maxHeight = 240) {
    const island = this.islands[this.random()<.52?0:1+Math.floor(this.random()*7)];
    const a = this.random()*Math.PI*2, r = Math.sqrt(this.random())*.91;
    const x = island[0]+Math.cos(a)*r*island[2], z = island[1]+Math.sin(a)*r*island[3];
    const y = this.renderedHeight(x,z);
    if(this.facilities.some(f=>Math.abs(x-f.x)<f.w/2+clearance&&Math.abs(z-f.z)<f.d/2+clearance))return null;
    if (y<4 || y>maxHeight || Math.hypot(x,z)<25 || this.isNearRoad(x,z,clearance) || this.isNearBuildings(x,z,clearance+3)) return null;
    if(this.lakes.some(([lx,lz,lr,ld])=>this.lakeDistance(x,z,lx,lz,lr+clearance,ld+clearance)<1.12)) return null;
    for(const b of this.bridges){
      const t=((x-b.ax)*b.dx+(z-b.az)*b.dz)/b.len;
      if(t>=0&&t<=1&&Math.abs((x-b.ax)*b.dz-(z-b.az)*b.dx)<b.width/2+clearance)return null;
    }
    return {x,y,z};
  }

  natureBatch(geo,color,capacity,shadow=false){
    const mesh=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide}),capacity);
    mesh.count=0; mesh.castShadow=shadow&&this.quality!=='low'; mesh.receiveShadow=true;
    mesh.userData.natureBatch=true; this.scene.add(mesh); return mesh;
  }

  natureInstance(mesh,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,color=null){
    const i=mesh.count;
    if(i>=mesh.instanceMatrix.count)return;
    this.dummy.position.set(x,y,z);this.dummy.scale.set(sx,sy,sz);this.dummy.rotation.set(rx,ry,rz);this.dummy.updateMatrix();
    mesh.setMatrixAt(i,this.dummy.matrix);if(color)mesh.setColorAt(i,color);mesh.count++;
  }

  natureObstacle(x,y,z,r,h,walkTop=false){
    const item={minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y,maxY:y+h,height:h,nature:true,walkTop};
    this.colliders.push(item);
    if(this.colliderGrid)this.indexItem(this.colliderGrid,item,item.minX,item.minZ,item.maxX,item.maxZ);
  }

  natureClear(x,z,r){
    for(const c of this.nearby(this.colliderGrid,x-r,z-r,x+r,z+r,this.colliders)){
      if(x+r>c.minX&&x-r<c.maxX&&z+r>c.minZ&&z-r<c.maxZ)return false;
    }
    return true;
  }

  buildFoliageInstanced(){
    const n=this.quality==='low'?2700:this.quality==='high'?9700:5800;
    const trunk=this.natureBatch(new THREE.CylinderGeometry(.55,1,1,9),0x79583e,n,true);
    const branches=this.natureBatch(new THREE.CylinderGeometry(.35,1,1,6),0x79583e,n*3,true);
    const leaves=new THREE.IcosahedronGeometry(1,1),points=leaves.attributes.position;
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
      const k=1+.17*Math.sin(x*24+z*17+y*12);
      points.setXYZ(i,k*x,k*y,k*z);
    }
    leaves.computeVertexNormals();
    const crown=this.natureBatch(leaves,0xffffff,n*5,true);
    const boughs=new THREE.ConeGeometry(1,1,15,2);
    const pos=boughs.attributes.position;
    for(let i=0;i<pos.count;i++){
      const a=Math.atan2(pos.getZ(i),pos.getX(i));
      const spread=1+.16*Math.cos(7*a)+.06*Math.sin(3*a);
      pos.setXYZ(i,pos.getX(i)*spread,pos.getY(i)+.07*Math.sin(5*a),pos.getZ(i)*spread);
    }
    boughs.computeVertexNormals();
    const pine=this.natureBatch(boughs,0xffffff,n*4,true);
    for(let i=0,k=0;i<n*8&&k<n;i++){
      const p=this.naturePoint(7,145);if(!p)continue;
      const {x,y,z}=p;if(this.terrainNoise(x/185,z/185,8)<.31)continue;const h=this.randomRange(7,16),r=h*.055;
      if(!this.natureClear(x,z,3))continue;
      const slope=Math.hypot(this.landHeight(x+2,z)-this.landHeight(x-2,z),this.landHeight(x,z+2)-this.landHeight(x,z-2))/4;
      if(slope>.75)continue;
      this.natureInstance(trunk,x,y+h*.36,z,r,h*.78,r);
      const conifer=y>65||this.random()<.35;
      const col=new THREE.Color().setHSL(this.randomRange(.22,.32),this.randomRange(.32,.58),this.randomRange(.23,.42));
      if(conifer){
        for(let j=0;j<4;j++){const w=h*(.29-j*.052);this.natureInstance(pine,x,y+h*(.48+j*.15),z,w,h*.43,w,0,this.random()*6.28,0,col);}
      }else{
        for(let j=0;j<3;j++){
          const a=j*2.094+this.random()*.5,dx=Math.cos(a),dz=Math.sin(a),len=h*.29;
          const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,.85,dz).normalize());
          const e=new THREE.Euler().setFromQuaternion(q);
          this.natureInstance(branches,x+dx*len*.32,y+h*.62,z+dz*len*.32,r*.52,len,r*.52,e.x,e.y,e.z);
          this.natureInstance(crown,x+dx*h*.17,y+h*.78,z+dz*h*.17,h*.22,h*.20,h*.22,0,a,0,col);
        }
        this.natureInstance(crown,x,y+h*.94,z,h*.25,h*.23,h*.25,0,this.random()*6.28,0,col);
      }
      this.natureObstacle(x,y-.4,z,r,h*.85);k++;
    }
  }

  buildGroves(){
    // Forest belts around the north passes, western ridge and river valleys.
    // One vertex-coloured fir geometry keeps a grove to one draw per loaded cell.
    const belts=[[-355,-510,340,225],[320,-542,290,205],[784,-927,195,320],
      [-867,-1165,290,435],[-990,-380,320,210],[-1850,-625,223,310],
      [-1502,52,228,290],[1440,256,340,178],[640,745,250,165],
      [-540,886,235,214],[-2600,1360,215,240],[2330,1720,235,190]];
    const xyz=[],rgb=[];
    const layer=(bottom,top,radius,tip,n,tint,phase)=>{
      const color=new THREE.Color(tint);
      function vertex(j,upper){
        const a=j*Math.PI*2/n+phase;
        const r=upper?tip:radius*(1+.13*Math.sin(3*a));
        const y=upper?top:bottom+.12*radius*Math.cos(5*a);
        xyz.push(Math.cos(a)*r,y,Math.sin(a)*r);
        const k=upper?1.3:.73+.19*Math.sin(3*a);
        rgb.push(color.r*k,color.g*k,color.b*k);
      }
      for(let j=0;j<n;j++){
        vertex(j,false);vertex(j,true);vertex(j+1,false);
        if(tip){vertex(j+1,false);vertex(j,true);vertex(j+1,true);}
      }
    };
    layer(-.09,.78,.036,.016,6,0x78523a,0);
    for(let k=0;k<4;k++)layer(.18+k*.156,.65+k*.126,.254-k*.041,0,11,0x416435+k*0x070704,k*.42);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();
    const count=this.quality==='low'?100:this.quality==='high'?245:160;
    const trees=this.natureBatch(g,0xffffff,count*belts.length,true);
    trees.material.vertexColors=true;
    for(const [a,b,rx,rz] of belts){
      const first=trees.count;
      for(let i=0;i<count*2&&trees.count<first+count;i++){
        const t=this.random()*Math.PI*2,r=Math.sqrt(this.random());
        const x=a+rx*r*Math.cos(t),z=b+rz*r*Math.sin(t);
        if(this.terrainNoise(x/84,z/75,19)<.39||this.isNearRoad(x,z,10)||
          !this.natureClear(x,z,5)||this.isNearBuildings(x,z,12))continue;
        const y=this.renderedHeight(x,z);
        if(y<8||y>165||this.facilities.some(f=>Math.abs(x-f.x)<f.w/2+7&&Math.abs(z-f.z)<f.d/2+7))continue;
        if(this.lakes.some(([cx,cz,w,d])=>this.lakeDistance(x,z,cx,cz,w+8,d+8)<1.18)||
          this.streams.some(s=>this.roadProjection(s,x,z).d<28))continue;
        if(Math.abs(this.renderedHeight(x+3,z)-y)>2.6||Math.abs(this.renderedHeight(x,z-3)-y)>2.6)continue;
        const h=this.randomRange(8,18),w=h*this.randomRange(.76,1.18);
        const tint=new THREE.Color().setHSL(this.randomRange(.12,.3),.22,this.randomRange(.70,.92));
        this.natureInstance(trees,x,y,z,w,h,w,0,this.random()*Math.PI,0,tint);
        this.natureObstacle(x,y-.4,z,w*.035,h*.74);
      }
    }
  }

  buildNaturalDetails(){
    const n=this.quality==='low'?650:this.quality==='high'?2200:1200;
    const geo=new THREE.IcosahedronGeometry(1,1),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.16*Math.sin(x*13+y*9+z*7);p.setXYZ(i,x*f,y*f,z*f);}
    geo.computeVertexNormals();
    const rocks=this.natureBatch(geo,0xffffff,n,true);
    for(let i=0,k=0;i<n*8&&k<n;i++){
      const size=this.randomRange(.65,5.5),p=this.naturePoint(size*1.6+2);if(!p)continue;
      const {x,y,z}=p;const sx=size*this.randomRange(.85,1.3),sz=size*this.randomRange(.75,1.25),sy=size*this.randomRange(.55,1.05),r=Math.max(sx,sz)*1.16;
      if(!this.natureClear(x,z,r+1))continue;
      const col=new THREE.Color().setHSL(.10,.08,this.randomRange(.32,.57));
      this.natureInstance(rocks,x,y+sy*.35,z,sx,sy,sz,0,this.random()*6.28,0,col);
      if(size>=1.1)this.natureObstacle(x,y-sy,z,r,sy*2.2,true);k++;
    }
  }

  buildGroundDetails(){
    const n=this.quality==='low'?3500:this.quality==='high'?20000:9500;
    const vertices=[];
    for(let i=0;i<16;i++){
      const a=i*2.399,dx=Math.cos(a),dz=Math.sin(a),x=dx*(i%4)*.085,z=dz*(i%4)*.085,h=.25+(i%5)*.074,w=.024;
      vertices.push(x-dz*w,0,z+dx*w,x+dz*w,0,z-dx*w,x+dx*.16,h,z+dz*.16);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
    const grass=this.natureBatch(geo,0xffffff,n);
    this.nearGrass=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:0x84a537,side:THREE.DoubleSide}),this.quality==='low'?800:2000);
    this.nearGrass.frustumCulled=false;this.nearGrass.count=0;
    const bushes=this.natureBatch(new THREE.IcosahedronGeometry(1,1),0xffffff,Math.ceil(n/15));
    for(let i=0,k=0;i<n*5&&k<n;i++){
      const p=this.naturePoint(2,105);if(!p)continue;
      const {x,y,z}=p;if(!this.natureClear(x,z,.5))continue;
      const col=new THREE.Color().setHSL(this.randomRange(.18,.29),this.randomRange(.35,.65),this.randomRange(.28,.52));
      const scale=this.randomRange(.65,1.8);
      this.natureInstance(grass,x,y-.05,z,scale,scale,scale,0,this.random()*6.28,0,col);
      if(k%15===0)this.natureInstance(bushes,x,y+.35,z,scale*.7,scale*.45,scale*.7,0,this.random()*6.28,0,col);
      k++;
    }
  }

  renderedHeight(x,z){
    const cx=Math.floor((x+250)/500)*500,cz=Math.floor((z+250)/500)*500;
    const t=this.terrainTiles.get(`${cx},${cz}`);
    if(!t){
      const n=this.terrainN,step=500/n,a=(x-cx+250)/step,b=(z-cz+250)/step;
      const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
      const sample=(col,row)=>{
        const key=(cx/500*n+col)*2048+cz/500*n+row;
        const cached=this.samples?.get(key);
        if(cached!==undefined)return cached;
        const h=this.landHeight(cx-250+col*step,cz-250+row*step);
        if (this.samples?.size >= this.sampleLimit) this.samples.clear();
        this.samples?.set(key,h);
        return h;
      };
      const B=sample(i+1,j),C=sample(i,j+1);
      if(u+v<=1){const A=sample(i,j);return A+(B-A)*u+(C-A)*v;}
      const D=sample(i+1,j+1);return D+(C-D)*(1-u)+(B-D)*(1-v);
    }
    const a=THREE.MathUtils.clamp((x-cx+250)*t.n/500,0,t.n),b=THREE.MathUtils.clamp((z-cz+250)*t.n/500,0,t.n);
    const i=Math.min(t.n-1,Math.floor(a)),j=Math.min(t.n-1,Math.floor(b)),u=a-i,v=b-j,k=j*(t.n+1)+i;
    const A=t.p.getY(k),B=t.p.getY(k+1),C=t.p.getY(k+t.n+1),D=t.p.getY(k+t.n+2);
    return u+v<=1?A+(B-A)*u+(C-A)*v:D+(C-D)*(1-u)+(B-D)*(1-v);
  }
  indexItem(grid,item,a,b,c,d){
    for(let i=Math.floor(a/32);i<=Math.floor(c/32);i++){
      for(let j=Math.floor(b/32);j<=Math.floor(d/32);j++){
        const key=i+','+j;
        if(!grid.has(key))grid.set(key,[]);
        grid.get(key).push(item);
      }
    }
  }
  buildSpatialIndex(){
    const make=(items,bounds)=>{
      const grid=new Map();
      for(const item of items)this.indexItem(grid,item,...bounds(item));
      return grid;
    };
    this.colliderGrid=make(this.colliders,c=>[c.minX,c.minZ,c.maxX,c.maxZ]);
    this.floorGrid=make(this.floors,f=>{const r=Math.hypot(f.w,f.d)/2;return [f.x-r,f.z-r,f.x+r,f.z+r];});
    this.surfaceGrid=make(this.upperSurfaces,f=>{const r=Math.hypot(Math.max(Math.abs(f.u0),Math.abs(f.u1)),Math.max(Math.abs(f.v0),Math.abs(f.v1)));return [f.x-r,f.z-r,f.x+r,f.z+r];});
  }
  nearby(grid,a,b,c,d,fallback){
    if(!grid)return fallback;
    const x=Math.floor(a/32),z=Math.floor(b/32);
    if(x===Math.floor(c/32)&&z===Math.floor(d/32))return grid.get(x+','+z)||[];
    const result=new Set();for(let i=Math.floor(a/32);i<=Math.floor(c/32);i++)for(let j=Math.floor(b/32);j<=Math.floor(d/32);j++)for(const item of grid.get(`${i},${j}`)||[])result.add(item);return result;
  }
  splitNatureBatches(){
    const matrix=new THREE.Matrix4(),color=new THREE.Color();
    for(const old of [...this.scene.children]){
      if(!old.userData.natureBatch)continue;
      const cells=new Map();for(let i=0;i<old.count;i++){old.getMatrixAt(i,matrix);const e=matrix.elements,key=`${Math.floor(e[12]/250)},${Math.floor(e[14]/250)}`;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(i);}
      for(const ids of cells.values()){
        const mesh=new THREE.InstancedMesh(old.geometry,old.material,ids.length);
        ids.forEach((id,i)=>{old.getMatrixAt(id,matrix);mesh.setMatrixAt(i,matrix);if(old.instanceColor){old.getColorAt(id,color);mesh.setColorAt(i,color);}});
        mesh.userData.streamNature=true;mesh.castShadow=old.castShadow&&this.quality==='high';mesh.receiveShadow=old.receiveShadow;mesh.computeBoundingSphere();this.scene.add(mesh);
      }
      this.scene.remove(old);old.dispose();
    }
  }

  // V35: spatial render residency. Physics and terrain samples remain authoritative.
  initStreaming(){
    this.streamEntries=[];
    for(const obj of [...this.scene.children]){
      if(!obj.isMesh&&!obj.isGroup)continue;
      if(obj.material===this.terrainMaterial)continue;
      const box=new THREE.Box3().setFromObject(obj);
      if(box.isEmpty())continue;
      const size=box.getSize(new THREE.Vector3());
      if(size.x>4500||size.z>4500)continue; // ocean / global scenery
      this.streamEntries.push({obj,box,loaded:true,deleted:false});
    }
    this.streamLast=0;
    this.updateStreaming({x:0,y:0,z:0},true);
  }
  refreshStreamingBounds(){
    if(!this.streamEntries)return;
    const deleted=new Set(this.editBuildings.filter(b=>b.deleted).flatMap(b=>[b.group,b.foundation]));
    for(const e of this.streamEntries){
      e.deleted=deleted.has(e.obj);
      e.box.setFromObject(e.obj);
    }
    this.streamLast=0;
  }
  // A bounded pool follows the camera. Far grass remains in static terrain batches.
  refreshGrass(pos){
    const mesh=this.nearGrass;
    if(!mesh.parent)this.scene.add(mesh);
    const cx=Math.round(pos.x/10),cz=Math.round(pos.z/10);
    if(this.grassCell===cx+','+cz)return;
    this.grassCell=cx+','+cz;
    const step=this.quality==='low'?1.47:1.09;
    const radius=Math.floor(Math.sqrt(mesh.instanceMatrix.count)/2)-1;
    const plots=this.editBuildings.filter(b=>!b.deleted&&Math.hypot(b.x-pos.x,b.z-pos.z)<75);
    let count=0;
    const matrix=new THREE.Matrix4();
    for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
      const u=Math.round(cx*10/step)+i,v=Math.round(cz*10/step)+j;
      const n=this.terrainNoise(u,v,52),m=this.terrainNoise(u,v,132);
      const x=(u+n)*step,z=(v+m)*step;
      if(this.roadCandidates(x,z).some(r=>this.roadProjection(r,x,z).d<r.width/2+.7))continue;
      if(plots.some(b=>(b.x-x)**2+(b.z-z)**2<b.location.radius**2))continue;
      if(this.facilities.some(f=>Math.abs(x-f.x)<f.w/2&&Math.abs(z-f.z)<f.d/2))continue;
      const y=this.renderedHeight(x,z);
      if(y<3||y>125||this.lakes.some(([a,b,w,d])=>Math.abs(x-a)<w*1.3&&Math.abs(z-b)<d*1.3))continue;
      matrix.makeRotationY(n*6.28).scale(this.dummy.scale.set(1+m,.35+n*.6,1+m)).setPosition(x,y-.05,z);
      mesh.setMatrixAt(count++,matrix);
    }
    mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
  }
  updateStreaming(pos,force=false){
    this.sky.position.set(pos.x,pos.y,pos.z);
    this.sun.target.position.set(pos.x,pos.y,pos.z);
    this.sun.position.copy(this.sun.target.position).add(this.sunVector);
    this.sunDisk.position.copy(this.sun.target.position).addScaledVector(this.sunVector,2.7);
    this.waterClock.value=performance.now()/1000;
    this.streamTerrain(pos,force);
    if(!this.streamEntries)return;
    const now=performance.now();
    if(!force&&now-this.streamLast<100)return;
    this.streamLast=now;
    this.refreshGrass(pos);
    const base=this.quality==='low'?650:this.quality==='high'?1500:1000;
    const altitude=Math.min(1800,Math.max(0,pos.y-80)*1.5);
    const pending=[];
    for(const e of this.streamEntries){
      const b=e.box;
      const d=Math.hypot(Math.max(b.min.x-pos.x,0,pos.x-b.max.x),Math.max(b.min.z-pos.z,0,pos.z-b.max.z));
      const range=(e.obj.userData.streamTerrain?Math.max(base,2400):e.obj.userData.streamNature?base*.8:base)+altitude;
      const wanted=!e.deleted&&d<=range+(e.loaded?250:0);
      if(!wanted&&e.loaded){e.obj.removeFromParent();e.loaded=false;}
      else if(wanted&&!e.loaded)pending.push({e,d});
    }
    pending.sort((a,b)=>a.d-b.d);
    let count=0;
    for(const {e,d} of pending){
      if(!force&&d>300&&count>=32)break;
      this.scene.add(e.obj);e.loaded=true;count++;
    }
    this.streamStats={loaded:this.streamEntries.filter(e=>e.loaded).length+this.tileMeshes.size,total:this.streamEntries.length+this.tileMeshes.size,pending:pending.length-count};
  }

  colliderDistance(c,x,z){
    let u,v,hx,hz;
    if(c.obb){const o=c.obb,dx=x-o.x,dz=z-o.z;u=dx*o.c-dz*o.sn;v=dx*o.sn+dz*o.c;hx=o.hx;hz=o.hz;}
    else{u=x-(c.minX+c.maxX)/2;v=z-(c.minZ+c.maxZ)/2;hx=(c.maxX-c.minX)/2;hz=(c.maxZ-c.minZ)/2;}
    const a=Math.abs(u)-hx,b=Math.abs(v)-hz;
    return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0);
  }
  playerBlocked(x,z,y,radius,body,step=0,fromX=x,fromZ=z){
    if(x<this.mapBounds.minX+radius||x>this.mapBounds.maxX-radius||z<this.mapBounds.minZ+radius||z>this.mapBounds.maxZ-radius)return true;
    for(const [cx,cz,rx,rz,seed,kind] of this.islands)if(kind===2&&Math.hypot(x-cx,z-cz)<Math.max(rx,rz)*1.25+radius)return true;
    for(const c of this.nearby(this.colliderGrid,x-radius,z-radius,x+radius,z+radius,this.colliders)){
      if(c.disabled||(c.rayOnly&&!c.ceiling))continue;
      if(y+body<=c.minY+.005||y>=c.maxY-.008)continue;
      if(c.walkTop&&!c.rail&&c.maxY<=y+step+.005)continue;
      const clearance=c.stair?.035:radius;
      const next=this.colliderDistance(c,x,z);
      if(next>=clearance-.002)continue;
      const before=this.colliderDistance(c,fromX,fromZ);
      // Escape or slide along an existing overlap, but never cross its solid core.
      if(before<clearance && next>=before-1e-7){
        const mid=this.colliderDistance(c,(x+fromX)/2,(z+fromZ)/2);
        if(mid>=Math.min(before,next)-.002)continue;
      }
      return true;
    }return false;
  }
  ceilingHeight(x,z,feet,head){
    let limit=Infinity;
    for(const c of this.nearby(this.colliderGrid,x,z,x,z,this.colliders)){if(!c.ceiling)continue;if(x<c.minX||x>c.maxX||z<c.minZ||z>c.maxZ)continue;if(feet<c.minY&&head<=c.minY+.06)limit=Math.min(limit,c.minY);}
    return limit;
  }

  resolveCollisions(pos, radius = 0.5, playerStep = 0, bodyHeight = 1.8) {
    const limit=HALF_SIZE-radius;
    pos.x=THREE.MathUtils.clamp(pos.x,-limit,limit);
    pos.z=THREE.MathUtils.clamp(pos.z,-limit,limit);

    for(const [x,z,rx,rz,seed,kind] of this.islands){
      if(kind!==2) continue;
      const dx=pos.x-x,dz=pos.z-z, limit=Math.max(rx,rz)*1.25+radius;
      const d=Math.hypot(dx,dz);
      if(d<limit){pos.x=x+(d?dx/d:1)*limit;pos.z=z+(d?dz/d:0)*limit;}
    }
    for(const b of this.bridges){const along=(pos.x-b.ax)*b.dx+(pos.z-b.az)*b.dz, across=(pos.x-b.ax)*b.dz-(pos.z-b.az)*b.dx;
      if(along>0&&along<b.len&&Math.abs(across)<b.width/2+radius&&Math.abs(pos.y-THREE.MathUtils.lerp(b.y0,b.y1,along/b.len))<2){const limit=b.width/2-.5-radius;const push=THREE.MathUtils.clamp(across,-limit,limit)-across;pos.x+=b.dz*push;pos.z-=b.dx*push;}}
    for (const c of this.nearby(this.colliderGrid,pos.x-radius-2,pos.z-radius-2,pos.x+radius+2,pos.z+radius+2,this.colliders)) {
      if(c.disabled||c.rayOnly) continue;
      if(playerStep>0 && c.stepPlatform && c.maxY<=pos.y+playerStep+.001)continue;
      if(Number.isFinite(c.minY)&&(pos.y+bodyHeight<=c.minY||pos.y>=c.maxY-.03))continue;
      if(pos.x+radius<c.minX||pos.x-radius>c.maxX||pos.z+radius<c.minZ||pos.z-radius>c.maxZ)continue;
      const closestX = THREE.MathUtils.clamp(
        pos.x, c.minX, c.maxX
      );

      const closestZ = THREE.MathUtils.clamp(
        pos.z, c.minZ, c.maxZ
      );

      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);

        if (dist > 0.0001) {
          const push = radius - dist;

          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          const left = Math.abs(pos.x - c.minX);
          const right = Math.abs(c.maxX - pos.x);
          const top = Math.abs(pos.z - c.minZ);
          const bottom = Math.abs(c.maxZ - pos.z);

          const min = Math.min(left, right, top, bottom);

          if (min === left) pos.x = c.minX - radius;
          else if (min === right) pos.x = c.maxX + radius;
          else if (min === top) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }

    return pos;
  }

  checkRayBlocked(origin,target,ignore=null){
    for(const c of this.nearby(this.colliderGrid,Math.min(origin.x,target.x),Math.min(origin.z,target.z),Math.max(origin.x,target.x),Math.max(origin.z,target.z),this.colliders)){
      if(c.disabled||c===ignore)continue;
      if(Math.max(origin.x,target.x)<c.minX||Math.min(origin.x,target.x)>c.maxX||Math.max(origin.z,target.z)<c.minZ||Math.min(origin.z,target.z)>c.maxZ)continue;
      const ground=c.minY??this.landHeight((c.minX+c.maxX)/2,(c.minZ+c.maxZ)/2);
      // Editor rotation can leave a large empty triangle inside the broad-phase bounds.
      const box=c.obb;
      const local=p=>box?[(p.x-box.x)*box.c-(p.z-box.z)*box.sn,p.y,
        (p.x-box.x)*box.sn+(p.z-box.z)*box.c]:[p.x,p.y,p.z];
      const start=local(origin),end=local(target);
      const bounds=[box?[-box.hx,box.hx]:[c.minX,c.maxX],[c.minY??ground,c.maxY??ground+c.height],
        box?[-box.hz,box.hz]:[c.minZ,c.maxZ]];
      let lo=0,hi=1;
      for(let i=0;i<3;i++){
        const o=start[i],d=end[i]-o,[a,b]=bounds[i];
        if(Math.abs(d)<1e-9){if(o<a||o>b){lo=2;break;}continue;}
        const t1=(a-o)/d,t2=(b-o)/d;
        lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));
        if(lo>hi)break;
      }
      if(lo<=hi&&hi>0.0001&&lo<.9999)return true;
    }
    return false;
  }
}
