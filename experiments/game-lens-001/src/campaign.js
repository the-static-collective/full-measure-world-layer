/* GAME LENS 003 — portable campaign grammar; no executable imports. */
(function(root){'use strict';
const G=typeof module==='object'&&module.exports?require('./lens'):root.GameLens;
const X=typeof module==='object'&&module.exports?require('./genome'):root.LensGenome;
const SCHEMA='game-lens.campaign/v1',KEY='reclamation.lens-campaign/v1';
const need=(v,m)=>{if(!v)throw Error(m)},copy=v=>JSON.parse(JSON.stringify(v));
const exact=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===ks.slice().sort().join(',');
const words=(s,max)=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=max&&!/[\u0000-\u001f\u007f-\u009f]/.test(s);
const recipeId=s=>typeof s==='string'&&/^(campaign|lens):sha256:[0-9a-f]{64}$/.test(s);
function check(b){
 need(exact(b,['schema','name','premise','theme','stages','parents'])&&b.schema===SCHEMA,'Unknown campaign fields');
 need(words(b.name,64)&&words(b.premise,200)&&X.THEMES.includes(b.theme),'Invalid campaign frame');
 need(Array.isArray(b.parents)&&b.parents.length<=6&&b.parents.every(recipeId)&&new Set(b.parents).size===b.parents.length,'Invalid lineage');
 need(Array.isArray(b.stages)&&b.stages.length>=1&&b.stages.length<=8,'Choose 1–8 stages');
 const ids=new Set(b.stages.map(s=>s.key));
 need(ids.size===b.stages.length,'Duplicate stage key');
 for (const s of b.stages){
  need(exact(s,['key','name','mode','kind','status','goal','after']),'Unsupported stage fields');
  need(typeof s.key==='string'&&/^s[1-8]$/.test(s.key)&&words(s.name,48),'Invalid stage identity');
  need(X.MODES.includes(s.mode)&&X.KINDS.includes(s.kind)&&X.STATES.includes(s.status)&&Number.isInteger(s.goal)&&s.goal>=1&&s.goal<=12,'Invalid stage rules');
  need(Array.isArray(s.after)&&s.after.length<=7&&s.after.every(k=>ids.has(k)&&k!==s.key)&&new Set(s.after).size===s.after.length,'Invalid prerequisites');
  if(s.mode==='tend')need(['any','issue','pull-request'].includes(s.kind)&&['any','unresolved','proposed'].includes(s.status),'Tending only observed open work');
 }
 let emitted=new Set();while(emitted.size<ids.size){let before=emitted.size;for(const s of b.stages)if(s.after.every(k=>emitted.has(k)))emitted.add(s.key);need(before!==emitted.size,'Cyclic campaign prerequisites')}
 return b;
}
async function forge(f,parents=[]){let b={schema:SCHEMA,...copy(f),parents:[...parents]};check(b);return {...b,id:'campaign:sha256:'+await G.digest(b)}}
async function validate(r){need(exact(r,['schema','name','premise','theme','stages','parents','id'])&&recipeId(r.id)&&r.id.startsWith('campaign:'),'Invalid campaign identity');let b=copy(r);delete b.id;check(b);need(!b.parents.includes(r.id)&&r.id==='campaign:sha256:'+await G.digest(b),'Campaign digest or ancestry mismatch');return r}
const stage=(key,name,mode,kind,goal,after=[],status='any')=>({key,name,mode,kind,status,goal,after});
async function starter(){let ls=await X.starters();return forge({name:'Moonwalk: the world already here',premise:'Recover instruments, survey open work, and chart a final expedition through the same source graph.',theme:'astral',stages:[stage('s1','Recover the instruments','collect','tool',2),stage('s2','Survey the orchard','tend','any',2),stage('s3','Cross the known sky','chart','repo',3,['s1','s2'])]},ls.map(l=>l.id))}
async function compose(lenses,parallel=false,name='New expedition'){
 need(Array.isArray(lenses)&&lenses.length>=1&&lenses.length<=6,'Choose 1–6 parent lenses');
 for(const r of lenses)await X.validate(r);
 return forge({name,premise:'One campaign, composed from independent lens recipes.',theme:lenses[0].theme,stages:lenses.map((r,i)=>stage('s'+(i+1),r.name,r.mode,r.kind,r.goal,parallel||i===0?[]:['s'+i],r.status))},[...new Set(lenses.map(x=>x.id))])
}
function fresh(p,r){need(p.nodes.length,'Empty world');return {schema:KEY,world:p.packet_id,recipe:r.id,at:p.nodes[0].id,marks:Object.fromEntries(r.stages.map(s=>[s.key,[]])),trail:[]}}
const done=(s,state)=>state.marks[s.key].length>=s.goal;
const available=(r,state,s)=>!done(s,state)&&s.after.every(k=>done(r.stages.find(z=>z.key===k),state));
const topology=new WeakMap();
function distances(p,start){let adj=topology.get(p);if(!adj){adj=new Map(p.nodes.map(n=>[n.id,[]]));for(const l of p.links){adj.get(l.from).push(l.to);adj.get(l.to).push(l.from)}topology.set(p,adj)}
 let ds=new Map([[start,0]]),q=[start];for(let i=0;i<q.length;i++)for(let n of adj.get(q[i]))if(!ds.has(n)){ds.set(n,ds.get(q[i])+1);q.push(n)}return ds}
function targets(p,s,state){let result=X.targets(p,s).filter(n=>!state.marks[s.key].includes(n.id));if(s.mode==='chart'){let ds=distances(p,state.at);result=result.filter(n=>n.id!==state.at&&ds.has(n.id))}return result}
// A campaign action is an exploration event. A tend stage records distinct observations,
// rather than the reversible watch-list toggle of the original single-lens nursery.
function advance(p,r,s,a){
 need(exact(a,['stage','id'])&&typeof a.stage==='string'&&typeof a.id==='string','Invalid campaign event');
 let q=r.stages.find(q=>q.key===a.stage);need(q&&available(r,s,q),'Stage is locked or complete');
 need(targets(p,q,s).some(n=>n.id===a.id),'No eligible witnessed target');
 let n=copy(s);n.marks[q.key].push(a.id);if(q.mode==='chart'){need(G.path(p,s.at,a.id)?.links.length,'No witnessed route');n.at=a.id;}n.trail.push(copy(a));return n;
}
function replay(p,r,events=[]){need(Array.isArray(events)&&events.length<=96,'Invalid campaign event log');let s=fresh(p,r);for(let a of events)s=advance(p,r,s,a);return s}
function restore(p,r,s){need(exact(s,['schema','world','recipe','at','marks','trail'])&&s.schema===KEY&&s.world===p.packet_id&&s.recipe===r.id,'Journey belongs to another world or campaign');let v=replay(p,r,s.trail);need(v.at===s.at&&JSON.stringify(v.marks)===JSON.stringify(s.marks),'Campaign replay mismatch');return v}
function step(p,r,s,stage,id){return advance(p,r,restore(p,r,s),{stage,id})}
function summary(p,r,s){restore(p,r,s);return r.stages.map(q=>{let count=s.marks[q.key].length,ready=available(r,s,q),n=targets(p,q,s).length;return {key:q.key,count,goal:q.goal,available:n,status:done(q,s)?'COMPLETE':!ready?'LOCKED':count+n<q.goal?'INSUFFICIENT':'READY'}})}
// A bounded constructive witness, not a completeness proof. Prefer nearest chart target.
// All scripted moves are in the native graph, never a real-world action.
function plan(p,r){let s=fresh(p,r),blocked=[];for(let t=0;t<96;t++){if(r.stages.every(q=>done(q,s)))break;let q=r.stages.find(q=>available(r,s,q)&&targets(p,q,s).length);if(!q)break;let ns=targets(p,q,s);if(q.mode==='chart'){let ds=distances(p,s.at);ns.sort((a,b)=>ds.get(a.id)-ds.get(b.id)||a.id.localeCompare(b.id))}else ns.sort((a,b)=>a.id.localeCompare(b.id));s=advance(p,r,s,{stage:q.key,id:ns[0].id})}
 let completed=r.stages.filter(q=>done(q,s)).length;for(let q of r.stages)if(!done(q,s))blocked.push(q.key);
 return {status:completed===r.stages.length?'PLAYABLE_WITNESS':'NO_WITNESS_FOUND',completed,total:r.stages.length,marks:s.trail.length,blocked,events:s.trail}
}
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function index(p){const adj=new Map(p.nodes.map(n=>[n.id,[]]));for(const l of p.links){adj.get(l.from).push(l.to);adj.get(l.to).push(l.from)}const component=new Set([p.nodes[0].id]),q=[p.nodes[0].id];for(let i=0;i<q.length;i++)for(const n of adj.get(q[i]))if(!component.has(n)){q.push(n);component.add(n)}return component}
async function search(p,parent,seed,budget){
 await validate(parent);need([6,48,288].includes(budget)&&Number.isInteger(seed)&&seed>=0&&seed<=4294967295,'Unsupported bounded search');let roll=rng(seed),best=null,seen=new Map(),witnesses=0;
 // Every candidate uses the same topology. Only stage rule and quantity vary.
 const connected=index(p);const kinds=[...new Set(p.nodes.map(G.type))].filter(k=>X.KINDS.includes(k)).sort();
 const counts=new Map();for(const mode of X.MODES)for(const kind of ['any',...kinds]){if(mode==='tend'&&!['any','issue','pull-request'].includes(kind))continue;let ns=X.targets(p,{mode,kind,status:'any'});counts.set(mode+'|'+kind,mode==='chart'?ns.filter(n=>connected.has(n.id)).length:ns.length)}
 const seats=[...counts].filter(([_,n])=>n>0).map(([k,n])=>({mode:k.split('|')[0],kind:k.split('|')[1],count:n}));
 need(seats.length,'No playable candidate rules');
 for(let i=0;i<budget;i++){
  let stages=parent.stages.map(s=>{let v=seats[Math.floor(roll()*seats.length)],goal=Math.max(1,Math.min(12,v.count,1+Math.floor(roll()*5)));return {...s,mode:v.mode,kind:v.kind,status:'any',goal}});
  let fingerprint=JSON.stringify(stages),cached=seen.get(fingerprint);
  if(!cached){let recipe={...parent,stages};let witness=plan(p,recipe);cached={stages,witness};seen.set(fingerprint,cached);}
  let w=cached.witness; if(w.status==='PLAYABLE_WITNESS')witnesses++;
  let variety=new Set(stages.map(s=>s.mode)).size,score=w.completed*10000+variety*100+w.marks;
  if(!best||score>best.score)best={...cached,score};
 }
 let result=await forge({name:parent.name.slice(0,46)+' · seed '+seed,premise:'Deterministic rule variation. A replayable route is an exploration witness, not a completed real task.',theme:parent.theme,stages:best.stages},[parent.id]);
 return {recipe:result,witness:plan(p,result),budget,unique:seen.size,witnesses,seed}
}
const api={SCHEMA,KEY,forge,validate,starter,compose,fresh,restore,replay,step,summary,targets,plan,search};if(typeof module==='object'&&module.exports)module.exports=api;else root.LensCampaign=api
})(globalThis);
