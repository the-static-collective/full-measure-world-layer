"""Recover EXACT archived Jubilee/FE011 code and signed synthetic fixture; no arbitrary code or path dispatch."""
from pathlib import Path,PurePosixPath
import hashlib,json,sys,subprocess,tempfile,zipfile,stat
ROOT=Path(__file__).resolve().parents[1]
PIN=json.loads((ROOT/'evidence/PARENT-PINS.json').read_text())
DONOR=ROOT/'donors/jubilee'
def sha(b):return hashlib.sha256(b).hexdigest()
def need(v,m):
    if not v:raise ValueError(m)
def native_replay():
    a=DONOR/'JUBILEE-FRUIT-CROSSING-001-SOURCE.zip'
    expected=(DONOR/'FRUIT-CROSS-RECEIPT.json').read_bytes()
    need(sha(a.read_bytes())==PIN['crossingArchiveSha256'],'Crossing archive pin changed')
    need(sha(expected)==PIN['receiptSha256'],'Source receipt pin changed')
    # Source was recovered from the user's retained kit. Allow precisely that zip, not imported executable code.
    with tempfile.TemporaryDirectory(prefix='fruit-native-') as td:
        d=Path(td)
        with zipfile.ZipFile(a) as z:
            seen=set()
            for i in z.infolist():
                p=PurePosixPath(i.filename)
                need(not p.is_absolute() and '..' not in p.parts and i.filename not in seen and not stat.S_ISLNK(i.external_attr>>16),'Unsafe archive aperture')
                seen.add(i.filename)
                z.extract(i,d)
        nested=d/'native/workbench/fruit-exchange/FRUIT-EXCHANGE-011-SOURCE.zip'
        need(sha(nested.read_bytes())==PIN['fruitArchiveSha256'],'Nested Fruit ancestor changed')
        log=subprocess.run([sys.executable,'restore.py'],cwd=d,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=420,check=True)
        actual=(d/'native/workbench/REPLAY-FRUIT-CROSS.json').read_bytes()
        need(actual==expected,'Native replay differs from archived receipt')
        proof=d/'native/workbench/fruit-exchange/inherited/SUCCESSION-PROOF.json'
        need(sha(proof.read_bytes())==PIN['proofSha256'],'Original proof bytes changed')
        print(log.stdout,end='',file=sys.stderr)
        return json.loads(actual)
if __name__=='__main__':
    print(json.dumps(native_replay(),ensure_ascii=False,indent=2))
