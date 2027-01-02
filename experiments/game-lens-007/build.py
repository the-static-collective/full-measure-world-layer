from pathlib import Path
import re,json,html,hashlib
P=Path(__file__).resolve().parent
def esc(s):return re.sub(r'</script',lambda m:'<\\/'+m.group(0)[2:],s,flags=re.I)
def data(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
w=json.loads((P/'GRAFT-STAMP-WITNESS.json').read_text())
src=(P/'donors/held-stamp.mjs').read_text()
assert hashlib.sha256(src.encode()).hexdigest()==w['chosen']['source_sha256'] and w['chosen']['mode']=='move'
root='<style>'+(P/'src/style.css').read_text()+'</style><main id="tessera" class="te"></main><script id="tessera-level" type="application/json">null</script>'
for file in ['donors/idgaf.js','src/chamber.js','src/editor.js']:root+='<script>'+esc((P/file).read_text())+'</script>'
root+='<script>window.TesseraStamp=(()=>{'+esc(src.replace('export function execute','function execute'))+'\nreturn {execute};})();TesseraEditor.mount(document.getElementById("tessera"),{level:JSON.parse(document.getElementById("tessera-level").textContent)});</script>'
standalone='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tessera · Chamber Foundry</title><style>body{margin:0;background:#172b29}</style></head><body>'+root+'</body></html>'
(P/'TESSERA-007.html').write_text(standalone)
prior=P/'ancestor/GAME-LENS-006.html'
if not prior.exists():prior=P.parent/'mechanic-foundry-006/GAME-LENS-006.html'
if prior.exists():
 old=prior.read_text()
 door='<details open style="max-width:1020px;margin:auto;color:white"><summary style="font:700 20px system-ui;padding:16px">◇ Chamber Foundry · 007</summary><script id="tessera-template-json" type="application/json">'+data(standalone)+'</script><script id="tessera-template" type="application/json"></script><script>document.getElementById("tessera-template").textContent=JSON.parse(document.getElementById("tessera-template-json").textContent)</script>'+root+'</details>'
 (P/'GAME-LENS-007.html').write_text(old[:old.rfind('</html>')]+door+'</html>')
