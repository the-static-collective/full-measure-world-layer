from pathlib import Path
from gamebench import Compiler,dump
import json,hashlib
ROOT=Path(__file__).resolve().parent
doc=ROOT/'examples/beacon-world-source.json'
raw=doc.read_bytes(); data=json.loads(raw)
c=Compiler('Beacon Harbor · fictional tutorial world')
s=c.source('source','example:beacon-world-source.json','sha256:'+hashlib.sha256(raw).hexdigest(),data,bytes_digest='sha256:'+hashlib.sha256(raw).hexdigest())
for i,n in enumerate(data['sites']):c.node('n'+str(i),'world',n,s,'world','example:beacon/'+str(i))
for a,b in data['passages']:c.link('n'+str(a),'n'+str(b),'passage specified in original fictional example',s)
dump(c.packet(),ROOT/'data/beacon-world.json')
