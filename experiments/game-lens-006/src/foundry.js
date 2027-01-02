/* Game Lens 006 — typed mechanics, recursive recipes, no imported executable code. */
(function(root){'use strict';
const G=typeof module==='object'&&module.exports?require('../donors/lens/lens.js'):root.GameLens;
const S='game-lens.mechanic/v1',need=(v,m)=>{if(!v)throw Error(m)},clone=x=>JSON.parse(JSON.stringify(x));
const types=['world','targets','routes','proposals','dossier'];
const defs={
 focus:{name:'Focus',from:'world',to:'targets',law:'Contextual target · open observed review candidates'},
 chart:{name:'Chart',from:'targets',to:'routes',law:'Witnessed shortest paths · refuse missing passage'},
 rank:{name:'Rank',from:'routes',to:'routes',law:'Order by distance, then identity'},
 witness:{name:'Witness',from:'routes',to:'proposals',law:'Inspect source · revalidate route · proposal only'},
 dossier:{name:'Bind field book',from:'proposals',to:'dossier',law:'Gather verified source proposals without collapsing identities'}
};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys.sort().join(',');
const id=v=>typeof v==='string'&&/^mechanic:sha256:[a-f0-9]{64}$/.test(v);
async function hash(v){return 'mechanic:sha256:'+await G.digest(v)}
async function validate(r,d=0,budget={count:0}){
 need(d<=4&&exact(r,['schema','name','from','to','steps','id'])&&r.schema===S&&id(r.id)&&typeof r.name==='string'&&r.name.length>=1&&r.name.length<=64&&types.includes(r.from)&&types.includes(r.to)&&Array.isArray(r.steps)&&r.steps.length>0&&r.steps.length<=8,'Malformed recipe or depth bound');
 let cur=r.from,flat=[];
 for(let s of r.steps){if(typeof s==='string'){need(Object.hasOwn(defs,s)&&defs[s].from===cur,'Incompatible mechanic '+s);cur=defs[s].to;flat.push(s);need(++budget.count<=12,'Execution budget')}else{let v=await validate(s,d+1,budget);need(s.from===cur,'Incompatible nested mechanic');cur=s.to;flat.push(...v)}}
 need(cur===r.to,'Output type mismatch');let body=clone(r);delete body.id;need(await hash(body)===r.id,'Recipe hash mismatch');return flat;
}
async function forge(name,steps){
 need(Array.isArray(steps)&&steps.length,'Choose at least one mechanic');const signature=s=>typeof s==='string'?defs[s]:s;
 let a=signature(steps[0]),b=signature(steps.at(-1));need(a&&b,'Unknown mechanic');
 let body={schema:S,name,from:a.from,to:b.to,steps:clone(steps)};let r={...body,id:await hash(body)};await validate(r);return r;
}
// Demand-driven BFS over type endpoints; never constructs all possible mechanic subsets.
// Recipes have known read-only effects; each use replays atoms, no skipped scientific verification.
async function discover(from,to,learned=[],exclude=[]){
 need(types.includes(from)&&types.includes(to),'Unknown type');let choices=[];
 for(let r of learned){let flat=await validate(r);if(!flat.some(x=>exclude.includes(x)))choices.push({step:r,from:r.from,to:r.to})}
 for(let [k,v] of Object.entries(defs))if(!exclude.includes(k))choices.push({step:k,from:v.from,to:v.to});
 let q=[{type:from,steps:[]}],seen=new Set([from]),probes=0;
 for(let i=0;i<q.length;i++){let z=q[i];if(z.type===to&&z.steps.length)return {steps:z.steps,probes};for(let e of choices){probes++;if(e.from!==z.type||seen.has(e.to))continue;seen.add(e.to);q.push({type:e.to,steps:[...z.steps,e.step]});}}
 return {steps:null,probes};
}
function context(packet,origin,query=''){G.node(packet,origin);need(typeof query==='string'&&query.length<=160,'Invalid focus');return {packet,origin,query:query.trim().toLowerCase()}}
function primitive(k,v,c){
 const p=c.packet;
 if(k==='focus')return G.quests(p).filter(n=>!c.query||n.label.toLowerCase().includes(c.query)).map(n=>n.id);
 if(k==='chart')return v.map(id=>({id,path:G.path(p,c.origin,id)})).filter(x=>x.path&&x.path.links.length>0);
 if(k==='rank')return [...v].sort((a,b)=>a.path.links.length-b.path.links.length||a.id.localeCompare(b.id));
 if(k==='witness')return v.map(x=>{let again=G.path(p,c.origin,x.id);need(again&&JSON.stringify(again)===JSON.stringify(x.path),'Path witness changed');let q=G.quest(p,x.id);return {quest:q,path:again,sourceIds:G.node(p,x.id).source_ids,authority:'none',status:'PROPOSED_NOT_EXECUTED'}});
 if(k==='dossier')return {schema:'game-lens.field-book/v1',packet:p.packet_id,origin:c.origin,proposals:v,distinctSources:[...new Set(v.flatMap(x=>x.sourceIds))].sort(),status:'PROPOSED_NOT_EXECUTED',authority:'none'};
 throw Error('Unknown mechanic')
}
async function run(r,c){
 await G.validate(c.packet);context(c.packet,c.origin,c.query);let flat=await validate(r);need(r.from==='world','Public entry point must start from a world');let value=c.packet,trace=[];
 for(let k of flat){value=primitive(k,value,c);trace.push({mechanic:k,outputType:defs[k].to,count:Array.isArray(value)?value.length:value.proposals?.length??0});}
 return {schema:'game-lens.mechanic-receipt/v1',recipe:r.id,packet:c.packet.packet_id,query:c.query,origin:c.origin,trace,value,status:(Array.isArray(value)?value.length:value.proposals?.length)>0?(['proposals','dossier'].includes(r.to)?'COMPUTED_PROPOSAL':'COMPUTED_EXPLORATION'):'HOLD_NO_WITNESS',authority:'none',actualWorkCompleted:0}
}
async function starter(){return forge('Wayfinder', ['focus','chart','witness'])}
async function harvest(name,r,c){let receipt=await run(r,c);need(receipt.status.startsWith('COMPUTED_'),'No result, no harvest');return {recipe:await forge(name,[r]),receipt}}
function independentlyCheck(receipt,p){
 need(receipt.packet===p.packet_id&&receipt.authority==='none'&&receipt.actualWorkCompleted===0,'Receipt scope mismatch');
 const rows=Array.isArray(receipt.value)?receipt.value:receipt.value.proposals;
 need(Array.isArray(rows),'Expected proposal output');
 const ns=new Map(p.nodes.map(n=>[n.id,n])),ls=new Map(p.links.map(l=>[l.id,l])),ss=new Map(p.sources.map(s=>[s.id,s]));
 for(let x of rows){let n=ns.get(x.quest.ref);need(n&&x.status==='PROPOSED_NOT_EXECUTED'&&x.authority==='none'&&x.quest.packet===p.packet_id&&x.quest.kind==='PROPOSAL','Unsupported proposal');
  let open=n.status==='unresolved'&&n.extensions?.game_type==='issue'&&n.extensions?.issue_state==='open'||n.status==='proposed'&&n.extensions?.game_type==='pull-request'&&n.extensions?.pr_state==='open';
  need(open&&JSON.stringify(x.sourceIds)===JSON.stringify(n.source_ids)&&ss.get(n.source_ids[0])?.locator.coordinate===x.quest.source,'Source witness mismatch');
  let route=x.path;need(route.ids[0]===receipt.origin&&route.ids.at(-1)===n.id&&route.links.length===route.ids.length-1&&route.links.length>0,'Route endpoints mismatch');
  route.links.forEach((id,i)=>{let l=ls.get(id),a=route.ids[i],b=route.ids[i+1];need(l&&l.verb==='connects'&&l.authority==='none'&&(l.from===a&&l.to===b||l.from===b&&l.to===a),'False path edge')});
  need(!receipt.query||n.label.toLowerCase().includes(receipt.query),'Query mismatch');
 }
 return {checked:rows.length,authority:'none',actualWorkCompleted:0};
}
const api={independentlyCheck,S,defs,types,validate,forge,discover,context,primitive,run,starter,harvest};if(typeof module==='object'&&module.exports)module.exports=api;else root.MechanicFoundry=api;
})(globalThis);
