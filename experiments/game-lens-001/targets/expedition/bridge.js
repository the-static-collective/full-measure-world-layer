/* Shared source-backed expedition adapter. All player moves use the same admitted core. */
(async function(){
 'use strict';
 const M=LensMultiverse,G=GameLens,config=window.EXPEDITION_CONFIG,engine=config.engine;
 const $=id=>document.getElementById(id),el=(tag,t)=>{let n=document.createElement(tag);n.textContent=t;return n};
 const say=t=>{$('status').textContent=t};
 try{
 const ctx=await M.admit(config.recipe,config.worlds);let state=M.fresh(ctx),client=null,seat='',active=null,paint=()=>{},started=false,terrain=null,inFlight=false,physicsReceipt=null;
 const done=()=>M.summary(ctx,state).every(s=>s.status==='COMPLETE');
 const current=()=>M.summary(ctx,state);
 function setupBoard(){
   // The actual boardgame.io reducer is the owner of play in this adapter.
   const game={name:'constellation-expedition',setup:()=>({journey:M.fresh(ctx)}),turn:{minMoves:1,maxMoves:1},moves:{witness:({G:board},a)=>{
      try{if(a.world!==ctx.bindings[a.seat])return 'INVALID_MOVE';return {journey:M.step(ctx,board.journey,a.seat,a.stage,a.id)}}catch(_){return 'INVALID_MOVE'}
   }}};
   client=BoardgameIO.Client({game,numPlayers:1,playerID:'0',debug:false});client.start();state=client.getState().G.journey;
 }
 if(engine==='boardgame')setupBoard();
 function selected(){return active}
 function witness(){
   if(!active||!started||inFlight)return;try{
     let a=active;
     if(engine==='boardgame'){let prev=state.trail.length;client.moves.witness({seat:a.seat,world:a.world,stage:a.stage,id:a.id});state=M.restore(ctx,client.getState().G.journey);if(state.trail.length!==prev+1)throw Error('Boardgame move refused')}
     else state=M.step(ctx,state,a.seat,a.stage,a.id);
     say('Witnessed in '+a.seat+' only: '+a.label);render();
   }catch(e){say('Refused: '+e.message)}
 }
 function render(){
   let ss=current(),open=ss.filter(s=>s.status==='OPEN');if(!open.some(s=>s.seat===seat))seat=open[0]?.seat||'';
   $('seats').replaceChildren(...ss.map(s=>{let b=el('button',s.name+' · '+s.status+' · '+s.stages.map(x=>x.count+'/'+x.goal).join(' '));b.type='button';b.disabled=s.status!=='OPEN';b.className=s.seat===seat?'chosen':'';b.onclick=()=>{seat=s.seat;active=null;render()};return b}));
   let next=seat?M.actions(ctx,state,seat):[];
   if(!next.some(x=>active&&x.id===active.id&&x.stage===active.stage&&x.seat===active.seat))active=next[0]||null;
   $('targets').replaceChildren(...next.map(a=>{let o=el('option',a.stage+' · '+a.label);o.value=a.stage+'|'+a.id;o.selected=active&&o.value===active.stage+'|'+active.id;return o}));
   $('targets').disabled=!active;$('witness').disabled=!active;$('count').textContent=state.trail.length+' marks · '+ss.filter(s=>s.status==='COMPLETE').length+'/'+ss.length+' worlds crossed';
   $('worldname').textContent=seat?ctx.packets[seat].nodes[0].label:done()?'Constellation complete':'No move available';
   if(seat){let seed=(parseInt(ctx.bindings[seat].slice(-8),16)^Number($('seed').value))>>>0;if(!terrain||terrain.seed!==seed)terrain=LensWFC.generate(seed);$('terrain-status').textContent=terrain.pixels?'WFC: generated decorative star field · seed '+seed:'WFC: bounded generation found no field';}
   else $('terrain-status').textContent=terrain?.pixels?'WFC: last decorative field retained · seed '+terrain.seed:'No active decorative field';
   $('engine-info').textContent=engine==='boardgame'?'boardgame.io local turn '+client.getState().ctx.turn:engine==='phaser'?'Phaser scene · Rapier fixed-step collision':'KAPLAY interactive scene';
   if(done())say('Expedition complete. No source worlds were changed.');paint();
 }
 function download(name,value){const u=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 $('witness').onclick=witness;$('targets').onchange=()=>{active=M.actions(ctx,state,seat).find(a=>a.stage+'|'+a.id===$('targets').value)||null;paint()};
 $('seed').onchange=()=>render();
 $('save').onclick=()=>download('expedition-private-journey.json',state);$('recipe').onclick=()=>download('expedition-recipe.json',ctx.recipe);
 $('load').onchange=async ev=>{try{let f=ev.target.files[0];if(!f||f.size>400000)throw Error('Journey missing or oversized');let next=M.restore(ctx,JSON.parse(await f.text()));if(engine==='boardgame'){client.stop();setupBoard();for(let a of next.trail)client.moves.witness(a);state=M.restore(ctx,client.getState().G.journey);if(JSON.stringify(state)!==JSON.stringify(next))throw Error('Engine replay diverged')}else state=next;say('Imported and replay-verified on '+engine);active=null;render()}catch(e){say('Import refused: '+e.message)}};
 const info=()=>({title:$('worldname').textContent,actor:active?.label||'Gate quiet',sub:$('count').textContent,pixels:terrain?.pixels||null,w:terrain?.width||18,h:terrain?.height||10,ready:!!active});
 const bridge={info,witness,getState:()=>JSON.parse(JSON.stringify(state)),plan:()=>M.plan(ctx),selected:()=>active,ready:()=>started,physicsReceipt:()=>physicsReceipt,redraw:()=>render()};
 window.ExpeditionBridge=bridge;
 function flight(animate){if(inFlight||!active)return;let mark=active,turn=state.trail.length;inFlight=true;say('Traveling toward the selected source…');animate((hit=true)=>{inFlight=false;if(!hit){say('Physical approach stopped without contact; no observation recorded.');return}if(active?.id===mark.id&&active?.seat===mark.seat&&active?.stage===mark.stage&&state.trail.length===turn)witness();else say('Target changed during travel; no observation recorded.')})}
 function chunks(v,n=33){let out=[];for(let i=0;i<v.length;i+=n)out.push(v.slice(i,i+n));return out.slice(0,3).join('\n')}
 if(engine==='phaser'){
   await LensPhysics.init();
   new Phaser.Game({type:Phaser.CANVAS,parent:'stage',width:360,height:250,backgroundColor:'#10242f',audio:{noAudio:true},scene:{create:function(){
       let field=this.add.graphics(),title=this.add.text(14,14,'',{fontSize:15,fontFamily:'monospace',color:'#a6d7d2'}),target=this.add.text(180,120,'',{fontSize:17,fontFamily:'monospace',color:'#fff2cf',align:'center'}).setOrigin(.5);
       let button=this.add.rectangle(180,202,296,46,0x32565d).setStrokeStyle(1,0xe4bb7d).setInteractive({useHandCursor:true});this.add.text(180,202,'WITNESS SOURCE',{fontFamily:'monospace',fontSize:16,color:'#ffe5ac'}).setOrigin(.5);let ship=this.add.triangle(60,145,0,13,23,0,23,26,0xe0bd7e).setStrokeStyle(1,0xf5e7c7).setRotation(Math.PI);let beacon=this.add.circle(292,145,9,0x8ce1cf).setStrokeStyle(2,0xf1ddb4);button.on('pointerdown',()=>flight(finish=>{let model=LensPhysics.flight();let timer=this.time.addEvent({delay:1000/60,loop:true,callback:()=>{let tick=model.tick();ship.x=60+232*Math.min(1,tick.x/6);if(tick.done){timer.remove();ship.x=60;physicsReceipt={steps:tick.steps,collision:tick.hit,timestep:1/60};finish(tick.hit)}}})}));
       paint=()=>{let x=info();field.clear();if(x.pixels)for(let i=0;i<x.w*x.h;i++){let p=i*4;field.fillStyle((x.pixels[p]<<16)|(x.pixels[p+1]<<8)|x.pixels[p+2],.75).fillRect((i%x.w)*20,Math.floor(i/x.w)*20,20,20)}title.setText(chunks(x.title,32));target.setText(chunks(x.actor,28));button.setAlpha(x.ready?1:.4);ship.setVisible(x.ready);beacon.setVisible(x.ready)};
       started=true;render();}}});
 }else if(engine==='kaplay'){
   const k=kaplay({width:360,height:250,root:$('stage'),background:[16,36,47],global:false,focus:false,debug:false,logMax:0,stretch:false});
   const box=k.add([k.rect(296,46,{radius:6}),k.pos(32,178),k.color(50,86,93),k.outline(1,k.rgb(228,187,125)),k.area()]);let runner=k.vec2(52,146);box.onClick(()=>flight(finish=>{k.tween(runner,k.vec2(294,146),.38,p=>{runner=p},k.easings.easeInOutSine).onEnd(()=>{runner=k.vec2(52,146);finish()})}));
   const label=k.add([k.text('WITNESS SOURCE',{size:16}),k.pos(180,201),k.anchor('center'),k.color(255,229,172)]);
   k.onDraw(()=>{let x=info();if(x.pixels)for(let i=0;i<x.w*x.h;i++){let p=i*4;k.drawRect({width:20,height:18,pos:k.vec2((i%x.w)*20,Math.floor(i/x.w)*18),color:k.rgb(x.pixels[p],x.pixels[p+1],x.pixels[p+2]),opacity:.75})}k.drawText({text:chunks(x.title,32),size:15,pos:k.vec2(14,14),color:k.rgb(166,215,210)});if(x.ready){k.drawCircle({pos:runner,radius:8,color:k.rgb(230,192,125)});k.drawCircle({pos:k.vec2(294,146),radius:9,color:k.rgb(140,225,207)});}k.drawText({text:chunks(x.actor,28),size:16,pos:k.vec2(180,106),anchor:'center',align:'center',color:k.rgb(255,242,207)})});
   paint=()=>{box.opacity=active?1:.4;label.opacity=active?1:.6};started=true;render();
 }else if(engine==='boardgame'){
   const canvas=document.createElement('canvas');canvas.width=360;canvas.height=200;$('stage').append(canvas);let c=canvas.getContext('2d');
   paint=()=>{let x=info();c.fillStyle='#10242f';c.fillRect(0,0,360,200);if(x.pixels)for(let i=0;i<x.w*x.h;i++){let p=i*4;c.fillStyle='rgb('+x.pixels.slice(p,p+3).join(',')+')';c.fillRect((i%x.w)*20,Math.floor(i/x.w)*20,20,20)}c.fillStyle='#fff2cf';c.font='16px monospace';chunks(x.actor,26).split('\n').forEach((v,i)=>c.fillText(v,15,84+i*22))};
   canvas.addEventListener('click',witness);started=true;render();
 }else throw Error('Unknown engine');
 }catch(e){say('Boot refused: '+e.message);console.error(e)}
})();
