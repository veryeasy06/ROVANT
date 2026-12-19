"""Exercise gameplay on a real WebGL renderer. Run in a fresh browser context."""
import os
from measure import open_game, sync_playwright, errors, json, out, boot

with sync_playwright() as pw:
    browser,p=open_game(pw)
    result={'boot':p.evaluate(boot)}
    result['play']=p.evaluate("""()=>{
      const player=g.player,w=g.world;
      const initial=player.position.clone();
      const rig=player.rig;
      if(!rig.body?.isSkinnedMesh||rig.body.skeleton.bones.length!==13||rig.actions.length!==5)
        throw Error('Scout did not load');
      const initialPose=rig.leftLeg.quaternion.clone();
      g.keys.KeyW=true;
      for(let i=0;i<3;i++){
        g.lastTime=performance.now()-40;
        g.loop(performance.now());
      }
      g.keys.KeyW=false;
      const travel=initial.distanceTo(player.position);
      if(!(rig.leftLeg.quaternion.angleTo(initialPose)>0))throw Error('Static stride');
      g.toggleCamera();g.updateCamera(.016,true);
      const first=g.cameraMode==='first'&&player.firstPersonRig.visible;
      g.toggleCamera();g.updateCamera(.016,true);
      g.adminKey('F8');
      const panel=[...g.adminPanel.querySelectorAll('button')].find(b=>b.textContent==='الأداء');
      panel.click();
      for(let i=0;i<2;i++)g.loop(performance.now());
      const metrics=g.monitor.panel.textContent;
      panel.click();
      const e=g.editor;
      e.open();e.selected=0;e.refresh();
      const b=w.editBuildings[0],old=[b.x,b.r];
      e.nudge(1,0,2);e.apply(false);e.save();
      const moved=b.x!==old[0]&&b.r!==old[1];
      const saved=JSON.parse(localStorage.getItem(e.storageKey())).length;
      e.undo();
      const restored=b.x===old[0]&&b.r===old[1];
      e.close();g.adminKey('F8');
      const botCount=g.enemyManager.bots.length;
      const pilot=g.fleet[0];
      pilot.enter(player);
      const start=pilot.position.clone();
      for(let i=0;i<20;i++)pilot.update(.04,{x:0,y:1});
      pilot.exit(player);
      const drive=start.distanceTo(pilot.position);
      const names=new Set(w.streamEntries.filter(e=>e.obj.userData.near).map(e=>e.obj.userData.near.name));
      return {travel,drive,first,third:g.cameraMode==='third',metrics,botCount,
        monitorClosed:g.monitor.panel.hidden,moved,saved,restored,names:[...names]};
    }""")
    print(result['play'])
    result['win']=p.evaluate("""()=>{
      g.enemyManager.bots.forEach(b=>b.alive=false);
      g.loop(performance.now());
      const duration=g.winUntil-performance.now();
      document.getElementById('skip-win').click();
      const skipped=g.mode;
      g.mode='battle';g.startVictory();
      return [duration,skipped,g.winUntil-performance.now()];
    }""")
    p.wait_for_function("g.mode==='ended'",timeout=26000)
    result['ended']=p.evaluate("g.mode")
    p.evaluate("""()=>{g.enterLobby();const el=document.getElementById('setting-quality');el.value='ultra';el.dispatchEvent(new Event('change'));}""")
    p.reload()
    p.wait_for_function('!!window.__GAME_BOOTED__')
    result['savedQuality']=p.evaluate('game.quality')
    result['errors']=errors
    (out/'gameplay.json').write_text(json.dumps(result,indent=2,ensure_ascii=False))
    print(result['win'],result['ended'],result['savedQuality'],errors)
    a=result['play']
    assert a['travel']>0 and a['drive']>1 and a['first'] and a['third']
    assert a['moved'] and a['restored'] and a['saved']==1 and a['botCount']==35
    assert len(a['names'])>=8 and 'FPS' in a['metrics'] and a['monitorClosed']
    assert result['win'][1]=='ended' and result['savedQuality']=='ultra' and not errors
    browser.close()
