"""Independent controls and real local library specimen. No audio in returned package."""
import copy,hashlib,json,os,pathlib,shutil,tempfile,time,unittest
import hand as H
P=pathlib.Path
HERE=P(__file__).parent
FIELDS=HERE/'private'
RECIPE=[{'title':'I. Morning','term':'morning','count':1},{'title':'II. Blue','term':'blue','count':1},{'title':'III. Light','term':'light','count':1}]
def assert_true(x,label,results):
    if not x:raise AssertionError(label)
    results.append(label)
def refused(fn):
    try:fn()
    except (ValueError,RuntimeError):return True
    return False
def fixture(base):
    a=H.Archive(base/'index.sqlite',base/'side.sqlite')
    return a
def real(inputdir,out):
    checks=[];H.source_check();ORCHARD=H.read(FIELDS/'orchard.json');RECEIPTS=H.receipt_map(FIELDS/'listener-receipts')
    with tempfile.TemporaryDirectory(prefix='hand-field-') as d:
        t=P(d)
        for label in ['Blue','Green']:shutil.copytree(inputdir/label,t/label)
        originals={x.name:H.filehash(x) for x in t.glob('*/*.mp3')}
        a=fixture(t)
        for label in ['Blue','Green']:H.scan(a,t/label,label)
        # Native search from remembered index, not hardcoded paths.
        c={'archive':a,'query':'','orchard':ORCHARD,'receipts':RECEIPTS,'recipe':RECIPE}
        goals=['movement','reconnect']
        p=H.plan(c,goals)
        assert_true(p['status']=='CANDIDATE' and len(p['steps'])==5,'typed plan composed from five existing operators',checks)
        # Disconnect the Green volume, search/verify independently, and expose distinction.
        (t/'Green').rename(t/'unplugged')
        a=fixture(t);c['archive']=a
        all_rows=H.lookup(c);v=H.verify({**c,'hits':all_rows})
        assert_true(len(all_rows)==5 and sum(x['state']=='REMEMBERED_RECONNECT' for x in v)==2,'all five real tracks discoverable with two absent',checks)
        rplan=H.plan(['archive','query'],['reconnect'])
        r=H.execute(rplan,{'archive':a,'query':''},True)
        assert_true(len(r['outputs']['reconnect'])==2,'reconnect report survives disappearance and new Archive process',checks)
        assert_true(all('Green' in x['location'] for x in r['outputs']['reconnect']),'correct drive label on absent recordings',checks)
        hold_recipe=[{'title':'Light study','term':'light','count':3}]
        assert_true(refused(lambda:H.execute(p,{**c,'recipe':hold_recipe},True)),'insufficient fresh evidence holds rather than using absent files',checks)
        (t/'unplugged').rename(t/'Green');a=fixture(t);c['archive']=a
        start=time.perf_counter();result=H.execute(p,c,True);auto_ms=(time.perf_counter()-start)*1000
        m=result['outputs']['movement'];refs=m['score']['items']
        assert_true(len(refs)==3 and len({x['sha256'] for x in refs})==3 and m['editableReplay'],'three unique editable recording references',checks)
        assert_true(all(x['sha256'] in originals.values() for x in refs) and not m['receipt']['missing'],'independent exact identity and flatten validation',checks)
        # Strong classical baseline: direct native orchestration, identical inputs and evidence.
        start=time.perf_counter()
        hits=H.lookup(c);verified=H.verify({**c,'hits':hits});bound=H.bind({**c,'verified':verified})
        classic=H.movement({**c,'bound':bound});classic_ms=(time.perf_counter()-start)*1000
        assert_true(classic['movement']==m['movement'],'strong direct classical chain agrees exactly',checks)
        assert_true({x.name:H.filehash(x) for x in t.glob('*/*.mp3')}==originals,'original bytes unchanged',checks)
        H.write(out/'movement.json',m['movement']);H.write(out/'score.json',m['score']);H.write(out/'return.json',result);H.write(out/'reconnect.json',r)
        H.write(out/'field-plan.json',p)
        return {'checks':checks,'results':{'duration_ms':m['receipt']['ms'],'actual_tracks':5,'offline_tracks':2,'movement_tracks':3,'title_lanes':[g['title'] for g in m['groups']],'classical_ms':round(classic_ms,2),'composed_ms':round(auto_ms,2),'same_result':True,'source_media_bundled':False,'physical_drives':False,'catalog_crosswalk':'historical exact match, not current public stream verification'}}
def other(out):
    checks=[]
    with tempfile.TemporaryDirectory(prefix='hand-second-') as d:
        t=P(d);(t/'Book').mkdir();(t/'Travel').mkdir()
        content='A fictional garden observation.\n';(t/'Book'/'note.txt').write_text(content);(t/'Travel'/'copy.txt').write_text(content);(t/'Book'/'other.txt').write_text('different')
        a=fixture(t)
        H.scan(a,t/'Book','Book');H.scan(a,t/'Travel','Travel');(t/'Travel').rename(t/'away')
        a=fixture(t)
        c={'archive':a,'query':''}
        p=H.plan(c,['duplicates','reconnect'])
        got=H.execute(p,c,True)
        assert_true(len(got['outputs']['duplicates'])==1 and len(got['outputs']['duplicates'][0]['locations'])==2,'second domain: duplicate document locations',checks)
        assert_true(got['outputs']['reconnect'][0]['location'].startswith('Travel'),'second domain: correct remembered volume',checks)
        assert_true('orchard.bind' not in p['steps'] and 'humkin.arrange' not in p['steps'],'no music-specific operators needed',checks)
        assert_true(refused(lambda:H.execute(p,c,False)),'authorization denial',checks)
        tamper=copy.deepcopy(p);tamper['steps'].reverse()
        assert_true(refused(lambda:H.execute(tamper,c,True)),'tampered packet rejected',checks)
        assert_true(H.plan(c,['movement'])['status']=='HOLD_UNREACHED','missing typed ingredients stay open',checks)
        assert_true(H.plan(c,['duplicates'],allow=['fileport.search'])['status']=='HOLD_UNREACHED','withdrawn operator stops route',checks)
        assert_true(H.plan(c,['duplicates'],budget=1)['status']=='HOLD_UNREACHED','budget respected',checks)
        assert_true(refused(lambda:H.plan(c,['duplicates'],allow=['arbitrary-shell'])),'unknown operator refused',checks)
        # Mutation after scan: identical name, changed bytes cannot be admitted.
        p0=t/'Book'/'note.txt';p0.write_text('corrupt')
        fresh=H.verify({**c,'hits':H.lookup(c)})
        assert_true(any(x['title']=='note.txt' and x['state'].startswith('HOLD') for x in fresh),'changed recording/document refused',checks)
        solo=H.plan(['verified'],['duplicates'])
        assert_true(solo['steps']==['ghot.duplicates'],'single-capability no-gain case does not add steps',checks)
        H.write(out/'second-plan.json',p);H.write(out/'second-return.json',got)
    return {'checks':checks,'scope':'synthetic independent document challenge','unknown_inquiry':H.inquiry('fresh recording source or exact evidence')}
def main():
    import argparse
    ap=argparse.ArgumentParser();ap.add_argument('--input',type=P);ap.add_argument('--out',type=P,required=True);args=ap.parse_args();args.out.mkdir(parents=True,exist_ok=True)
    proof={'second':other(args.out)}
    if args.input:proof['field']=real(args.input,args.out)
    H.write(args.out/'PROOF.json',proof);print(json.dumps(proof,indent=2))
if __name__=='__main__':main()
