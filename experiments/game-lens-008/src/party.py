"""Read-only gambit proposal planner and local-only synthetic Guild trial."""
import argparse,hashlib,json,sys,shutil,tempfile,subprocess,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'donors'))
from guild import Guild, initial, frontier
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False)
def sha(b):return hashlib.sha256(b).hexdigest()
RULES={'boss','unlock','cheap','any'}
def validate(p):
 if set(p)!={'schema','party','max_effort'} or p['schema']!='hunt-party/v1' or type(p['max_effort']) is not int or not 1<=p['max_effort']<=5:raise ValueError('policy shape')
 if not isinstance(p['party'],list) or not 1<=len(p['party'])<=8:raise ValueError('party bounds')
 ids=set()
 for a in p['party']:
  if set(a)!={'id','skill','rules'} or not all(isinstance(a[k],str) and 1<=len(a[k])<=64 for k in ['id','skill']) or a['id'] in ids:raise ValueError('party identity')
  ids.add(a['id'])
  if not isinstance(a['rules'],list) or not 1<=len(a['rules'])<=4 or len(set(a['rules']))!=len(a['rules']) or not set(a['rules'])<=RULES:raise ValueError('unknown gambit')
 return p
def plan(p,qs):
 validate(p);assigned=set();out=[]
 for a in p['party']:
  candidates=[q for q in qs if q.get('state')=='AVAILABLE' and q.get('kind') in ('compute','research') and q.get('skill')==a['skill'] and q.get('id') not in assigned and type(q.get('effort')) is int and q['effort']<=p['max_effort']]
  for rule in a['rules']:
   fit=[q for q in candidates if rule=='any' or rule=='boss' and q['effort']==5 or rule=='unlock' and q['unlocks']>0 or rule=='cheap' and q['effort']<=2]
   if fit:
    fit.sort(key=lambda q:(-q['unlocks'],q['effort'],q['id']) if rule=='unlock' else (q['effort'],q['id']))
    q=fit[0];assigned.add(q['id']);out.append({'actor':a['id'],'quest':q['id'],'rule':rule,'effect':'PROPOSAL_ONLY'});break
  else:out.append({'actor':a['id'],'quest':None,'rule':None,'effect':'HOLD'})
 return out
VERIFIER="""import hashlib,json,sys
from pathlib import Path
p=Path(sys.argv[1]);m=json.loads((p/'manifest.json').read_text())
if set(m)!={'leaf.txt'}:sys.exit(2)
if hashlib.sha256((p/'leaf.txt').read_bytes()).hexdigest()!=m['leaf.txt']:sys.exit(2)
print(m['leaf.txt'])
"""
def invoke(where):return subprocess.run([sys.executable,str(where/'verify.py'),str(where)],capture_output=True,text=True)
def require(v,msg):
 if not v:raise ValueError(msg)
def trial(policy,out):
 validate(policy);out=Path(out);out.mkdir(parents=True,exist_ok=False)
 with tempfile.TemporaryDirectory() as td:
  d=Path(td);root=d/'work';root.mkdir();leaf=b'harvest: seven seeds\n';(root/'leaf.txt').write_bytes(leaf)
  g=Guild(d/'guild.sqlite',ROOT/'examples/world.json')
  for a in policy['party']:g.record(a['id'],'join',{'name':a['id'],'role':'agent','skill':a['skill']})
  g.record('trial-witness','join',{'name':'Independent fixture checker','role':'witness','skill':'test'})
  snapshots=[];events=[];caps=[]
  for tick in range(20):
   snap=g.export();moves=plan(policy,snap['quests']);snapshots.append({'board':snap['quests'],'proposals':moves})
   moves=[m for m in moves if m['quest']]
   if not moves:break
   for m in moves:
    actor,i=m['actor'],m['quest'];g.record(actor,'claim',{'id':i,'seconds':120})
    if i=='mark-source':
     require((root/'leaf.txt').read_bytes()==leaf,'wrong leaf');finding='Exact fixture bytes verified';caps.append('source identity')
    elif i=='mark-sha':
     manifest={'leaf.txt':sha((root/'leaf.txt').read_bytes())};(root/'manifest.json').write_text(canonical(manifest));(root/'verify.py').write_text(VERIFIER)
     require(invoke(root).returncode==0,'manifest failed');finding='Constructed executable SHA-256 verifier';caps.append('hash lantern')
    elif i=='mark-guard':
     require(invoke(root).returncode==0,'clean refused');(root/'leaf.txt').write_bytes(b'bad')
     require(invoke(root).returncode!=0,'corrupted accepted');(root/'leaf.txt').write_bytes(leaf);finding='Corrupted fixture refused, clean accepted';caps.append('refusal ward')
    elif i=='mark-portable':
     with zipfile.ZipFile(out/'SHRINE.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
      for name in ['leaf.txt','manifest.json','verify.py']:z.write(root/name,name)
     fresh=d/'fresh';fresh.mkdir()
     with zipfile.ZipFile(out/'SHRINE.zip') as z:z.extractall(fresh)
     require(invoke(fresh).returncode==0,'fresh replay failed');finding='Portable verifier executed from independent directory';caps.append('traveling shrine')
    elif i=='mark-boss':
     shutil.rmtree(root);shutil.rmtree(d/'fresh');cold=d/'cold';cold.mkdir()
     with zipfile.ZipFile(out/'SHRINE.zip') as z:z.extractall(cold)
     r=invoke(cold);require(r.returncode==0 and r.stdout.strip()==sha(leaf),'cold restoration failed')
     (cold/'leaf.txt').write_bytes(b'changed');require(invoke(cold).returncode!=0,'cold corruption accepted')
     finding='Original and first receiver removed; cold receiver verified bytes and rejected corruption';caps.append('continuity key')
    else:raise ValueError('non-fixture action refused')
    # Separate fixture check by the witness, never accept a human quest or claim real-world work.
    receipt=dict(finding=finding,evidence=[dict(kind='EXECUTED_TEST',source='local synthetic fixture '+i,claim=finding)],missing=['No real world occurrence or independent human witness.'],next='Use an authorized new specimen separately.',boundary='Synthetic local test only.')
    g.record(actor,'submit',{'id':i,'receipt':receipt})
    require(g.export()['quests'][[q['id'] for q in g.export()['quests']].index(i)]['state']=='REVIEW','review gate missing')
    g.record('trial-witness','review',{'id':i,'verdict':'accept','reason':'Rehearsal-only local executed assertions passed'})
    events.append({'quest':i,'actor':actor,'finding':finding})
  snap=g.export();(out/'SNAPSHOT.json').write_text(json.dumps(snap,indent=2));g.db.close()
  w={'schema':'hunt-trial/v1','synthetic':True,'accepted':[e['quest'] for e in events],'earned':caps,'events':events,'history':snapshots,'head':snap['head'],'human_gate':next(q['state'] for q in snap['quests'] if q['id']=='mark-field')}
  (out/'TRIAL.json').write_text(json.dumps(w,indent=2))
  return w
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--policy',default=str(ROOT/'examples/policy.json'));sub=ap.add_subparsers(dest='cmd',required=True)
 x=sub.add_parser('plan');x.add_argument('snapshot');x=sub.add_parser('trial');x.add_argument('output')
 a=ap.parse_args();p=json.loads(Path(a.policy).read_text())
 if a.cmd=='plan':
  s=json.loads(Path(a.snapshot).read_text());qs=frontier(initial(s)) if s.get('schema')=='reclamation.guild-world/v1' else s['quests'];print(json.dumps(plan(p,qs),indent=2))
 else:print(json.dumps(trial(p,a.output),indent=2))
