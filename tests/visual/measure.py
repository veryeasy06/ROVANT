import os,sys,time,json,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
target=sys.argv[1];quality=os.getenv('Q','medium')
out=Path(target);out.mkdir(exist_ok=True)
w,h=map(int,os.getenv('RES','960x540').split('x'))
base=os.getenv('URL','http://127.0.0.1:8060/')
def open_game(pw):
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc'])
 p=browser.new_page(viewport={'width':w,'height':h},service_workers='block',has_touch=True,is_mobile=True)
 p.set_default_timeout(180000)
 def error(e):
  errors.append(str(e));print('ERROR',str(e)[:450],flush=True)
 p.on('pageerror',error);p.on('console',lambda m:error(m.text) if m.type=='error' else None)
 p.on('response',lambda r:error(str(r.status)+r.url) if r.status>=400 else None)
 def route(r):
  code=r.fetch().text().replace("new ROVANTGame();","window.game=new ROVANTGame();").replace("requestAnimationFrame((t) => this.loop(t));","")
  r.fulfill(body=code,content_type='application/javascript')
 p.route('**/main.js',route)
 p.add_init_script("""let seed=43;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 window.loss=0;window.addEventListener('webglcontextlost',()=>window.loss++,true)""")
 p.goto(base);p.wait_for_function('!!window.__GAME_BOOTED__')
 p.evaluate('''q=>{let el=document.querySelector('#setting-quality');el.value=q;el.dispatchEvent(new Event("change"));window.g=game;window.r=g.renderer;window.gl=r.getContext();window.syncGPU=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));window.stats=()=>{let i=r.info;return {calls:i.render.calls,triangles:i.render.triangles,...i.memory,programs:i.programs.length,heap:performance.memory.usedJSHeapSize,loss,glError:gl.getError(),objects:g.scene.children.length,tiles:g.world?.tileMeshes.size||0}}}''',quality)
 return browser,p
errors=[]
boot='''()=>{let t=performance.now();g.prepareBattle();let generated=performance.now()-t;
 g.lastTime=performance.now()-16;g.loop(performance.now());syncGPU();let ready=performance.now()-t;
 gc();return {generated,ready,...stats(),userAgent:navigator.userAgent,gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),quality:g.quality,resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],dpr:devicePixelRatio,shadow:r.shadowMap.enabled,homes:g.world.editBuildings.length}}'''
bench='''async n=>{const frames=[];for(let i=0;i<3+n;i++){
 let t=performance.now();g.loop(t);syncGPU();if(i>=3)frames.push(performance.now()-t);
 await new Promise(resolve=>setTimeout(resolve,0));}
 gc();return {...stats(),frames,ms:frames.reduce((a,b)=>a+b)/n}}'''
cameras='''()=>{const w=g.world,c=g.camera,p=g.player,b=w.editBuildings[0],h=(x,z)=>w.renderedHeight(x,z);
 const loc=(x,y,z)=>[x,h(x,z)+y,z];
 const home=(u,v,t)=>[b.x+u*Math.cos(b.r)+v*Math.sin(b.r),b.y+t,b.z-u*Math.sin(b.r)+v*Math.cos(b.r)];
 const bridge=w.bridges[0];
 return {
 '01-city':[[8,h(8,20)+4,20],[-5,22,-10],64],
 '02-peak':[loc(417,29,-1115),[-420,230,-1140],67],
 '03-forest':[loc(-356,4,-354),loc(-340,4,-485),67],
 '04-hero':[c.position.toArray(),c.getWorldDirection(p.position.clone()).multiplyScalar(20).add(c.position).toArray(),c.fov],
 '05-bridge':[[bridge.ax+bridge.dx*135+bridge.dz*95,36,bridge.az+bridge.dz*135-bridge.dx*95],[bridge.ax+bridge.dx*165,6,bridge.az+bridge.dz*165],65],
 '06-room':[home(.4,b.depth/2-.8,1.62),home(-1,-2,1.25),76],
 '07-road':[[2,21.7,88],[-7,21,40],70],
 '08-aerial':[[90,1130,830],[0,0,-270],68],
 '09-ground':[loc(-11,1.0,21),loc(-13,.07,18),66],
 '10-light':[home(8,b.depth/2+13,5.6),home(0,0,3),62]}}'''
render='''([key,a,b,fov])=>{const c=g.camera,w=g.world;const hero=key==='04-hero';
 document.querySelector('#battle-hud').classList.toggle('hidden',!hero);
 g.player.rig.root.visible=hero||key==='11-side';
 c.position.set(...a);c.fov=fov;c.updateProjectionMatrix();c.lookAt(...b);
 for(let i=0;i<10;i++)w.updateStreaming(c.position,true);
 if(key==='motor'){
   const car=g.fleet.find(car=>car.name==='Royal')||g.fleet[0],p=car.position;
   c.position.set(p.x+4.4,p.y+1.85,p.z-4.85);c.lookAt(p.x,p.y+1,p.z);
   w.updateStreaming(c.position,true);
 }
 if(['rifle','pistol'].includes(key)){
   const player=g.player;
   player.pickupWeapon(key==='rifle'?'m4':'pistol');
   if(key==='rifle'&&player.currentWeaponState.id!=='m4')throw Error('M4 not active');
   player.equipMesh();
   g.toggleCamera();g.updateCamera(.016,true);
   if(g.cameraMode!=='first'){g.toggleCamera();g.updateCamera(.016,true);}
 }
 g.lootManager.update(.01,c.position,g.player.gear);
 r.render(g.scene,c);syncGPU();return {...stats(),xyz:c.position.toArray(),orientation:c.quaternion.toArray(),fov}}'''
if __name__=='__main__':
 with sync_playwright() as pw:
  browser,p=open_game(pw)
  data={'boot':p.evaluate(boot),'errors':errors};print(data)
  if not Path(__file__).with_name('cameras.json').exists():Path(__file__).with_name('cameras.json').write_text(json.dumps(p.evaluate(cameras),indent=2))
  cams=json.loads(Path(__file__).with_name('cameras.json').read_text())
  if os.getenv('DETAILS')=='1':
   # These inspections use the same spawn and start from the intersection.
   view=[[-38,64,-4],[-20,20,-10],59]
   cams={key:view for key in ['intersection','motor','pistol','rifle']}
   cams['motor']=[[2,23,78],[9,21,79],48]
  if os.getenv('BENCH','1')=='1':
   data['bench']=p.evaluate(bench,int(os.getenv('COUNT','12')));print('bench',data['bench'])
  for key in sys.argv[2:] or cams:
   data[key]=p.evaluate(render,[key,*cams[key]]);p.screenshot(path=str(out/(key+'.png')))
   (out/'data.json').write_text(json.dumps(data,indent=2));print(key,data[key]['calls'],data[key]['triangles'])
  browser.close()
