from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os
R=Path(__file__).resolve().parents[1];D=R.parent/'deliver'
flags=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process']
def openpage(p,f):
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=flags,headless=True)
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
 errors=[];net=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('http**/*',lambda r:(net.append(r.request.url),r.abort()))
 page.goto(f.as_uri());return b,page,errors,net
def upload(page,data):
 page.locator('#load').set_input_files({'name':'journey.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
def save(page):
 with page.expect_download() as dw:page.locator('#save').click()
 return json.loads(Path(dw.value.path()).read_text())
def complete(page,n):
 for _ in range(n):
  a=page.evaluate('ForgeGame.getState().actions.length')
  # Choose the plan's next action rather than the optional detour.
  route=page.evaluate('ForgeGame.getPlan().actions')
  page.locator('#targets').select_option(route[a])
  page.locator('#perform').click();page.wait_for_function(f'ForgeGame.getState().actions.length==={a+1}',timeout=3000)
def check():
 with sync_playwright() as p:
  b,page,errors,net=openpage(p,D/'WORLD-FORGE-010.html')
  page.get_by_text('Project admitted. Choose a target and compile.').wait_for(timeout=10000)
  page.screenshot(path=str(R.parent/'workbench-mobile.png'),full_page=True)
  page.locator('#target').select_option('pixi')
  with page.expect_download() as dw:page.locator('#compile').click()
  download=Path(dw.value.path()).read_bytes()
  assert download==(D/'FORGE-GARDEN-PIXI.html').read_bytes()
  page.locator('#editor').fill('{"schema":"wrong"}');page.locator('#check').click()
  page.get_by_text('Refused:',exact=False).wait_for();assert page.locator('#compile').is_disabled()
  project=json.loads((R/'examples/migrating-jig.json').read_text())
  page.get_by_text('Bind an existing Game Lens recipe',exact=True).click()
  def bindfile(loc,obj):loc.set_input_files({'name':'source.json','mimeType':'application/json','buffer':json.dumps(obj).encode()})
  bindfile(page.locator('#lens-recipe'),project['recipe']);page.locator('#lens-seats input').nth(1).wait_for()
  for k,v in project['worlds'].items():bindfile(page.locator('#lens-seats input[data-seat="'+k+'"]'),v)
  page.locator('#bind-lens').click();page.get_by_text('The Migrating Jig',exact=True).wait_for()
  assert json.loads(page.locator('#editor').input_value())==project
  page.locator('#target').select_option('ink')
  with page.expect_download() as dw:page.locator('#compile').click()
  assert Path(dw.value.path()).read_bytes()==(R.parent/'lens-cartridges/FORGE-JIG-INK.html').read_bytes()
  assert not errors and not net,(errors,net);b.close();print('WORKBENCH: actual in-browser compile is byte-identical to CLI; invalid project refused; separate Lens recipe and source packets bound; native cartridge exported',flush=True)
  partial=None;final=None
  for id in [t['id'] for t in json.loads((R/'registry.json').read_text())['targets'] if t['kind']=='html']:
   b,page,errors,net=openpage(p,D/f'FORGE-GARDEN-{id.upper()}.html')
   try:
    page.wait_for_function('window.ForgeGame?.ready()',timeout=10000)
    print(id,'boot',page.locator('#status').inner_text(),flush=True)
    if partial:
     upload(page,partial);page.wait_for_function('ForgeGame.getState().actions.length===2',timeout=5000)
     bad=json.loads(json.dumps(partial));bad['resources']['wood']=999
     upload(page,bad);page.get_by_text('Import refused:',exact=False).wait_for(timeout=5000);assert page.evaluate('ForgeGame.getState().actions.length')==2
    else:
     complete(page,2);partial=save(page)
    # Native canvas hit path advances the selected legal action.
    page.locator('#targets').select_option('metal')
    if id=='ink':page.locator('#stage button').filter(has_text='Recover spare metal').click()
    else:
     canvas=page.locator('#stage canvas').first;bb=canvas.bounding_box()
     canvas.click(position={'x':bb['width']/2,'y':bb['height']/2},timeout=5000)
    page.wait_for_function('ForgeGame.getState().actions.length===3',timeout=5000)
    complete(page,4)
    s=save(page)
    if final is None: final=s
    else:assert s==final,(id,'divergent state')
    assert page.evaluate('ForgeGame.done()') and page.locator('#count').inner_text()=='7 actions · GOAL COMPLETE'
    if id in ['matter','planck','phaser']:
     r=page.evaluate('ForgeGame.getReceipt()');assert r['hit'] and r['steps']>0,r
     print(id,'physics',r,flush=True)
    assert page.evaluate('JSON.stringify(LensWFC.generate(220100))===JSON.stringify(LensWFC.generate(220100))')
    assert not errors and not net,(errors,net)
    print(id,'PASS seven-event replay identical + pointer + forged state refusal + offline',flush=True)
   except Exception as e:
    print(id,'FAIL',str(e)[:500],page.locator('#status').inner_text(),errors,net,flush=True)
    raise
   finally:b.close()
  (R/'verification'/'garden-journey.json').write_text(json.dumps(final,indent=2)+'\n')
if __name__=='__main__':check()
