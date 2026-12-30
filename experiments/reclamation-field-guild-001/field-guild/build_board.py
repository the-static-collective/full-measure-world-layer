from pathlib import Path
import json,base64,tempfile
from guild import Guild
BASE=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as td:
    g=Guild(Path(td)/'example.sqlite',BASE/'world.json')
    for actor,role in [('reader','agent'),('tester','agent'),('reviewer','witness'),('owner','owner')]:
        g.record(actor,'join',{'role':role,'name':'Fictional '+actor,'skill':'synthetic'},at=100)
    # Synthetic fixture execution in this build, not historical work.
    fixture=['alpha','beta']
    assert sorted(fixture)==['alpha','beta']
    world=json.loads((BASE/'world.json').read_text())
    assert any(q['id']=='catalog-identity' for q in world['quests'])
    for ix,(actor,q,kind) in enumerate([('reader','catalog-identity','PRIMARY_SOURCE'),('tester','fixture-check','EXECUTED_TEST')]):
        g.record(actor,'claim',{'id':q,'seconds':600},at=100+3*ix)
        receipt={'finding':'Synthetic example only','evidence':[{'kind':kind,'source':'local fictional fixture','claim':'Demonstration of the packet shape, not real-world evidence'}],'missing':['real deployment and human observation'],'next':'Review the example','boundary':'Simulation only'}
        g.record(actor,'submit',{'id':q,'receipt':receipt},at=101+3*ix)
        g.record('reviewer','review',{'id':q,'reason':'Synthetic witness example only','verdict':'accept'},at=102+3*ix)
    # Stable chronological build timestamps for demonstration. Do not imply current observed state.
    data=g.export();data['as_of']=105
    g.db.close()
payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
html=(BASE/'board-shell.html').read_text().replace('__CAMPAIGN__',payload).replace('__COVER__','data:image/svg+xml;base64,'+base64.b64encode((BASE.parent/'cover.svg').read_bytes()).decode())
(BASE/'Field-Guild.html').write_text(html)
