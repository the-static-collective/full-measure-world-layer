from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parent
def esc(s):return re.sub(r'</script',lambda m:'<\\/'+m.group(0)[2:],s,flags=re.I)
def build(packet=None,out=None):
    if out is None:out=ROOT/'GAME-LENS-004.html'
    worlds=[{'label':'The Collective','packet':packet or json.loads((ROOT/'data/collective-world.json').read_text())}]
    if packet is None:
        for f,label in [('workbench-world.json','Gamebench itself'),('harbor-workspace.json','Harbor source files'),('beacon-world.json','Beacon Harbor · tutorial')]:
            if (ROOT/'data'/f).exists():worlds.append({'label':label,'packet':json.loads((ROOT/'data'/f).read_text())})
    content='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GAME LENS 004</title><style>body{margin:0;background:#121f22;padding:10px;}'+(ROOT/'src/lens.css').read_text()+'</style><main id="lens"></main>'
    for p in ['donors/idgaf.js','src/lens.js','src/genome.js','src/nursery.js','src/campaign.js','src/campaign-ui.js','src/multiverse.js','src/multiverse-ui.js','src/panel.js']:content+='<script>'+esc((ROOT/p).read_text())+'</script>'
    content+='<script>GameLensPanel.mount(document.getElementById("lens"),{worlds:'+esc(json.dumps(worlds,ensure_ascii=False,separators=(',',':')))+'})</script></html>'
    out.write_text(content,encoding='utf-8')
if __name__=='__main__':build()
