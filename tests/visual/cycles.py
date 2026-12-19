"""Five real renderer starts and lobby returns in the same WebGL context."""
from measure import open_game, sync_playwright, errors, json, out
with sync_playwright() as pw:
 browser,p=open_game(pw)
 cdp=p.context.new_cdp_session(p)
 rows=[]
 for i in range(5):
  for state in ['match','lobby']:
   row=p.evaluate("""state=>{
    if(state==='match'){
      g.prepareBattle();
      g.toggleCamera();
      g.keys.KeyW=true;
    }else{
      g.keys.KeyW=false;
      g.enterLobby();
    }
    g.lastTime=performance.now()-17;g.loop(performance.now());syncGPU();
    if(state==='match'){
      if(!g.player.firstPersonRig.visible||g.cameraMode!=='first')throw Error('First person');
      g.toggleCamera();
      if(!g.player.rig.root.visible||g.cameraMode!=='third')throw Error('Third person');
    }
    const mats=new Set(),targets=new Set();
    g.scene.traverse(o=>{if(o.material)mats.add(o.material);if(o.shadow?.map)targets.add(o.shadow.map)});
    return {...stats(),mats:mats.size,targets:targets.size,hands:g.camera.children.length}
   }""",state)
   cdp.send('HeapProfiler.collectGarbage')
   row.update(cdp.send('Memory.getDOMCounters'))
   row.update(state=state,cycle=i+1,heap=cdp.send('Runtime.getHeapUsage')['usedSize'])
   rows.append(row);print(row)
   (out/'cycles.json').write_text(json.dumps(dict(rows=rows,errors=errors),indent=2))
   assert not errors and not row['loss'] and not row['glError']
   if state=='lobby':assert row['hands']==0
 browser.close()
