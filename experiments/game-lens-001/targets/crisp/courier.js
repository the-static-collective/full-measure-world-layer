/* Original Game Lens microgame. Crisp Game Lib is the runtime, not a generated asset. */
(async()=>{
 const G=window.GameLens,C=window.LensCampaign,p=window.COURIER_WORLD,r=window.COURIER_RECIPE;
 await G.validate(p);await C.validate(r);
 let s=C.fresh(p,r);
 const stage=r.stages.find(q=>q.mode==='collect'&&!q.after.length&&C.targets(p,q,s).length>=q.goal);
 if(!stage)throw Error('This recipe has no feasible independent collect stage');
 const targets=C.targets(p,stage,s).sort((a,b)=>a.id.localeCompare(b.id));
 let index=0,x=20,y=14,attempt=0,last=null,received=[],complete=false;
 const notes=document.createElement('div');notes.id='courier-note';notes.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:10;background:#182934;color:#f4ebd6;font:13px system-ui;padding:10px;box-sizing:border-box;text-align:center;max-height:25vh;overflow-wrap:anywhere;pointer-events:none';
 document.body.append(notes);
 const resetButton=document.createElement('button');resetButton.type='button';resetButton.textContent='Restart field run';resetButton.style.cssText='position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:12;background:#253c44;color:#f5d18b;border:1px solid #6f8b89;border-radius:10px;font:14px system-ui;padding:10px 14px';resetButton.addEventListener('click',()=>reset());document.body.append(resetButton);
 function describe(){notes.replaceChildren();let h=document.createElement('b');h.textContent='RELIC COURIER · '+received.length+'/'+stage.goal+' simulated collections';notes.append(h,document.createElement('br'));let n=last||targets[index];notes.append(document.createTextNode((last?'Recovered: ':'Incoming: ')+n.label+' · '+n.status),document.createElement('br'),document.createTextNode(G.source(p,n)[0].locator.coordinate),document.createElement('br'),document.createTextNode('Move your pointer / touch to catch. No real task completed.'))}
 function reposition(){let n=targets[index],z=parseInt(n.id.slice(-8),16);x=14+((z+attempt*37)%73);y=9;}
 function reset(){s=C.fresh(p,r);received=[];index=0;attempt=0;last=null;complete=false;reposition();describe()}
 function update(){
  if(ticks===0)reset();
  let px=Math.max(9,Math.min(91,input.pos.x));
  // Canvas coordinates are simulated. C.step uses the actual original source ID.
  color('yellow');box(px,83,19,6);
  color('light_black');line(0,89,100,89,1);
  if(!complete){
   y+=0.63;
   color('cyan');box(x,y,8,8);
   color('black');text('R',x-2,y-2);
   if(y>=79&&y<=86&&Math.abs(x-px)<=13){
    let n=targets[index];s=C.step(p,r,s,stage.key,n.id);received.push(n.id);last=n;
    complete=received.length>=stage.goal;index++;attempt=0;if(!complete)reposition();describe();
   }else if(y>92){attempt++;reposition();}
  }else{color('green');text('STAGE COMPLETE',10,40);text('LOCAL ONLY',22,51);}
  color('black');text(String(received.length)+'/'+String(stage.goal),4,4);
  window.CourierState={x,y,complete,stage:stage.key,marks:[...received],journey:s,packet:p.packet_id};
 }
 window.title='';window.description='';window.characters=[];
 window.options={viewSize:{x:100,y:100},theme:'dark',seed:220100,isSoundEnabled:false,isPlayingBgm:false,isCapturing:false,isShowingScore:false,isReplayEnabled:false};
 window.update=update;window.onLoad();
})().catch(e=>{document.body.textContent='Courier refused: '+e.message});
