/* Game Lens 004 — portable constellations; binding is local, replay is authoritative only for play. */
(function(root){'use strict';
const isNode=typeof module==='object'&&module.exports;
const G=isNode?require('./lens'):root.GameLens,C=isNode?require('./campaign'):root.LensCampaign;
const SCHEMA='game-lens.expedition/v1',KEY='reclamation.multiverse/v1';
const need=(v,m)=>{if(!v)throw Error(m)},clone=x=>JSON.parse(JSON.stringify(x));
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===keys.slice().sort().join('|');
const text=(v,n)=>typeof v==='string'&&v===v.trim()&&v.length>0&&v.length<=n&&!/[\x00-\x1f\x7f-\x9f]/.test(v);
const rid=v=>typeof v==='string'&&/^expedition:sha256:[0-9a-f]{64}$/.test(v);
async function body(b){
 need(exact(b,['schema','name','premise','slots','parents'])&&b.schema===SCHEMA,'Unknown expedition fields');
 need(text(b.name,80)&&text(b.premise,240),'Invalid expedition name or premise');
 need(Array.isArray(b.parents)&&b.parents.length<=4&&b.parents.every(rid)&&new Set(b.parents).size===b.parents.length,'Invalid ancestry');
 need(Array.isArray(b.slots)&&b.slots.length>=2&&b.slots.length<=4,'Choose two to four world seats');
 let keys=b.slots.map(s=>s.key);need(new Set(keys).size===keys.length,'Duplicate seat');
 for(const s of b.slots){
  need(exact(s,['key','name','after','campaign'])&&/^w[1-4]$/.test(s.key)&&text(s.name,48),'Invalid seat');
  need(Array.isArray(s.after)&&s.after.every(k=>keys.includes(k)&&k!==s.key)&&new Set(s.after).size===s.after.length,'Invalid portal prerequisites');
  await C.validate(s.campaign);
 }
 let done=new Set();while(done.size<keys.length){let n=done.size;for(const s of b.slots)if(s.after.every(x=>done.has(x)))done.add(s.key);need(done.size>n,'Cyclic portals');}
 return b;
}
async function forge(f,parents=[]){let b={schema:SCHEMA,...clone(f),parents:[...parents]};await body(b);return {...b,id:'expedition:sha256:'+await G.digest(b)}}
async function validate(r){need(exact(r,['schema','name','premise','slots','parents','id'])&&rid(r.id),'Invalid expedition');let b=clone(r);delete b.id;await body(b);need(!b.parents.includes(r.id)&&r.id==='expedition:sha256:'+await G.digest(b),'Expedition digest or ancestry mismatch');return r}
async function starter(){
 let collect=await C.forge({name:'First signal',premise:'Inspect two distinct source objects.',theme:'astral',stages:[{key:'s1',name:'Recover two signs',mode:'collect',kind:'any',status:'any',goal:2,after:[]}]});
 let chart=await C.forge({name:'Neighbor sky',premise:'Travel only through observed connected links.',theme:'verdant',stages:[{key:'s1',name:'Witness a passage',mode:'chart',kind:'any',status:'any',goal:2,after:[]}]});
 return forge({name:'The Two Skies',premise:'Find evidence in your first world, then cross into a separately admitted world. No source graph is joined.',slots:[{key:'w1',name:'Departure',after:[],campaign:collect},{key:'w2',name:'Neighbor universe',after:['w1'],campaign:chart}]});
}
const freeze=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v};
const admitted=new WeakSet();
async function admit(recipe,worlds){
 let r=clone(recipe);await validate(r);need(exact(worlds,r.slots.map(s=>s.key)),'Each seat requires an explicit local world');
 let packets={},bindings={};for(const s of r.slots){let p=clone(worlds[s.key]);await G.validate(p);need(p.nodes.length,'Empty world');need(!Object.values(bindings).includes(p.packet_id),'Each seat requires a distinct source packet');packets[s.key]=p;bindings[s.key]=p.packet_id}
 let ctx=freeze({recipe:r,packets,bindings});admitted.add(ctx);return ctx
}
function check(ctx){need(admitted.has(ctx),'Admit the worlds before playing');return ctx}
function blank(ctx){check(ctx);return {schema:KEY,recipe:ctx.recipe.id,bindings:clone(ctx.bindings),worlds:Object.fromEntries(ctx.recipe.slots.map(s=>[s.key,C.fresh(ctx.packets[s.key],s.campaign)])),trail:[]}}
function complete(ctx,s,key){const slot=ctx.recipe.slots.find(z=>z.key===key);return slot.campaign.stages.every(q=>s.worlds[key].marks[q.key].length===q.goal)}
function unlocked(ctx,s,key){const slot=ctx.recipe.slots.find(z=>z.key===key);return slot&&slot.after.every(k=>complete(ctx,s,k))}
function advance(ctx,s,a){
 need(exact(a,['seat','world','stage','id']),'Unexpected event field');
 let slot=ctx.recipe.slots.find(z=>z.key===a.seat);need(slot&&ctx.bindings[a.seat]===a.world,'Wrong world for seat');
 need(unlocked(ctx,s,a.seat),'Portal remains locked');
 let next=C.step(ctx.packets[a.seat],slot.campaign,s.worlds[a.seat],a.stage,a.id);
 return {...s,worlds:{...s.worlds,[a.seat]:next},trail:[...s.trail,clone(a)]}
}
function replay(ctx,events=[]){check(ctx);need(Array.isArray(events)&&events.length<=384,'Invalid expedition history');let s=blank(ctx);for(const a of events)s=advance(ctx,s,a);return s}
function restore(ctx,state){need(exact(state,['schema','recipe','bindings','worlds','trail'])&&state.schema===KEY&&state.recipe===ctx.recipe.id&&JSON.stringify(state.bindings)===JSON.stringify(ctx.bindings),'Journey belongs to a different expedition or world binding');let s=replay(ctx,state.trail);need(JSON.stringify(s.worlds)===JSON.stringify(state.worlds),'Derived world progress mismatch');return s}
function step(ctx,state,seat,stage,id){return advance(ctx,restore(ctx,state),{seat,world:ctx.bindings[seat],stage,id})}
function actions(ctx,s,seat){
 restore(ctx,s);if(!unlocked(ctx,s,seat))return [];let slot=ctx.recipe.slots.find(z=>z.key===seat),p=ctx.packets[seat],st=s.worlds[seat];
 return C.summary(p,slot.campaign,st).filter(q=>q.status==='READY'||q.status==='INSUFFICIENT').flatMap(q=>C.targets(p,slot.campaign.stages.find(z=>z.key===q.key),st).map(n=>({seat,world:p.packet_id,stage:q.key,id:n.id,label:n.label,kind:G.type(n)})))
}
function summary(ctx,s){restore(ctx,s);return ctx.recipe.slots.map(slot=>({seat:slot.key,name:slot.name,world:ctx.bindings[slot.key],status:complete(ctx,s,slot.key)?'COMPLETE':!unlocked(ctx,s,slot.key)?'LOCKED':'OPEN',stages:C.summary(ctx.packets[slot.key],slot.campaign,s.worlds[slot.key])}))}
function plan(ctx){
 let s=blank(ctx),results={};for(let i=0;i<ctx.recipe.slots.length;i++){let slot=ctx.recipe.slots.find(k=>!results[k.key]&&unlocked(ctx,s,k.key));if(!slot)break;let w=C.plan(ctx.packets[slot.key],slot.campaign);results[slot.key]=w.status;for(const a of w.events)s=advance(ctx,s,{seat:slot.key,world:ctx.bindings[slot.key],...a})}
 return {status:ctx.recipe.slots.every(k=>complete(ctx,s,k.key))?'PLAYABLE_WITNESS':'NO_WITNESS_FOUND',results,events:s.trail,summary:summary(ctx,s)}
}
function storageKey(ctx){return KEY+':journey:'+ctx.recipe.id+':'+ctx.recipe.slots.map(s=>ctx.bindings[s.key]).join(':')}
const api={SCHEMA,KEY,forge,validate,starter,admit,fresh:blank,replay,restore,step,actions,summary,plan,storageKey};
if(isNode)module.exports=api;else root.LensMultiverse=api
})(globalThis);
