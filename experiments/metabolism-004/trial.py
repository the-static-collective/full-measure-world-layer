"""Synthetic, frozen held-out comparison and cold portable restoration.
No model calls, private receipts or field claims. Requires explicit fixture admission.
"""
from lifecycle import *
from static_memory import MemoryHome
import resource,math
FROZEN='14e5540410f9951387a59caf8a0ed51dae1f38688068e0be36c0c6b9da439741'
def measure(fn):
 a=resource.getrusage(resource.RUSAGE_CHILDREN); start=time.perf_counter();r=fn();after=resource.getrusage(resource.RUSAGE_CHILDREN)
 return r,{'wall_ms':round((time.perf_counter()-start)*1000,3),'child_cpu_ms':round((after.ru_utime+after.ru_stime-a.ru_utime-a.ru_stime)*1000,3)}
def graph(r):
 o,a,t=r['owner'],r['actor'],r['target'];w=[['person',o],['person',a],['bike',t]]
 if r['broken']:w.append(['broken',t])
 if r['permitted']:w.append(['permits',o,a,t])
 return {'schema':'metabolism.synthetic-graph/v0','world':w,'roles':{'owner':o,'actor':a,'target':t}}
def digest(n):
 def item(i):return {'id':f'r-{i}','sequence':i,'title':f'Fictional event {i}','actorName':'Fictional person','details':'synthetic only','sourceRef':{'eventId':f'r-{i}','openable':True,'display':'available'}}
 return {'schema':'metabolism.receipt-projection/v0','changes':[item(i) for i in range(n)]}
def expect_digest(data):
 eligible=[i for i in data['changes'] if i['sourceRef']['display']=='available' and i['sourceRef']['openable'] and i['sourceRef']['eventId']==i['id']]
 return [i['id'] for i in sorted([i for i in eligible if sum(j['id']==i['id'] for j in eligible)==1],key=lambda i:(-i['sequence'],i['id']))[:3]]
def plain(output,kind):
 assert output['status']=='RETURN',output
 r=output['output']['result']
 return ('ADD' if r['status']=='PROPOSED_SYNTHETIC_ADD' else 'HOLD') if kind=='graph' else [i['id'] for i in r['items']]
def baseline(kind,data):
 return json.loads(subprocess.check_output([str(NODE),str(HERE/'baseline.mjs')],input=jc({'kind':kind,'input':data}),timeout=15))
def refused(fn):
 try:fn()
 except (ValueError,OSError):return True
 return False
def trial(root,output,admit):
 assert admit is True,'Separate explicit fictional fixture admission needed'
 assert sha((HERE/'cases.json').read_bytes())==FROZEN
 cases=json.loads((HERE/'cases.json').read_bytes());tasks=[('graph',graph(r),r['expected']) for r in cases['graph']]
 for n in cases['digest']:d=digest(n);tasks.append(('digest',d,expect_digest(d)))
 duplicate=digest(5);duplicate['changes'].append(duplicate['changes'][4].copy());duplicate['changes'][1]['sourceRef']['display']='redacted';tasks.append(('digest',duplicate,expect_digest(duplicate)))
 controls={};results={}
 with tempfile.TemporaryDirectory(prefix='graduation-') as w:
  base=P(w);src=base/'source-capsule';shutil.copytree(root,src);home=base/'host'
  admissions={}
  for goal,app in [('recent-receipts','local-receipt-digest'),('synthetic-inspected','synthetic-inspection')]:
   assert discover(src,home,goal)['status']=='RECOVERABLE_HELD'
   s=shed(src,home,app)
   r,cost=measure(lambda:s.prepare('001'));assert r['active_unchanged'] is None
   assert refused(lambda:s.activate(r['id'],None,False))
   assert discover(src,home,goal)['status']=='RECOVERABLE_HELD'
   assert refused(lambda:execute(src,home,app,{}))
   # Explicit local test-operator decision for exact already-checked build.
   ar=s.activate(r['id'],None,True)
   assert discover(src,home,goal)['status']=='AVAILABLE'
   admissions[app]={'checked':r,'local_fixture_admission':ar,'prepare_cost':cost}
  controls['no_implicit_admission']=True
  # Same test set for each method; answer retention only has exact training inputs.
  # Known answer for the empty digest, or repeated earlier graph world, can be a tie.
  saved={sha(jc(digest(0))):[]}
  train=json.loads((src/'evidence/extended/training_cases.json').read_text())
  for row in train:saved[sha(jc({'schema':'metabolism.synthetic-graph/v0','world':row['world'],'roles':row['roles']}))]='ADD'
  def use(kind,data,at):
   app='synthetic-inspection' if kind=='graph' else 'local-receipt-digest'
   return plain(execute(src,at,app,data),kind)
  def compare(name,fn):
   rows=[]
   for kind,d,e in tasks:
    got,t=measure(lambda:fn(kind,d))
    rows.append({'kind':kind,'input_sha256':sha(jc(d)),'expected':e,'actual':got,'correct':got==e,'answered':got!='NO_CACHED_ANSWER',**t})
   results[name]={'tasks':len(rows),'correct':sum(r['correct'] for r in rows),'answered':sum(r['answered'] for r in rows),'graph_refusals_correct':sum(r['kind']=='graph' and r['expected']=='HOLD' and r['correct'] for r in rows),'inference_calls':0,'wall_ms':round(sum(r['wall_ms'] for r in rows),3),'child_cpu_ms':round(sum(r['child_cpu_ms'] for r in rows),3),'rows':rows}
  compare('answer_retention',lambda k,d:saved.get(sha(jc(d)),'NO_CACHED_ANSWER'))
  compare('classical',baseline)
  compare('verified_inheritance',lambda k,d:use(k,d,home))
  assert results['classical']['correct']==len(tasks)==results['verified_inheritance']['correct']
  # Fresh independent installation from exact source capsule. No old directory or active registry.
  second=base/'independent-source';shutil.copytree(src,second)
  shutil.rmtree(src);fresh=base/'fresh'
  before=sha((second/'source/synthetic-inspection/inspected.mjs').read_bytes())
  for app in APPFILES:
   s=shed(second,fresh,app);r=s.prepare('001');assert r['id']==admissions[app]['checked']['id'];s.activate(r['id'],None,True)
  shutil.rmtree(home);src=second
  compare('verified_inheritance_with_construction',lambda k,d:use(k,d,fresh))
  assert results['verified_inheritance_with_construction']['correct']==len(tasks)
  # Independence from source: move source out, execute installed object only.
  detached=base/'detached-source';src.rename(detached)
  assert use('graph',tasks[0][1],fresh)=='ADD'
  controls['cold_source_independent']=True
  detached.rename(src)
  # Typed contradiction: declared grammar changed, existing instrument must refuse.
  old=tasks[0][1];changed={**old,'schema':'metabolism.synthetic-graph/v1'}
  failed=execute(src,fresh,'synthetic-inspection',changed);assert failed['status']=='HOLD_INPUT_OR_RUNTIME'
  inquiry={'schema':'metabolism.bounded-inquiry/v0','question':'Does v1 preserve the v0 graph and role semantics? Obtain a typed v1 example and version-specific negative control before proposing any adapter.','disposition':'HOLD_UNSUPPORTED_GRAMMAR','source_sha256':before,'input':changed,'observed':failed,'adoption':'NONE'}
  mem=MemoryHome(base/'memory');card=mem.put(app='metabolism',key='changed-grammar',kind='bounded-inquiry',title='Synthetic grammar contradiction',summary='Original operator refused an undeclared version',payload=inquiry,source={'source_sha256':before,'scope':'fictional'},confirmed=True)
  assert MemoryHome(base/'memory').read(card['id'],'metabolism')['payload']==inquiry
  assert mem.verify()['cards']==1;controls['native_memory_reentry']=True
  controls['original_unchanged']=sha((src/'source/synthetic-inspection/inspected.mjs').read_bytes())==before
  controls['unknown_goal_held']=discover(src,fresh,'invent-anything')['status']=='HOLD_UNDECLARED'
  # Tamper source, then installed artifact, neither becomes usable.
  p=src/'source/local-receipt-digest/instrument.ts';bb=p.read_bytes();p.write_bytes(bb+b'// altered\n')
  controls['source_tamper_rejected']=refused(lambda:shed(src,base/'tamper','local-receipt-digest').prepare('001'));p.write_bytes(bb)
  s=shed(src,fresh,'local-receipt-digest');target=s.objects/admissions['local-receipt-digest']['checked']['id']/s.artifact_name;ob=target.read_bytes();target.write_bytes(ob+b' ')
  controls['installed_tamper_rejected']=refused(lambda:execute(src,fresh,'local-receipt-digest',digest(3)));target.write_bytes(ob)
  controls['restored_after_tamper']=plain(execute(src,fresh,'local-receipt-digest',digest(3)),'digest')==['r-2','r-1','r-0']
  sid=s.state()['active']['id'];assert refused(lambda:s.withdraw(sid,False));s.withdraw(sid,True)
  assert discover(src,fresh,'recent-receipts')['status']=='RECOVERABLE_HELD'
  assert refused(lambda:execute(src,fresh,'local-receipt-digest',digest(3)))
  s.activate(sid,None,True,rollback=True)
  controls['withdrawal_and_rollback']=plain(execute(src,fresh,'local-receipt-digest',digest(3)),'digest')==['r-2','r-1','r-0'] and s.state()['history'][-1]['op']=='rollback'
  assert all(controls.values())
  costs=json.loads((src/'evidence/construction-costs.json').read_text())
  graph_setup=sum(costs[n]['wall_ms'] for n in ('gap','graft','cannon','capillary','motif-build','motif-run'))
  def graph_avg(group,field):
   rows=[r for r in results[group]['rows'] if r['kind']=='graph']
   return sum(r[field] for r in rows)/len(rows)
  classical=graph_avg('classical','wall_ms');instrument=graph_avg('verified_inheritance','wall_ms')
  graph_cpu_classical=graph_avg('classical','child_cpu_ms');graph_cpu_instrument=graph_avg('verified_inheritance','child_cpu_ms')
  graph_setup+=admissions['synthetic-inspection']['prepare_cost']['wall_ms']
  # No positive amortization against a zero-build strong baseline if instrument is not faster.
  break_even=math.ceil(graph_setup/(classical-instrument)) if classical>instrument else None
  report={'schema':'metabolism.graduation-proof/v1','frozen_cases_sha256':FROZEN,'admissions':admissions,'controls':controls,'comparison':results,'inquiry':inquiry,'memory_card':card['id'],'amortization':{'measured_graph_construction_and_review_wall_ms':round(graph_setup,3),'average_graph_classical_ms':classical,'average_graph_instrument_ms':instrument,'average_graph_classical_child_cpu_ms':graph_cpu_classical,'average_graph_instrument_child_cpu_ms':graph_cpu_instrument,'warning':'Process-launch noise, six graph tasks per route; single observed wall-time estimate only, not a reliable economic break-even.','break_even_uses_if_classical_has_no_setup_cost':break_even,'illustrative_variable_cost_only':True,'economic_savings_established':False},'bounds':{'task_budget_per_method':len(tasks),'actual_inference_calls':0,'actual_money_spent':0,'physical_effects':0,'real_owner_production_admission':False,'network':'test launch separately under seccomp','resource_conflicts':'not measured; sequential workload','maintenance_burden':'not established'}}
 output.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'controls':controls,'comparators':{k:{'correct':v['correct'],'answered':v['answered'],'wall_ms':v['wall_ms']} for k,v in results.items()},'amortization':report['amortization']},indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('capsule',type=P);p.add_argument('output',type=P);p.add_argument('--admit-fictional-test',action='store_true');a=p.parse_args();trial(a.capsule.resolve(),a.output.resolve(),a.admit_fictional_test)
