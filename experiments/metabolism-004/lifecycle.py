"""Portable adapter around the actual ToolShed checked build and activation methods.
Only two locally enrolled fixed, pure, synthetic instruments. No network or model.
"""
from pathlib import Path as P
import argparse,base64,hashlib,json,os,shutil,subprocess,tempfile,time,sys
sys.path.insert(0,str(P(__file__).resolve().parent/'native'))
from toolshed import Shed,need
HERE=P(__file__).resolve().parent
NODE=P(shutil.which('node'))
APPFILES={'local-receipt-digest':['run.mjs','instrument.ts','manifest.json','TEACHME.json','USEME.md'],'synthetic-inspection':['run.mjs','inspected.mjs','TEACHME.json','USEME.md','review.json']}
def sha(b):return hashlib.sha256(b).hexdigest()
def jc(x):return json.dumps(x,separators=(',',':'),ensure_ascii=False).encode()
def check_app(app):need(app in APPFILES,'Undeclared fixed instrument')
def shed(root,home,app):
 check_app(app);return Shed(P(home)/app,P(root)/'source'/app,NODE,trusted_catalog=HERE/'locks'/f'{app}.json',app=app,artifact_name='instrument.json',build_output='INSTRUMENT.json')
def discover(root,home,goal):
 # Goal is selected, not arbitrary natural language or a claim of global absence.
 app={'recent-receipts':'local-receipt-digest','synthetic-inspected':'synthetic-inspection'}.get(goal)
 if not app:return {'status':'HOLD_UNDECLARED','goal':goal,'absence_proven':False}
 st=shed(root,home,app).state()
 return {'status':'AVAILABLE' if st['active'] and st['active']['state']=='ready' else 'RECOVERABLE_HELD','app':app,'active':st['active']}
def execute(root,home,app,data):
 s=shed(root,home,app);b=s.artifact()
 pkg=json.loads(b);need(pkg['schema']=='metabolism.checked-instrument/v0' and pkg['app']==app and set(pkg['files'])==set(APPFILES[app]),'Unexpected package')
 raw=jc(data);need(len(raw)<=65536,'Bounded input required')
 with tempfile.TemporaryDirectory(prefix='metabolism-run-') as work:
  t=P(work)
  for n in APPFILES[app]:(t/n).write_bytes(base64.b64decode(pkg['files'][n],validate=True))
  p=subprocess.run([str(NODE),'run.mjs'],input=raw,cwd=t,env={'PATH':str(NODE.parent)+':/usr/bin:/bin','HOME':str(t),'LANG':'C'},capture_output=True,timeout=15)
 if p.returncode:
  err=p.stderr.decode(errors='replace')
  code=next((c for c in ('INPUT_TOO_LARGE','UNKNOWN_INPUT_GRAMMAR','INVALID_INPUT','INVALID_PROJECTED_RECEIPT','SOURCE_PIN_MISMATCH','MANIFEST_MISMATCH') if 'Error: '+c in err),'RUNTIME_HELD')
  return {'status':'HOLD_INPUT_OR_RUNTIME','code':code}
 return {'status':'RETURN','output':json.loads(p.stdout)}
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--capsule',type=P,default=HERE/'capsule');p.add_argument('--home',type=P,required=True)
 s=p.add_subparsers(dest='command',required=True)
 for name in ('status','prepare','admit','execute','withdraw'):
  a=s.add_parser(name);a.add_argument('app',choices=APPFILES)
  if name in ('prepare','admit','withdraw'):a.add_argument('--confirm',action='store_true')
  if name=='admit':a.add_argument('id');a.add_argument('--expected')
  if name=='withdraw':a.add_argument('id')
  if name=='execute':a.add_argument('input',type=P)
 a=s.add_parser('discover');a.add_argument('goal')
 a=p.parse_args()
 if a.command=='discover':res=discover(a.capsule,a.home,a.goal)
 else:
  sh=shed(a.capsule,a.home,a.app)
  if a.command=='status':res=sh.state()
  elif a.command=='prepare':
   need(a.confirm,'Confirm exact local build');res=sh.prepare('001')
  elif a.command=='admit':res=sh.activate(a.id,a.expected,a.confirm)
  elif a.command=='withdraw':res=sh.withdraw(a.id,a.confirm)
  else:
   need(a.input.stat().st_size<=65536,'Input too large');res=execute(a.capsule,a.home,a.app,json.loads(a.input.read_bytes()))
 print(json.dumps(res,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
