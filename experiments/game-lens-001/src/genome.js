/* GAME LENS 002. Data-only, content-addressed recipes. Native GameLens remains source authority. */
(function(root){'use strict';
const G=typeof module==='object'&&module.exports?require('./lens'):root.GameLens;
const SCHEMA='game-lens.genome/v1',KEY='reclamation.lens-nursery/v1';
const MODES=['collect','chart','tend'],KINDS=['any','repo','branch','commit','pull-request','issue','tool','ability','folder','file','dependency','registry','world'],STATES=['any','observed','proposed','unresolved','tested','supported','refused','superseded','locally-adopted'],THEMES=['amber','verdant','astral','ink'];
const need=(x,m)=>{if(!x)throw Error(m)},copy=x=>JSON.parse(JSON.stringify(x)),isId=x=>typeof x==='string'&&/^lens:sha256:[0-9a-f]{64}$/.test(x);
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k.slice().sort().join(',');
const words=(x,n)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=n&&!/[\u0000-\u001f\u007f-\u009f]/.test(x);
function checkBody(b){
 need(exact(b,['schema','name','premise','mode','kind','status','goal','theme','parents'])&&b.schema===SCHEMA,'Unknown genome field or schema');
 need(words(b.name,48)&&words(b.premise,180),'Name and story required (bounded plain text)');
 need(MODES.includes(b.mode)&&KINDS.includes(b.kind)&&STATES.includes(b.status)&&THEMES.includes(b.theme),'Unsupported rule');
 need(Number.isInteger(b.goal)&&b.goal>=1&&b.goal<=12,'Goal must be 1–12 distinct targets');
 need(Array.isArray(b.parents)&&b.parents.length<=2&&b.parents.every(isId)&&new Set(b.parents).size===b.parents.length,'Invalid ancestry');
 if(b.mode==='tend')need(['any','issue','pull-request'].includes(b.kind)&&['any','unresolved','proposed'].includes(b.status),'Tending only applies to observed open work');
 return b;
}
async function forge(fields,parents=[]){let b={schema:SCHEMA,...fields,parents:[...parents]};checkBody(b);return {...b,id:'lens:sha256:'+await G.digest(b)}}
async function validate(r){need(exact(r,['schema','name','premise','mode','kind','status','goal','theme','parents','id'])&&isId(r.id),'Unknown genome field or identity');let b=copy(r);delete b.id;checkBody(b);need('lens:sha256:'+await G.digest(b)===r.id,'Recipe digest mismatch');need(!r.parents.includes(r.id),'Self ancestry refused');return r}
function traits(r){let {name,premise,mode,kind,status,goal,theme}=r;return {name,premise,mode,kind,status,goal,theme}}
async function evolve(a,fields){await validate(a);return forge({...traits(a),...fields},[a.id])}
async function cross(a,b,fields={}){await validate(a);await validate(b);need(a.id!==b.id,'Choose two distinct parents');return forge({...traits(a),theme:b.theme,goal:b.goal,...fields},[a.id,b.id])}
async function starters(){return Promise.all([
 forge({name:'Relic Keeper',premise:'Recover evidence of real instruments. Examine each relic; do not confuse a pinned candidate with a working tool.',mode:'collect',kind:'tool',status:'any',goal:3,theme:'amber'}),
 forge({name:'Star Cartographer',premise:'Chart passages through known territory. Every expedition needs an observed chain of links.',mode:'chart',kind:'repo',status:'any',goal:3,theme:'astral'}),
 forge({name:'The Open Orchard',premise:'Discover neglected work and select plots to revisit. Tending is a private plan, not a finished harvest.',mode:'tend',kind:'any',status:'any',goal:3,theme:'verdant'})
])}
function targets(p,r){return p.nodes.filter(n=>(r.kind==='any'||G.type(n)===r.kind)&&(r.status==='any'||n.status===r.status)&&(r.mode!=='tend'||G.quests(p).some(q=>q.id===n.id)))}
function fresh(p,r){return {schema:KEY,world:p.packet_id,recipe:r.id,at:p.nodes[0].id,marks:[],trail:[]}}
function eligible(p,r,id){return targets(p,r).some(n=>n.id===id)}
// Replay is the sole source of progress; saved counts and action receipts are not trusted.
function replay(p,r,actions=[]){need(Array.isArray(actions)&&actions.length<=510,'Invalid exploration log');let s=fresh(p,r);
 for(let a of actions){
  need(exact(a,['action','id'])&&a.action===r.mode&&eligible(p,r,a.id),'Action outside this lens');
  if(r.mode==='tend'&&s.marks.includes(a.id)){s.marks=s.marks.filter(x=>x!==a.id);}
  else{
   need(!s.marks.includes(a.id),'Already recovered');
   if(r.mode==='chart'){need(s.at!==a.id,'Choose a new destination');let route=G.path(p,s.at,a.id);need(route&&route.links.length,'No witnessed route');s.at=a.id;}
   s.marks.push(a.id);
  }
  s.trail.push(copy(a));
 }return s;
}
function restore(p,r,s){need(exact(s,['schema','world','recipe','at','marks','trail'])&&s.schema===KEY&&s.world===p.packet_id&&s.recipe===r.id,'Journey belongs to another world or genome');let v=replay(p,r,s.trail);need(JSON.stringify(v.marks)===JSON.stringify(s.marks)&&v.at===s.at,'Journey replay mismatch');return v}
function step(p,r,s,id){restore(p,r,s);return replay(p,r,[...s.trail,{action:r.mode,id}])}
function summary(p,r,s){restore(p,r,s);let all=targets(p,r),reachable=r.mode==='chart'?all.filter(n=>s.marks.includes(n.id)||n.id!==s.at&&G.path(p,s.at,n.id)):all;return {marked:s.marks.length,goal:r.goal,available:all.length,possible:reachable.length,status:s.marks.length>=r.goal?'JOURNEY COMPLETE':reachable.length<r.goal?'NOT ENOUGH WITNESSED TARGETS':'EXPLORING'}}
const api={SCHEMA,KEY,MODES,KINDS,STATES,THEMES,forge,validate,traits,evolve,cross,starters,targets,fresh,replay,restore,step,summary};if(typeof module==='object'&&module.exports)module.exports=api;else root.LensGenome=api;
})(globalThis);
