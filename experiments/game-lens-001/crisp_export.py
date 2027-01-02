#!/usr/bin/env python3
"""One collect-stage microgame export from a validated source world and recipe."""
import argparse,json,hashlib,subprocess,re
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def export(world,output,recipe=None):
    world=Path(world).resolve(strict=True);out=Path(output).resolve()
    if out.exists():raise ValueError("Use a new output filename")
    cmd=['node',str(ROOT/'campaign_cli.cjs'),str(world)]
    if recipe:cmd.append(str(Path(recipe).resolve(strict=True)))
    bundle=json.loads(subprocess.check_output(cmd,text=True,timeout=60))
    d=ROOT/'targets'/'crisp';lock=json.loads((d/'SOURCE-LOCK.json').read_text());raw=(d/'bundle.js').read_bytes()
    expected='dcd691df35c1b1ad7fdef449aa8f9b6bd8fc189ba39db782138df034d4ebcb63'
    if hashlib.sha256(raw).hexdigest()!=expected or lock['revision']!='4df7621bdacd97e6f66ce481902d2188d02b9930':raise ValueError('Crisp source pin changed')
    def script(s):return '<script>'+re.sub(r'</script',lambda m:'<\\/'+m.group(0)[2:],s,flags=re.I)+'</script>'
    s='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relic Courier · Game Lens 003</title><body>'
    s+='<!-- Crisp Game Lib upstream MIT notice\n'+(d/'LICENSE.txt').read_text()+'\nSource: '+lock['source_url']+' @ '+lock['revision']+' -->'
    for f in [d/'bundle.js',ROOT/'donors/idgaf.js',ROOT/'src/lens.js',ROOT/'src/genome.js',ROOT/'src/campaign.js']:s+=script(f.read_text())
    s+=script('window.COURIER_WORLD='+world.read_text()+';window.COURIER_RECIPE='+json.dumps(bundle['recipe'],ensure_ascii=False)+';')
    s+=script((d/'courier.js').read_text())+'</body></html>'
    out.write_text(s)
    return {'engine':'Crisp Game Lib','pin':lock['revision'],'world':bundle['expected']['world'],'recipe':bundle['recipe']['id'],'scope':'one independent collect stage, no source mutation, no audio','sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('packet');a.add_argument('--recipe');a.add_argument('--output',required=True);v=a.parse_args();print(json.dumps(export(v.packet,v.output,v.recipe),indent=2))
