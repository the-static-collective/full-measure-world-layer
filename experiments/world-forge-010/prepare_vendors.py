"""Recover pinned browser runtime bundles from npm. No dependency scripts run."""
from pathlib import Path
import json,sys,hashlib,subprocess,shutil,tempfile
R=Path(__file__).resolve().parent
D=Path(sys.argv[1] if len(sys.argv)>1 else R/'dependency-lock').resolve()
N=D/'node_modules'; final=R/'vendor'; final.mkdir(exist_ok=True); temp=tempfile.TemporaryDirectory(prefix='forge-vendors-'); V=Path(temp.name)
lock=json.loads((D/'package-lock.json').read_text())
specs={'pixi':('pixi.js','pixi.js/dist/pixi.min.js'),'three':('three',None),'matter':('matter-js','matter-js/build/matter.min.js'),'rot':('rot-js','rot-js/dist/rot.min.js'),'kontra':('kontra','kontra/kontra.min.js'),'planck':('planck','planck/dist/planck.min.js'),'littlejs':('littlejsengine',None),'ink':('inkjs','inkjs/dist/ink-full.js'),'excalibur':('excalibur',None),'melon':('melonjs',None)}
manifest={}
for target,(name,src) in specs.items():
 p=N/name;m=json.loads((p/'package.json').read_text());l=lock['packages']['node_modules/'+name];assert m['version']==l['version']
 out=V/(target+'.js')
 if src:shutil.copyfile(N/src,out)
 else:
  entry='export * from '+json.dumps(name)+';'
  subprocess.run([str(N/'.bin/esbuild'),'--bundle','--platform=browser','--format=iife','--global-name=ForgeVendor','--minify','--legal-comments=inline','--loader=js','--sourcefile='+target+'-entry.js','--outfile='+str(out)],cwd=D,input=entry,text=True,check=True)
 manifest[target]={'package':name,'version':m['version'],'license':m['license'],'integrity':l['integrity'],'source':l['resolved'],'file':out.name,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
notices=[]
for key,info in sorted(lock['packages'].items()):
 if not key:continue
 p=D/key
 if not (p/'package.json').exists():continue
 meta=json.loads((p/'package.json').read_text())
 notices.append('\n===== '+meta['name']+' '+meta['version']+' · '+str(meta.get('license','unspecified'))+' =====')
 for f in sorted(p.iterdir()):
  if f.is_file() and f.name.lower().startswith(('license','copying','copyright','notice')):
   notices.append(f.read_text(errors='replace'))
(V/'NEW-THIRD-PARTY-NOTICES.txt').write_text('\n'.join(notices))
(V/'NEW-LOCK.json').write_text(json.dumps(manifest,indent=2)+'\n')

expected=final/'NEW-LOCK.json'
if expected.exists() and json.loads(expected.read_text())!=manifest:
 raise SystemExit('Rebuilt libraries differ from the pinned lock; existing vendor files were not changed')
for f in sorted(V.iterdir()):shutil.copyfile(f,final/f.name)
temp.cleanup()
