#!/usr/bin/env python3
"""Export an offline, exact world-bound multiverse cartridge to a browser engine."""
import argparse,json,hashlib,re,subprocess,html
from pathlib import Path
ROOT=Path(__file__).resolve().parent
D=ROOT/'targets'/'expedition'
def script(s):return '<script>'+re.sub(r'</script',lambda m:'<\\/'+m.group(0)[2:],s,flags=re.I)+'</script>'
def export(engine,recipe,worlds,out):
    out=Path(out)
    if out.exists():raise ValueError('Use a new output filename')
    data=json.loads(subprocess.check_output(['node',str(ROOT/'expedition_cli.cjs'),recipe,*map(str,worlds)],text=True,timeout=60))
    rows=json.loads((D/'ENGINE-LOCK.json').read_text()); engine_file={'phaser':'phaser.js','kaplay':'kaplay.js','boardgame':'boardgame.js'}[engine]
    selected=[r for r in rows if r['file'] in (engine_file,'wfc.js') or engine=='phaser' and r['file']=='rapier.js']
    for r in selected:
        for path,digest in [(r['file'],r['sha256']),(r['license'],r['license_sha256'])]:
            if hashlib.sha256((D/'vendor'/path).read_bytes()).hexdigest()!=digest:raise ValueError('Runtime digest mismatch '+path)
    label={'phaser':'Phaser + Rapier / Starship','kaplay':'KAPLAY / Relic Runner','boardgame':'boardgame.io / Constellation Table'}[engine]
    body='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Constellation Expedition</title>
<style>*{box-sizing:border-box}body{margin:0;background:#101c28;color:#e6eee9;font:16px system-ui,sans-serif}main{max-width:760px;margin:auto;padding:14px}h1{font-size:clamp(26px,6vw,38px);margin:8px 0}h2{font-size:21px;margin:8px 0}.eyebrow{font-size:11px;letter-spacing:.15em;text-transform:uppercase;color:#dfbd81}p{margin:8px 0}.panel{background:#1a2d3a;border:1px solid #47656c;border-radius:16px;padding:14px;margin:10px 0}.controls{display:flex;gap:8px;flex-wrap:wrap}button,select,input{font:inherit;max-width:100%;border:1px solid #567a82;border-radius:10px;padding:10px;color:inherit;background:#294650;min-height:44px}button:not(:disabled){cursor:pointer}button:disabled{opacity:.50}.chosen,#witness{background:#c5a66f;color:#182e36;font-weight:700}select{width:100%}.muted{font-size:13px;color:#acc6c5}#stage{position:relative;width:100%;max-width:360px;margin:10px auto;background:#10242f;border:1px solid #55767b;border-radius:12px;overflow:hidden}#stage canvas{max-width:100%;height:auto!important;display:block;margin:auto}#status{color:#f3daa9;min-height:24px}input[type=number]{width:120px}label{display:block;margin:10px 0}details{font-size:12px;overflow-wrap:anywhere}pre{white-space:pre-wrap}</style>
<main><div class="eyebrow">GAME LENS 004 / THE MULTIVERSE</div><h1>Constellation Expedition</h1><p class="muted">RUNTIME_LABEL · purely local. Terrain is fictional decoration, never a source link.</p><section class="panel"><h2 id="worldname">Admitting worlds…</h2><p id="count">0 marks</p><div class="controls" id="seats"></div><div id="stage"></div><p id="engine-info" class="muted"></p><p id="terrain-status" class="muted"></p><label class="muted">Decorative field seed <input id="seed" type="number" value="220100" min="0" max="4294967295" step="1"></label><select id="targets" aria-label="Witnessed source target" disabled></select><button id="witness" disabled>Witness selected source</button><p id="status" role="status"></p></section><section class="panel"><h2>Travel between engines</h2><p class="muted">A private journey is replayed, not trusted. Only matching recipe and world bindings may cross.</p><div class="controls"><button id="save">Export private journey</button><button id="recipe">Export recipe only</button></div><label>Import matching journey <input type="file" id="load" accept=".json,application/json"></label></section>'''.replace('RUNTIME_LABEL',label)
    body+='<details><summary>Runtime licenses and pins</summary>'
    for r in selected:body+='<h3>'+html.escape(r['package']+' '+r['version'])+'</h3><p>'+html.escape(r['license_note'])+'</p><pre>'+html.escape((D/'vendor'/r['license']).read_text())+'</pre><p>'+html.escape(r['integrity'])+'</p>'
    body+='<details><summary>Other dependency notices</summary><pre>'+html.escape((D/'vendor'/'THIRD-PARTY-NOTICES.txt').read_text())+'</pre></details></details></main>'
    for f in [D/'vendor'/engine_file,D/'vendor'/'wfc.js',*([D/'vendor'/'rapier.js'] if engine=='phaser' else []),ROOT/'donors/idgaf.js',ROOT/'src/lens.js',ROOT/'src/genome.js',ROOT/'src/campaign.js',ROOT/'src/multiverse.js']:body+=script(f.read_text())
    body+=script('window.EXPEDITION_CONFIG='+json.dumps({'engine':engine,'recipe':data['recipe'],'worlds':data['worlds']},ensure_ascii=False,separators=(',',':'))+';')
    body+=script((D/'bridge.js').read_text())+'</html>';out.write_text(body)
    return {'engine':engine,'recipe':data['recipe']['id'],'bindings':data['bindings'],'witness':data['witness']['status'],'marks':len(data['witness']['events']),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'runtimes':selected}
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('engine',choices=['phaser','kaplay','boardgame']);a.add_argument('recipe',help='Recipe file or starter');a.add_argument('worlds',nargs='+');a.add_argument('--output',required=True);v=a.parse_args();print(json.dumps(export(v.engine,v.recipe,v.worlds,v.output),indent=2))
