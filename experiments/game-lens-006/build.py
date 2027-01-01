from pathlib import Path
import json,re,hashlib
P=Path(__file__).resolve().parent
def esc(s):return re.sub(r'</script',lambda m:'<\\/'+m.group(0)[2:],s,flags=re.I)
def dat(v):return esc(json.dumps(v,ensure_ascii=False,separators=(',',':')))
worlds=[{'label':'The Collective','packet':json.loads((P/'data/collective-world.json').read_text())},{'label':'Beacon Harbor · tutorial','packet':json.loads((P/'data/beacon-world.json').read_text())}]
atlas=json.loads((P/'data/atlas.json').read_text())
fragment='<style>'+(P/'src/style.css').read_text()+'</style><main class="mf" id="mechanic-foundry"></main>'
# exact native modules and source graph from Game Lens 004; scripts already module-scoped
for f in ['donors/lens/idgaf.js','donors/lens/lens.js','src/foundry.js','src/ui.js']:
 fragment+='<script>'+esc((P/f).read_text())+'</script>'
fragment+='<script>MechanicFoundryUI.mount(document.getElementById("mechanic-foundry"),'+dat(worlds)+','+dat(atlas)+')</script>'
html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mechanic Foundry 006</title><style>body{margin:0;background:#142723}</style></head><body>'+fragment+'</body></html>'
(P/'MECHANIC-FOUNDRY-006.html').write_text(html)
# Add a door to exact prior Multiverse 005 without redefining GameLens in the global context.
prior=P/'ancestor/GAME-LENS-005.html'
if not prior.exists():prior=P.parent/'pocket-shrine-005/GAME-LENS-005.html'
if prior.exists():
 old=prior.read_text(); door='<details open style="max-width:850px;margin:auto;color:white"><summary style="font:700 20px system-ui;padding:16px">🧬 Mechanic Foundry · 006</summary>'+fragment+'</details>'
 (P/'GAME-LENS-006.html').write_text(old[:old.rfind('</html>')]+door+'</html>')
