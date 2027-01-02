"""Strictly scoped projection of native FE011 / Treasury crossing; no new inventory or authority."""
from pathlib import Path
import hashlib,json,sys,subprocess,argparse
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from gamebench import Compiler,checked
from scripts.fg_core import validate_packet
from scripts.fg_ops import rehash_packet
from replay_fruit import PIN,native_replay,sha,need
def proof_checks(receipt):
    r=receipt['result'];m=r['materials']
    need(receipt['checks']==18 and receipt['recordId']==PIN['recordId'],'Native record pin')
    need(r['schema']=='jubilee.fruit-exchange-crossing/v1' and r['mode']=='SYNTHETIC_RESEARCH' and r['authority']=='none' and r['disposition']=='HOLD_PROPOSAL_ONLY' and r['verifiedFixture'] is True,'Only held synthetic native fixture')
    need(r['proof']==PIN['proofSha256'] and r['nativeResult']==PIN['nativeResult'],'Proof pin')
    need(m=={'incoming':9600,'stock':9000,'residual':600,'released':0} and m['incoming']==m['stock']+m['residual']+m['released'],'Material mass')
    cs=r['candidates'];need(len(cs)==3 and len(set(x['id'] for x in cs))==3,'Unique identities')
    jig,pouch,pad=cs
    need(jig['id']==r['sourceBirth'] and jig['kind']=='jig' and jig['grams']==4200 and jig['status']=='HELD_FIXTURE','Preserved jig')
    need([(x['kind'],x['grams']) for x in cs[1:]]==[('pouch',1500),('pad',3300)] and all(x['parents']==[jig['id']] and x['status']=='HOLD_CUSTODY_ADMISSION' for x in cs[1:]),'No child admission')
    need(sum(x['grams'] for x in cs)==m['stock'],'Single counted jig')
    need(all(r[k]==0 for k in ('actualInventoryAdded','actualSettlementCents','actualPeopleFed')) and r['holon']['claims']==r['holon']['lots']==r['holon']['obligations']==0 and r['holon']['realSettlement'] is False,'No real economy')
    return r
def packet(c,role,r):
    p=c.packet()
    p['scope']['task']='Inspection of a verified synthetic native fixture; no live material claim'
    p['scope']['worlds']=['Fruit Exchange 011' if role=='workshop' else 'Jubilee Receiving Desk 001']
    p['non_imports']=['No real stock, claims, obligations, settlement, people fed, custody, authority, or completed field work.']
    p['residual_fog']=r['limits']
    p['extensions']={'projection':'game-lens-009-witness-foundry','evidence_profile':'fruit011-jubilee001','scope':'SYNTHETIC_RESEARCH','role':role,'proof_sha256':r['proof'],'native_result':r['nativeResult'],'authority':'none','disposition':'HOLD_PROPOSAL_ONLY','observed_at':'2027-01-02'}
    p=rehash_packet(p,stamp=True);need(not validate_packet(p),'Native Free Graph refused');return p
def build(receipt):
    r=proof_checks(receipt)
    coordinate='fruit-exchange:sha256:'+r['proof']
    w=Compiler('Fruit Exchange 011 | synthetic workshop','2027-01-02')
    s=w.source('proof',coordinate,r['nativeResult'],{'scope':'SYNTHETIC_RESEARCH','proof':r['proof'],'target':r['target'],'nativeResult':r['nativeResult'],'limits':r['limits']})
    w.node('root','world','Migrating Jig · synthetic workshop',s,'world','fruit011:workshop')
    ws=w.source('mass',coordinate+'#materials',r['nativeResult'],r['materials'])
    w.node('mass','receipt','Mass balance · 9,600 g = 9,000 g + 600 g',ws,'ability','fruit011:conservation','tested',scope='synthetic',**r['materials'])
    w.link('root','mass','Native replay verified once-counted material balance, not physical stock',ws,'tested')
    for x in r['candidates']:
        k=x['kind'];ss=w.source(k,coordinate+'#'+x['id'],x.get('certificate',r['target']),x)
        w.node(k,'artifact' if k=='jig' else 'receipt',{'jig':'Migrated jig · 4,200 g (synthetic)','pouch':'New pouch · 1,500 g (held synthetic)','pad':'New pad · 3,300 g (held synthetic)'}[k],ss,'tool' if k=='jig' else 'file','fruit:'+x['id'],'tested',birth_id=x['id'],grams=x['grams'],disposition=x['status'],scope='synthetic')
        w.link('root' if k=='jig' else 'jig',k,'Native original birth migrated once' if k=='jig' else 'Native certified productive ancestry; no independent child custody',ss,'tested')
    t=Compiler('Jubilee Crossing 001 | synthetic receiving desk','2027-01-02')
    tc='jubilee:crossing:'+receipt['recordId']
    ts=t.source('receipt',tc,r['nativeResult'],{'recordId':receipt['recordId'],'verification':'18 native checks','disposition':r['disposition'],'authority':r['authority']})
    t.node('root','world','Receiving Desk · held proposals',ts,'world','jubilee:receiving-desk')
    hs=t.source('holon',tc+'#holon',r['nativeResult'],r['holon'])
    t.node('holon','receipt','HOLON · no issuance / no settlement',hs,'ability','jubilee:holon-hold','tested',claims=0,lots=0,obligations=0,real_settlement=False,actual_inventory=0,actual_people_fed=0)
    t.link('root','holon','Native HOLON replay of held candidate vocabulary',hs,'tested')
    for x in r['candidates'][1:]:
        k=x['kind'];ss=t.source(k,tc+'#'+x['id'],x['certificate'],x)
        t.node(k,'artifact',k.title()+' · HOLD independent custody',ss,'file','fruit:'+x['id'],'proposed',birth_id=x['id'],certificate=x['certificate'],grams=x['grams'],disposition=x['status'],scope='synthetic')
        t.link('root',k,'Held proposal only; no stock or spendable right',ss,'proposed')
    return {'w1':packet(w,'workshop',r),'w2':packet(t,'receiving-desk',r)}
def compile_receipt(receipt,out):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    worlds=build(receipt)
    base={'schema':'game-lens.evidence-capsule/v1','profile':'fruit011-jubilee001','verification':'NATIVE_REPLAY_SYNTHETIC','provenance':{k:PIN[k] for k in ['crossingArchiveSha256','fruitArchiveSha256','receiptSha256','proofSha256','nativeResult','recordId']},'report':receipt,'worlds':worlds}
    wtmp=out/'witness-base.json';wtmp.write_text(json.dumps(base,ensure_ascii=False,indent=2)+'\n')
    subprocess.run(['node',str(ROOT/'evidence/forge_capsule.cjs'),str(wtmp),str(out)],cwd=ROOT,check=True)
    wtmp.unlink()
    for k,v in worlds.items():(out/('workshop-world.json' if k=='w1' else 'receiving-world.json')).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
    return out
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--output',required=True);ap.add_argument('--replayed-receipt',help='Compare an already executed native replay with pinned receipt; not arbitrary import');a=ap.parse_args()
    if a.replayed_receipt:
        b=Path(a.replayed_receipt).read_bytes();need(sha(b)==PIN['receiptSha256'],'Already replayed receipt bytes do not match');r=json.loads(b)
    else:r=native_replay()
    compile_receipt(r,a.output)
