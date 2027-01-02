/* WORLD FORGE. Declarative games; never a real-world authority. */
(function(root){'use strict';
const node=typeof module==='object'&&module.exports;
const schema='world-forge.game/v1',journeySchema='world-forge.journey/v1';
const need=(v,m)=>{if(!v)throw Error(m)},copy=v=>JSON.parse(JSON.stringify(v));
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===k.slice().sort().join('|');
const token=v=>typeof v==='string'&&/^[a-z][a-z0-9-]{0,31}$/.test(v)&&!['constructor','prototype','to-string'].includes(v);
const txt=(v,n)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=n&&!/[\x00-\x1f\x7f]/.test(v);
const int=v=>Number.isInteger(v)&&v>=0&&v<=999;
const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
async function digest(v){let s=canonical(v);if(node)return require('node:crypto').createHash('sha256').update(s).digest('hex');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')}
function validate(b){
 need(keys(b,['schema','title','premise','resources','nodes','goal'])&&b.schema===schema,'Unknown game grammar or fields');
 need(txt(b.title,80)&&txt(b.premise,400),'Title or premise invalid');
 need(Array.isArray(b.resources)&&b.resources.length<=8,'At most eight resources');
 let rs=b.resources.map(r=>r.id);need(new Set(rs).size===rs.length,'Duplicate resource');
 for(const r of b.resources)need(keys(r,['id','label','initial'])&&token(r.id)&&txt(r.label,40)&&int(r.initial),'Invalid resource');
 need(Array.isArray(b.nodes)&&b.nodes.length>0&&b.nodes.length<=16,'Choose one to sixteen nodes');
 let ns=b.nodes.map(n=>n.id);need(new Set(ns).size===ns.length,'Duplicate node');
 for(const n of b.nodes){
  need(keys(n,['id','label','description','after','cost','gain','kind'])&&token(n.id)&&txt(n.label,50)&&txt(n.description,200),'Invalid node');
  need(['visit','collect','repair','signal','choose','study'].includes(n.kind),'Unknown action kind');
  need(Array.isArray(n.after)&&n.after.every(x=>ns.includes(x)&&x!==n.id)&&new Set(n.after).size===n.after.length,'Invalid dependency');
  for(const k of ['cost','gain']){let o=n[k];need(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(x=>rs.includes(x)&&int(o[x])),'Invalid '+k)}
 }
 need(Array.isArray(b.goal)&&b.goal.length&&b.goal.every(x=>ns.includes(x))&&new Set(b.goal).size===b.goal.length,'Invalid goal');
 let seen=new Set();while(seen.size<ns.length){let before=seen.size;for(const n of b.nodes)if(n.after.every(x=>seen.has(x)))seen.add(n.id);need(seen.size>before,'Cyclic prerequisite graph')}
 return copy(b)
}
const admitted=new WeakSet(),freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v};
async function admit(b){let game=validate(b),ctx=freeze({game,id:'forge:sha256:'+await digest(game)});admitted.add(ctx);return ctx}
function check(ctx){need(admitted.has(ctx),'Game must be admitted')}
function fresh(ctx){check(ctx);return {schema:journeySchema,world:ctx.id,actions:[],completed:[],resources:Object.fromEntries(ctx.game.resources.map(r=>[r.id,r.initial]))}}
function available(ctx,s){if(done(ctx,s))return [];return ctx.game.nodes.filter(n=>!s.completed.includes(n.id)&&n.after.every(x=>s.completed.includes(x))&&Object.entries(n.cost).every(([k,v])=>s.resources[k]>=v)&&ctx.game.resources.every(r=>s.resources[r.id]-(n.cost[r.id]||0)+(n.gain[r.id]||0)<=999))}
function advance(ctx,s,id){let n=available(ctx,s).find(x=>x.id===id);need(n,'Action unavailable: '+id);let next=copy(s);next.actions.push(id);next.completed.push(id);for(const r of ctx.game.resources)next.resources[r.id]+=(n.gain[r.id]||0)-(n.cost[r.id]||0);return next}
function replay(ctx,actions){check(ctx);need(Array.isArray(actions)&&actions.length<=ctx.game.nodes.length&&actions.every(token),'Invalid action history');return actions.reduce((s,id)=>advance(ctx,s,id),fresh(ctx))}
function restore(ctx,state){need(keys(state,['schema','world','actions','completed','resources'])&&state.schema===journeySchema&&state.world===ctx.id,'Wrong game or journey format');let actual=replay(ctx,state.actions);need(canonical(actual)===canonical(state),'Journey state disagrees with action history');return actual}
function actions(ctx,s){return available(ctx,restore(ctx,s)).map(n=>({id:n.id,label:n.label,detail:n.description,kind:n.kind}))}
function step(ctx,s,id){return advance(ctx,restore(ctx,s),id)}
function done(ctx,s){check(ctx);return ctx.game.goal.every(x=>s.completed.includes(x))}
function plan(ctx,limit=20000){check(ctx);need(Number.isInteger(limit)&&limit>0&&limit<=20000,'Invalid search budget');let q=[fresh(ctx)],visited=new Set([canonical([[],q[0].resources])]);for(let i=0;i<q.length&&i<limit;i++){let s=q[i];if(done(ctx,s))return{status:'PLAYABLE',actions:s.actions,explored:i+1};for(const n of available(ctx,s)){let t=advance(ctx,s,n.id),k=canonical([t.completed.slice().sort(),t.resources]);if(!visited.has(k)){visited.add(k);q.push(t);if(q.length>limit)return{status:'SEARCH_LIMIT',actions:[],explored:i+1}}}}return{status:q.length>limit?'SEARCH_LIMIT':'NO_ROUTE',actions:[],explored:Math.min(q.length,limit)}}
const api={schema,journeySchema,canonical,digest,validate,admit,fresh,restore,replay,actions,step,done,plan};if(node)module.exports=api;else root.ForgeCore=api
})(globalThis);
