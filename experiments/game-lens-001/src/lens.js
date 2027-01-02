/* GAME LENS 001. Projection only; original Free Graph packet remains immutable. */
(function(root){'use strict';
const I=typeof module==='object'&&module.exports?require('../donors/idgaf.js'):root.IDGAF;
const KEY='reclamation.game-lens/v1',LENSES=['rpg','garden','space','strategy'];
const need=(v,m)=>{if(!v)throw Error(m)},clone=x=>JSON.parse(JSON.stringify(x));
const address=(x,p)=>typeof x==='string'&&new RegExp('^'+p+':sha256:[0-9a-f]{64}$').test(x);
const canonical=v=>I.canonical(v);
async function digest(v){let s=canonical(v);if(root.crypto?.subtle&&root.TextEncoder){let h=await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')}if(typeof AndroidHome!=='undefined'&&AndroidHome.hashLibrarian){let h=AndroidHome.hashLibrarian(s);need(/^[a-f0-9]{64}$/.test(h),'Local digest unavailable');return h}throw Error('SHA-256 unavailable')}
async function recordId(r,p,key='id'){let v=clone(r);delete v[key];return p+':sha256:'+await digest(v)}
function forbidden(v){if(Array.isArray(v))return v.some(forbidden);if(v&&typeof v==='object')return Object.keys(v).some(k=>['current_truth','global_truth','globally_true','authority_transfer'].includes(k)||forbidden(v[k]));return false}
async function validate(p){
 need(p&&p.schema==='free-graph.packet/v0'&&typeof p.purpose==='string'&&p.purpose.length<=240&&JSON.stringify(p).length<380000&&!forbidden(p),'Invalid or oversized source packet');
 need(address(p.packet_id,'fgp')&&await recordId(p,'fgp','packet_id')===p.packet_id,'Packet digest mismatch');
 for(const k of ['sources','nodes','links'])need(Array.isArray(p[k])&&p[k].length<=510,'Invalid source aperture');
 need(Array.isArray(p.modes)&&p.modes.every(m=>['seed','re-enter'].includes(m)),'Projection-only aperture');
 let sets={sources:new Set(),nodes:new Set(),links:new Set()};for(let [k,prefix] of [['sources','fgs'],['nodes','fgn'],['links','fgl']]){
  for(let v of p[k]){need(v&&address(v.id,prefix)&&!sets[k].has(v.id)&&await recordId(v,prefix)===v.id,'Record digest or duplicate refused');sets[k].add(v.id)}
 }
 for(let s of p.sources){need(s.locator&&typeof s.locator.coordinate==='string'&&s.locator.coordinate.length<1500&&typeof s.digest==='string'&&/^sha256:[0-9a-f]{64}$/.test(s.digest),'Source locator missing');need(s.authority!=='owner-local','An owner-adoption record requires a separate native review')}
 let refs=v=>Array.isArray(v.source_ids)&&v.source_ids.length>0&&v.source_ids.every(x=>sets.sources.has(x));
 for(let n of p.nodes)need(refs(n)&&typeof n.label==='string'&&n.label.length<=300&&['observed','proposed','unresolved','tested','supported','refused','superseded','locally-adopted'].includes(n.status),'Invalid source node');
 for(let l of p.links)need(refs(l)&&sets.nodes.has(l.from)&&sets.nodes.has(l.to)&&l.authority==='none'&&l.verb==='connects'&&typeof l.qualifier==='string','Unsafe relationship or missing endpoint');
 return p;
}
const type=n=>n?.extensions?.game_type||n?.kind||'object';
function node(p,id){let n=p.nodes.find(n=>n.id===id);need(n,'Unknown object');return n}
function near(p,id){node(p,id);return p.links.filter(l=>l.from===id||l.to===id).map(l=>({link:l,node:node(p,l.from===id?l.to:l.from)}))}
function path(p,a,b){node(p,a);node(p,b);let seen=new Map([[a,null]]),q=[a];for(let i=0;i<q.length;i++){let at=q[i];if(at===b)break;for(let {node:n,link:l} of near(p,at)){if(!seen.has(n.id)){seen.set(n.id,{from:at,link:l.id});q.push(n.id)}}}if(!seen.has(b))return null;let ids=[b],links=[];while(ids[0]!==a){let z=seen.get(ids[0]);ids.unshift(z.from);links.unshift(z.link)}return {ids,links}}
function fresh(p){need(p.nodes.length,'Empty world');return {schema:KEY,packet:p.packet_id,lens:'rpg',current:p.nodes[0].id,visited:[p.nodes[0].id],watch:[],trail:[]}}
function valid(p,s){need(s&&s.schema===KEY&&s.packet===p.packet_id&&LENSES.includes(s.lens),'Wrong saved world');const ns=new Set(p.nodes.map(n=>n.id));for(let k of ['visited','watch'])need(Array.isArray(s[k])&&s[k].length<=510&&s[k].every(x=>ns.has(x))&&new Set(s[k]).size===s[k].length,'Invalid local notebook');need(ns.has(s.current)&&Array.isArray(s.trail)&&s.trail.length<=200&&s.trail.every(x=>ns.has(x.from)&&ns.has(x.to)&&['walk','inspect','launch'].includes(x.action)),'Invalid travel history');return s}
function equip(p,s,lens){valid(p,s);need(LENSES.includes(lens),'Unknown lens');return {...s,lens}}
function enter(p,s,id,action='inspect'){valid(p,s);node(p,id);if(action==='walk')need(near(p,s.current).some(x=>x.node.id===id),'No witnessed passage');if(action==='launch')need(path(p,s.current,id),'No observed route');need(['walk','inspect','launch'].includes(action),'Unknown action');return {...s,current:id,visited:s.visited.includes(id)?s.visited:[...s.visited,id],trail:[...s.trail,{from:s.current,to:id,action}].slice(-200)}}
function watch(p,s,id){valid(p,s);node(p,id);return {...s,watch:s.watch.includes(id)?s.watch.filter(n=>n!==id):[...s.watch,id]}}
function quests(p){return p.nodes.filter(n=>n.status==='unresolved'&&type(n)==='issue'&&n.extensions?.issue_state==='open'||n.status==='proposed'&&type(n)==='pull-request'&&n.extensions?.pr_state==='open')}
function source(p,n){return n.source_ids.map(id=>p.sources.find(s=>s.id===id))}
function quest(p,id){const n=node(p,id);need(quests(p).some(x=>x.id===id),'No source-backed pending quest here');return {title:('Review '+n.label).slice(0,195),source:source(p,n)[0].locator.coordinate,ref:n.id,packet:p.packet_id,kind:'PROPOSAL',boundary:'Recheck live source; no permission to mutate, no completion.'}}
function groups(p){return [{label:'Unresolved issues',nodes:p.nodes.filter(n=>type(n)==='issue'&&n.status==='unresolved')},{label:'Open proposed transformations',nodes:p.nodes.filter(n=>type(n)==='pull-request'&&n.status==='proposed')},{label:'Observed timelines',nodes:p.nodes.filter(n=>['branch','commit'].includes(type(n)))},{label:'Instruments and candidates',nodes:p.nodes.filter(n=>['tool','ability','dependency'].includes(type(n)))},{label:'Territories and artifacts',nodes:p.nodes.filter(n=>!['issue','pull-request','branch','commit','tool','ability','dependency'].includes(type(n))||n.status==='observed'&&type(n)==='pull-request')} ]}
const api={KEY,LENSES,validate,type,node,near,path,fresh,valid,equip,enter,watch,quests,source,quest,groups,digest};if(typeof module==='object'&&module.exports)module.exports=api;else root.GameLens=api;
})(typeof globalThis==='undefined'?this:globalThis);
