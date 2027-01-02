"""Build pinned native instrument packages without executing install scripts."""
from pathlib import Path
import json,hashlib,subprocess,shutil,sys,tempfile,os
R=Path(__file__).resolve().parent; D=Path(sys.argv[1] if len(sys.argv)>1 else R/'dependency-lock').resolve()
V=R/'vendor'; V.mkdir(exist_ok=True); lock=json.loads((D/'package-lock.json').read_text())
names=['simplex-noise','delaunator','graphology','graphology-shortest-path','xstate','yjs','esbuild']
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
with tempfile.TemporaryDirectory() as x:
 o=Path(x)
 for mode,fmt,f,extra in [('browser','iife','instruments.js',['--global-name=GenesisPackages']),('node','cjs','instruments.cjs',[])]:
  subprocess.run([str(D/'node_modules/.bin/esbuild'),str(R/'vendor-entry.mjs'),'--bundle','--minify','--legal-comments=inline','--platform='+mode,'--format='+fmt,*extra,'--outfile='+str(o/f)],env={**os.environ,'NODE_PATH':str(D/'node_modules')},check=True)
 records=[]
 for n in names:
  p=D/'node_modules'/n; m=json.loads((p/'package.json').read_text()); k=lock['packages']['node_modules/'+n];assert m['version']==k['version']
  records.append({'package':n,'version':m['version'],'license':m.get('license'),'integrity':k['integrity'],'resolved':k['resolved']})
 notices=[]
 for key in sorted(lock['packages']):
  p=D/key
  if not key or not (p/'package.json').exists():continue
  m=json.loads((p/'package.json').read_text());notices.append('\n===== '+m.get('name','?')+' '+m.get('version','?')+' · '+str(m.get('license','?'))+' =====')
  for f in sorted(p.iterdir()):
   if f.is_file() and f.name.lower().startswith(('license','copying','copyright','notice')):notices.append(f.read_text(errors='replace'))
 (o/'NOTICES.txt').write_text('\n'.join(notices))
 result={'schema':'genesis.vendor-lock/v1','packages':records,'files':{f.name:sha(f) for f in sorted(o.iterdir())}}
 if (V/'LOCK.json').exists() and json.loads((V/'LOCK.json').read_text())!=result:raise SystemExit('Pinned vendor rebuild differs; existing bundles preserved')
 (o/'LOCK.json').write_text(json.dumps(result,indent=2)+'\n')
 for f in o.iterdir():shutil.copyfile(f,V/f.name)
