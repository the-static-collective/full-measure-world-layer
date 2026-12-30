#!/usr/bin/env python3
"""Bind locally selected recordings to known catalog metadata, never fetch audio."""
import argparse, hashlib, json, pathlib, re, subprocess, itertools
from collections import Counter
import numpy as np

VOCAB=('rosemary','rose','blue','gold','golden','light','morning','home','bloom','rain','window','grace','mercy','prayer')
SHA=re.compile(r'^[0-9a-f]{64}$'); UUID=re.compile(r'^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$')
def digest(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def read(p):return json.loads(pathlib.Path(p).read_text())
def write(p,d):pathlib.Path(p).write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
def bound_report(r,sha):
 c=r['coverage']; return r['schema']=='humkin.deep-listener/v1' and r['source']['sha256']==sha and c['gaps_in_decoded_stream']==0 and not c.get('duration_disagreement') and abs(c['decoded_seconds']-c['continuous_to'])<.01

def crosswalk(tags,sha,seconds,suno,published):
 if not SHA.fullmatch(sha) or seconds<=0:raise ValueError('Invalid local identity')
 comment=tags.get('comment',''); hit=re.search(r'(?:^|;\s*)id=([a-f0-9-]{36})(?:$|;)',comment)
 sid=hit.group(1) if hit and UUID.fullmatch(hit.group(1)) and comment.startswith('made with suno') else None
 sc=[r for r in suno if sid and r.get('id')==sid and abs(float(r.get('duration_seconds') or 0)-seconds)<.15]
 # A tag is a declared source ID, not cryptographic proof of Suno bytes. The exact SHA crossing to the radio is stronger.
 pc=[r for r in published if r.get('enabled') is True and r.get('kind')!='bumper' and r.get('sha256')==sha and abs(float(r.get('duration_seconds') or 0)-seconds)<.15 and UUID.fullmatch(str(r.get('id',''))) and re.fullmatch(r'[a-f0-9-]{36}/[a-f0-9]{64}\.mp3',str(r.get('storage_path',''))) and str(r.get('storage_path','')).endswith('/'+sha+'.mp3') and (r.get('storage_provider')!='r2' or str(r.get('r2_object_key','')).endswith('/'+sha+'.mp3'))]
 sr=sc[0] if len(sc)==1 else None; pr=pc[0] if len(pc)==1 else None
 return {'suno_id':sid,'suno_status':'EMBEDDED_ID_AND_DURATION_MATCH' if sr else 'UNRESOLVED', 'created':str(sr.get('created_at',''))[:10] if sr else None,'parent':sr.get('source_id') if sr else None,'public_status':'EXACT_HASH_AND_DURATION_MATCH' if pr else ('AMBIGUOUS' if len(pc)>1 else 'UNRESOLVED'), 'public_ref':{'id':'crate-'+pr['id'],'ms':round(float(pr['duration_seconds'])*1000),'sha256':sha} if pr else None,'public_title':pr.get('title') if pr else None}

def describe(path,r,suno,public):
 path=pathlib.Path(path);sha=digest(path)
 if not bound_report(r,sha):raise ValueError('Stale or incomplete listening receipt')
 meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-protocol_whitelist','file,pipe','-show_entries','format=duration:format_tags','-of','json',str(path.resolve())],timeout=30))['format'];tags=meta.get('tags',{});tags={k.lower():v for k,v in tags.items()}
 text=tags.get('lyrics-eng',tags.get('lyrics',''));words=Counter(re.findall(r"\b[a-z]+\b",text.lower())); motifs={w:words[w] for w in VOCAB if words[w]>=2}
 sec=r['coverage']['decoded_seconds'];x=crosswalk(tags,sha,sec,suno,public)
 if digest(path)!=sha:raise ValueError('Source changed')
 return {'name':path.name,'title':tags.get('title',path.stem),'sha256':sha,'seconds':sec,'size':path.stat().st_size,'identity':x,'lyric_words':motifs, 'lyric_witness':'embedded text lexical counts; not time-aligned or verified sung lyrics','rms_db':round(float(np.mean([w['rms_db'] for w in r['windows']])),2),'centroid_hz':round(float(np.mean([w['centroid_hz'] for w in r['windows']])),2)}

def lens(r):
 w=[x for x in r['windows'] if abs(x['end']-x['start']-5)<.0001]
 if any(abs(row['start']-5*i)>.0001 for i,row in enumerate(w)):raise ValueError('Noncontiguous receipt')
 return (np.array([[x['rms_db']/15,x['centroid_hz']/400,*x['bands'],x['flux']] for x in w]),np.array([x['pitch_class_power'] for x in w]))
def compare(report_a,report_b,n=8):
 aa,ap=lens(report_a);ba,bp=lens(report_b)
 if min(len(aa),len(ba))<n:return None
 def pairdist(a,b):return np.sqrt(np.maximum(0,np.sum(a*a,axis=1)[:,None]+np.sum(b*b,axis=1)[None,:]-2*a@b.T))
 ad,pd=pairdist(aa,ba),pairdist(ap,bp);m,k=len(aa)-n+1,len(ba)-n+1
 da=sum(ad[q:q+m,q:q+k] for q in range(n))/n;dp=sum(pd[q:q+m,q:q+k] for q in range(n))/n
 if min(np.median(da),np.median(dp))<1e-9:return None
 order=np.argsort((da/np.median(da)+dp/np.median(dp)).ravel());rng=np.random.default_rng(42);idx=np.arange(n);perms=[rng.permutation(n) for _ in range(100)]
 for z in order:
  x,y=np.unravel_index(z,da.shape);av,pv=da[x,y],dp[x,y];ar,pr=float(np.mean(da<=av)),float(np.mean(dp<=pv))
  if ar>.01 or pr>.01:continue
  if np.mean(aa[x:x+n,0])<-55/15 or np.mean(ba[y:y+n,0])<-55/15:continue
  ab=np.median([np.mean(ad[x+idx,y+h]) for h in perms]);pb=np.median([np.mean(pd[x+idx,y+h]) for h in perms]);ag,pg=1-av/max(ab,1e-9),1-pv/max(pb,1e-9)
  if min(ag,pg)<.10:continue
  return {'a_sha256':report_a['source']['sha256'],'b_sha256':report_b['source']['sha256'],'a_start':int(x*5),'b_start':int(y*5),'seconds':n*5,'acoustic_rank_fraction':round(ar,7),'pitch_rank_fraction':round(pr,7),'acoustic_order_advantage':round(float(ag),4),'pitch_order_advantage':round(float(pg),4),'compared_pairs':int(da.size),'status':'MACHINE_CANDIDATE_NOT_MELODIC_IDENTITY'}
 return None

def main():
 p=argparse.ArgumentParser();p.add_argument('--reports',nargs='+',required=True);p.add_argument('--audio',nargs='+',required=True);p.add_argument('--suno',required=True);p.add_argument('--public',required=True);p.add_argument('--output',required=True);a=p.parse_args();reports=[read(x) for x in a.reports];rm={r['source']['sha256']:r for r in reports};report_digests={r['source']['sha256']:digest(p) for p,r in zip(a.reports,reports)};suno=read(a.suno)['items'];public=read(a.public);data=[]
 for path in a.audio:
  sha=digest(path)
  if sha not in rm:raise ValueError('No exact listening receipt')
  if not any(x['sha256']==sha for x in data):data.append({**describe(path,rm[sha],suno,public),'source_receipt_sha256':report_digests[sha]})
 if len(data)>64:raise ValueError('Limit: 64 selected tracks per pass')
 edges=[]
 for x,y in itertools.combinations(data,2):
  e=compare(rm[x['sha256']],rm[y['sha256']]);
  if e:edges.append(e)
 out={'schema':'humkin.orchard/v1','catalog_witness':{'suno_snapshot_sha256':digest(a.suno),'public_metadata_snapshot_sha256':digest(a.public)},'recordings':data,'cross_recording_candidates':edges,'compared_recording_pairs':len(data)*(len(data)-1)//2,'limits':['Acoustic comparisons are candidate relations only; no exact melody claims.','Embedded ID plus catalog time match does not authenticate original Suno bytes.','Exact published hash bridge only, no title fallback.','No audio or lyrics in output; local-only evidence.']};write(a.output,out)
if __name__=='__main__':main()
