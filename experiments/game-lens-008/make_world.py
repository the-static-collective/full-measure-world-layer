import json
from pathlib import Path
def q(i,t,k,skill,req,goal,accept,e):
 return dict(id=i,district="deep",title=t,kind=k,skill=skill,requires=req,goal=goal,acceptance=accept,effort=e)
world=dict(schema="reclamation.guild-world/v1",title="The Deep Archive",mission="Synthetic local instrument qualification; no real human action or external effects.",districts=[dict(id="deep",title="The Deep Archive",place="Offline rehearsal",description="Earn the actual means of reconstruction.")],context=[dict(kind="PROPOSAL",claim="Synthetic test fixtures only",source="fixture")],quests=[
q("mark-source","I · The Lost Leaf","compute","scout",[],"Recover fixture identity","Exact bytes and expected count",1),
q("mark-sha","II · The Lantern","compute","smith",["mark-source"],"Construct a content-addressed manifest","SHA-256 matches independently recomputed values",2),
q("mark-guard","III · The False Door","compute","warden",["mark-sha"],"Reject malformed and corrupted material","Clean accepts; altered specimen refuses",2),
q("mark-portable","IV · The Wandering Shrine","compute","smith",["mark-sha","mark-guard"],"Pack reusable verifier and manifest","Cold extract in fresh directory; preserve source",3),
q("mark-boss","V · The Drowned Archive","compute","warden",["mark-portable","mark-guard"],"Recover after predecessor removal and refuse a corrupted descendant","Cold replay in fresh directory, independent verification, wrong bytes rejected",5),
q("mark-field","VI · Beyond the Archive","human","steward",["mark-boss"],"Select an authorized real-life candidate for a separate trial","Actual owner observation and witness; never simulated",1)])
Path("examples/world.json").write_text(json.dumps(world,indent=2)+"\n")
