from pathlib import Path
import json,re
P=Path(__file__).parent
d=json.loads((P/'examples/witness/TRIAL.json').read_text());d['policy']=json.loads((P/'examples/policy.json').read_text());d['field']=json.loads((P/'examples/field-board.json').read_text())
esc=lambda s:re.sub('</script','<\\\\/script',s,flags=re.I)
inner='<style>'+ (P/'src/style.css').read_text()+'</style><main id="hunt-root"></main><script id="hunt-data" type="application/json">'+json.dumps(d,ensure_ascii=False).replace('<','\\u003c')+'</script>'+''.join('<script>'+esc((P/'src'/f).read_text())+'</script>' for f in ['hunt.js','ui.js'])
(P/'HUNT-FOUNDRY-008.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hunt Foundry</title><body style="margin:0;background:#152725">'+inner+'</body></html>')
