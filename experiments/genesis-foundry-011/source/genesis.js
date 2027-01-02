/* Genesis Foundry 011 — deterministic, data-only organ composition. */
(function(root){'use strict';
const node=typeof module==='object'&&module.exports,P=node?require('../vendor/instruments.cjs'):root.GenesisPackages,F=node?require('../parent/WORLD-FORGE-010/src/core'):root.ForgeCore;
const need=(v,m)=>{if(!v)throw Error(m)},clone=x=>JSON.parse(JSON.stringify(x)),exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===k.slice().sort().join('|');
const SCHEMA='world-forge.seed/v1',CAP='world-forge.genesis/v1';
const defaults={schema:SCHEMA,name:'The Juniper Crossing',seed:20270102,siteCount:7,climate:'temperate',mission:'water',abundance:'balanced',roads:'woven',tone:'wonder'};
const mix=(n,s)=>{let x=n>>>0;for(let c of s){x=Math.imul(x^c.charCodeAt(0),16777619)>>>0}return x};
function random(seed,label){let x=mix(seed,label);return()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function randInt(r,a,b){return a+Math.floor(r()*(b-a+1))}
function validateSpec(s){
 need(exact(s,Object.keys(defaults))&&s.schema===SCHEMA,'Unknown seed recipe fields');
 need(typeof s.name==='string'&&s.name.trim()===s.name&&s.name.length>0&&s.name.length<=64&&!/[\x00-\x1f\x7f]/.test(s.name),'Invalid world name');
 need(Number.isInteger(s.seed)&&s.seed>=0&&s.seed<=4294967295,'Seed must be an unsigned 32-bit integer');
 need(Number.isInteger(s.siteCount)&&s.siteCount>=5&&s.siteCount<=8,'Choose 5–8 sites');
 for(const [k,allowed] of Object.entries({climate:['dry','temperate','wet'],mission:['water','shelter','signal'],abundance:['scarce','balanced','abundant'],roads:['sparse','woven'],tone:['practical','wonder','folklore']}))need(allowed.includes(s[k]),'Unknown '+k);
 return Object.fromEntries(Object.keys(defaults).map(k=>[k,s[k]]))
}
const W=36,H=22, BIOMES=['river','marsh','forest','meadow','scrub','ridge'];
const names={river:'Riverbend',marsh:'Reed Hollow',forest:'Pine Stand',meadow:'Open Meadow',scrub:'Dry Shelf',ridge:'Stone Ridge'};
function geo(spec){
 const n1=P.createNoise2D(random(spec.seed,'height')),n2=P.createNoise2D(random(spec.seed,'moisture')),r=random(spec.seed,'settlements');
 let terrain=[],shift=spec.climate==='dry'?-17:spec.climate==='wet'?17:0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let elev=Math.max(0,Math.min(100,Math.round(50+36*n1(x/14,y/14)+12*n1(x/6,y/6))));
  let moisture=Math.max(0,Math.min(100,Math.round(50+37*n2(x/12,y/12)+shift)));
  let biome=elev<26?'river':moisture>75&&elev<58?'marsh':elev>72?'ridge':moisture>55?'forest':moisture<35?'scrub':'meadow';
  terrain.push({elevation:elev,moisture,biome})
 }
 const cells=[];for(let y of [4,10,17])for(let x of [9,16,23,30])cells.push([x,y]);
 for(let i=cells.length-1;i>0;i--){let j=randInt(r,0,i);[cells[i],cells[j]]=[cells[j],cells[i]]}
 const points=[[3,11],...cells.slice(0,spec.siteCount-1).map(([x,y])=>[x+randInt(r,-1,1),y+randInt(r,-1,1)])];
 let sites=points.map(([x,y],i)=>({id:'s'+i,name:i?names[terrain[y*W+x].biome]+' '+i:'First Hearth',x,y,biome:terrain[y*W+x].biome,elevation:terrain[y*W+x].elevation}));
 const tri=P.Delaunator.from(points).triangles,edges=new Map();
 for(let i=0;i<tri.length;i+=3)for(let j=0;j<3;j++){let a=tri[i+j],b=tri[i+(j+1)%3];if(a>b)[a,b]=[b,a];let sa=sites[a],sb=sites[b],key=a+':'+b;
  if(!edges.has(key))edges.set(key,{a:sa.id,b:sb.id,weight:Math.max(1,Math.round(Math.hypot(sa.x-sb.x,sa.y-sb.y)*10+Math.abs(sa.elevation-sb.elevation)/2))})
 }
 const sorted=[...edges.values()].sort((a,b)=>a.weight-b.weight||a.a.localeCompare(b.a)||a.b.localeCompare(b.b));let parents=sites.map((_,i)=>i),find=i=>parents[i]===i?i:(parents[i]=find(parents[i])),roads=[],extra=[];
 for(const e of sorted){let a=find(Number(e.a.slice(1))),b=find(Number(e.b.slice(1)));if(a!==b){parents[a]=b;roads.push({...e,kind:'spine'})}else extra.push(e)}
 need(roads.length===sites.length-1,'Geography failed to connect');if(spec.roads==='woven')roads.push(...extra.slice(0,Math.min(extra.length,Math.max(1,Math.floor(sites.length/2)))).map(e=>({...e,kind:'crosslink'})));
 const g=new P.UndirectedGraph();sites.forEach(s=>g.addNode(s.id));roads.forEach(e=>g.addUndirectedEdge(e.a,e.b,{weight:e.weight}));
 const paths=sites.map(s=>{let path=s.id==='s0'?['s0']:P.shortestPath(g,'s0',s.id,'weight');need(path&&path.length,'No road path');let distance=0;for(let i=1;i<path.length;i++)distance+=g.getEdgeAttribute(path[i-1],path[i],'weight');return{site:s.id,path,distance}});
 return {width:W,height:H,terrain,sites,roads,paths}
}
const recipes={
 water:{name:'Restore the spring pump',verb:'Prime the restored spring',resources:['wood','stone','water'],cost:[2,2,1]},
 shelter:{name:'Raise a communal shelter',verb:'Open the shelter door',resources:['wood','fiber','stone'],cost:[3,2,1]},
 signal:{name:'Repair the signal beacon',verb:'Send the first signal',resources:['metal','wood','charge'],cost:[2,2,1]}
};
const affinity={wood:['forest','meadow'],stone:['ridge','scrub'],water:['river','marsh'],fiber:['marsh','meadow','forest'],metal:['ridge','scrub'],charge:['meadow','ridge']};
function ecology(spec,g){
 const r=random(spec.seed,'ecology'),recipe=recipes[spec.mission],repair=g.paths.filter(x=>x.site!=='s0').slice().sort((a,b)=>b.distance-a.distance||a.site.localeCompare(b.site))[0].site,unassigned=g.sites.filter(s=>s.id!=='s0'&&s.id!==repair),stocks=[];
 for(let i=0;i<recipe.resources.length;i++){
  let resource=recipe.resources[i],cost=recipe.cost[i]+randInt(r,0,2)+(spec.climate==='dry'&&resource==='water'?1:0);
  let ranked=unassigned.map(s=>({s,score:(affinity[resource].includes(s.biome)?10:0)+randInt(r,0,6)})).sort((a,b)=>b.score-a.score||a.s.id.localeCompare(b.s.id)),site=ranked[0].s;unassigned.splice(unassigned.indexOf(site),1);
  let harvest=cost+(spec.abundance==='abundant'?2:spec.abundance==='balanced'?randInt(r,0,1):0),reserve=spec.abundance==='scarce'?0:spec.abundance==='balanced'?1:2;
  stocks.push({id:'stock-'+resource,resource,site:site.id,initial:harvest+reserve,harvest,reserve,cost,kind:'finite synthetic cache'})
 }
 return {mission:spec.mission,repairSite:repair,stocks,scope:'Fictional integer resource units. Finite stocks; no physical inventory or real authority.'}
}
function narrative(spec,g,e){
 const name=recipes[spec.mission].name,target=g.sites.find(s=>s.id===e.repairSite);
 const openings={
 practical:'The fictional crossing has a broken public instrument. Survey the roads and gather the finite caches needed to mend it.',
 wonder:'A quiet road threads the hills. At its edge, a broken instrument waits for a hand and a little care.',
 folklore:'The travelers say the crossing is born again each time someone carries a useful thing to a neighbor.'
 };
 const prologue=openings[spec.tone]+' '+name+' at '+target.name+'.';
 const chapters=[{title:'The road opens',text:'First Hearth is the starting point. Travel follows the generated road graph.'},{title:'The finite gifts',text:e.stocks.map(s=>s.initial+' '+s.resource+' at '+g.sites.find(x=>x.id===s.site).name).join('; ')+'. Every unit is accounted for.'},{title:'A fork in the work',text:'An optional ornament spends material needed for the main repair. A reserve cache may make recovery possible.'},{title:'A renewed place',text:name+' and '+recipes[spec.mission].verb.toLowerCase()+'.'}];
 return {prologue,chapters,tone:spec.tone}
}
function assemble(spec,g,e,narr){
 const target=g.sites.find(s=>s.id===e.repairSite),nodes=[],locations={},sources={};
 function add(id,label,description,kind,after,cost={},gain={},site='s0'){nodes.push({id,label,description,kind,after,cost,gain});locations[id]=site}
 add('survey','Survey First Hearth','Read the road network and mark the fictional opening of the crossing.','study',[]);
 for(let s of g.sites.slice(1)){
  const path=g.paths.find(x=>x.site===s.id).path,parent=path[path.length-2];
  add('visit-'+s.id,'Visit '+s.name,'Follow the generated road from '+g.sites.find(x=>x.id===parent).name+' to '+s.name+'.','visit',[parent==='s0'?'survey':'visit-'+parent],{},{},s.id)
 }
 for(const st of e.stocks){
  const id='collect-'+st.resource;add(id,'Collect '+st.resource,'Withdraw '+st.harvest+' virtual '+st.resource+' units from '+g.sites.find(x=>x.id===st.site).name+'.','collect',['visit-'+st.site],{},{[st.resource]:st.harvest},st.site);sources[id]=st.id
 }
 const first=e.stocks[0];
 if(first.reserve){add('reserve-'+first.resource,'Recover reserve '+first.resource,'Withdraw the remaining '+first.reserve+' virtual units from the same finite cache.','collect',['collect-'+first.resource],{},{[first.resource]:first.reserve},first.site);sources['reserve-'+first.resource]=first.id}
 add('ornament','Build an optional ornament','Spend one extra unit of '+first.resource+' on an ornament. It may leave too little for the main repair.','choose',['collect-'+first.resource],{[first.resource]:1},{},first.site);
 const costs=Object.fromEntries(e.stocks.map(st=>[st.resource,st.cost]));
 add('repair',recipes[spec.mission].name,'Install the specified fictional material units at '+target.name+'.','repair',['visit-'+e.repairSite,...e.stocks.map(st=>'collect-'+st.resource)],costs,{},target.id);
 add('finish',recipes[spec.mission].verb,'Complete the fictional mission only after the repair.','signal',['repair'],{},{},target.id);
 const project={schema:'world-forge.project/v1',kind:'forge',game:{schema:'world-forge.game/v1',title:spec.name,premise:narr.prologue,resources:e.stocks.map(st=>({id:st.resource,label:st.resource[0].toUpperCase()+st.resource.slice(1),initial:0})),nodes,goal:['finish']}};
 F.validate(project.game);return{project,locations,sources}
}
const roles=[
 {id:'scout',name:'Wayfarer',kinds:['study','visit','collect','signal']},
 {id:'steward',name:'Keeper',kinds:['study','visit','collect','choose']},
 {id:'mender',name:'Mender',kinds:['study','visit','repair','signal']}
];
async function generate(raw){
 const spec=validateSpec(raw),geography=geo(spec),eco=ecology(spec,geography),story=narrative(spec,geography,eco),a=assemble(spec,geography,eco,story);
 const ctx=await F.admit(a.project.game),plan=F.plan(ctx);need(plan.status==='PLAYABLE','Generated world has no constructive route');
 const body={schema:CAP,spec,geography,ecology:eco,narrative:story,project:a.project,locations:a.locations,sources:a.sources,agents:clone(roles),worldId:ctx.id,route:plan.actions};
 return {...body,id:'genesis:sha256:'+await F.digest(body)}
}
const admitted=new WeakSet(),freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v};
async function admit(c){
 need(c&&typeof c==='object'&&c.schema===CAP&&typeof c.id==='string','Unknown capsule');
 const rebuilt=await generate(c.spec);need(F.canonical(rebuilt)===F.canonical(c),'Capsule differs from deterministic reconstruction');
 const ctx=Object.freeze({capsule:freeze(rebuilt),game:await F.admit(rebuilt.project.game)});admitted.add(ctx);return ctx
}
function guard(c){need(admitted.has(c),'Admit Genesis capsule')}
function ledger(c,state){
 guard(c);let s=F.restore(c.game,state),caps=c.capsule,stock=Object.fromEntries(caps.ecology.stocks.map(x=>[x.id,x.initial])),installed={},ornament={};
 for(const r of caps.project.game.resources){installed[r.id]=0;ornament[r.id]=0}
 for(const id of s.actions){let n=caps.project.game.nodes.find(n=>n.id===id);for(const [k,v] of Object.entries(n.gain)){let st=caps.ecology.stocks.find(z=>z.id===caps.sources[id]);need(st&&st.resource===k&&stock[st.id]>=v,'Impossible cache withdrawal');stock[st.id]-=v}
  for(const [k,v] of Object.entries(n.cost)){if(n.kind==='repair')installed[k]+=v;else ornament[k]+=v}}
 let resources=caps.ecology.stocks.map(x=>({resource:x.resource,initial:x.initial,remaining:stock[x.id],carried:s.resources[x.resource],installed:installed[x.resource],ornament:ornament[x.resource]}));
 for(const r of resources)need(r.initial===r.remaining+r.carried+r.installed+r.ornament,'Virtual resource conservation failure');
 return {resources,conserved:true,actualInventory:0,actualSettlementCents:0}
}
function fresh(c){guard(c);return F.fresh(c.game)}
function step(c,s,id){guard(c);let next=F.step(c.game,s,id);ledger(c,next);return next}
function restore(c,s){guard(c);let next=F.restore(c.game,s);ledger(c,next);return next}
function available(c,s){guard(c);return F.actions(c.game,s)}
function complete(c,s){guard(c);return F.done(c.game,restore(c,s))}
const api={defaults,validateSpec,geo,ecology,narrative,assemble,generate,admit,fresh,restore,step,available,complete,ledger,roles,random};
if(node)module.exports=api;else root.Genesis=api
})(globalThis);
