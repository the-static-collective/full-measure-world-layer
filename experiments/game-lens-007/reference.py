"""Independent replay, no import of editor/solver. Original finite chamber rules."""
import json
from pathlib import Path
from collections import deque
def check(l,trace):
 w,h=l['w'],l['h'];cells=l['cells'];wires=l['wires']
 pos=cells.index('start');crates={i for i,t in enumerate(cells) if t=='crate'};latched=set()
 def powered(i):return all((z['from'] in crates or z['from']==pos) if cells[z['from']]=='plate' else z['from'] in latched for z in wires if z['to']==i)
 def point(x,y):return y*w+x if 0<=x<w and 0<=y<h else None
 for a in trace:
  assert cells[pos]!='exit'
  if a=='toggle':
   assert cells[pos]=='switch';latched.symmetric_difference_update({pos});continue
  dx,dy={'up':(0,-1),'down':(0,1),'left':(-1,0),'right':(1,0)}[a];x,y=pos%w,pos//w;dst=point(x+dx,y+dy)
  assert dst is not None and cells[dst] not in ('wall','pit')
  if cells[dst]=='gate':assert powered(dst)
  if dst in crates:
   q=point(x+2*dx,y+2*dy);assert q is not None and q not in crates and cells[q] in ('floor','plate','crate','start')
   crates.remove(dst);crates.add(q)
  if cells[dst] in ('rift-a','rift-b'):
   dst=cells.index('rift-b' if cells[dst]=='rift-a' else 'rift-a');assert dst not in crates
  pos=dst
 assert cells[pos]=='exit'
 return len(trace)
result={}
for f in sorted(Path('examples').glob('*.json')):
 x=json.loads(f.read_text());result[f.stem]=check(x['level'],x['verifiedPath'])
Path('INDEPENDENT-WITNESS.json').write_text(json.dumps({'source':'independent Python replay of modeled chambers','accepted':result,'physicalOutput':0},indent=2)+'\n')
print(result)
