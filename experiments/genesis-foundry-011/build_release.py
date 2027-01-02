from pathlib import Path
import subprocess,json
R=Path(__file__).resolve().parent; D=R.parent/'deliver'; D.mkdir(exist_ok=True)
def run(*a):subprocess.run(['node',str(R/'forge-011.cjs'),*map(str,a)],cwd=R,check=True)
run('doctor')
run('workbench',D/'GENESIS-FOUNDRY-011.html')
for n in ['juniper','dry-signal','wet-shelter']:
 run('generate',R/'examples'/f'{n}-seed.json',D/f'{n.upper()}-CAPSULE.json',D/f'{n.upper()}-PROJECT.json')
cap=D/'JUNIPER-CAPSULE.json'
run('rehearse',cap,D/'JUNIPER-COUNCIL.json')
run('seasons',cap,8,D/'JUNIPER-SEASONS.json')
for r in json.loads((R/'parent/WORLD-FORGE-010/registry.json').read_text())['targets']:
 if r['kind']=='html':run('compile',cap,r['id'],D/f'JUNIPER-{r["id"].upper()}.html')
run('compile',D/'DRY-SIGNAL-CAPSULE.json','three',D/'EMBER-RELAY-THREE-MATTER.html','--physics','matter')
run('compile',D/'WET-SHELTER-CAPSULE.json','ink',D/'REED-SHELTER-INK-PLANCK.html','--physics','planck')
run('godot',cap,R.parent/'godot-juniper')
