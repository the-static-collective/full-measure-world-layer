from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os
ROOT=Path(__file__).resolve().parent
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  ctx=b.new_context(viewport={'width':430,'height':932},is_mobile=True,device_scale_factor=1,has_touch=True)
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('http://**/*',lambda route:route.abort());page.route('https://**/*',lambda route:route.abort())
  page.goto((ROOT/'GAME-LENS-003.html').as_uri())
  page.get_by_text('94 source objects',exact=False).wait_for()
  page.get_by_role('button',name='free-graph',exact=False).first.click()
  assert page.locator('.gl-rpg h2').inner_text()=='free-graph'
  page.get_by_role('button',name='Keep on my watch list').click()
  page.get_by_role('button',name='Garden',exact=False).click()
  assert '11 actual open questions' in page.locator('.gl-garden h2').inner_text()
  page.screenshot(path=str(ROOT/'GARDEN.png'),full_page=False)
  page.get_by_role('button',name='Space',exact=False).click()
  opts=page.locator('.gl-space').locator('..').locator('.gl-select option').all();target=next(o.get_attribute('value') for o in opts if o.inner_text()=='HUMKIN')
  page.locator('.gl-space').locator('..').locator('.gl-select').select_option(target);page.get_by_role('button',name='Chart route').click();assert page.locator('.gl-station').count()>=2
  page.get_by_role('button',name='Travel to destination').click();assert page.locator('.gl-space h2').inner_text()=='HUMKIN'
  page.get_by_role('button',name='Strategy',exact=False).click();assert page.get_by_text('Instruments and candidates',exact=False).count()>=1
  page.get_by_role('button',name='Gamebench itself').click();page.get_by_text('26 source objects',exact=False).wait_for()
  page.reload();page.get_by_text('26 source objects',exact=False).wait_for()
  page.get_by_role('button',name='Harbor source files').click();page.get_by_text('49 source objects',exact=False).wait_for()
  assert not errors,errors
  print('PASS standalone real Chromium: four lenses, witnessed movement, watch list, route planning, self-workbench, workspace switch and reload.')
  ctx.close()
  ctx=b.new_context(viewport={'width':430,'height':932},is_mobile=True,device_scale_factor=1,has_touch=True)
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('http://**/*',lambda route:route.abort());page.route('https://**/*',lambda route:route.abort())
  page.on('dialog',lambda d:d.accept())
  page.goto((Path(os.environ.get('HOME017_HTML',str(ROOT.parent/'RECLAMATION-HOME-017'/'RECLAMATION-HOME.html')))).as_uri())
  page.get_by_role('button',name='Equip the Game Lens').click();page.get_by_text('94 source objects',exact=False).wait_for()
  page.get_by_role('button',name='Garden',exact=False).click()
  page.get_by_role('button',name='CHAPTER-AS-CARRIER-001',exact=False).first.click()
  page.get_by_role('button',name='Bring this source-backed quest to Home').click()
  data=page.evaluate("JSON.parse(localStorage.getItem('reclamation.nexus/v1'))")
  goal=data['goals'][-1]['workspace'];assert 'CHAPTER-AS-CARRIER-001' in goal['goal'];assert all(t['status']=='candidate' for t in goal['tasks']);assert 'github.com/the-static-collective/WORLDSEED/issues/9' in goal['tasks'][0]['title']
  assert not errors,errors
  print('PASS actual Home browser: explicit source review becomes native candidate quest; no task completed.')
  b.close()
