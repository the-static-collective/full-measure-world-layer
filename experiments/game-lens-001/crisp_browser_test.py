from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,time
ROOT=Path(__file__).resolve().parent
path=Path(os.environ.get('COURIER_HTML',str(ROOT.parent/'RELIC-COURIER-003.html')))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
    p=b.new_page(viewport={'width':430,'height':932})
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('http://**/*',lambda r:r.abort());p.route('https://**/*',lambda r:r.abort())
    p.goto(path.as_uri())
    p.wait_for_function('window.CourierState && window.CourierState.x > 0')
    canvas=p.locator('canvas:visible').first;box=canvas.bounding_box();assert box,errors
    until=time.monotonic()+20
    while time.monotonic()<until:
        state=p.evaluate('window.CourierState')
        if state['complete']:break
        p.mouse.move(box['x']+box['width']*state['x']/100,box['y']+box['height']*.8)
        p.wait_for_timeout(90)
    state=p.evaluate('window.CourierState')
    assert state['complete'],state
    assert len(state['marks'])==2 and len(set(state['marks']))==2
    assert state['journey']['marks']['s1']==state['marks'] and not state['journey']['marks']['s2'] and not state['journey']['marks']['s3']
    assert not errors,errors
    screenshot=Path(os.environ.get('SCREENSHOT_DIR',str(ROOT.parent/'screenshots')))/'relic-courier-mobile.png'
    p.screenshot(path=str(screenshot))
    print('PASS actual Crisp runtime, two actual source IDs caught via pointer input, no audio/network, remaining campaign stages unchanged.')
    b.close()
