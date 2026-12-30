"""Local single-world agent game. Same-filesystem concurrency; no remote execution or network authority."""
import argparse,json,sqlite3,time,hashlib,pathlib,re,sys
BASE=pathlib.Path(__file__).resolve().parent
SCHEMA="reclamation.guild-world/v1"
ID=re.compile(r"^[a-z][a-z0-9-]{1,63}$")
def canon(x):return json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=False)
def digest(x):return hashlib.sha256(canon(x).encode()).hexdigest()
def require(ok,msg):
 if not ok:raise ValueError(msg)
def readfile(p):return json.loads(pathlib.Path(p).read_text())
def checked_text(x,n=1600):require(isinstance(x,str) and 0<len(x.strip())<=n,"invalid text");return x
def valid_quest(q):
 require(set(q)=={"id","district","title","kind","skill","requires","goal","acceptance","effort"},"invalid quest fields")
 require(isinstance(q["id"],str) and ID.fullmatch(q["id"]),"invalid quest id")
 require(q["kind"] in ["research","compute","human"],"unknown quest kind")
 require(isinstance(q["requires"],list) and len(q["requires"])<=8 and len(set(q["requires"]))==len(q["requires"]),"invalid prerequisites")
 require(type(q["effort"]) is int and 1<=q["effort"]<=5,"effort bounds")
 for key in ["district","title","skill","goal","acceptance"]:checked_text(q[key])
def initial(seed):
 require(seed["schema"]==SCHEMA,"wrong world schema")
 qs={}
 for q in seed["quests"]:
  valid_quest(q);require(q["id"] not in qs,"duplicate quest");qs[q["id"]]={**q,"status":"OPEN"}
 require(len(qs)<=256,"too many quests")
 def visit(k,seen):
  require(k in qs and k not in seen,"orphan/cycle")
  for r in qs[k]["requires"]:visit(r,seen|{k})
 for k in qs:visit(k,set())
 return {"agents":{},"quests":qs,"proposals":{},"log":[]}
def frontier(s):
 def ready(q):return all(s["quests"][r]["status"]=="ACCEPTED" for r in q["requires"])
 out=[]
 for q in s["quests"].values():
  x=dict(q);x["blocked_by"]=[r for r in q["requires"] if s["quests"][r]["status"]!="ACCEPTED"]
  if q["status"]=="OPEN":x["state"]="BLOCKED" if not ready(q) else "HUMAN" if q["kind"]=="human" else "AVAILABLE"
  else:x["state"]=q["status"]
  x["unlocks"]=sum(q["id"] in other["requires"] for other in s["quests"].values())
  out.append(x)
 return sorted(out,key=lambda q:(q["state"] not in ("AVAILABLE","HUMAN"),-q["unlocks"],q["effort"],q["id"]))
def validate_receipt(p):
 require(set(p)=={"finding","evidence","missing","next","boundary"},"receipt shape")
 for k in ["finding","next","boundary"]:checked_text(p[k],2400)
 require(isinstance(p["missing"],list) and len(p["missing"])<=12,"missing list")
 for x in p["missing"]:checked_text(x,500)
 require(isinstance(p["evidence"],list) and 1<=len(p["evidence"])<=12,"evidence required")
 for e in p["evidence"]:
  require(set(e)=={"kind","source","claim"} and e["kind"] in ["PRIMARY_SOURCE","USER_REPORT","CALCULATION","EXECUTED_TEST","OBSERVATION","PROPOSAL"],"evidence type")
  checked_text(e["source"],600);checked_text(e["claim"],1400)
  require(not e["source"].startswith(("javascript:","data:")),"unsafe source")
 require(any(e["kind"]!="PROPOSAL" for e in p["evidence"]),"proposal alone isn't discovery")
def apply(s,event):
 a=event["actor"];op=event["op"];p=event["data"];at=event["at"]
 if op=="join":
  require(ID.fullmatch(a) and a not in s["agents"],"actor already joined or invalid")
  require(p["role"] in ["agent","witness","owner"],"bad role")
  checked_text(p["name"],80);checked_text(p["skill"],80);s["agents"][a]=p
 else:
  require(a in s["agents"],"actor not joined")
  role=s["agents"][a]["role"]
  if op=="propose":
   require(role=="agent","agents propose");q=p["quest"];valid_quest(q)
   parent=p["parent"];require(parent in s["quests"] and s["quests"][parent]["status"]=="ACCEPTED","parent research not accepted")
   require(parent in q["requires"] and q["kind"]!="human","descendant needs accepted parent and agent scope")
   require(q["id"] not in s["quests"] and q["id"] not in s["proposals"],"duplicate quest")
   require(all(r in s["quests"] for r in q["requires"]),"unknown dependency")
   s["proposals"][q["id"]]={"quest":q,"parent":parent,"author":a}
  elif op=="admit":
   require(role=="witness","witness only");prop=s["proposals"].get(p["id"]);require(prop and a!=prop["author"],"independent witness needed")
   require(len(s["quests"])<256,"quest cap");s["quests"][p["id"]]={**prop["quest"],"status":"OPEN","parent":prop["parent"]};del s["proposals"][p["id"]]
  else:
   q=s["quests"].get(p["id"]);require(q is not None,"unknown quest")
   ready=all(s["quests"][r]["status"]=="ACCEPTED" for r in q["requires"])
   if op=="claim":
    require(role=="agent" and q["kind"]!="human" and ready and (q["status"]=="OPEN" or (q["status"]=="CLAIMED" and q["lease_until"]<at)),"not claimable")
    require(type(p["seconds"]) is int and 60<=p["seconds"]<=3600,"lease bounds")
    q.update(status="CLAIMED",actor=a,lease_until=at+p["seconds"])
   elif op=="release":
    require(q["status"]=="CLAIMED" and q["actor"]==a,"not your claim");q.update(status="OPEN");q.pop("actor");q.pop("lease_until")
   elif op=="submit":
    require(q["status"]=="CLAIMED" and q["actor"]==a and q["lease_until"]>=at,"claim stale/not yours")
    receipt=p["receipt"];validate_receipt(receipt)
    if q["kind"]=="compute":require(any(e["kind"]=="EXECUTED_TEST" for e in receipt["evidence"]),"compute needs test receipt")
    q.update(status="REVIEW",receipt=receipt)
   elif op=="review":
    require(role=="witness" and a!=q.get("actor") and q["status"]=="REVIEW","independent review required")
    checked_text(p["reason"]); require(p["verdict"] in ["accept","return"],"invalid verdict")
    q.update(status="ACCEPTED" if p["verdict"]=="accept" else "OPEN",review={"actor":a,"reason":p["reason"],"verdict":p["verdict"]})
   elif op=="observe":
    require(role=="owner" and q["kind"]=="human" and q["status"]=="OPEN" and ready,"owner gate; prerequisites missing or already observed")
    validate_receipt(p["receipt"]);require(any(e["kind"]=="OBSERVATION" for e in p["receipt"]["evidence"]),"actual observation required")
    q.update(status="OBSERVED",actor=a,receipt=p["receipt"])
   elif op=="confirm":
    require(role=="witness" and q["kind"]=="human" and q["status"]=="OBSERVED" and a!=q["actor"],"independent human gate confirmation required")
    checked_text(p["reason"]);q.update(status="ACCEPTED",review={"actor":a,"reason":p["reason"],"verdict":"accept"})
   else:raise ValueError("unknown action")
 s["log"].append(event)
 return s
class Guild:
 def __init__(self,db,seed=BASE/"world.json"):
  self.db=sqlite3.connect(db,timeout=10,isolation_level=None);self.db.execute("PRAGMA journal_mode=WAL");self.db.execute("CREATE TABLE IF NOT EXISTS meta (seed TEXT NOT NULL)");self.db.execute("CREATE TABLE IF NOT EXISTS events (seq INTEGER PRIMARY KEY,payload TEXT NOT NULL,hash TEXT NOT NULL)")
  self.db.execute("BEGIN IMMEDIATE")
  try:
   row=self.db.execute("SELECT seed FROM meta").fetchone()
   if not row:
    src=readfile(seed);initial(src);self.db.execute("INSERT INTO meta VALUES (?)",(canon(src),));self.seed=src
   else:self.seed=json.loads(row[0])
   self.db.execute("COMMIT")
  except:self.db.execute("ROLLBACK");raise
 def replay(self):
  state=initial(self.seed);prev=digest(self.seed);seq=0
  for n,p,h in self.db.execute("SELECT seq,payload,hash FROM events ORDER BY seq"):
   e=json.loads(p);require(n==seq+1 and e["previous"]==prev and digest(e)==h,"ledger hash/sequence mismatch")
   apply(state,e);prev=h;seq=n
  return state,prev,seq
 def record(self,a,op,p,at=None):
  self.db.execute("BEGIN IMMEDIATE")
  try:
   s,prev,seq=self.replay();at=int(time.time()) if at is None else at
   require(type(at) is int and (not s["log"] or at>=s["log"][-1]["at"]),"time reversal")
   e={"actor":a,"op":op,"data":p,"at":at,"previous":prev};apply(s,e)
   h=digest(e);self.db.execute("INSERT INTO events VALUES (?,?,?)",(seq+1,canon(e),h));self.db.execute("COMMIT");return e
  except:self.db.execute("ROLLBACK");raise
 def export(self):
  self.db.execute("BEGIN")
  try:
   s,h,n=self.replay();now=int(time.time())
   for q in s["quests"].values():
    if q["status"]=="CLAIMED" and q["lease_until"]<now:q["status"]="OPEN"
   return {"schema":"reclamation.guild-snapshot/v1","world":self.seed,"agents":s["agents"],"quests":frontier(s),"proposals":s["proposals"],"events":s["log"],"head":h,"event_count":n,"as_of":now}
  finally:self.db.execute("COMMIT")
def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("--db",default=str(BASE/"guild.sqlite"));parser.add_argument("--world",default=str(BASE/"world.json"));sub=parser.add_subparsers(dest="action",required=True)
 sub.add_parser("board");sub.add_parser("verify");exp=sub.add_parser("export");exp.add_argument("output")
 p=sub.add_parser("act");p.add_argument("actor");p.add_argument("op");p.add_argument("payload",help="JSON file, or '-' for stdin")
 p=sub.add_parser("packet");p.add_argument("id")
 args=parser.parse_args();g=Guild(args.db,args.world)
 if args.action=="act":out=g.record(args.actor,args.op,json.load(sys.stdin) if args.payload=="-" else readfile(args.payload))
 elif args.action=="verify":s,h,n=g.replay();out={"valid":True,"head":h,"event_count":n}
 elif args.action=="export":
  out=g.export();pathlib.Path(args.output).write_text(canon(out)+"\n");out={"exported":args.output,"event_count":out["event_count"]}
 elif args.action=="packet":
  snap=g.export();q=next((q for q in snap["quests"] if q["id"]==args.id),None);require(q,"missing quest")
  out={"objective":snap["world"]["mission"],"quest":q,"prerequisite_receipts":[x["receipt"] for x in snap["quests"] if x["id"] in q["requires"] and x["state"]=="ACCEPTED"],"context":snap["world"]["context"],"boundary":"Read authorized context, research or local compute only. Source claims and private data stay local. No external effects. Submit evidence, unknowns and next move; witness reviews."}
 else:out=g.export()
 print(json.dumps(out,indent=2,ensure_ascii=False))
if __name__=="__main__":
 try:main()
 except (ValueError,KeyError,sqlite3.Error) as e:print("HOLD:",e,file=sys.stderr);sys.exit(2)
