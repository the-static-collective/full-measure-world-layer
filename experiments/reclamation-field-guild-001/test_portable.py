"""Deterministic generated source controls without a browser."""
from pathlib import Path
from html.parser import HTMLParser
import base64, hashlib, json, subprocess, sys
ROOT=Path(__file__).resolve().parent
def build():
 for name in ['reclamation','field-guild']:
  subprocess.run([sys.executable,str(ROOT/name/('build.py' if name=='reclamation' else 'build_board.py'))],check=True)
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.buff=None;self.scripts=[];self.images=[];self.external=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  for field in ('src','href'):
   if a.get(field,'').startswith(('http:','https:','//')):self.external.append(a[field])
  if tag=='script':self.buff=(a,[])
  if tag=='img':self.images.append(a['src'])
 def handle_data(self,data):
  if self.buff is not None:self.buff[1].append(data)
 def handle_endtag(self,tag):
  if tag=='script' and self.buff:
   self.scripts.append((self.buff[0],''.join(self.buff[1])));self.buff=None
def inspect(path):
 p=Page();p.feed(path.read_text());assert not p.external
 for img in p.images:
  assert img.startswith('data:image/svg+xml;base64,')
  assert base64.b64decode(img.split(',',1)[1])==(ROOT/'cover.svg').read_bytes()
 for attrs,source in p.scripts:
  if attrs.get('type')!='application/json':
   subprocess.run(['node','--check','-'],input=source,text=True,check=True)
 return p
build()
paths=[ROOT/'reclamation/Reclamation-Graphic-Novel.html',ROOT/'reclamation/quiet.html',ROOT/'field-guild/Field-Guild.html']
before=[hashlib.sha256(p.read_bytes()).hexdigest() for p in paths];build()
assert before==[hashlib.sha256(p.read_bytes()).hexdigest() for p in paths]
for p in paths:inspect(p)
state=json.loads(next(s for a,s in inspect(paths[-1]).scripts if a.get('id')=='campaign'))
assert state['event_count']==10
assert {q['id']:q['state'] for q in state['quests']}=={'catalog-identity':'ACCEPTED','fixture-check':'ACCEPTED','cache-compare':'AVAILABLE','shelf-check':'HUMAN','catalog-options':'BLOCKED'}
assert all(a['name'].startswith('Fictional ') for a in state['agents'].values())
for p in paths:
 assert not any(x in p.read_text() for x in ['Owner reports','private/guild.sqlite','reclamation.tomorrow.v1\x27;let state'])
print('PASS deterministic dual builds; offline inline resource and JS syntax checks; fictional state, dependencies, and independent receipt boundaries.')
