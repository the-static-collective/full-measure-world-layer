import os,json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).parent.resolve(); old=p/'quiet.html';new=p/'Reclamation-Graphic-Novel.html';errors=[];calls=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 def route(r):
  path=r.request.url;calls.append(path)
  if path=='https://reclamation.test/quiet.html':r.fulfill(status=200,content_type='text/html',body=old.read_text())
  elif path=='https://reclamation.test/Reclamation-Graphic-Novel.html':r.fulfill(status=200,content_type='text/html',body=new.read_text())
  else:r.abort()
 page.route('**/*',route)
 page.goto('https://reclamation.test/quiet.html');page.get_by_role('button',name='Take this on').click();page.locator('#result').fill('Synthetic: care station ready');page.locator('#ready').check();page.get_by_role('button',name='Done',exact=True).click()
 page.goto('https://reclamation.test/Reclamation-Graphic-Novel.html');page.get_by_role('heading',name='Reclamation',exact=True).wait_for();assert page.get_by_text('1 page',exact=False).first.is_visible();assert page.get_by_text('1 ready station',exact=True).first.is_visible();assert page.locator('img').evaluate('(im)=>im.complete && im.naturalWidth>0')
 page.get_by_role('button',name='Discover seed').first.click();page.get_by_role('button',name='Plant this opportunity').click();assert page.get_by_text('New descendant added',exact=False).is_visible();page.get_by_text('DESCENDANT',exact=True).wait_for();page.get_by_role('button',name='Enter',exact=True).last.click();assert page.locator('#action').is_visible();page.locator('#actual').fill('Synthetic: made a station easier');page.locator('#ready').check();page.get_by_role('button',name='★ It happened').click();assert page.get_by_text('A new page appeared!').is_visible();assert page.get_by_text('Synthetic: made a station easier').is_visible()
 page.reload();page.get_by_role('button',name='Comic',exact=True).click();assert page.get_by_text('2 pages written',exact=False).is_visible();assert page.get_by_text('Synthetic: care station ready',exact=False).is_visible();page.get_by_role('button',name='Book',exact=True).click()
 with page.expect_download() as d:page.get_by_role('button',name='Export book',exact=True).click()
 with tempfile.TemporaryDirectory() as td:
  f=Path(td)/'story.json';d.value.save_as(f);x=json.loads(f.read_text());assert len([e for e in x['native']['events'] if e['type']=='complete'])==2;page.locator('#file').set_input_files(f);page.locator('#import').click();assert page.get_by_text('Book restored.').is_visible()
 page.get_by_role('link',name='Open Quiet Mode').click();assert page.get_by_text('Synthetic: made a station easier',exact=False).is_visible();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;assert all(x in ('https://reclamation.test/quiet.html','https://reclamation.test/Reclamation-Graphic-Novel.html') for x in calls),calls;b.close();print('PASS mobile browser: old book shared, picture decoded, new page reveal, descendant quest, cold reload, export/import, Quiet Mode roundtrip, no external requests.')
