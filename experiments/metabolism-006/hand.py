"""Composing Hand: bounded, typed, local composition over pinned instruments.
No importable recipe code. The repertoire (not an incoming packet) defines effects.
"""
import argparse, collections, hashlib, heapq, importlib.util, json, os, pathlib, subprocess, sys, tempfile, time
from contextlib import closing
P=pathlib.Path
HERE=P(__file__).resolve().parent
sys.path.insert(0,str(HERE/'native/fileport'))
def require(x,m):
    if not x: raise ValueError(m)
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def digest(x):return hashlib.sha256(canonical(x)).hexdigest()
def filehash(p):return hashlib.sha256(P(p).read_bytes()).hexdigest()
def read(p):return json.loads(P(p).read_text(encoding='utf8'))
def write(p,x):P(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def native(name,path):
    s=importlib.util.spec_from_file_location(name,HERE/path);m=importlib.util.module_from_spec(s);sys.modules[name]=m;s.loader.exec_module(m);return m
def source_check():
    for path,sha in read(HERE/'DONORS.json').items():
        require(filehash(HERE/path)==sha,'HOLD_CHANGED_DONOR:'+path)
    return True
# Verify the admitted source copy before importing its modules.
source_check()
from archive import Archive
import ghot_archive as G
sofa=native('sofa','native/sofa/sofacarp-002.py')
motif=native('motif','native/motif/foundry.py')
def search(a,q):
    out=[];offset=0
    while True:
        result=a.search(q,'Drive',offset)
        require(result['total']<=3000,'HOLD_SEARCH_TOO_BROAD')
        out+=result['rows'];offset+=len(result['rows'])
        if offset>=result['total']:return out
        require(result['rows'],'HOLD_SEARCH_CURSOR')
def scan(a,p,label):
    with closing(G.connect(a.archive_db)) as d:
        s=G.register(d,p,label,label,'archive'); i=G.prepare_scan(d,p,s,'hash')
    G.scan_run(a.archive_db,s['id'],i,p)
def lookup(c):return search(c['archive'],c['query'])
def verify(c):
    # Snapshot references are not current bytes. Reopen using native GHoT and hash.
    rows=[]
    for r in c['hits']:
        q={k:r[k] for k in ('title','where','sha256','size','key','kind','connected')}
        if not r.get('connected'):q['state']='REMEMBERED_RECONNECT'
        elif not r.get('sha256'):q['state']='HOLD_UNHASHED'
        else:
            try:
                f,meta=c['archive'].open(r['key'])
                h=hashlib.sha256();size=0
                with f:
                    for b in iter(lambda:f.read(1024*1024),b''):
                        h.update(b);size+=len(b)
                q['state']='FRESH_BYTES' if (h.hexdigest(),size)==(q['sha256'],q['size']) else 'HOLD_CHANGED_BYTES'
            except (OSError,ValueError):q['state']='HOLD_CHANGED_OR_MISSING'
        rows.append(q)
    return rows
def bind(c):
    # Match original recording receipt and source bytes only. Remembered sources never
    # become FRESH. The historical published crosswalk isn't a live catalog assertion.
    orchard=c['orchard'];require(orchard.get('schema')=='humkin.orchard/v1','HOLD_ORCHARD_GRAMMAR')
    byhash={}
    for r in c['verified']:
        if r['state']=='FRESH_BYTES' and r['kind']=='Audio':
            byhash.setdefault(r['sha256'],[]).append(r)
    matched=[];provenance=[]
    for r in orchard['recordings']:
        h=r['sha256'];i=r['identity'];ref=i.get('public_ref')
        if h not in byhash or not ref or i.get('public_status')!='EXACT_HASH_AND_DURATION_MATCH':continue
        require(ref['sha256']==h and abs(ref['ms']/1000-r['seconds'])<.15,'HOLD_IDENTITY_DISAGREEMENT')
        path=c['receipts'].get(h)
        require(path and filehash(path)==r['source_receipt_sha256'],'HOLD_STALE_LISTENER')
        report=read(path);v=report['coverage']
        require(report['source']['sha256']==h and v['gaps_in_decoded_stream']==0 and not v.get('duration_disagreement') and abs(v['continuous_to']-v['decoded_seconds'])<.01 and abs(r['seconds']-v['decoded_seconds'])<.15,'HOLD_LISTENER_COVERAGE')
        matched.append(r);provenance.append({'sha256':h,'locations':[x['where'] for x in byhash[h]],'receipt_sha256':r['source_receipt_sha256'],'source':'fresh local bytes; historical exact catalog crosswalk'})
    return {'orchard':{**orchard,'recordings':matched},'sources':provenance}
def movement(c):
    p=subprocess.run(['node',str(HERE/'native/orchard/bridge.cjs')],input=canonical({'orchard':c['bound']['orchard'],'recipe':c['recipe']}),capture_output=True,timeout=20,check=True)
    out=json.loads(p.stdout);require(out['status']=='RETURN',out['status'])
    return out
def reconnect(c):
    return [{'title':r['title'],'location':r['where'],'sha256':r['sha256'],'state':r['state']} for r in c['verified'] if r['state']!='FRESH_BYTES']
def duplicates(c):
    groups=collections.defaultdict(list)
    for r in c['verified']:
        if r['sha256'] and r['state'] in ('FRESH_BYTES','REMEMBERED_RECONNECT'):groups[(r['sha256'],r['size'])].append(r)
    return [{'sha256':k[0],'bytes':k[1],'locations':[{'where':v['where'],'state':v['state']} for v in vs],'no_deletion':True} for k,vs in sorted(groups.items()) if len(vs)>1]
# Alternative direct route performs identical native search + verification; general
# planner should prefer it only when cheaper. Explicit effect and scope are local.
OPS={
 'fileport.search':(('archive','query'),'hits',1,lookup),
 'ghot.verify':(('archive','hits'),'verified',2,verify),
 'orchard.bind':(('verified','orchard','receipts'),'bound',2,bind),
 'humkin.arrange':(('bound','recipe'),'movement',2,movement),
 'ghot.reconnect':(('verified',),'reconnect',1,reconnect),
 'ghot.duplicates':(('verified',),'duplicates',1,duplicates),
}
# Dijkstra extends MOTIF-002's bounded reachability idea to multi-input typed artifacts.
# This is newly authored, not native arbitrary MOTIF/Apparatus synthesis.
def plan(initial,goals,allow=None,budget=12):
    initial=frozenset(initial); goals=frozenset(goals)
    require(0<len(goals)<=8 and len(initial)<=16 and 0<=budget<=30,'HOLD_BOUNDS')
    allow=set(OPS if allow is None else allow)
    require(allow<=OPS.keys(),'HOLD_UNKNOWN_OPERATOR')
    q=[(0,(),tuple(sorted(initial)))];seen={};states=0
    while q:
        cost,path,st=heapq.heappop(q);s=frozenset(st)
        if s in seen:continue
        seen[s]=cost;states+=1
        require(states<=4096,'HOLD_SEARCH_BOUND')
        if goals<=s:
            body={'schema':'composing-hand.plan/v1','inputs':sorted(initial),'goals':sorted(goals),'steps':list(path),'cost':cost,'budget':budget,'allowed':sorted(allow),'effects':'local-read-and-return-only'}
            return {**body,'plan_sha256':digest(body),'status':'CANDIDATE','states':states}
        for n in sorted(allow):
            args,out,w,_=OPS[n]
            if set(args)<=s and out not in s and cost+w<=budget:
                heapq.heappush(q,(cost+w,path+(n,),tuple(sorted(s|{out}))))
    return {'status':'HOLD_UNREACHED','goals':sorted(goals),'states':states,'absence_proven':False}
def check_plan(p):
    require(p.get('status')=='CANDIDATE','HOLD_UNREACHED')
    body={k:v for k,v in p.items() if k not in ('plan_sha256','status','states')}
    require(set(body)=={'schema','inputs','goals','steps','cost','budget','allowed','effects'} and body['schema']=='composing-hand.plan/v1' and body['effects']=='local-read-and-return-only' and digest(body)==p.get('plan_sha256'),'HOLD_PLAN_CHANGED')
    require(type(body['budget']) is int and 0<=body['budget']<=30 and type(body['cost']) is int and type(body['steps']) is list and len(body['steps'])<=16,'HOLD_PLAN_BOUNDS')
    require(all(type(body[k]) is list and len(body[k])<=16 and all(type(x) is str for x in body[k]) and len(set(body[k]))==len(body[k]) for k in ('inputs','goals','allowed')),'HOLD_PLAN_TYPES')
    allowed=set(body['allowed']);require(allowed<=OPS.keys(),'HOLD_UNKNOWN_OPERATOR')
    state=set(body['inputs']);cost=0
    for n in body['steps']:
        require(type(n) is str and n in allowed,'HOLD_UNKNOWN_STEP')
        args,out,w,_=OPS[n]
        require(set(args)<=state and out not in state,'HOLD_STEP_DEPENDENCY')
        state.add(out);cost+=w
    require(body['goals'] and set(body['goals'])<=state and cost==body['cost'] and cost<=body['budget'],'HOLD_UNFULFILLED_GOAL')
    # Frozen recipe admission is linear validation, not running route discovery again.
def execute(p,c,confirm=False):
    require(confirm is True,'HOLD_NO_LOCAL_AUTHORIZATION')
    source_check();check_plan(p)
    require(set(c)==set(p['inputs']),'HOLD_INPUT_TYPES')
    # Native Sofacarp independently routes each boolean check to CANDIDATE/HOLD.
    graph={'schema':'sofacarp.graph/2','donor':'composing-hand:typed-local','entry':'authorized','nodes':{
        'authorized':{'kind':'hard_policy','yes':'validated','no':'hold'},
        'validated':{'kind':'lint_check','yes':'ready','no':'hold'},
        'ready':{'kind':'terminal','status':'CANDIDATE'},'hold':{'kind':'terminal','status':'HOLD'}}}
    gate=sofa.run(graph,{'authorized':confirm,'validated':True})
    require(gate['status']=='CANDIDATE','HOLD_SOFACARP')
    trace=[];out=dict(c)
    for name in p['steps']:
        need,kind,cost,fn=OPS[name];require(set(need)<=out.keys(),'HOLD_TYPE')
        tick=time.perf_counter();out[kind]=fn(out)
        trace.append({'operator':name,'produced':kind,'sha256':digest(out[kind]),'elapsed_ms':round((time.perf_counter()-tick)*1000,2)})
    return {'schema':'composing-hand.return/v1','status':'RETURN','plan_sha256':p['plan_sha256'],'trace':trace,'gate':gate,'outputs':{k:out[k] for k in p['goals']}}
def receipt_map(directory):
    # Native per-recording JSON observations, excluding non-listener atlas.
    result={}
    for p in P(directory).glob('*.json'):
        r=read(p)
        if r.get('schema')=='humkin.deep-listener/v1':
            h=r['source']['sha256'];require(h not in result,'HOLD_AMBIGUOUS_RECEIPT');result[h]=p
    return result
def inquiry(missing):
    # Native MOTIF finite question composition, not evidence of a real observation.
    variables=('source_connected','exact_identity','listener_covered')
    task=motif.Task('Bound recording',motif.Instrument(variables,can_pair=False),(motif.Capability('usable',tuple(motif.Literal(v,1) for v in variables),1),),6)
    planner=motif.Planner(task)
    return {'status':'HOLD_OPEN_INQUIRY','unknown':missing,'possible_direct_probes':[q.key for q in planner.direct],'scope':'native finite modeled questions; no observations invented'}
def cli():
    ap=argparse.ArgumentParser(description="Search selected folders, inspect reconnects or compose an editable HUMKIN movement.")
    ap.add_argument('--folder',type=P,action='append',default=[]);ap.add_argument('--query',default='')
    ap.add_argument('--recipe',type=P,default=HERE/'recipe.json')
    ap.add_argument('--evidence',type=P,default=HERE/'private/orchard.json')
    ap.add_argument('--receipts',type=P,default=HERE/'private/listener-receipts')
    ap.add_argument('--goal',choices=['movement','duplicates','reconnect'],default='movement')
    ap.add_argument('--plan',type=P,help='Reuse a previously frozen local composition plan.')
    ap.add_argument('--catalog',type=P,help='Existing Composing Hand output directory containing archive.sqlite and sidecar.sqlite.')
    ap.add_argument('--out',type=P,required=True)
    args=ap.parse_args();source_check();args.out.mkdir(parents=True,exist_ok=True)
    require(not any((args.out/n).exists() for n in ['movement.json','return.json','plan.json']),'Choose an empty output folder')
    require(args.folder or args.catalog,'Choose at least one folder or a remembered catalog')
    # Native Archive constructor initializes only the selected local catalog.
    catalog=args.catalog or args.out
    if args.catalog:require(all((catalog/n).is_file() for n in ('archive.sqlite','sidecar.sqlite')),'Choose a valid existing catalog')
    a=Archive(catalog/'archive.sqlite',catalog/'sidecar.sqlite')
    for i,p in enumerate(args.folder):scan(a,p.resolve(),f'Drive-{i+1}')
    c={'archive':a,'query':args.query}
    goals=['duplicates','reconnect'] if args.goal=='duplicates' else [args.goal]
    if args.goal=='movement':
        goals=['movement','reconnect'];c.update(recipe=read(args.recipe),orchard=read(args.evidence),receipts=receipt_map(args.receipts))
    p=read(args.plan) if args.plan else plan(c,goals)
    require(set(p.get('goals',[]))==set(goals),'HOLD_WRONG_FROZEN_GOAL')
    write(args.out/'plan.json',p)
    try:
        result=execute(p,c,True)
    except ValueError as ex:
        result={'status':'HOLD','reason':str(ex),'inquiry':inquiry('review selected files, verified receipts and request')}
        write(args.out/'return.json',result);print(json.dumps(result,indent=2));return 2
    if args.goal=='movement':
        m=result['outputs']['movement'];write(args.out/'movement.json',m['movement']);write(args.out/'score.json',m['score'])
    write(args.out/'return.json',result)
    print('Finished:', ', '.join(goals), '; original files untouched.')
    return 0
if __name__=='__main__':raise SystemExit(cli())
