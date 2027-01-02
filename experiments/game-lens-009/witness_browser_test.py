from expedition_browser_test import launch,ready
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
R=Path(__file__).resolve().parent;D=R.parent/'deliver'
def download(page,button):
    with page.expect_download() as dw:button.click()
    return json.loads(Path(dw.value.path()).read_text())
def upload(loc,data):
    loc.set_input_files({'name':'transfer.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
def clean(b,errors,network):
    assert not errors,errors
    assert not network,network
    b.close()
def trial():
    with sync_playwright() as p:
        b,page,errors,network=launch(p)
        page.goto((D/'WITNESS-FOUNDRY-009.html').as_uri())
        w=page.locator('#wf-root')
        w.get_by_role('button',name='Verify & open fixture').click()
        w.get_by_text('0/6 inspection marks').wait_for()
        assert w.locator('.wf-portal.locked').count()==1
        for i in range(2):
            w.get_by_role('button',name='Witness selected source').click()
            w.get_by_text(f'{i+1}/6 inspection marks').wait_for()
        partial=download(page,w.get_by_role('button',name='Export private inspection journey'))
        bad=download(page,w.get_by_role('button',name='Export exact witness capsule'))
        bad['report']['result']['materials']['stock']=999999
        upload(w.locator('input[type=file]').nth(0),bad)
        w.get_by_text('Refused:',exact=False).wait_for()
        assert w.get_by_text('2/6 inspection marks').count()==1
        board=download(page,w.get_by_role('button',name='Export native Guild proposal board'))
        snapshot=download(page,w.get_by_role('button',name='Export synthetic Guild rehearsal'))
        proposal=download(page,w.get_by_role('button',name='Export pouch review proposal'))
        assert proposal==json.loads((R/'data/witness/POUCH-CUSTODY-REVIEW.json').read_text())
        for i in range(2,6):
            w.get_by_role('button',name='Witness selected source').click()
            w.get_by_text(f'{i+1}/6 inspection marks').wait_for()
        final=download(page,w.get_by_role('button',name='Export private inspection journey'))
        assert w.get_by_text('Actual inventory added: 0 · Settlement: $0 · Actual people fed: 0').count()==1
        assert w.locator('.wf-portal.complete').count()==2
        clean(b,errors,network)
        print('WITNESS: mobile, six marks, tampered capsule refused; native proposal downloads match',flush=True)
        for adapter,filename in [('phaser','MIGRATING-JIG-STARSHIP-009.html'),('kaplay','MIGRATING-JIG-RUNNER-009.html'),('boardgame','MIGRATING-JIG-TABLE-009.html')]:
            b,page,errors,network=launch(p);page.goto((D/filename).as_uri());ready(page)
            assert page.locator('#stage canvas').count()==1
            upload(page.locator('#load'),partial)
            page.wait_for_function('ExpeditionBridge.getState().trail.length===2')
            canvas=page.locator('#stage canvas');bb=canvas.bounding_box()
            canvas.click(position={'x':bb['width']/2,'y':bb['height']*(.5 if adapter=='boardgame' else 202/250)})
            page.wait_for_function('ExpeditionBridge.getState().trail.length===3')
            for i in range(3,6):
                page.locator('#witness').click()
                page.wait_for_function(f'ExpeditionBridge.getState().trail.length==={i+1}')
            assert page.evaluate('ExpeditionBridge.getState()')==final,(adapter,'divergence')
            assert page.locator('#count').inner_text()=='6 marks · 2/2 worlds crossed'
            if adapter=='phaser':
                assert page.evaluate('ExpeditionBridge.physicsReceipt()')=={'steps':27,'collision':True,'timestep':1/60}
            assert page.evaluate('JSON.stringify(LensWFC.generate(220100))===JSON.stringify(LensWFC.generate(220100))&&!!LensWFC.generate(220100).pixels')
            clean(b,errors,network);print(adapter+' identical six-mark replay; real engine pointer, WFC, no network',flush=True)
        b,page,errors,network=launch(p);page.goto((D/'GAME-LENS-009.html').as_uri())
        w=page.locator('#wf-root');w.get_by_role('button',name='Verify & open fixture').click()
        w.get_by_text('0/6 inspection marks').wait_for()
        # The independent hunt panel is retained inside the combined lens.
        if not page.locator('#hunt-root').is_visible():page.get_by_text('Hunts & Gambits 008',exact=False).first.click()
        h=page.locator('#hunt-root')
        upload(h.locator('input[type=file]'),board)
        h.get_by_text('Imported status, not independently verified',exact=True).wait_for()
        assert 'The Traveling Jig' in h.inner_text()
        upload(h.locator('input[type=file]'),snapshot)
        h.get_by_text('Imported status, not independently verified',exact=True).wait_for()
        assert 'HUMAN' in h.inner_text()
        clean(b,errors,network);print('LENS: actual independent native Guild board and snapshot imports into Hunts & Gambits 008',flush=True)
        b,page,errors,network=launch(p);page.goto((D/'RECLAMATION-HOME-023.html').as_uri())
        page.get_by_role('button',name='Equip the Game Lens').click()
        w=page.locator('#witness-foundry-root')
        w.get_by_role('button',name='Verify & open fixture').click()
        w.get_by_text('0/6 inspection marks').wait_for()
        w.get_by_role('button',name='Witness selected source').click()
        w.get_by_text('1/6 inspection marks').wait_for()
        clean(b,errors,network);print('HOME: mobile Home doorway, 1/6, identical witness, no network',flush=True)
if __name__=='__main__':trial()
