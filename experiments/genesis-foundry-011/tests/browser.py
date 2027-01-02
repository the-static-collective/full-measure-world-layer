from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
R=Path(__file__).resolve().parents[1];D=R.parent/'deliver'
flags=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process']
def launch(p,f):
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=flags,headless=True)
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 errors=[];net=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('http**/*',lambda r:(net.append(r.request.url),r.abort()));page.goto(f.as_uri())
 return b,page,errors,net
def check(b,e,n):
 assert not e,e
 assert not n,n
 b.close()
def upload(page,id,data):
 page.locator(id).set_input_files({'name':'transfer.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
def download(page,id):
 with page.expect_download() as d:page.locator(id).click()
 return Path(d.value.path()).read_bytes()
def lab_ready(page):
 page.wait_for_function('window.GenesisLab?.ready()',timeout=15000)
def finish(page,plan,start):
 for i in range(start,len(plan)):
  page.locator('#targets').select_option(plan[i]);page.locator('#perform').click()
  page.wait_for_function(f'ForgeGame.getState().actions.length==={i+1}',timeout=5000)
def test():
 with sync_playwright() as p:
  cap=json.loads((D/'JUNIPER-CAPSULE.json').read_text());route=cap['route']
  # Two independent browsers each author a same-base proposal, then a third merges the actual downloads.
  props=[]
  for actor in ['scout','mender']:
   b,page,e,n=launch(p,D/'GENESIS-FOUNDRY-011.html');lab_ready(page)
   assert page.evaluate('GenesisLab.getCapsule()')==cap,'Node/browser seed mismatch'
   page.locator('#actor').select_option(actor);page.locator('#propose').click();lab_ready(page)
   props.append(json.loads(download(page,'#save-proposals')))
   check(b,e,n)
  b,page,e,n=launch(p,D/'GENESIS-FOUNDRY-011.html');lab_ready(page)
  for pr in props:
   upload(page,'#load-proposals',pr);lab_ready(page)
  assert len(page.evaluate('GenesisLab.getPending()'))==2
  page.locator('#adjudicate').click();lab_ready(page)
  assert page.evaluate('GenesisLab.getState().actions')==['survey']
  assert '1 accepted · 1 refused' in page.locator('#council-status').inner_text()
  assert 'CONFLICT_OR_ALREADY_COMPLETED' in page.locator('#council-report').inner_text()
  # Same downloaded proposal after the head changes must be refused.
  upload(page,'#load-proposals',props[0]);lab_ready(page);page.locator('#adjudicate').click();lab_ready(page)
  assert 'STALE_BASE' in page.locator('#council-report').inner_text()
  page.locator('#action-select').select_option(route[1]);page.locator('#perform').click();lab_ready(page)
  partial=json.loads(download(page,'#save-journey'));assert partial['actions']==route[:2]
  page.locator('#run-seasons').click();lab_ready(page)
  assert json.loads(download(page,'#save-seasons'))==json.loads((D/'JUNIPER-SEASONS.json').read_text())
  assert page.evaluate('GenesisLab.getState()')==partial
  page.locator('#rehearse').click();lab_ready(page)
  assert page.evaluate('GenesisLab.getRehearsal().status')=='COMPLETE'
  assert page.evaluate('GenesisLab.getState()')==partial
  page.locator('#adopt').click();lab_ready(page);assert 'GOAL COMPLETE' in page.locator('#progress').inner_text()
  # Import the partial journey again; forged counters are refused without replacing it.
  upload(page,'#load-journey',partial);lab_ready(page)
  bad=json.loads(json.dumps(partial));bad['resources']['wood']=999
  upload(page,'#load-journey',bad);lab_ready(page);assert page.evaluate('GenesisLab.getState()')==partial
  # Browser compile exact bytes; test template and downloaded capsule.
  page.locator('#target').select_option('pixi');assert download(page,'#compile')==(D/'JUNIPER-PIXI.html').read_bytes()
  assert json.loads(download(page,'#save-cap'))==cap
  # Tampered capsule refused, original remains admitted.
  bad=json.loads(json.dumps(cap));bad['geography']['terrain'][0]['elevation']=999
  upload(page,'#load-cap',bad);lab_ready(page);assert page.evaluate('GenesisLab.getCapsule()')==cap
  # Change actual generation controls and compare to a CLI-issued variant.
  v=json.loads((D/'DRY-SIGNAL-CAPSULE.json').read_text())
  page.locator('#world-name').fill(v['spec']['name']);page.locator('#seed').fill(str(v['spec']['seed']))
  for k in ['siteCount','climate','mission','abundance','roads','tone']:page.locator('#'+k).select_option(str(v['spec'][k]))
  page.locator('#generate').click();lab_ready(page);assert page.evaluate('GenesisLab.getCapsule()')==v
  # Screenshot for private visual inspection.
  page.screenshot(path=str(R.parent/'lab-mobile.png'),full_page=True)
  check(b,e,n)
  print('WORKBENCH: independent proposal downloads merged, conflicting/stale refused; season and rehearsal independent; actual browser/CLI compilation and two seed capsules byte-equal; tampered input refused',flush=True)
  expected=None
  target_ids=[t['id'] for t in json.loads((R/'parent/WORLD-FORGE-010/registry.json').read_text())['targets'] if t['kind']=='html']
  for id in target_ids:
   b,page,e,n=launch(p,D/f'JUNIPER-{id.upper()}.html')
   try:
    page.wait_for_function('window.ForgeGame?.ready()',timeout=15000)
    page.get_by_text('Virtual conservation checked.',exact=False).wait_for(timeout=15000)
    upload(page,'#load',partial);page.wait_for_function('ForgeGame.getState().actions.length===2',timeout=6000)
    page.locator('#targets').select_option(route[2])
    if id=='ink':
     label=page.locator('#targets option:checked').inner_text();page.locator('#stage button').filter(has_text=label).first.click()
    else:
     c=page.locator('#stage canvas').first;bb=c.bounding_box();c.click(position={'x':bb['width']/2,'y':bb['height']/2},timeout=6000)
    page.wait_for_function('ForgeGame.getState().actions.length===3',timeout=6000)
    finish(page,route,3)
    final=json.loads(download(page,'#save'));assert final['actions']==route and page.evaluate('ForgeGame.done()')
    if expected is None:expected=final
    else:assert final==expected
    assert page.locator('#genesis-map').evaluate('e=>e.width===720')
    page.get_by_text('Virtual conservation checked.',exact=False).wait_for()
    assert json.loads(download(page,'#genesis-export'))==cap
    assert not e and not n,(e,n);print(id,'PASS exact generated journey; geography ledger overlay; real engine input',flush=True)
   except Exception as err:
    print(id,'FAIL',str(err)[:500],page.locator('#status').inner_text(),e,n,flush=True);raise
   finally:b.close()
  (R/'verification'/'browser-journey.json').write_text(json.dumps(expected,indent=2)+'\n')
  for f,expect in [('EMBER-RELAY-THREE-MATTER.html','DRY-SIGNAL'),('REED-SHELTER-INK-PLANCK.html','WET-SHELTER')]:
   b,page,e,n=launch(p,D/f);page.wait_for_function('window.ForgeGame?.ready()',timeout=15000);page.get_by_text('Virtual conservation checked.',exact=False).wait_for(timeout=15000)
   q=json.loads((D/(expect+'-CAPSULE.json')).read_text());finish(page,q['route'],0);assert page.evaluate('ForgeGame.done()')
   assert page.evaluate('ForgeGame.getSystems().physics.hit') is True
   assert not e and not n,(e,n);b.close();print(f,'PASS generated alternative mission + physics',flush=True)
if __name__=='__main__':test()
