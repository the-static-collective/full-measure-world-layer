"""Recover previously committed public Game Lens data and code byte-for-byte from sibling 001."""
import hashlib,shutil
from pathlib import Path
p=Path(__file__).resolve().parent
ancestor=p.parent/'game-lens-001'
pins={
 'src/lens.js':('donors/lens/lens.js','ac1339d2c4b89a89107a025b337a3b27922857309528c7b46436403c1472d950'),
 'donors/idgaf.js':('donors/lens/idgaf.js','af29f856671c2d9e91eff4737a851a62837a62e46896dd1cb45ad8967e0d7a78'),
 'data/collective-world.json':('data/collective-world.json','1430cfab9ea4ff1611c289001523a0763c08807670828973188c7f299be2bb8c'),
 'data/beacon-world.json':('data/beacon-world.json','42db1aedd1921bcc1554217ea36f8bad706ce2cf16a35f68df04b0425d2b45db')
}
for src,(dst,h) in pins.items():
 b=(ancestor/src).read_bytes()
 if hashlib.sha256(b).hexdigest()!=h:raise ValueError('Source differs from 004 frozen bytes '+src)
 out=p/dst;out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(b)
nested=p/'donors/donors';nested.mkdir(parents=True,exist_ok=True);shutil.copyfile(p/'donors/lens/idgaf.js',nested/'idgaf.js')
