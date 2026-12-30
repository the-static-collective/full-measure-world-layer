"""Recover exact sources and build candidate source capsules, without admitting an instrument."""
from pathlib import Path as P
import argparse,base64,hashlib,json,os,shutil,subprocess,time,resource
HERE=P(__file__).resolve().parent
PINS={'banana':'23383c60cdb194ebb210fe538a2709e9f2a38c07','os':'65fb7eea5ec8891a3b56bc47f9387e56f97961bc','motif005':'30564cdf60ffb34769c496c91e79aade356a41ec','motif002':'5ee9207f04af2826750863526af7f92b31ef8578','graft029':'5023b594b0daa4f0328d01643a7f258b71f60bb9','cannon':'03f8c012b3d6eb48ed821a2be25aa5fd6a48970c','wb006':'1d78628c87338a91d049d210719602583d2203e5','graft028':'54063332f0370fbd302a2354e71d08526d41afba'}
REPOS={'banana':'BananaSpork','os':'static-os','motif005':'MOTIF','motif002':'MOTIF','graft029':'GRAFT','cannon':'CANNON','wb006':'static-workbench','graft028':'GRAFT'}
FILES={'banana':['src/domain/intelligence/localReceiptDigest.ts','src/domain/intelligence/types.ts'],'os':['workshop/forge/toolshed-003/toolshed.py','workshop/forge/toolshed-003/test_toolshed.py','workshop/forge/toolshed-003/catalog.json','workshop/offline/static_memory.py','workshop/offline/ghot_archive.py','workshop/offline/ghot_presence.py'],'motif005':['experiments/door-foundry-005/'+n for n in ['impossibility.py','build.py','run_extended.py','apply.mjs','test_missing_operator.py']],'motif002':['experiments/002/motif002.py'],'graft029':['src/missing-operator-forge-029.mjs','scripts/run-forge-029.mjs','test/missing-operator-forge-029.test.mjs'],'cannon':['experiments/cannon-094/verify.mjs','experiments/cannon-094/test-verify.mjs'],'wb006':['scripts/capillary-006.mjs'],'graft028':['src/experience-memory-028.mjs','src/capability-gardener-027.mjs','src/discovered-adapter-026.mjs','vendor/alex/api-discovery-026.mjs','vendor/alex/eagle-eye-providers-025.mjs','test/experience-memory-028.test.mjs']}
APPS={'local-receipt-digest':['run.mjs','instrument.ts','manifest.json','TEACHME.json','USEME.md'],'synthetic-inspection':['run.mjs','inspected.mjs','TEACHME.json','USEME.md','review.json']}
sha=lambda b:hashlib.sha256(b).hexdigest()
blob=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def put(p,x):p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
def cmd(*args,**kw):return subprocess.check_output([str(a) for a in args],timeout=120,**kw)
def run(root,out):
 roots={k:root/k for k in PINS}
 rows=[]
 for k,pin in PINS.items():
  p=roots[k];assert cmd('git','-C',p,'rev-parse','HEAD').decode().strip()==pin
  for f in FILES[k]:
   b=(p/f).read_bytes();git=cmd('git','-C',p,'rev-parse','HEAD:'+f).decode().strip()
   assert blob(b)==git,(k,f)
   rows.append({'repo':REPOS[k],'commit':pin,'path':f,'blob':git,'sha256':sha(b),'bytes':len(b)})
 assert (HERE/'native/toolshed-original.py').read_bytes()==(roots['os']/'workshop/forge/toolshed-003/toolshed.py').read_bytes()
 assert (HERE/'native/static_memory.py').read_bytes()==(roots['os']/'workshop/offline/static_memory.py').read_bytes()
 assert blob((HERE/'run.mjs').read_bytes())=='f690e1f4b25aed2a8c16a182baef25d95ce74acc'
 out.mkdir();ev=out/'evidence';ev.mkdir();src=out/'source';src.mkdir();put(out/'donors.json',rows)
 timings={}
 def step(name,*args,**kw):
  a=resource.getrusage(resource.RUSAGE_CHILDREN);t=time.perf_counter()
  result=cmd(*args,**kw)
  b=resource.getrusage(resource.RUSAGE_CHILDREN);timings[name]={'wall_ms':round((time.perf_counter()-t)*1000,3),'cpu_ms':round((b.ru_utime+b.ru_stime-a.ru_utime-a.ru_stime)*1000,3)}
  (ev/(name+'.log')).write_bytes(result)
  return result
 m=roots['motif005']/'experiments/door-foundry-005';g=roots['graft029'];c=roots['cannon']/'experiments/cannon-094';o=roots['motif002']
 step('gap','python',m/'impossibility.py','--original',o,'--out',ev/'gap.json')
 step('graft','node',g/'scripts/run-forge-029.mjs','--gap',ev/'gap.json','--output',ev/'graft.json')
 step('cannon','node',c/'verify.mjs','--graft',g,'--original',o,'--gap',ev/'gap.json','--output',ev/'review.json')
 step('capillary','node',roots['wb006']/'scripts/capillary-006.mjs',ev/'review.json',ev/'returned')
 step('motif-build','python',m/'build.py','--original',o,'--graft',g,'--question',ev/'gap.json','--review',ev/'review.json','--out',ev/'extended')
 (ev/'reachability.json').write_bytes(step('motif-run','python',ev/'extended/run.py'))
 step('graft-tests','node','--test',g/'test/missing-operator-forge-029.test.mjs')
 step('cannon-tests','node','--test',c/'test-verify.mjs',env={**os.environ,'MOTIF_ORIGINAL':str(o),'GRAFT_SOURCE':str(g),'MOTIF_GAP':str(ev/'gap.json')})
 step('memory-tests','node','--test',roots['graft028']/'test/experience-memory-028.test.mjs')
 for app,names in APPS.items():
  p=src/app;p.mkdir()
  if app=='local-receipt-digest':
   payload=(roots['banana']/'src/domain/intelligence/localReceiptDigest.ts').read_bytes();assert blob(payload)=='8709332b6d8154e364f573b998f380278c8142b9'
   (p/'instrument.ts').write_bytes(payload);shutil.copyfile(HERE/'run.mjs',p/'run.mjs')
   # Exact type-only source companion for TypeScript tooling; erased at runtime, not part of the instrument payload.
   shutil.copyfile(roots['banana']/'src/domain/intelligence/types.ts',p/'types.ts')
   put(p/'manifest.json',{'schema':'metabolism.instrument/v0','instrument':app,'sourceCommit':PINS['banana'],'sourceBlob':blob(payload),'sourceSha256':sha(payload),'authority':'none'})
   put(p/'TEACHME.json',{'schema':'static.teachme/v1','repository':'the-static-collective/BananaSpork','purpose':'Offline factual projection, no semantic synthesis or authorization','useme':'USEME.md','capabilities':[{'id':'local.receipt.digest','summary':'Return latest three eligible supplied projected receipts','inputs':['metabolism.receipt-projection/v0'],'outputs':['metabolism.instrument-result/v0'],'effects':[],'source':'instrument.ts','state':'candidate'}],'neighbors':[]})
   (p/'USEME.md').write_text('Local supplied projection only. Never use this as access control or semantic AI synthesis. No private records are bundled.\n')
   commit=PINS['banana']
  else:
   ret=ev/'returned'
   for f in ['TEACHME.json','USEME.md','review.json']:shutil.copyfile(ret/f,p/f)
   shutil.copyfile(ret/'generated/inspected.mjs',p/'inspected.mjs');shutil.copyfile(HERE/'graph-run.mjs',p/'run.mjs')
   assert (ev/'extended/new_guarded_operator.mjs').read_bytes()==(p/'inspected.mjs').read_bytes()
   commit=PINS['graft029']
  shutil.copyfile(HERE/'pack.mjs',p/'build.mjs')
  put(p/'package-input.json',{'app':app,'files':names})
  files={n:base64.b64encode((p/n).read_bytes()).decode('ascii') for n in names}
  expected=dump({'schema':'metabolism.checked-instrument/v0','app':app,'files':files})+b'\n'
  catalog={'schema':'static.toolshed.catalog/v1','source_commit':commit,'runtime':'node v24.24.0','apps':{app:{'releases':{'001':{'label':'001 verified local specimen','inputs':[{'source':f.name,'path':f.name,'sha256':sha(f.read_bytes())} for f in sorted(p.iterdir()) if f.name!='types.ts'],'output_sha256':sha(expected)}}}}}
  lock=HERE/'locks'/f'{app}.json'
  if lock.exists():assert json.loads(lock.read_bytes())==catalog,'Local enrollment differs from pinned independent lock'
  else:
   assert os.environ.get('ENROLL_FIXTURE')=='1','No trusted catalog; independent local enrollment required'
   lock.parent.mkdir(exist_ok=True);put(lock,catalog)
 put(ev/'construction-costs.json',timings)
 return rows
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('donors',type=P);p.add_argument('new_capsule',type=P);a=p.parse_args();run(a.donors.resolve(),a.new_capsule.resolve())
