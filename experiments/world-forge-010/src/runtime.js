(async function(){'use strict';
const $=id=>document.getElementById(id),cfg=window.FORGE_PROJECT,driver=await ForgeDriver.open(cfg.project),clone=x=>JSON.parse(JSON.stringify(x));
let s=driver.fresh(),a=null,ready=false,renderer=null,receipt=null,client=null,busy=false,systems={};
const actionKey=x=>x.key||x.id;
const tell=t=>{$('status').textContent=t};
function board(state){
 const game={name:'forge-portable-intents',setup:()=>({journey:state}),turn:{minMoves:1,maxMoves:1},moves:{perform:({G},key)=>{try{let a=driver.actions(G.journey).find(x=>actionKey(x)===key);if(!a)return 'INVALID_MOVE';return{journey:driver.step(G.journey,a)}}catch(e){return 'INVALID_MOVE'}}}};
 const next=BoardgameIO.Client({game,numPlayers:1,playerID:'0',debug:false});next.start();if(client)client.stop();client=next;
}
function download(name,value){let u=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function paint(){
 const as=driver.actions(s),summary=driver.summary(s);
 if(!as.some(x=>a&&actionKey(x)===actionKey(a)))a=as[0]||null;
 $('count').textContent=driver.count(s)+' actions · '+(driver.done(s)?'GOAL COMPLETE':as.length?'IN PLAY':'NO AVAILABLE ACTION');
 $('resources').replaceChildren(...summary.resources.map(([k,v])=>{let x=document.createElement('span');x.textContent=k+' '+v;return x}));
 $('parts').replaceChildren(...summary.parts.map(p=>{let x=document.createElement('li');x.className=p.status.toLowerCase();x.textContent=p.label+' · '+p.status;return x}));
 $('targets').replaceChildren(...as.map(x=>{let o=document.createElement('option');o.value=actionKey(x);o.textContent=x.label;o.selected=a&&actionKey(a)===actionKey(x);return o}));
 $('description').textContent=a?.detail||'No remaining available action';$('targets').disabled=!a||!ready;$('perform').disabled=!a||!ready;
 if(renderer)renderer.paint();
}
function commit(){
 if(!ready||!a||busy)return;busy=true;try{let before=driver.count(s),label=a.label;
 if(client){client.moves.perform(actionKey(a));s=driver.restore(client.getState().G.journey)}else s=driver.step(s,a);
 if(driver.count(s)!==before+1)throw Error('Engine reducer did not accept intent');tell('Recorded: '+label);paint()
 }catch(e){tell('Refused: '+e.message)}finally{busy=false}
}
function importJourney(raw){let next=driver.restore(raw);if(cfg.target==='boardgame')board(next);s=next;paint();tell('Matching journey replayed.');return clone(s)}
$('title').textContent=driver.title;$('premise').textContent=driver.premise;$('boundary').textContent=driver.system;
$('engine').textContent=cfg.label+' · '+cfg.version;$('targets').onchange=()=>{a=driver.actions(s).find(x=>actionKey(x)===$('targets').value);paint()};$('perform').onclick=commit;
$('save').onclick=()=>download('FORGE-JOURNEY.json',s);$('project').onclick=()=>download('FORGE-PROJECT.json',cfg.project);
$('load').onchange=async()=>{try{let f=$('load').files[0];if(!f||f.size>2000000)throw Error('Journey absent or too large');importJourney(JSON.parse(await f.text()))}catch(e){tell('Import refused: '+e.message)}finally{$('load').value=''}};
$('reset').onclick=()=>{if(confirm('Reset only this local game?'))importJourney(driver.fresh())};
$('plan').onclick=()=>{let p=driver.plan();tell(p.status+' · '+(p.actions?.length||p.events?.length||0)+' planned actions. No progress awarded.')};
if(cfg.target==='boardgame')board(s);
window.ForgeGame={ready:()=>ready,getState:()=>clone(s),getActions:()=>clone(driver.actions(s)),getReceipt:()=>clone(receipt),getSystems:()=>clone(systems),getPlan:()=>clone(driver.plan()),importJourney,done:()=>driver.done(s)};
paint();
try{
 renderer=await ForgeRenderers.create(cfg.target,$('stage'),{view:()=>a,actions:()=>driver.actions(s),commitKey:k=>{a=driver.actions(s).find(x=>actionKey(x)===k);commit()},count:()=>driver.count(s),commit,receipt:r=>{receipt=r;$('physics').textContent=r.kind+' · contact '+r.hit+' · '+r.steps+' fixed steps (demonstration only)'}});
 const profile=cfg.profile||{physics:'none',seed:220100};
 if(profile.physics!=='none'){
  const existing=cfg.target==='phaser'?'rapier':cfg.target;
  let r;if(existing===profile.physics&&receipt)r=receipt;
  else if(profile.physics==='rapier'){await LensPhysics.init();let f=LensPhysics.flight(),q;while(!(q=f.tick()).done){}r={kind:'Rapier fixed-step sensor',hit:q.hit,steps:q.steps}}
  else r=profile.physics==='matter'?ForgeRenderers.matterProbe():ForgeRenderers.planckProbe();
  if(!r.hit)throw Error('Physics sidecar missed');systems.physics=r;$('physics').textContent+=($('physics').textContent?' · ':'')+'Sidecar '+profile.physics+' · '+r.steps+' fixed steps · contact '+r.hit;
 }
 let t=LensWFC.generate(profile.seed);systems.terrain={seed:t.seed,generated:!!t.pixels};if(!t.pixels)throw Error('WFC did not generate terrain');let c=$('terrain'),ctx=c.getContext('2d');c.width=t.width;c.height=t.height;ctx.putImageData(new ImageData(Uint8ClampedArray.from(t.pixels),t.width,t.height),0,0);
 $('terrain-note').textContent='Seeded WFC terrain · '+t.seed+' · visual only';ready=true;paint();tell('Ready. Local game only.');
}catch(e){tell('Engine boot refused: '+e.message);console.error(e)}
})().catch(e=>{document.getElementById('status').textContent='Admission refused: '+e.message;console.error(e)});
