/* Offline proposal replication + deterministic adjudication. Not identity/authentication. */
(function(root){'use strict';
const node=typeof module==='object'&&module.exports,P=node?require('../vendor/instruments.cjs'):root.GenesisPackages,F=node?require('../parent/WORLD-FORGE-010/src/core'):root.ForgeCore,G=node?require('./genesis'):root.Genesis;
const need=(v,m)=>{if(!v)throw Error(m)},copy=v=>JSON.parse(JSON.stringify(v)),exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===k.slice().sort().join('|');
const SCHEMA='genesis.intent/v1',machine=P.createMachine({id:'field-agent',initial:'idle',states:{idle:{on:{THINK:'planning'}},planning:{on:{PROPOSE:'waiting',HOLD:'idle'}},waiting:{on:{ACCEPT:'accepted',REFUSE:'refused'}},accepted:{},refused:{}}});
function actor(){const a=P.createActor(machine);a.start();return a}
function routeFrom(ctx,state,limit=4000){
 let s=G.restore(ctx,state),seen=new Set(),visited=0,required=new Set(),nodes=ctx.capsule.project.game.nodes;
 function add(id){if(required.has(id))return;required.add(id);nodes.find(x=>x.id===id).after.forEach(add)}
 ctx.capsule.project.game.goal.forEach(add);
 function search(x){
  if(G.complete(ctx,x))return [];
  if(visited>=limit)return null;
  let k=F.canonical([x.completed.slice().sort(),x.resources]);if(seen.has(k))return null;
  seen.add(k);visited++;
  let avail=G.available(ctx,x).slice().sort((a,b)=>Number(required.has(b.id))-Number(required.has(a.id))||a.id.localeCompare(b.id));
  for(const q of avail){if(q.kind==='choose')continue;let z=search(G.step(ctx,x,q.id));if(z!==null)return[q.id,...z]}
  return null
 }
 let path=search(s);return {status:path!==null?'PLAYABLE':visited>=limit?'SEARCH_LIMIT':'NO_ROUTE',path:path||[],visited}
}
async function proposal(ctx,state,who,action){
 const s=G.restore(ctx,state),role=ctx.capsule.agents.find(a=>a.id===who),q=G.available(ctx,s).find(a=>a.id===action);
 need(role&&q&&role.kinds.includes(q.kind),'Role or action unavailable at proposal base');
 let b={schema:SCHEMA,world:ctx.capsule.id,project:ctx.capsule.worldId,base:await F.digest(s),actor:who,action};return{...b,id:'intent:sha256:'+await F.digest(b)}
}
async function decide(ctx,state,who){
 const agent=ctx.capsule.agents.find(a=>a.id===who);need(agent,'Unknown simulated actor');let a=actor(),trace=[a.getSnapshot().value];a.send({type:'THINK'});trace.push(a.getSnapshot().value);
 let p=routeFrom(ctx,state),available=G.available(ctx,state),action=p.path.map(id=>available.find(q=>q.id===id)).find(q=>q&&agent.kinds.includes(q.kind));
 if(!action){a.send({type:'HOLD'});trace.push(a.getSnapshot().value);a.stop();return{actor:who,status:'HOLD',trace,proposal:null}}
 a.send({type:'PROPOSE'});trace.push(a.getSnapshot().value);a.stop();return{actor:who,status:'PROPOSE',trace,proposal:await proposal(ctx,state,who,action.id)}
}
async function validateIntent(ctx,p){
 need(exact(p,['schema','world','project','base','actor','action','id'])&&p.schema===SCHEMA&&p.world===ctx.capsule.id&&p.project===ctx.capsule.worldId,'Wrong world or proposal format');
 need(typeof p.base==='string'&&/^[0-9a-f]{64}$/.test(p.base),'Invalid base digest');
 const role=ctx.capsule.agents.find(a=>a.id===p.actor),n=ctx.capsule.project.game.nodes.find(n=>n.id===p.action);
 need(role&&n&&role.kinds.includes(n.kind),'Invalid actor role or action');let b={...p};delete b.id;need(p.id==='intent:sha256:'+await F.digest(b),'Proposal content digest mismatch');return copy(p)
}
async function merge(ctx,batches){
 need(Array.isArray(batches)&&batches.length>=1&&batches.length<=8,'Choose one to eight proposal sets');
 let docs=[],refused=[],count=0;const canon=new Map();
 try{
 for(const items of batches){
  need(Array.isArray(items)&&items.length<=24,'Proposal set too large');
  let doc=new P.Y.Doc(),map=doc.getMap('intents');docs.push(doc);
  for(const item of items){count++;need(count<=96,'Proposal round too large');try{const p=await validateIntent(ctx,item);map.set(p.id,p);canon.set(p.id,p)}catch(e){refused.push({id:typeof item?.id==='string'?item.id.slice(0,96):'invalid',reason:e.message})}}
 }
 // Only our validated local JSON is used to build Yjs binary updates. Raw imported CRDT bytes are never executed.
 const receiver=new P.Y.Doc();docs.push(receiver);
 for(const d of docs.slice(0,-1))P.Y.applyUpdate(receiver,P.Y.encodeStateAsUpdate(d));
 let merged=Array.from(receiver.getMap('intents').entries()).map(([id,p])=>{need(F.canonical(canon.get(id))===F.canonical(p),'Replica content mismatch');return p});
 merged.sort((a,b)=>a.actor.localeCompare(b.actor)||a.action.localeCompare(b.action)||a.id.localeCompare(b.id));refused.sort((a,b)=>a.id.localeCompare(b.id)||a.reason.localeCompare(b.reason));
 return {merged,refused,received:count,replicated:merged.length}
 }finally{docs.forEach(d=>d.destroy())}
}
function finalized(ok){let a=actor(),trace=[a.getSnapshot().value];a.send({type:'THINK'});trace.push(a.getSnapshot().value);a.send({type:'PROPOSE'});trace.push(a.getSnapshot().value);a.send({type:ok?'ACCEPT':'REFUSE'});trace.push(a.getSnapshot().value);a.stop();return trace}
async function round(ctx,state,batches){
 const base=G.restore(ctx,state),head=await F.digest(base),available=G.available(ctx,base),m=await merge(ctx,batches),accepted=[],refused=[...m.refused],used=new Set();let s=base;
 for(const p of m.merged){
  let reason='';
  if(p.base!==head)reason='STALE_BASE';
  else if(!available.some(q=>q.id===p.action))reason='NOT_AVAILABLE_AT_BASE';
  else if(used.has(p.actor))reason='ONE_ACTION_PER_ACTOR';
  else if(!G.available(ctx,s).some(q=>q.id===p.action))reason='CONFLICT_OR_ALREADY_COMPLETED';
  if(reason){refused.push({id:p.id,actor:p.actor,action:p.action,reason,trace:finalized(false)});continue}
  s=G.step(ctx,s,p.action);used.add(p.actor);accepted.push({id:p.id,actor:p.actor,action:p.action,trace:finalized(true)})
 }
 return {schema:'genesis.round/v1',world:ctx.capsule.id,base:head,head:await F.digest(s),received:m.received,replicated:m.replicated,accepted,refused,state:s}
}
async function simulate(ctx,state,maxRounds=24){
 need(Number.isInteger(maxRounds)&&maxRounds>=1&&maxRounds<=24,'Choose 1–24 rounds');let s=G.restore(ctx,state),rounds=[];
 for(let i=0;i<maxRounds&&!G.complete(ctx,s);i++){
  let choices=await Promise.all(ctx.capsule.agents.map(a=>decide(ctx,s,a.id))),r=await round(ctx,s,choices.map(c=>c.proposal?[c.proposal]:[]));rounds.push({choices,receipt:r});s=r.state;if(!r.accepted.length)break;
 }
 return {schema:'genesis.rehearsal/v1',world:ctx.capsule.id,status:G.complete(ctx,s)?'COMPLETE':'HELD',rounds,state:s,ledger:G.ledger(ctx,s),authority:'Synthetic simulated roles only; no participant identity or real authority.'}
}
const api={routeFrom,proposal,decide,validateIntent,merge,round,simulate};if(node)module.exports=api;else root.GenesisCollective=api
})(globalThis);
