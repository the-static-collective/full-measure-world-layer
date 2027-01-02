"""Verify included browser adapters by exact package distribution and license hashes."""
from pathlib import Path
import hashlib,json
D=Path(__file__).resolve().parent/'targets/expedition'
rows=json.loads((D/'ENGINE-LOCK.json').read_text())
failed=False
for row in rows:
    files=[(row['file'],'sha256'),(row['license'],'license_sha256')]
    ok=all((D/'vendor'/f).exists() and hashlib.sha256((D/'vendor'/f).read_bytes()).hexdigest()==row[k] for f,k in files)
    failed|=not ok
    print(json.dumps({**row,'local':'BUNDLE_AND_LICENSE_VERIFIED' if ok else 'MISSING_OR_CHANGED','scope':'published package distribution; not catalogued Git checkout'}))
raise SystemExit(2 if failed else 0)
