/* One intent contract, two distinct state machines. Lens journeys remain native. */
(function(root){'use strict';
const node=typeof module==='object'&&module.exports,F=node?require('./core'):root.ForgeCore,M=node?require('../legacy/src/multiverse'):root.LensMultiverse;
const need=(v,m)=>{if(!v)throw Error(m)},copy=v=>JSON.parse(JSON.stringify(v));
async function open(config){
 need(config&&typeof config==='object'&&config.schema==='world-forge.project/v1','Invalid project');
 need(['forge','lens'].includes(config.kind),'Unknown grammar');
 need(Object.keys(config).sort().join('|')===(config.kind==='forge'?'game|kind|schema':'kind|recipe|schema|worlds'),'Unexpected project fields');
 if(config.kind==='forge'){
  let c=await F.admit(config.game);return Object.freeze({kind:'forge',id:c.id,title:c.game.title,premise:c.game.premise,system:'Fictional game state · no real-world authority',fresh:()=>F.fresh(c),restore:s=>F.restore(c,s),actions:s=>F.done(c,s)?[]:F.actions(c,s),step:(s,a)=>{need(!F.done(c,F.restore(c,s)),'Goal already complete');return F.step(c,s,a.id)},done:s=>F.done(c,F.restore(c,s)),plan:()=>F.plan(c),count:s=>s.actions.length,summary:s=>({resources:c.game.resources.map(r=>[r.label,s.resources[r.id]]),parts:c.game.nodes.map(n=>({label:n.label,status:s.completed.includes(n.id)?'DONE':F.actions(c,s).some(a=>a.id===n.id)?'OPEN':'LOCKED'}))})})
 }
 let c=await M.admit(config.recipe,config.worlds);
 const list=s=>M.summary(c,s).filter(x=>x.status==='OPEN').flatMap(x=>M.actions(c,s,x.seat)).map(a=>({...a,detail:'Inspect '+a.kind+' · '+a.seat+' / '+a.stage,kind:'study',key:a.seat+'|'+a.stage+'|'+a.id}));
 return Object.freeze({kind:'lens',id:c.recipe.id+':'+Object.values(c.bindings).join(':'),title:c.recipe.name,premise:c.recipe.premise,system:'Native Lens expedition · inspection only, never stock or custody',fresh:()=>M.fresh(c),restore:s=>M.restore(c,s),actions:list,step:(s,a)=>{let a0=list(s).find(x=>x.key===a.key);need(a0,'Unavailable native intent');return M.step(c,s,a0.seat,a0.stage,a0.id)},done:s=>M.summary(c,s).every(x=>x.status==='COMPLETE'),plan:()=>M.plan(c),count:s=>s.trail.length,summary:s=>({resources:[],parts:M.summary(c,s).map(x=>({label:x.name,status:x.status}))})})
}
const api={open};if(node)module.exports=api;else root.ForgeDriver=api
})(globalThis);
