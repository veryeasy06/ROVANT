"""Use the same local server and arguments as gameplay.py."""
from measure import open_game, sync_playwright, errors, out

with sync_playwright() as pw:
    browser, page = open_game(pw)
    page.screenshot(path=out/'lobby.png')
    page.locator('[data-set="1"]').tap()
    page.locator('#btn-characters').tap()
    page.locator('[data-part="1"][data-swatch="5"]').tap()
    page.locator('[data-print="2"]').tap()
    page.locator('[data-extra="glasses"]').tap()
    page.locator('#btn-role').tap()
    page.locator('#characters-grid .select-card').nth(2).tap()
    expected = page.evaluate('game.selectedCharacter.outfit')
    assert expected['colors'][1]=='#8f3832' and expected['print']==2
    assert not expected['glasses'] and expected['vest']
    assert page.evaluate("game.selectedCharacter.id==='hunter' && game.selectedCharacter.speedBonus===1.12")
    page.reload()
    page.wait_for_function('!!window.__GAME_BOOTED__')
    assert page.evaluate('game.selectedCharacter.outfit')==expected
    page.locator('#btn-characters').tap()
    page.locator('#inspect').tap()
    page.evaluate("""()=>{
      for (let i=1;i<9;i++)game.lobby.draw(100*i);
      game.renderer.render(game.scene,game.camera);
    }""")
    page.screenshot(path=out/'outfit.png')
    result=page.evaluate("""()=>{
      const g=game, kit=g.lobbyRig.body.material;
      g.prepareBattle();
      const s={uniforms:{},vertexShader:'',fragmentShader:''};
      const body=g.player.rig.body;
      body.material.onBeforeCompile(s);
      return [g.camera.view?.enabled,body.geometry.attributes._garment.count,
        s.uniforms.fabric.value[1].getHexString(),s.uniforms.printType.value,
        body.material!==kit,g.enemyManager.bots.length];
    }""")
    assert result==[False,14894,'8f3832',2,True,35],result
    assert not errors,errors
    print('Wardrobe, specialization, reload and battle transfer passed',result)
    browser.close()
