"""Real Chromium test; isolated profiles, no outbound network, 430px/mobile and desktop."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os
ROOT=Path(__file__).resolve().parent
OUT=Path(os.environ.get('SCREENSHOT_DIR',str(ROOT/'screenshots')))
OUT.mkdir(exist_ok=True)
def boot(browser,url,mobile=True):
    ctx=browser.new_context(viewport={'width':430,'height':932} if mobile else {'width':1280,'height':900},is_mobile=mobile,has_touch=mobile,accept_downloads=True)
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
    p.route('http://**/*',lambda route:route.abort());p.route('https://**/*',lambda route:route.abort())
    p.goto(url);return ctx,p,errors
with sync_playwright() as pw:
    def launch():return pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
    b=launch()
    url=(ROOT/'GAME-LENS-003.html').as_uri()
    ctx,p,errors=boot(b,url)
    c=p.locator('.gl-campaign')
    c.get_by_text('Moonwalk: the world already here',exact=True).first.wait_for()
    p.get_by_role('button',name='Open the Campaign Forge').click()
    c.get_by_text('0 / 3 stages completed locally').wait_for()
    stages=c.locator('.gl-stage').filter(has_not=c.locator('[data-stage]'))
    s1=c.locator('.gl-stage').filter(has_text='Recover the instruments').first
    for _ in range(2):s1.get_by_role('button',name='Examine source').click()
    c.get_by_text('1 / 3 stages completed locally').wait_for()
    s2=c.locator('.gl-stage').filter(has_text='Survey the orchard').first
    for _ in range(2):s2.get_by_role('button',name='Record open work').click()
    c.get_by_text('2 / 3 stages completed locally').wait_for()
    s3=c.locator('.gl-stage').filter(has_text='Cross the known sky').first
    for _ in range(3):s3.get_by_role('button',name='Travel witnessed route').click()
    c.get_by_text('3 / 3 stages completed locally').wait_for()
    p.screenshot(path=str(OUT/'moonwalk-mobile.png'))
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+2')
    p.reload();c.get_by_text('3 / 3 stages completed locally').wait_for()
    c.get_by_text('Search the space of possible games').click()
    c.get_by_role('button',name='Find playable offspring').click()
    c.get_by_text('PLAYABLE_WITNESS',exact=False).first.wait_for()
    c.get_by_text('0 / 3 stages completed locally').wait_for()
    c.get_by_text('Traveling recipe · content identity').click()
    with p.expect_download() as pending:
        c.get_by_role('button',name='Export campaign recipe').click()
    recipe=pending.value.path().read_bytes()
    r=json.loads(recipe);assert r['schema']=='game-lens.campaign/v1'
    assert 'world' not in r and 'marks' not in r and 'trail' not in r
    assert not errors,errors
    ctx.close();b.close();b=launch()
    # Independent profile: use file input, never inherit recipient progress.
    ctx,p,errors=boot(b,url,False);c=p.locator('.gl-campaign');c.get_by_text('Moonwalk: the world already here',exact=True).first.wait_for()
    c.get_by_text('Traveling recipe · content identity').click()
    c.locator('input[type=file]').set_input_files({'name':'campaign.json','mimeType':'application/json','buffer':recipe})
    c.get_by_text('Recipe received; no foreign journey',exact=False).wait_for()
    c.get_by_text('0 / 3 stages completed locally').wait_for()
    c.locator('.gl-scene').scroll_into_view_if_needed()
    p.screenshot(path=str(OUT/'moonwalk-desktop.png'))
    assert not errors,errors
    ctx.close();b.close();b=launch()
    home=Path(os.environ.get('HOME017_HTML',str(ROOT.parent/'RECLAMATION-HOME-017'/'RECLAMATION-HOME.html')))
    ctx,p,errors=boot(b,home.as_uri())
    p.get_by_role('button',name='Equip the Game Lens').click()
    c=p.locator('.gl-campaign');c.get_by_text('Moonwalk: the world already here',exact=True).first.wait_for()
    p.get_by_role('button',name='Open the Campaign Forge').click()
    c.get_by_text('0 / 3 stages completed locally').wait_for()
    c.locator('.gl-stage').filter(has_text='Recover the instruments').first.get_by_role('button',name='Examine source').click()
    c.get_by_text('1/2',exact=False).first.wait_for()
    p.screenshot(path=str(OUT/'moonwalk-home-mobile.png'))
    assert not errors,errors
    print('PASS Chromium: 430px campaign play, prerequisite unlock, reload, search, recipe export, independent desktop recipe import, and actual Home UI source examination. All network loads refused.')
    ctx.close();b.close()
