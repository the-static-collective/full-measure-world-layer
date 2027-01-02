#!/usr/bin/env python3
"""Source-only workbench for the previously pinned Game Lens registry."""
from __future__ import annotations
import argparse, datetime, hashlib, json, os, re, shutil, subprocess, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
REGISTRY=ROOT/'data'/'observed.json'
def catalog():
    return json.loads(REGISTRY.read_text())['registry']
def slug(t):
    return re.sub(r'[^a-z0-9]+','-',t['name'].lower()).strip('-')
def selectable(t):
    return bool(re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', t.get('repo') or '') and re.fullmatch(r'[0-9a-f]{40}',t.get('revision') or '') and t.get('repo').split('/')[0] not in ('.','..') and t.get('repo').split('/')[1] not in ('.','..'))
def env():
    e=os.environ.copy()
    for k in list(e):
        if k.startswith('GIT_'):e.pop(k)
    e.update(GIT_CONFIG_NOSYSTEM='1',GIT_CONFIG_GLOBAL=os.devnull,GIT_TERMINAL_PROMPT='0',GIT_PROTOCOL_FROM_USER='0',GIT_ALLOW_PROTOCOL='https:file')
    # Honor the host's configured CA bundle; never disable TLS verification.
    cafile=e.get('SSL_CERT_FILE') or e.get('REQUESTS_CA_BUNDLE')
    if cafile and Path(cafile).is_file():e['GIT_SSL_CAINFO']=cafile
    return e
def git(args,where,timeout=90):
    return subprocess.run(['git','-c','core.hooksPath='+os.devnull,'-c','protocol.ext.allow=never','-c','submodule.recurse=false',*args],cwd=where,env=env(),capture_output=True,text=True,timeout=timeout,check=True).stdout.strip()
def lock_for(t,base):
    return base/slug(t)/'SOURCE-LOCK.json'
def verify(t,base):
    loc=base/slug(t); repo=loc/'source'
    if not loc.exists():return {'tool':t['name'],'status':'NOT_DOWNLOADED'}
    try:
        if loc.is_symlink() or repo.is_symlink():raise ValueError('Refused symlink')
        receipt=json.loads(lock_for(t,base).read_text())
        if receipt['revision']!=t['revision'] or receipt['repo']!=t['repo']:raise ValueError('Wrong source lock')
        head=git(['rev-parse','HEAD'],repo,15);changes=git(['status','--porcelain','--untracked-files=all'],repo,15)
        if head!=t['revision'] or changes:raise ValueError('Source pin or tracked/untracked contents changed')
        return {**receipt,'status':'SOURCE_VERIFIED_NOT_INSTALLED'}
    except (OSError,ValueError,KeyError,subprocess.SubprocessError) as e:return {'tool':t['name'],'status':'UNVERIFIED','detail':str(e)[:400]}
def acquire(t,base,*,fixture_url=None):
    if not selectable(t):return {'tool':t['name'],'status':'REFERENCE_ONLY'}
    if not shutil.which('git'):raise ValueError('git unavailable')
    base.mkdir(parents=True,exist_ok=True)
    final=base/slug(t)
    if final.exists():return verify(t,base)
    with tempfile.TemporaryDirectory(dir=base,prefix='.fetch-') as tmp:
        workspace=Path(tmp)/'seat'; workspace.mkdir(); repo=workspace/'source';repo.mkdir()
        url=fixture_url or 'https://github.com/'+t['repo']+'.git'
        git(['init','--quiet'],repo,15)
        git(['fetch','--quiet','--no-tags','--depth=1','--no-recurse-submodules',url,t['revision']],repo)
        head=git(['rev-parse','FETCH_HEAD'],repo,15)
        if head!=t['revision']:raise ValueError('Resolved commit differs from pinned revision')
        git(['checkout','--quiet','--detach',head],repo)
        # Do not run dependency managers, build scripts, Git hooks, LFS or submodules.
        receipt={'tool':t['name'],'repo':t['repo'],'revision':head,'source_url':url,'license':t.get('license'),'observed_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'SOURCE_VERIFIED_NOT_INSTALLED','runtime':'NOT_TESTED'}
        (workspace/'SOURCE-LOCK.json').write_text(json.dumps(receipt,indent=2)+'\n')
        workspace.rename(final)
    return verify(t,base)
def main():
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--home',default=str(ROOT/'.gamebench'));s=a.add_subparsers(dest='cmd',required=True)
    l=s.add_parser('list');l.add_argument('--query',default='')
    f=s.add_parser('fetch');f.add_argument('tool',nargs='?');f.add_argument('--all',action='store_true')
    v=s.add_parser('verify');v.add_argument('tool',nargs='?')
    opts=a.parse_args();base=Path(opts.home).expanduser().resolve()
    if opts.cmd=='list':
        rows=[{'id':slug(t),'name':t['name'],'license':t.get('license'),'revision':t.get('revision'),'fetchable_pin':selectable(t),'local':verify(t,base)['status'] if selectable(t) else 'REFERENCE_ONLY'} for t in catalog() if opts.query.lower() in (t['name']+' '+t['role']).lower()]
        print(json.dumps(rows,indent=2));return
    if opts.cmd=='fetch' and bool(opts.tool)==opts.all:a.error('Choose a tool ID or --all')
    chosen=[t for t in catalog() if not opts.tool or opts.tool.lower() in (slug(t),t['name'].lower())]
    if not chosen:a.error('No matching tool ID. Use list.')
    results=[]
    for t in chosen:
        try:result=acquire(t,base) if opts.cmd=='fetch' else verify(t,base) if selectable(t) else {'tool':t['name'],'status':'REFERENCE_ONLY'}
        except (OSError,ValueError,subprocess.SubprocessError) as e:
            error=(getattr(e,'stderr',None) or str(e))[:500]
            result={'tool':t['name'],'status':'FETCH_FAILED','detail':error}
        print(json.dumps(result),flush=True);results.append(result)
    if any(r['status'] in ('FETCH_FAILED','UNVERIFIED') for r in results):raise SystemExit(2)
if __name__=='__main__':main()
