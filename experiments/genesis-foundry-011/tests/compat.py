from browser import *
def test():
 with sync_playwright() as p:
  cap=json.loads((D/'JUNIPER-CAPSULE.json').read_text());b,page,e,n=launch(p,R.parent/'parent-010-juniper.html')
  page.wait_for_function('window.ForgeGame?.ready()',timeout=12000)
  final=json.loads((R/'verification/browser-journey.json').read_text())
  upload(page,'#load',final);page.wait_for_function('ForgeGame.done()',timeout=5000)
  assert json.loads(download(page,'#save'))==final
  check(b,e,n)
  native=json.loads((R.parent/'godot-juniper/expected.json').read_text())
  assert native==final
  print('PASS unmodified 010 browser imports generated journey; independent Godot expected state matches',flush=True)
if __name__=='__main__':test()
