"""Browser checks. Run against a local ROVANT server with Python Playwright."""
import os
import sys
from shutil import which
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else "http://localhost:8080/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"), args=["--enable-unsafe-swiftshader"])
    for touch in (True,False):
        page = browser.new_page(viewport={"width":844 if touch else 1024,"height":390 if touch else 576},
                                is_mobile=touch,has_touch=touch)
        page.set_default_timeout(90000)
        errors=[]
        page.on("pageerror",lambda error: errors.append(str(error)))
        page.goto(base)
        page.wait_for_selector("#loading-screen.hidden",state="attached")
        page.wait_for_function("!!navigator.serviceWorker.controller")
        page.context.set_offline(True)
        page.reload()
        page.locator("#btn-settings").click()
        page.get_by_role("button",name="الصوت",exact=True).click()
        page.locator("#opt-music").fill("33")
        page.get_by_role("button",name="التحكم",exact=True).click()
        page.locator("#modal-settings [data-layout]").click()
        page.locator("#pad-size").fill("83")
        for key,x,y in (("btn-fire",300,200),("btn-bag",245,110),("btn-door",370,120)):
            item=page.locator(f'[data-key="{key}"]')
            rect=item.bounding_box()
            page.mouse.move(rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2)
            page.mouse.down()
            page.mouse.move(x,y,steps=4)
            page.mouse.up()
        page.locator("#pad-save").click()
        page.reload()
        page.wait_for_selector("#loading-screen.hidden",state="attached")
        assert page.locator("#opt-music").input_value()=="33"
        assert page.locator("#btn-fire").evaluate("b=>b.style.width")=="83px"
        print("Offline settings restored", "touch" if touch else "desktop")
        start=page.locator("#btn-start-battle")
        start.tap() if touch else start.click()
        page.wait_for_selector("#battle-hud",state="visible")
        page.wait_for_function("document.querySelector('#hud-alive').textContent==='36'")
        bag=page.locator("#btn-bag").bounding_box()
        assert abs(bag["x"]+bag["width"]/2-245)<2 and abs(bag["y"]+bag["height"]/2-110)<2,bag
        assert page.locator("#btn-door").evaluate("b=>Math.abs(parseFloat(b.style.left)+parseFloat(b.style.width)/2-370)<2")
        if touch:
            page.locator("#btn-aim").tap()
            page.locator("#open-atlas").tap()
        else:
            page.keyboard.press("m")
        page.wait_for_selector("#atlas[open]")
        page.locator("#atlas-canvas").click(position={"x":100,"y":120})
        assert "تبعد" in page.locator("#atlas-distance").text_content()
        if os.environ.get("ROVANT_CAPTURE"):
            page.screenshot(path=os.path.join(os.environ["ROVANT_CAPTURE"],f"atlas-{touch}.png"))
        page.locator("#clear-pin").click()
        assert "اختر" in page.locator("#atlas-distance").text_content()
        page.locator("#atlas-close").click()
        page.wait_for_selector("#atlas",state="hidden")
        if not touch:
            page.keyboard.press("F8")
            page.keyboard.press("F2")
            page.wait_for_selector(".rvstudio",state="visible")
        assert not errors,errors
        assert not page.evaluate("window.__GAME_ERRORS__")
        print("Offline match, control positions, atlas and", "touch aim OK" if touch else "editor OK")
        page.context.close()
    browser.close()
