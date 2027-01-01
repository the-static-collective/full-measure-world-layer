"""Recover original CARPKEY/CARPSTEM and MOTIF; no external effect or authority."""
import json,sys,tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE/'donors/CARPKEY-002'))
import locksmith as l
m=l.verify_sources()
# Actual native GRAFT/graph source witness independently recomputed from the JSON graph.
a=json.loads((HERE/'FOUNDRY-WITNESS.json').read_text())
p=json.loads((HERE/'data/collective-world.json').read_text())
rows=a['receipt']['value']['proposals'];n={x['id']:x for x in p['nodes']};s={x['id']:x for x in p['sources']};edges={x['id']:x for x in p['links']}
assert len(rows)==1
q=rows[0];target=n[q['quest']['ref']];path=q['path']
open_=target['status']=='unresolved' and target['extensions']['issue_state']=='open'
route=all({edges[e]['from'],edges[e]['to']}=={path['ids'][i],path['ids'][i+1]} and edges[e]['authority']=='none' for i,e in enumerate(path['links'])) and path['ids'][-1]==target['id'] and path['ids'][0]==a['receipt']['origin']
source=s[target['source_ids'][0]]['locator']['coordinate']==q['quest']['source']
assert open_ and route and source
with l.environment() as (_,k,f):
 names=('pending','witnessed_route','source_coordinate')
 cap=f.Capability('candidate_has_all_three',tuple(f.Literal(x,1) for x in names),1)
 instrument=f.Instrument(names,direct_cost=1,pair_cost=2,can_pair=True,source_ref='synthetic:boolean-aperture-over-local-graph-checks')
 task=f.Task('graph-review-qualification',instrument,(cap,),3)
 world=f.World(names,tuple(map(int,(open_,route,source))))
 # This is a diagnostic *model* of independent boolean observations, not a cheaper real evidence assay.
 planner=f.Planner(task)
 paired=[x.key for x in planner.forge if x.kind=='PAIR_MATCH']
 assert len(paired)==3
 direct=f.run_episode(planner,world,'DIRECT_OPTIMAL');full=f.run_episode(planner,world,'FOUNDRY_OPTIMAL')
 assert direct['verified_reward']==full['verified_reward']==1
 failed=f.run_episode(planner,f.World(names,(1,0,1)),'FOUNDRY_OPTIMAL')
 assert failed['verified_reward']==0
# Native CARPKEY routes a genuinely nonlinear route-budget rule into CARPSTEM constructor.
def sample(x):return {'values':[x],'expected':max(0,6-x)}
task={'schema':l.SCHEMA,'id':'game-route-budget','kind':'arithmetic','capability':'stem.compose','failure':'NO_RECIPE','program':{'schema':'carpstem.program/v1','inputs':['int'],'tokens':[{'int':6},'arg0','sub',{'int':0},'max']},'examples':[sample(x) for x in (0,3,9)],'challenges':[sample(x) for x in (1,6,12)],'origin':'1'*32,'recipient':'2'*32}
with tempfile.TemporaryDirectory() as t:
 mem=l.Memory(Path(t)/'memory.sqlite')
 result=l.solve(task,mem,confirm=True,learn=True,influence=False)
 mem.close()
 assert result['status']=='VERIFIED_BOUNDED_RESULT' and result['route']=='b_native',result
(HERE/'NATIVE-QUALIFICATION.json').write_text(json.dumps({'schema':'game-lens.native-qualification/v1','source_manifest':l.DONOR_ANCHOR,'actual_graph_boolean_checks':dict(zip(names,(open_,route,source))),'native_motif_generated_queries':paired,'declared_synthetic_probe_costs':'direct 1, pair 2; no real savings asserted','direct':direct,'full':full,'failed_control':failed,'native_carpkey_carpstem':result,'actualWorkCompleted':0,'authority':'none'},indent=2)+'\n')
print('Native MOTIF generated three paired inquiries; equal-budget optimum tie; missing route refused. CARPKEY recovered and ran a bounded CARPSTEM route-budget instrument.')
