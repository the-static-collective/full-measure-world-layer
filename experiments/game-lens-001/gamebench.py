#!/usr/bin/env python3
"""Game Lens 001: native Free Graph compiler and read-only workbench registry."""
from __future__ import annotations
import argparse,hashlib,json,os,stat,sys,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parent
FG=ROOT/'donors/free-graph'
sys.path.insert(0,str(FG))
from scripts.fg_core import validate_packet,packet_id,canonical_bytes
from scripts.fg_ops import rehash_packet,neighbors
def dump(d,path=None):
    t=json.dumps(d,ensure_ascii=False,indent=2)+'\n'
    if path:Path(path).write_text(t,encoding='utf-8')
    else:print(t,end='')
def digest(v):return 'sha256:'+hashlib.sha256(canonical_bytes(v)).hexdigest()
class Compiler:
    def __init__(self,title,at='2027-01-01'):
        self.title=title;self.at=at;self.sources=[];self.nodes=[];self.links=[];self.sids=set();self.nids=set()
    def source(self,k,coordinate,rev,observed,private=False,bytes_digest=None):
        if k in self.sids:raise ValueError('Duplicate source')
        self.sids.add(k)
        s={'id':k,'source_class':'direct-observation','authority':'source-local','locator':{'system':'local-files' if private else 'source observation','coordinate':coordinate,'revision':str(rev),'resolution':'bounded observation'},'observed_at':self.at,'acquisition':'read-only metadata inspection','digest':bytes_digest or digest(observed),'access':'private' if private else 'public','export':'pointer-only' if private else 'portable'}
        if private:s['redaction']='Content stays in selected local workspace; only path metadata was observed.'
        else:s['resolvable_pointer']=coordinate;s['excerpt']=json.dumps(observed,ensure_ascii=False,sort_keys=True)
        self.sources.append(s);return k
    def node(self,k,kind,label,sid,typ,alias,status='observed',**detail):
        if k in self.nids:raise ValueError('Duplicate node')
        self.nids.add(k);self.nodes.append({'id':k,'kind':kind,'label':label,'status':status,'source_ids':[sid],'aliases':[alias],'extensions':dict(game_type=typ,**detail)})
        return k
    def link(self,a,b,qualifier,sid,status='observed'):
        self.links.append({'id':'l'+str(len(self.links)),'from':a,'to':b,'verb':'connects','qualifier':qualifier,'status':status,'source_ids':[sid],'authority':'none'})
    def packet(self):
        p={'schema':'free-graph.packet/v0','purpose':self.title,'modes':['re-enter','seed'],'scope':{'task':'Playable source projection, not source authority','worlds':['Game Lens 001']},'task_world_cut':{'status':'not-required','selected_ids':[],'owner_head_source_ids':[],'omitted':[],'rationale':'Read-only interpretation; no execution or owner adoption.'},'sources':self.sources,'nodes':self.nodes,'links':self.links,'residual_fog':['A captured open issue is not a current permission. Missing relationships are not evidence of absence.'], 'non_imports':['No credentials, private notebooks, raw files, automatic actions, or simulated achievements.'],'extensions':{'projection':'gamelens-001','observed_at':self.at}}
        return rehash_packet(p,stamp=True)
def from_capture(data):
    c=Compiler('The Static Collective · observed terrain',data['observed_at'])
    idx=c.source('capture','https://github.com/the-static-collective','observed-'+c.at,{'scope':'20 deliberately selected repository refs; not comprehensive'})
    hub=c.node('hub','world','The Collective Kingdom',idx,'world','collective:game-lens')
    for r in data['repos']:
        if not r['head']:continue
        k='repo:'+r['name'];src=c.source('s:'+k,r['url']+'/tree/'+r['head'],r['head'],{'repository':r['name'],'ref':'HEAD','head':r['head'],'commit_message':r.get('commit_message'),'commit_date':r.get('commit_date')})
        c.node(k,'world',r['name'],src,'repo','github:'+r['name'],head=r['head'])
        c.link(hub,k,'selected repository in this capture',idx)
        ev='commit:'+r['name']
        c.node(ev,'receipt',r.get('commit_message') or ('HEAD '+r['head'][:8]),src,'commit','github:commit:'+r['name']+':'+r['head'],date=r.get('commit_date'),head=r['head'])
        c.link(k,ev,'observed HEAD commit event',src)
    for p in data['prs']:
        repo='repo:'+p['repo']
        if repo not in c.nids:continue
        k='pr:'+p['repo']+':'+str(p['number'])
        src=c.source('s:'+k,p['url'],p['head'],p)
        bn='branch:'+p['repo']+':'+p['branch']
        if bn not in c.nids:
            c.node(bn,'artifact',p['branch'],src,'branch','github:'+p['repo']+':'+p['branch'],head=p['head'])
            c.link(repo,bn,'observed PR head branch',src)
        stat='proposed' if p['state']=='open' else 'observed'
        c.node(k,'question' if p['state']=='open' else 'artifact',p['title'],src,'pull-request','github:pr:'+p['repo']+':'+str(p['number']),stat,pr_state=p['state'],draft=p['draft'],merged=p['merged'],head=p['head'],quest='Review the current source and acceptance gates' if stat=='proposed' else None)
        c.link(bn,k,'pull request references this exact branch head',src)
    for p in data['issues']:
        repo='repo:'+p['repo']
        if repo not in c.nids:continue
        k='issue:'+p['repo']+':'+str(p['number'])
        src=c.source('s:'+k,p['url'],p.get('updated_at') or 'observed-'+c.at,p)
        c.node(k,'question',p['title'],src,'issue','github:issue:'+p['repo']+':'+str(p['number']),'unresolved' if p['state']=='open' else 'observed',issue_state=p['state'],quest='Read the open issue and identify the smallest evidence-bearing next step' if p['state']=='open' else None)
        c.link(repo,k,'issue belongs to repository at observation',src)
    for i,(a,b,rel,url) in enumerate(data['relations']):
        if 'repo:'+a in c.nids and 'repo:'+b in c.nids:
            s=c.source('rel'+str(i),data['relation_source'],'gitbook-relations-observed-'+c.at,{'from':a,'to':b,'declared_relation':rel,'owner_source':url})
            c.link('repo:'+a,'repo:'+b,'declared '+rel+' (not runtime proof)',s,'observed')
    s=c.source('registry-index','workspace:/data/observed.json','2027-01-01-reconnaissance',{'label':'Recovered complete named candidate inventory; exact public Git pins separately inspected'},private=True)
    r=c.node('registry','world','The Arcade Foundry',s,'registry','gamebench:registry')
    c.link(hub,r,'workbench registry is a visible territory',s)
    for i,t in enumerate(data['registry']):
        k='tool:'+str(i);rev=t.get('revision') or 'reference-only-'+c.at
        pointer=t['url']+('/tree/'+rev if t.get('repo') and t.get('revision') else '')
        ss=c.source('s:'+k,pointer,rev,t)
        c.node(k,'artifact',t['name'],ss,'tool','gamebench:'+t['name'],status='observed',role=t['role'],installation=t['status'],license=t.get('license'),revision=t.get('revision'))
        c.link(r,k,'registry candidate; not an installed capability',ss)
    # The actual native grammar is a functioning instrument, not an abstract tool seat.
    s=c.source('fg-native','https://github.com/the-static-collective/free-graph/tree/5164ecd36e2456e360daa28c659d5d75d241aa39','5164ecd36e2456e360daa28c659d5d75d241aa39',{'tests':6,'validator':'native executed','scope':'bounded local test only'})
    n=c.node('fg-ability','artifact','Free Graph · native world compiler',s,'ability','gamebench:free-graph-native','tested',installation='LOCAL_NATIVE_TESTED')
    c.link(r,n,'native validator and traversal available locally',s,'tested')
    c.link('repo:free-graph',n,'recovered native source',s,'tested')
    return c.packet()
SKIP={'node_modules','__pycache__','build','dist','target','toolchain','testdeps','.git','.env','.codex','.aws','.agents','.ssh','secrets','credentials','keys'}
def local_folder(path,maxfiles=160,manifest=False):
    root=Path(path).resolve(strict=True)
    if not root.is_dir():raise ValueError('Choose a directory')
    c=Compiler('Local workspace · '+root.name)
    rootkey=c.source('s:root','workspace:/','selected folder',{'root':root.name},private=True)
    c.node('root','world',root.name,'s:root','folder','workspace:/')
    n=0;skipped=0
    for base,dirs,files in os.walk(root,followlinks=False):
        base=Path(base)
        dirs[:]=sorted(d for d in dirs if d not in SKIP and not d.startswith('.') and not (base/d).is_symlink())
        relbase=base.relative_to(root).as_posix();parent='root' if relbase=='.' else 'd:'+relbase
        if parent not in c.nids:continue
        for d in dirs:
            if n>=maxfiles:break
            rel=(base/d).relative_to(root).as_posix();s=c.source('s:d:'+rel,'workspace:/'+rel,'directory',{'path':rel},private=True);c.node('d:'+rel,'world',d,s,'folder','workspace:/'+rel);c.link(parent,'d:'+rel,'observed containment',s);n+=1
        for f in sorted(files):
            if n>=maxfiles:break
            p=base/f;lower=f.lower()
            if f.startswith('.') or p.is_symlink() or any(z in lower for z in ('credential','secret','token','password','id_rsa','signing')) or p.suffix.lower() in {'.pem','.pfx','.key','.jks','.sqlite','.db','.env','.zip','.apk'}:skipped+=1;continue
            try:
                st=p.stat()
                if not stat.S_ISREG(st.st_mode):skipped+=1;continue
                rel=p.relative_to(root).as_posix()
                # Metadata only: no file bytes opened, private names kept local.
                meta={'path':rel,'size_bytes':st.st_size,'mtime_ns':st.st_mtime_ns}
                ss=c.source('s:f:'+rel,'workspace:/'+rel,'metadata-only',meta,private=True)
                c.node('f:'+rel,'artifact',f,ss,'file','workspace:/'+rel,size_bytes=st.st_size,revision='metadata only')
                c.link(parent,'f:'+rel,'observed containment',ss);n+=1
            except OSError:skipped+=1
        if n>=maxfiles:break
    if manifest and (root/'package.json').is_file() and not (root/'package.json').is_symlink() and (root/'package.json').stat().st_size<=65536:
        try:
            raw=(root/'package.json').read_bytes();m=json.loads(raw)
            deps=m.get('dependencies',{})
            if isinstance(deps,dict):
                ss=c.source('s:package-deps','workspace:/package.json','sha256:'+hashlib.sha256(raw).hexdigest(),{'scope':'dependency manifest'},private=True,bytes_digest='sha256:'+hashlib.sha256(raw).hexdigest())
                for i,(name,version) in enumerate(sorted(deps.items())[:50]):
                    if isinstance(name,str) and isinstance(version,str) and len(name)<=100 and len(version)<=120:
                        k='dep:'+str(i);c.node(k,'artifact',name,ss,'dependency','workspace:dependency:'+name,version=version,installation='DECLARED_NOT_VERIFIED')
                        c.link('root',k,'declared dependency; not installed or executed',ss)
        except (OSError,ValueError,TypeError):pass
    packet=c.packet();packet.pop('packet_id',None);packet['residual_fog'].append(f'Local aperture capped at {maxfiles} entries; {skipped} skipped files; symlinks, hidden paths and likely secrets excluded. Only metadata; the package manifest is read if explicitly enabled.')
    return rehash_packet(packet,stamp=True)
def checked(path):
    p=json.loads(Path(path).read_text());errs=validate_packet(p)
    if errs:raise ValueError('; '.join(errs))
    return p
def main():
    extensions={'tools':('toolbench.py',sys.executable),'forge':('campaign_cli.cjs','node'),'godot':('godot_export.py',sys.executable),'crisp':('crisp_export.py',sys.executable),'multiverse':('expedition_cli.cjs','node'),'cartridge':('expedition_export.py',sys.executable),'runtimes':('engine_doctor.py',sys.executable)}
    if len(sys.argv)>1 and sys.argv[1] in extensions:
        filename,exe=extensions[sys.argv[1]]
        raise SystemExit(subprocess.call([exe,str(ROOT/filename),*sys.argv[2:]]))
    a=argparse.ArgumentParser(description=__doc__,epilog="003 extensions: tools (list/fetch/verify), forge WORLD [RECIPE|-] [SEED BUDGET], godot WORLD --output DIR, crisp WORLD --output HTML; 004 multiverse RECIPE WORLD WORLD..., cartridge ENGINE RECIPE WORLD WORLD... --output HTML, runtimes.");s=a.add_subparsers(dest='cmd',required=True)
    x=s.add_parser('capture');x.add_argument('--input',default=str(ROOT/'data/observed.json'));x.add_argument('--output',required=True)
    x=s.add_parser('open');x.add_argument('folder');x.add_argument('--output',required=True);x.add_argument('--max-entries',type=int,default=160);x.add_argument('--manifest',action='store_true')
    x=s.add_parser('doctor');x.add_argument('packet',nargs='?')
    x=s.add_parser('registry');x.add_argument('--tool')
    x=s.add_parser('neighbors');x.add_argument('packet');x.add_argument('node');x.add_argument('--depth',type=int,default=1)
    x=s.add_parser('export');x.add_argument('packet');x.add_argument('--output',required=True)
    v=a.parse_args()
    if v.cmd=='capture':dump(from_capture(json.loads(Path(v.input).read_text())),v.output)
    if v.cmd=='open':
        if not 1<=v.max_entries<=500:raise ValueError('1–500 entries only')
        target=Path(v.output).resolve();selected=Path(v.folder).resolve()
        if target.exists() or target.is_relative_to(selected):raise ValueError('Choose a new output file outside the inspected folder.')
        dump(local_folder(v.folder,v.max_entries,v.manifest),target)
    if v.cmd=='doctor':
        if v.packet: p=checked(v.packet);print(json.dumps({'valid':True,'packet_id':packet_id(p),'nodes':len(p['nodes']),'sources':len(p['sources']),'links':len(p['links'])}))
        else:print('Free Graph source present; registry metadata only, no external engines launched.')
    if v.cmd=='registry':
        r=json.loads((ROOT/'data/observed.json').read_text())['registry'];dump([x for x in r if not v.tool or v.tool.lower() in x['name'].lower()])
    if v.cmd=='neighbors':dump(neighbors(checked(v.packet),v.node,min(max(v.depth,0),4)))
    if v.cmd=='export':
        from build import build
        out=Path(v.output)
        if out.exists():raise ValueError('Choose a new cartridge filename.')
        build(checked(v.packet),out)
if __name__=='__main__':main()
