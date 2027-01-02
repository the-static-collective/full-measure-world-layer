from browser import *
def test():
 with sync_playwright() as p:
  b,page,errors,net=openpage(p,D/'WORLD-FORGE-010.html')
  page.get_by_text('Project admitted. Choose a target and compile.').wait_for()
  page.locator('#target').select_option('three');page.locator('#sidecar').select_option('matter');page.locator('#terrain-seed').fill('420')
  with page.expect_download() as dw:page.locator('#compile').click()
  assert Path(dw.value.path()).read_bytes()==(D/'FORGE-GARDEN-THREE-MATTER.html').read_bytes()
  assert not errors and not net,(errors,net);b.close()
  print('Browser composition bytes match CLI',flush=True)
  expected=json.loads((R/'verification/garden-journey.json').read_text())
  for name,sidecar,seed in [('THREE-MATTER','matter',420),('INK-PLANCK','planck',777),('PIXI-RAPIER','rapier',119)]:
   b,page,errors,net=openpage(p,D/f'FORGE-GARDEN-{name}.html')
   try:
    page.wait_for_function('window.ForgeGame?.ready()',timeout=12000)
    r=page.evaluate('ForgeGame.getSystems()')
    assert r['physics']['hit'] and r['terrain']=={'seed':seed,'generated':True},r
    complete(page,7);assert save(page)==expected
    assert not errors and not net,(errors,net);print(name,'PASS',r,flush=True)
   finally:b.close()
if __name__=='__main__':test()
