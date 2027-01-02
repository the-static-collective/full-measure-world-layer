from browser import *
import sys
def selectnext(page,n):
 route=page.evaluate('ForgeGame.getPlan().events')
 e=route[n]
 key=e['seat']+'|'+e['stage']+'|'+e['id']
 page.locator('#targets').select_option(key)
def test():
 with sync_playwright() as p:
  old=Path(os.environ.get('WITNESS_HTML',str(R/'ancestors/MIGRATING-JIG-TABLE-009.html')))
  b,page,errors,net=openpage(p,old)
  page.wait_for_function('window.ExpeditionBridge?.ready()',timeout=10000)
  # Exactly the native 009 cartridge; take two marks and export its actual local journey.
  for i in range(2):
   page.locator('#witness').click();page.wait_for_function(f'ExpeditionBridge.getState().trail.length==={i+1}')
  with page.expect_download() as dw:page.locator('#save').click()
  partial=json.loads(Path(dw.value.path()).read_text())
  for i in range(2,6):
   page.locator('#witness').click();page.wait_for_function(f'ExpeditionBridge.getState().trail.length==={i+1}')
  expected=page.evaluate('ExpeditionBridge.getState()')
  assert not errors and not net,(errors,net);b.close()
  print('Actual Witness 009 export, exact native identity, six-mark reference',flush=True)
  for id in [t['id'] for t in json.loads((R/'registry.json').read_text())['targets'] if t['kind']=='html']:
   b,page,errors,net=openpage(p,R.parent/'lens-cartridges'/f'FORGE-JIG-{id.upper()}.html')
   try:
    page.wait_for_function('window.ForgeGame?.ready()',timeout=12000)
    upload(page,partial);page.wait_for_function('ForgeGame.getState().trail.length===2',timeout=5000)
    # Continue the exact old path, including a real native engine interaction.
    evt=expected['trail'][2];key=evt['seat']+'|'+evt['stage']+'|'+evt['id']
    page.locator('#targets').select_option(key)
    if id=='ink':
     label=page.locator('#targets option:checked').inner_text();page.locator('#stage button').filter(has_text=label).first.click()
    else:
     c=page.locator('#stage canvas').first;bb=c.bounding_box();c.click(position={'x':bb['width']/2,'y':bb['height']/2},timeout=5000)
    page.wait_for_function('ForgeGame.getState().trail.length===3',timeout=5000)
    for i in range(3,6):
     evt=expected['trail'][i];page.locator('#targets').select_option(evt['seat']+'|'+evt['stage']+'|'+evt['id'])
     page.locator('#perform').click();page.wait_for_function(f'ForgeGame.getState().trail.length==={i+1}',timeout=4000)
    assert save(page)==expected,(id,'native divergence');assert page.evaluate('ForgeGame.done()')
    assert not errors and not net,(errors,net);print(id,'native 009 journey replay identical',flush=True)
   finally:b.close()
  (R/'verification/jig-journey.json').write_text(json.dumps(expected,indent=2)+'\n')
if __name__=='__main__':test()
