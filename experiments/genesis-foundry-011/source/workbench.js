(async function(){'use strict';
const G=Genesis,C=GenesisCollective,S=GenesisSeasons,F=ForgeCore,M=GenesisMap,$=id=>document.getElementById(id),pack=window.GENESIS_PACK;
let ctx=null,state=null,pending=[],rehearsal=null,season=null,busy=false;
const say=(id,text)=>{$(id).textContent=text};
function save(name,x,type='application/json'){let data=typeof x==='string'?x:JSON.stringify(x,null,2)+'\n',u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2500)}
async function file(input,max=2000000){let f=input.files[0];if(!f||f.size>max)throw Error('Missing or oversized input');return JSON.parse(await f.text())}
function form(){return {schema:'world-forge.seed/v1',name:$('world-name').value.trim(),seed:Number($('seed').value),siteCount:Number($('siteCount').value),climate:$('climate').value,mission:$('mission').value,abundance:$('abundance').value,roads:$('roads').value,tone:$('tone').value}}
function sync(spec){$('world-name').value=spec.name;for(let k of ['seed','siteCount','climate','mission','abundance','roads','tone'])$(k).value=spec[k]}
function guard(){if(!ctx)throw Error('Generate a world first')}
function lock(){for(const id of ['generate','random','perform','route','reset','propose','propose-all','adjudicate','rehearse','compile','run-seasons','load-cap','load-journey','load-proposals','clear-proposals','adopt','save-cap','save-project','save-seasons','save-journey','save-proposals','save-review'])$(id).disabled=true}
async function run(fn,status='status'){if(busy)return;busy=true;lock();try{await fn()}catch(e){say(status,'Refused: '+e.message)}finally{busy=false;render()}}
function pill(t){let x=document.createElement('span');x.className='metric';x.textContent=t;return x}
function pendingView(){say('pending',pending.length?pending.map(p=>p.actor+' → '+p.action+' · '+p.base.slice(0,8)).join('\n'):'No staged proposals.')}
function render(){
 for(const id of ['generate','random','load-cap'])$(id).disabled=busy;
 if(!ctx)return;let cap=ctx.capsule,a=G.available(ctx,state),selected=$('action-select').value;if(!a.some(x=>x.id===selected))selected=a[0]?.id||'';
 $('title').textContent=cap.project.game.title;$('premise').textContent=cap.narrative.prologue;$('identity').textContent=cap.id+'\n'+cap.worldId;
 $('world-metrics').replaceChildren(...[cap.geography.sites.length+' sites',cap.geography.roads.length+' roads',cap.project.game.nodes.length+' actions',cap.route.length+'-action witness'].map(pill));
 $('story').replaceChildren(...cap.narrative.chapters.map(ch=>{let x=document.createElement('p'),b=document.createElement('b');b.textContent=ch.title+' · ';x.append(b,ch.text);return x}));
 $('sites').replaceChildren(...cap.geography.sites.map(s=>{let x=document.createElement('div');x.className='site'+(state.completed.includes(s.id==='s0'?'survey':'visit-'+s.id)?' done':'');x.textContent=(s.id==='s0'?'H':s.id.slice(1))+' · '+s.name;let y=document.createElement('small');y.textContent=s.biome+(s.id===cap.ecology.repairSite?' · REPAIR SITE':'')+' · '+(cap.ecology.stocks.find(x=>x.site===s.id)?.resource||'road');x.append(y);return x}));
 $('action-select').replaceChildren(...a.map(x=>{let o=document.createElement('option');o.value=x.id;o.textContent=x.label;o.selected=x.id===selected;return o}));
 $('action-detail').textContent=a.find(x=>x.id===selected)?.detail||'No remaining legal action.';
 $('progress').replaceChildren(pill(state.actions.length+' recorded'),pill(G.complete(ctx,state)?'GOAL COMPLETE':a.length?'IN PLAY':'HELD'),...Object.entries(state.resources).map(([k,v])=>pill(k+' '+v)));
 M.map($('map'),cap,state,selected);
 M.table($('ledger'),G.ledger(ctx,state).resources,[['resource','Unit'],['initial','Birth stock'],['remaining','Cache'],['carried','Carried'],['installed','Installed'],['ornament','Ornament']]);
 say('history',state.actions.map((x,i)=>(i+1)+'. '+cap.project.game.nodes.find(n=>n.id===x).label).join('\n')||'No actions.');
 pendingView();
 for(const id of ['route','reset','propose','propose-all','adjudicate','rehearse','compile','run-seasons','load-journey','load-proposals','clear-proposals','save-cap','save-project','save-journey','save-proposals'])$(id).disabled=busy;
 $('perform').disabled=busy||!a.length;$('action-select').disabled=busy||!a.length;$('adjudicate').disabled=busy||!pending.length;$('save-proposals').disabled=busy||!pending.length;$('adopt').disabled=busy||!rehearsal;$('save-review').disabled=busy||!rehearsal;$('save-seasons').disabled=busy||!season;
}
async function open(cap){let next=await G.admit(cap);ctx=next;state=G.fresh(next);pending=[];rehearsal=null;season=null;sync(ctx.capsule.spec);for(let id of ['council-report','council-status','season-summary','play-status','compile-status'])say(id,'');$('season-strip').replaceChildren();$('season-ledger').replaceChildren();say('status','Admitted exact capsule. A constructive route exists.');render()}
$('generate').onclick=()=>run(async()=>open(await G.generate(form())));
$('random').onclick=()=>{$('seed').value=crypto.getRandomValues(new Uint32Array(1))[0];run(async()=>open(await G.generate(form())))};
$('save-spec').onclick=()=>{try{save('GENESIS-SEED.json',G.validateSpec(form()))}catch(e){say('status','Refused: '+e.message)}};
$('save-cap').onclick=()=>save('GENESIS-CAPSULE.json',ctx.capsule);$('save-project').onclick=()=>save('GENESIS-PROJECT.json',ctx.capsule.project);
$('load-cap').onchange=()=>run(async()=>{try{let x=await file($('load-cap'));await open(x.schema==='world-forge.seed/v1'?await G.generate(x):x)}finally{$('load-cap').value=''}});
$('action-select').onchange=()=>render();$('perform').onclick=()=>run(async()=>{guard();let id=$('action-select').value;state=G.step(ctx,state,id);say('play-status','Recorded: '+id);rehearsal=null},'play-status');
$('route').onclick=()=>run(async()=>{let r=C.routeFrom(ctx,state);say('play-status',r.status+' · '+r.path.join(' → ')+' · '+r.visited+' explored. No progress awarded.')},'play-status');
$('reset').onclick=()=>{if(confirm('Reset only this local game journey?'))run(async()=>{state=G.fresh(ctx);pending=[];rehearsal=null;say('play-status','Journey reset.')},'play-status')};
$('save-journey').onclick=()=>save('FORGE-JOURNEY.json',state);$('load-journey').onchange=()=>run(async()=>{try{state=G.restore(ctx,await file($('load-journey')));rehearsal=null;say('play-status','Matching journey replayed.')}finally{$('load-journey').value=''}},'play-status');
async function stage(actors){let p=await Promise.all(actors.map(a=>C.decide(ctx,state,a)));for(let r of p)if(r.proposal&&!pending.some(x=>x.id===r.proposal.id))pending.push(r.proposal);if(pending.length>24){pending=pending.slice(0,24);throw Error('Stage at most 24 proposals')}say('council-status',p.map(x=>x.actor+': '+x.status+' ['+x.trace.join(' → ')+']').join(' · '))}
$('propose').onclick=()=>run(()=>stage([$('actor').value]),'council-status');$('propose-all').onclick=()=>run(()=>stage(ctx.capsule.agents.map(x=>x.id)),'council-status');
$('save-proposals').onclick=()=>save('GENESIS-PROPOSALS.json',{schema:'genesis.proposal-set/v1',world:ctx.capsule.id,proposals:pending});
$('load-proposals').onchange=()=>run(async()=>{try{let x=await file($('load-proposals'),200000);if(x.schema!=='genesis.proposal-set/v1'||x.world!==ctx.capsule.id||!Array.isArray(x.proposals)||x.proposals.length>24)throw Error('Wrong world or proposal set');let checked=[];for(let p of x.proposals)checked.push(await C.validateIntent(ctx,p));let next=[...new Map([...pending,...checked].map(p=>[p.id,p])).values()];if(next.length>24)throw Error('Too many staged proposals');pending=next;say('council-status','Staged '+checked.length+' validated proposals; no action yet.')}finally{$('load-proposals').value=''}},'council-status');
$('adjudicate').onclick=()=>run(async()=>{let groups=ctx.capsule.agents.map(a=>pending.filter(p=>p.actor===a.id));let r=await C.round(ctx,state,groups);state=r.state;pending=[];rehearsal=null;say('council-report',[...r.accepted.map(x=>'ACCEPT '+x.actor+' → '+x.action),...r.refused.map(x=>'REFUSE '+(x.actor||'')+' '+x.action+' · '+x.reason)].join('\n'));say('council-status',r.accepted.length+' accepted · '+r.refused.length+' refused · '+r.replicated+' replicated')},'council-status');
$('clear-proposals').onclick=()=>{pending=[];render()};
$('rehearse').onclick=()=>run(async()=>{rehearsal={base:await F.digest(state),result:await C.simulate(ctx,state)};let r=rehearsal.result;say('council-status',r.status+' · '+r.rounds.length+' rounds; current journey unchanged.');say('council-report',r.rounds.map((x,i)=>'Round '+(i+1)+': '+x.receipt.accepted.map(a=>a.actor+' → '+a.action).join(', ')+' | '+x.receipt.refused.length+' refused').join('\n'))},'council-status');
$('adopt').onclick=()=>run(async()=>{if(rehearsal.base!==await F.digest(state))throw Error('Rehearsal base changed');state=G.restore(ctx,rehearsal.result.state);say('play-status','Adopted verified simulated journey.');say('council-status','Local journey updated. No real authority.')},'council-status');
$('save-review').onclick=()=>save('GENESIS-REHEARSAL.json',rehearsal.result);
$('run-seasons').onclick=()=>run(async()=>{season=await S.simulate(ctx,Number($('seasons-count').value));say('season-summary',season.healthySeasons+'/'+season.turns+' seasons met all virtual needs; current journey unchanged.');$('season-strip').replaceChildren(...season.history.map(s=>{let e=document.createElement('div');e.className='season'+(s.allNeedsMet?' ok':'');e.textContent=s.season;e.title=s.allNeedsMet?'All needs met':'Unmet demand';return e}));M.table($('season-ledger'),season.resources,[['resource','Unit'],['initial','Total source'],['sourceReserve','Reserve'],['cache','Cache'],['consumed','Used'],['unmet','Unmet']])},'season-summary');
$('save-seasons').onclick=()=>save('GENESIS-SEASONS.json',season);
$('compile').onclick=()=>run(async()=>{let r=await GenesisCompiler.compile(ctx.capsule,$('target').value,pack,{physics:$('physics').value,seed:ctx.capsule.spec.seed});save('GENESIS-'+$('target').value.toUpperCase()+'.html',r.html,'text/html');say('compile-status','Compiled the exact current generated world. Open downloaded HTML offline.')},'compile-status');
for(const t of pack.registry.targets.filter(x=>x.kind==='html')){let o=document.createElement('option');o.value=t.id;o.textContent=t.name+' · '+t.role;$('target').append(o)}
for(const [k,v] of Object.entries(M.palette)){let e=document.createElement('span'),x=document.createElement('i');x.className='swatch';x.style.background=v;e.append(x,k);$('legend').append(e)}
say('notices',pack.genesisNotices);sync(G.defaults);await run(async()=>open(await G.generate(G.defaults)));
window.GenesisLab={getCapsule:()=>ctx?.capsule,getState:()=>state,getPending:()=>pending,getSeasons:()=>season,getRehearsal:()=>rehearsal?.result,ready:()=>!!ctx&&!busy};
})().catch(e=>document.getElementById('status').textContent='Boot refused: '+e.message);
