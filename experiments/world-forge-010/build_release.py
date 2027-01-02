"""Compile the entire offline 010 release from pinned sources."""
from pathlib import Path
import json,subprocess
R=Path(__file__).resolve().parent
D=R.parent/'deliver'; L=R.parent/'lens-cartridges'
D.mkdir(exist_ok=True); L.mkdir(exist_ok=True)
def call(*a):subprocess.run(['node',str(R/'forge.cjs'),*map(str,a)],cwd=R,check=True)
call('workbench',D/'WORLD-FORGE-010.html')
for t in json.loads((R/'registry.json').read_text())['targets']:
 if t['kind']!='html':continue
 x=t['id']
 call('compile',R/'examples/garden.json',x,D/f'FORGE-GARDEN-{x.upper()}.html')
 call('compile',R/'examples/migrating-jig.json',x,L/f'FORGE-JIG-{x.upper()}.html')
for target,sidecar,seed in [('three','matter',420),('ink','planck',777),('pixi','rapier',119)]:
 call('compile',R/'examples/garden.json',target,D/f'FORGE-GARDEN-{target.upper()}-{sidecar.upper()}.html','--physics',sidecar,'--seed',seed)
call('godot',R/'examples/garden.json',R.parent/'godot-garden')
