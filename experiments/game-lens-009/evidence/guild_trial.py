"""Original Guild and Hunt planner, with synthetic local review only. No real dispatch."""
from pathlib import Path
import hashlib,json,sys,tempfile,subprocess,zipfile,argparse
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'donors/hunt'))
from guild import Guild,initial,frontier
from party import plan
from replay_fruit import PIN,need,native_replay,sha
from compile_projection import compile_receipt
def pinned_hunt():
    a=ROOT/'donors/hunt/HUNT-FOUNDRY-008-SOURCE.zip'
    need(sha(a.read_bytes())==PIN['huntArchiveSha256'],'Hunt source pin')
    with zipfile.ZipFile(a) as z:
        for local,original in [('guild.py','donors/guild.py'),('party.py','src/party.py'),('hunt.js','src/hunt.js')]:
            need((ROOT/'donors/hunt'/local).read_bytes()==z.read('HUNT-FOUNDRY-008/'+original),'Hunt donor altered')
def write(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def read(p):return json.loads(p.read_text())
def trial(out,replay=True):
    pinned_hunt();out=Path(out);out.mkdir(parents=True,exist_ok=True)
    if replay:compile_receipt(native_replay(),out)
    else:
        # This explicit branch does NOT claim a new execution of native ancestry.
        for p in (ROOT/'data/witness').glob('*.json'):
            if p.name not in ['FRUIT-WITNESS-GUILD-SNAPSHOT.json','FRUIT-GUILD-TRIAL.json']: (out/p.name).write_bytes(p.read_bytes())
    subprocess.run(['node',str(ROOT/'evidence/export_reviews.cjs'),str(out)],check=True)
    subprocess.run(['node','--test',str(ROOT/'src/witness.test.cjs')],check=True)
    world=out/'FRUIT-WITNESS-GUILD.json';caps=read(out/'FRUIT-WITNESS-CAPSULE.json')
    # Fixed pure local synthetic roles; actual Guild events not simulated in the browser.
    policy={'schema':'hunt-party/v1','party':[{'id':'smith','skill':'smith','rules':['unlock','any']},{'id':'warden','skill':'warden','rules':['boss','any']},{'id':'scout','skill':'scout','rules':['cheap','any']}],'max_effort':5}
    with tempfile.TemporaryDirectory() as td:
        d=Path(td);g=Guild(d/'first.sqlite',world);clock=1798891200
        def rec(a,op,p):
            nonlocal clock;clock+=1;return g.record(a,op,p,at=clock)
        for actor in policy['party']:rec(actor['id'],'join',{'name':actor['id'],'role':'agent','skill':actor['skill']})
        rec('fixture-witness','join',{'name':'Local synthetic fixture checker','role':'witness','skill':'verification'})
        events=[];plans=[]
        for _ in range(8):
            state,_,_=g.replay();moves=plan(policy,frontier(state));plans.append(moves)
            if not any(m['quest'] for m in moves):break
            for m in moves:
                key=m['quest']
                if key is None:continue
                rec(m['actor'],'claim',{'id':key,'seconds':120})
                if key=='fruit-replay':
                    finding=('Original native source physically executed in isolated local environment; archived synthetic receipt reproduced byte-for-byte.' if replay else 'Previously replayed exact archived synthetic receipt pin inspected; no new native execution in this invocation.')
                    evidence=[{'kind':'EXECUTED_TEST','source':'sha256:'+PIN['receiptSha256'],'claim':finding}]
                elif key=='fruit-refusal':
                    finding='Twelve executed witness checks include changed claim, rehashed unknown capsule, and journey-as-evidence refusal.'
                    evidence=[{'kind':'EXECUTED_TEST','source':caps['id'],'claim':finding}]
                elif key in ['pouch-review','pad-review']:
                    p=read(out/(key.split('-')[0].upper()+'-CUSTODY-REVIEW.json'))
                    finding='Exact child birth and certificate retained in a separate PROPOSAL_ONLY review; custody remains HOLD.'
                    evidence=[{'kind':'PRIMARY_SOURCE','source':p['id'],'claim':finding},{'kind':'PRIMARY_SOURCE','source':caps['id'],'claim':'Original synthetic ancestry only; no independent child admission.'}]
                else:raise ValueError('Unrecognized bounded fixture operation')
                receipt={'finding':finding,'evidence':evidence,'missing':['No physical custody, material manufacture, consent or real use inferred.'],'next':'Separate qualified custody admission or willing independent field observation.','boundary':'SYNTHETIC FIXTURE REVIEW ONLY. Actual inventory, settlement, people fed = 0.'}
                rec(m['actor'],'submit',{'id':key,'receipt':receipt})
                need(g.replay()[0]['quests'][key]['status']=='REVIEW','Native review gate missing')
                rec('fixture-witness','review',{'id':key,'verdict':'accept','reason':'Local fixture acceptance only; no actual authorization'})
                events.append({'quest':key,'receipt':receipt})
        s,head,count=g.replay();need(len(events)==4,'Four synthetic fixture tasks')
        need(next(q for q in frontier(s) if q['id']=='fruit-field')['state']=='HUMAN','Human gate must remain human')
        for actor,op,p in [('smith','claim',{'id':'fruit-field','seconds':120}),('fixture-witness','confirm',{'id':'fruit-field','reason':'No observation'})]:
            try:rec(actor,op,p)
            except ValueError:pass
            else:raise ValueError('Human field gate was bypassed')
        snap=g.export();g.db.close()
        # reconstruct native Guild event log in a new SQLite file; no original DB required.
        g2=Guild(d/'receiver.sqlite',world)
        for e in snap['events']:g2.record(e['actor'],e['op'],e['data'],at=e['at'])
        need(g2.replay()[1:]==(head,count),'Receiver Guild head mismatch');g2.db.close()
    write(out/'FRUIT-WITNESS-GUILD-SNAPSHOT.json',snap)
    receipt={'schema':'witness-foundry.guild-trial/v1','mode':'SYNTHETIC_RESEARCH','nativeReplayedThisRun':replay,'authority':'none','source':caps['id'],'acceptedFixtureReviews':[e['quest'] for e in events],'humanGate':'HUMAN','humanGateBypassRefused':2,'coldLedgerHeadVerified':True,'guildHead':head,'eventCount':count,'actualInventoryAdded':0,'actualSettlementCents':0,'actualPeopleFed':0,'plans':plans}
    write(out/'FRUIT-GUILD-TRIAL.json',receipt)
    print('PASS original Guild: 4 synthetic reviews, 1 untouched HUMAN gate, two bypass refusals, cold ledger head',head,flush=True)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',required=True);args=p.parse_args();trial(Path(args.output))
