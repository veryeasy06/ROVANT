"""Force slow and unavailable poster responses on an uncached first visit."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
                               args=['--enable-unsafe-swiftshader'])
    for failed in (False,True):
        page=browser.new_page(service_workers='block',viewport={'width':720,'height':405})
        page.set_default_timeout(90000)
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        # Hold boot so the menu cannot replace the screen before the assertions.
        art,boot=[],[]
        page.route('**/arrival.webp',lambda route:art.append(route))
        page.route('**/main.js',lambda route:boot.append(route))
        page.goto(os.getenv('URL','http://127.0.0.1:8080/'),wait_until='commit')
        page.wait_for_selector('#arrival',state='attached')
        page.wait_for_timeout(400)
        assert page.is_visible('.brand-title') and not page.is_visible('#arrival')
        if failed:
            art[0].abort()
            page.wait_for_function("document.getElementById('arrival').complete")
            assert page.is_visible('.brand-title') and not page.is_visible('#arrival')
        else:
            art[0].continue_()
            page.wait_for_selector('#arrival.ready')
            assert page.eval_on_selector('#arrival','img=>img.complete && img.naturalWidth===1672')
            assert not page.is_visible('.brand-title')
        boot[0].continue_()
        page.wait_for_selector('#btn-start-battle')
        page.wait_for_function('window.__GAME_BOOTED__')
        assert not errors,errors
        print('Poster failure fallback OK' if failed else 'Slow poster decoded before reveal')
        page.unroute_all(behavior='wait')
        page.context.close()
    browser.close()
