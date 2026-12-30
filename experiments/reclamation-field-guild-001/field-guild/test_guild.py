from guild import Guild,BASE
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import tempfile
def rejected(fn):
 try:fn()
 except ValueError:return
 raise AssertionError("expected refusal")
def ev(g,a,o,d):return g.record(a,o,d)
receipt={"finding":"A synthetic witness","evidence":[{"kind":"PRIMARY_SOURCE","source":"fixture","claim":"synthetic only"}],"missing":["other facts"],"next":"another bounded quest","boundary":"research only"}
with tempfile.TemporaryDirectory() as td:
 db=Path(td)/"test.sqlite";g=Guild(db)
 for a,role in [("alpha","agent"),("beta","agent"),("reviewer","witness"),("owner","owner")]:ev(g,a,"join",dict(role=role,name=a,skill="all"))
 def race(a):
  h=Guild(db)
  try:ev(h,a,"claim",{"id":"catalog-identity","seconds":600});return a
  except ValueError:return None
 with ThreadPoolExecutor(max_workers=2) as x:results=list(x.map(race,["alpha","beta"]))
 assert len([x for x in results if x])==1
 winner=next(x for x in results if x);loser="beta" if winner=="alpha" else "alpha"
 rejected(lambda:ev(g,loser,"submit",{"id":"catalog-identity","receipt":receipt}))
 rejected(lambda:ev(g,winner,"claim",{"id":"shelf-check","seconds":600}))
 rejected(lambda:ev(g,winner,"claim",{"id":"catalog-options","seconds":600}))
 ev(g,winner,"submit",{"id":"catalog-identity","receipt":receipt})
 rejected(lambda:ev(g,winner,"review",{"id":"catalog-identity","verdict":"accept","reason":"self"}))
 ev(g,"reviewer","review",{"id":"catalog-identity","verdict":"accept","reason":"synthetic independent check"})
 assert {q["id"]:q["state"] for q in g.export()["quests"]}["shelf-check"]=="HUMAN"
 rejected(lambda:ev(g,winner,"observe",{"id":"shelf-check","receipt":receipt}))
 rejected(lambda:ev(g,"owner","observe",{"id":"shelf-check","receipt":receipt}))
 rr={**receipt,"evidence":[{"kind":"OBSERVATION","source":"synthetic owner's fictional note","claim":"not real"}]}
 ev(g,"owner","observe",{"id":"shelf-check","receipt":rr})
 rejected(lambda:ev(g,"owner","confirm",{"id":"shelf-check","reason":"self"}))
 ev(g,"reviewer","confirm",{"id":"shelf-check","reason":"synthetic control"})
 assert {q["id"]:q["state"] for q in g.export()["quests"]}["catalog-options"]=="AVAILABLE"
 new={"id":"new-quest","district":"archive","title":"A useful descendant","kind":"research","skill":"librarian","requires":["catalog-identity"],"goal":"new bounded catalog work","acceptance":"evidence","effort":1}
 ev(g,winner,"propose",{"parent":"catalog-identity","quest":new})
 assert not any(q["id"]=="new-quest" for q in g.export()["quests"])
 ev(g,"reviewer","admit",{"id":"new-quest"});assert any(q["id"]=="new-quest" and q["state"]=="AVAILABLE" for q in g.export()["quests"])
 rejected(lambda:ev(g,loser,"propose",{"parent":"catalog-identity","quest":{**new,"id":"bad","requires":["bad","catalog-identity"]}}))
 n=g.export()["event_count"];assert Guild(db).export()["event_count"]==n
 # tamper bit: integrity must refuse, don't change real ledger
 import sqlite3
 con=sqlite3.connect(db);con.execute("UPDATE events SET hash='wrong' WHERE seq=1");con.commit()
 rejected(lambda:g.replay())
 print("PASS concurrent claim exclusion, stale actor refusal, dependency lock, role separation, owner observation, witness confirmation, descendant admission, cold reopen and integrity refusal.")
