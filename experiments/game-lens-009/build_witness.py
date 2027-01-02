"""Append a recoverable witness chamber to the exact inherited 008 standalone; also build a tiny dedicated page."""
from pathlib import Path
import re,json,hashlib
ROOT=Path(__file__).resolve().parent
def esc(s):return re.sub(r'</script',lambda m:'<\\/'+m.group(0)[2:],s,flags=re.I)
def script(s):return '<script>'+esc(s)+'</script>'
def data():
    d=ROOT/'data/witness'
    return {k:json.loads((d/f).read_text()) for k,f in [('bundle','FRUIT-WITNESS-CAPSULE.json'),('pin','WITNESS-PIN.json'),('snapshot','FRUIT-WITNESS-GUILD-SNAPSHOT.json')]}
def build(out=None):
    target=Path(out) if out else ROOT
    record=data()
    scripts=''.join(script((ROOT/f).read_text()) for f in ['src/witness.js','src/witness-ui.js'])
    scripts+=script('window.WITNESS_FOUNDRY_DATA='+json.dumps(record,ensure_ascii=False,separators=(',',':'))+'; WitnessFoundryUI.mount(document.getElementById("wf-root"),window.WITNESS_FOUNDRY_DATA);')
    style='<style>'+ (ROOT/'src/witness.css').read_text()+'</style>'
    place='<section id="wf-root" class="wf-wrap"></section>'
    core=''.join(script((ROOT/f).read_text()) for f in ['donors/idgaf.js','src/lens.js','src/genome.js','src/campaign.js','src/multiverse.js'])
    (target/'WITNESS-FOUNDRY-009.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Witness Foundry 009</title><style>body{margin:0;background:#101e23}input{color-scheme:dark}</style>'+style+place+core+scripts+'</html>',encoding='utf8')
    parent=ROOT/'donors/hunt/GAME-LENS-008.html'
    expected=json.loads((ROOT/'evidence/PARENT-PINS.json').read_text())['lens008HtmlSha256']
    if hashlib.sha256(parent.read_bytes()).hexdigest()!=expected:raise ValueError('Exact 008 parent changed')
    s=parent.read_text()
    if s.count('<main id="lens"></main>')!=1 or s.count('</html>')!=1:raise ValueError('Parent shell not recognized')
    s=s.replace('<title>GAME LENS 004</title>','<title>GAME LENS 009 — Witness Foundry</title>',1).replace('<main id="lens"></main>',style+place+'<main id="lens"></main>',1)
    s=s.replace('</html>',scripts+'</html>',1)
    (target/'GAME-LENS-009.html').write_text(s,encoding='utf8')
    (target/'WITNESS-HOME-DATA.json').write_text(json.dumps(record,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
if __name__=='__main__':build()
