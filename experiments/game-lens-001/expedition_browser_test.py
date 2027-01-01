from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
ROOT=Path(__file__).resolve().parent
DELIVER=ROOT.parent/'deliver'
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process']
def launch(p):
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=FLAGS,headless=True)
    page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True)
    errors=[];network=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('http**/*',lambda route:(network.append(route.request.url),route.abort()))
    return b,page,errors,network
def ready(page):page.wait_for_function('window.ExpeditionBridge?.ready()===true',timeout=15000)
def trial():
    with sync_playwright() as p:
        b,page,errors,network=launch(p);page.goto((ROOT/'GAME-LENS-004.html').as_uri());page.get_by_text('Open the Multiverse',exact=False).click();page.get_by_text('The Two Skies',exact=True).wait_for()
        world_select=page.locator('.gl-multiverse-inner .gl-seat select')
        world_select.nth(0).select_option(label=next(x for x in world_select.nth(0).locator('option').all_text_contents() if 'The Collective' in x))
        world_select.nth(1).select_option(label=next(x for x in world_select.nth(1).locator('option').all_text_contents() if 'Beacon Harbor' in x))
        page.get_by_role('button',name='Bind worlds / resume expedition').click();page.get_by_text('Distinct local worlds bound.',exact=False).wait_for();assert page.get_by_text('1/2 worlds crossed',exact=False).count()==0
        page.get_by_role('button',name='Check constructive route').click();page.get_by_text('PLAYABLE_WITNESS · 4 witnessed marks').wait_for()
        for i in range(4):page.get_by_role('button',name='Witness selected source').click()
        page.get_by_text('Expedition complete. The source worlds remain independent.').wait_for();assert not errors,errors;assert not network,network
        page.locator('.gl-multiverse').scroll_into_view_if_needed()
        page.screenshot(path=str(ROOT.parent/'multiverse-mobile.png'),full_page=False)
        with page.expect_download() as dw:
            page.get_by_role('button',name='Export expedition recipe').click()
        recipe_path=Path(dw.value.path());recipe_bytes=recipe_path.read_bytes()
        assert b'packet_id' not in recipe_bytes and b'bindings' not in recipe_bytes
        b.close();print('LENS mobile: 4 witnessed marks, two worlds, no network',flush=True)
        # Fresh receiver imports recipe, binds the identities in reverse, starts at zero.
        b,page,errors,network=launch(p);page.goto((ROOT/'GAME-LENS-004.html').as_uri());page.get_by_text('Open the Multiverse',exact=False).click();page.get_by_text('The Two Skies',exact=True).wait_for()
        page.locator('.gl-multiverse-inner input[type=file]').nth(0).set_input_files({'name':'transferred.json','mimeType':'application/json','buffer':recipe_bytes})
        page.get_by_text('Recipe checked. Bind local worlds to begin.').wait_for()
        sel=page.locator('.gl-multiverse-inner .gl-seat select')
        sel.nth(0).select_option(label=next(x for x in sel.nth(0).locator('option').all_text_contents() if 'Beacon Harbor' in x))
        sel.nth(1).select_option(label=next(x for x in sel.nth(1).locator('option').all_text_contents() if 'The Collective' in x))
        page.get_by_role('button',name='Bind worlds / resume expedition').click()
        page.get_by_text('0 local marks · 0/2 worlds crossed').wait_for()
        assert not errors,errors;assert not network,network;b.close();print('Fresh recipient: actual recipe download / import, reversed binding, zero transferred marks',flush=True)
        partial=None;final=None
        for adapter,filename in [('phaser','CONSTELLATION-PHASER-004.html'),('kaplay','CONSTELLATION-KAPLAY-004.html'),('boardgame','CONSTELLATION-TABLE-004.html')]:
            b,page,errors,network=launch(p);page.goto((DELIVER/filename).as_uri());ready(page)
            page.wait_for_timeout(300);print(adapter,'boot',page.locator('#terrain-status').inner_text(),flush=True)
            assert 'generated' in page.locator('#terrain-status').inner_text(),page.locator('#terrain-status').inner_text()
            assert page.locator('#stage canvas').count()==1
            page.screenshot(path=str(ROOT.parent/(adapter+'-initial-mobile.png')))
            assert page.evaluate('ExpeditionBridge.plan().status')=='PLAYABLE_WITNESS'
            if partial:
                page.locator('#load').set_input_files({'name':'journey.json','mimeType':'application/json','buffer':json.dumps(partial).encode()})
                page.wait_for_function('ExpeditionBridge.getState().trail.length===2')
                bad=json.loads(json.dumps(partial));bad['worlds']['w2']['marks']['s1'].append(bad['trail'][0]['id'])
                page.locator('#load').set_input_files({'name':'forged.json','mimeType':'application/json','buffer':json.dumps(bad).encode()})
                page.get_by_text('Import refused:',exact=False).wait_for()
                assert page.evaluate('ExpeditionBridge.getState().trail.length')==2
            else:
                canvas=page.locator('#stage canvas');bb=canvas.bounding_box()
                canvas.click(position={'x':bb['width']/2,'y':bb['height']*202/250})
                page.wait_for_function('ExpeditionBridge.getState().trail.length===1')
                page.locator('#witness').click();page.wait_for_function('ExpeditionBridge.getState().trail.length===2')
                with page.expect_download() as dl:
                    page.locator('#save').click()
                partial=json.loads(Path(dl.value.path()).read_text())
                assert len(partial['trail'])==2
            # Canvas click exercises real engine pointer handlers; DOM input is accessible alternative.
            canvas=page.locator('#stage canvas');bb=canvas.bounding_box()
            canvas.click(position={'x':bb['width']/2,'y':bb['height']*(.5 if adapter=='boardgame' else 202/250)})
            page.wait_for_function('ExpeditionBridge.getState().trail.length===3')
            page.locator('#witness').click();page.wait_for_function('ExpeditionBridge.getState().trail.length===4')
            state=page.evaluate('ExpeditionBridge.getState()')
            if final:assert state==final,(adapter,'cross-engine divergence')
            else:final=state
            assert page.locator('#count').inner_text()=='4 marks · 2/2 worlds crossed'
            if adapter=='phaser':
                receipt=page.evaluate('ExpeditionBridge.physicsReceipt()')
                assert receipt=={'steps':27,'collision':True,'timestep':1/60},receipt
                print('Rapier: native Wasm fixed-step sensor contact in 27 steps',flush=True)
                repeat=page.evaluate('(()=>{let f=LensPhysics.flight(),r;while(!(r=f.tick()).done){}return r})()')
                assert repeat['steps']==27 and repeat['hit']
            assert page.evaluate('JSON.stringify(LensWFC.generate(220100))===JSON.stringify(LensWFC.generate(220100))&&!!LensWFC.generate(220100).pixels')
            assert not errors,errors;assert not network,network
            page.screenshot(path=str(ROOT.parent/(adapter+'-mobile.png')))
            b.close();print(adapter,'COMPLETE: identical 4-event journey; zero unexpected page errors or network',flush=True)
        (ROOT.parent/'cross-engine-journey.json').write_text(json.dumps(final,indent=2)+'\n')
        home=Path(os.environ.get('HOME018_HTML',str(ROOT.parent/'RECLAMATION-HOME-018/RECLAMATION-HOME.html')))
        if home.exists():
            b,page,errors,network=launch(p);page.goto(home.as_uri());page.get_by_role('button',name='Equip the Game Lens').click();page.get_by_text('Open the Multiverse',exact=False).click();page.get_by_text('The Two Skies',exact=True).wait_for()
            sel=page.locator('.gl-multiverse-inner .gl-seat select')
            sel.nth(0).select_option(label=next(x for x in sel.nth(0).locator('option').all_text_contents() if 'The Collective' in x));sel.nth(1).select_option(label=next(x for x in sel.nth(1).locator('option').all_text_contents() if 'Beacon Harbor' in x))
            page.get_by_role('button',name='Bind worlds / resume expedition').click();page.get_by_text('0 local marks · 0/2 worlds crossed').wait_for()
            page.locator('.gl-multiverse').get_by_role('button',name='Witness selected source').click();page.get_by_text('1 local marks · 0/2 worlds crossed').wait_for()
            assert not errors,errors;assert not network,network;b.close();print('HOME 018 mobile: real Home doorway / bind / mark, no network',flush=True)
if __name__=='__main__':trial()
