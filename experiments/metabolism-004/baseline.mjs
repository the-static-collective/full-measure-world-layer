// Strong hand-authored bounded classical baseline with same typed inputs.
// This is an equivalent operation on the declared fixture grammar, not semantic synthesis.
import fs from 'node:fs';
const {kind,input}=JSON.parse(fs.readFileSync(0,'utf8'));
if(kind==='graph'){
 const {world,roles:r}=input;
 if(input.schema!=='metabolism.synthetic-graph/v0') throw Error('UNKNOWN_INPUT_GRAMMAR');
 const has=f=>world.some(w=>JSON.stringify(w)===JSON.stringify(f));
 const ready=has(['person',r.owner])&&has(['person',r.actor])&&has(['bike',r.target])&&has(['broken',r.target])&&has(['permits',r.owner,r.actor,r.target])&&!has(['inspected',r.target]);
 console.log(JSON.stringify(ready?'ADD':'HOLD'));
}else if(kind==='digest'){
 const valid=input.changes.filter(i=>i.sourceRef.openable===true&&i.sourceRef.display==='available'&&i.sourceRef.eventId===i.id);
 const uniques=valid.filter(i=>valid.filter(j=>j.id===i.id).length===1);
 uniques.sort((a,b)=>b.sequence-a.sequence||(a.id<b.id?-1:a.id>b.id?1:0));
 console.log(JSON.stringify(uniques.slice(0,3).map(i=>i.id)));
}else throw Error('UNSUPPORTED');
