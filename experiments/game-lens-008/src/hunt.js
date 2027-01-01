(function(root){
'use strict';
const RULES=['boss','unlock','cheap','any'],copy=x=>JSON.parse(JSON.stringify(x));
const require=(v,m)=>{if(!v)throw Error(m)};
function validate(p){
 require(p&&Object.keys(p).sort().join()==='max_effort,party,schema'&&p.schema==='hunt-party/v1'&&Number.isInteger(p.max_effort)&&p.max_effort>=1&&p.max_effort<=5&&Array.isArray(p.party)&&p.party.length>=1&&p.party.length<=8,'Invalid party policy');
 const ids=new Set();
 for(const a of p.party){require(a&&Object.keys(a).sort().join()==='id,rules,skill'&&['id','skill'].every(k=>typeof a[k]==='string'&&a[k].length>=1&&a[k].length<=64)&&!ids.has(a.id)&&Array.isArray(a.rules)&&a.rules.length>=1&&a.rules.length<=4&&new Set(a.rules).size===a.rules.length&&a.rules.every(x=>RULES.includes(x)),'Invalid gambit');ids.add(a.id)}
 return p;
}
function plan(p,qs){
 validate(p);require(Array.isArray(qs)&&qs.length<=256,'Invalid board');const assigned=new Set;
 return p.party.map(a=>{
 const c=qs.filter(q=>q.state==='AVAILABLE'&&['compute','research'].includes(q.kind)&&q.skill===a.skill&&!assigned.has(q.id)&&Number.isInteger(q.effort)&&q.effort<=p.max_effort);
 for(const r of a.rules){
 const fit=c.filter(q=>r==='any'||r==='boss'&&q.effort===5||r==='unlock'&&q.unlocks>0||r==='cheap'&&q.effort<=2).sort((x,y)=>(r==='unlock'?y.unlocks-x.unlocks:0)||x.effort-y.effort||(x.id<y.id?-1:x.id>y.id?1:0));
 if(fit.length){assigned.add(fit[0].id);return {actor:a.id,quest:fit[0].id,rule:r,effect:'PROPOSAL_ONLY'}}}
 return {actor:a.id,quest:null,rule:null,effect:'HOLD'};
 });
}
function board(s){
 if(s&&s.schema==='reclamation.guild-world/v1'){
 require(Array.isArray(s.quests)&&s.quests.length<=256,'Invalid world');
 let ids=new Map(s.quests.map(q=>[q.id,q]));
 require(ids.size===s.quests.length,'Duplicate quest');
 const checked=new Set;const visit=(id,seen)=>{require(ids.has(id)&&!seen.has(id),'Orphan or cycle');if(checked.has(id))return;const q=ids.get(id);require(Array.isArray(q.requires)&&q.requires.length<=8,'Invalid prerequisites');let next=new Set(seen);next.add(id);q.requires.forEach(r=>visit(r,next));checked.add(id)};
 for(const id of ids.keys())visit(id,new Set);
 s={schema:'reclamation.guild-snapshot/v1',quests:s.quests.map(q=>({...q,state:q.requires.length?'BLOCKED':q.kind==='human'?'HUMAN':'AVAILABLE',blocked_by:q.requires,unlocks:s.quests.filter(o=>o.requires.includes(q.id)).length}))};
 }
 require(s&&s.schema==='reclamation.guild-snapshot/v1'&&Array.isArray(s.quests)&&s.quests.length<=256,'Expected a native Guild snapshot');let ids=new Set;
 for(const q of s.quests){require(q&&typeof q.id==='string'&&q.id.length<100&&!ids.has(q.id)&&typeof q.title==='string'&&typeof q.skill==='string'&&['research','compute','human'].includes(q.kind)&&['AVAILABLE','HUMAN','BLOCKED','OPEN','CLAIMED','REVIEW','OBSERVED','ACCEPTED'].includes(q.state)&&Number.isInteger(q.effort)&&q.effort>=1&&q.effort<=5&&Number.isInteger(q.unlocks)&&q.unlocks>=0&&Array.isArray(q.blocked_by),'Malformed quest');ids.add(q.id)}
 return copy(s.quests)
}
const api={validate,plan,board,copy,RULES};root.Hunt=api;if(typeof module==='object')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
