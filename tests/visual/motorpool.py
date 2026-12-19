"""Capture the five field vehicles in their real parking spaces."""
import os
from measure import open_game, sync_playwright, errors, out, boot

with sync_playwright() as pw:
    browser,page=open_game(pw)
    page.evaluate(boot)
    for name in ['Nomad','Royal','Ranger','Atlas','Dune']:
        for angle in ([1,-1] if os.getenv('BOTH') else [1]):
            result=page.evaluate("""([name,angle])=>{
              const v=g.fleet.find(car=>car.name===name),c=g.camera,w=g.world;
              document.querySelector('#battle-hud').classList.add('hidden');
              g.player.rig.root.visible=false;
              v.enter(g.player);
              if(g.player.seatActor?.root.parent!==v.mesh)throw Error('Driver pose missing');
              v.mesh.updateMatrixWorld(true);
              const offset=v.position.clone().set(4.29,1.81,-5.55*angle).multiplyScalar(v.model[1]/4.7);
              c.position.copy(v.mesh.localToWorld(offset));
              c.lookAt(v.position.x,v.position.y+v.model[2]*.56,v.position.z);
              c.fov=33;c.updateProjectionMatrix();
              for(const car of g.fleet)car.setDistance(c.position.distanceToSquared(car.position));
              for(let i=0;i<14;i++)w.updateStreaming(c.position,true);
              r.render(g.scene,c);syncGPU();
              v.exit(g.player);
              if(g.player.inVehicle||g.player.seatActor.root.visible)throw Error('Driver exit failed');
              return [v.wheels.length,v.close,gl.getError(),loss];
            }""",[name,angle])
            print(name,angle,result,flush=True)
            assert result==[6 if name=='Royal' else 4,True,0,0]
            page.screenshot(path=out/(name+('-rear' if angle<0 else '')+'.png'))
    assert not errors,errors
    browser.close()
