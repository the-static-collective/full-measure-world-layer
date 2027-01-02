/* Engine-facing presentation contract. Games are admitted once by the driver.
   Each renderer paints an actual engine surface and sends only a selected intent. */
(function(root){'use strict';
const W=344,H=216, C={bg:'#12282f',panel:'#2e5158',accent:'#efc581',ink:'#e7f0e6',mute:'#9cbabe'};
const base=()=>{let c=document.createElement('canvas');c.width=W;c.height=H;return c};
function attachClick(canvas,api){canvas.addEventListener('click',()=>api.commit());}
function paintCanvas(ctx,api,caption,extra){let a=api.view();ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);ctx.fillStyle=C.mute;ctx.font='13px monospace';ctx.fillText(caption,14,22);ctx.fillStyle=C.panel;ctx.fillRect(15,42,W-30,126);ctx.strokeStyle=C.accent;ctx.strokeRect(15,42,W-30,126);if(extra)extra(ctx);ctx.fillStyle=C.ink;ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.fillText((a?.label||'Expedition complete').slice(0,36),W/2,104);ctx.fillStyle=C.accent;ctx.font='13px monospace';ctx.fillText(a?'CLICK TO CROSS':'REPLAY COMPLETE',W/2,147);ctx.textAlign='start';}
function canvasAdapter(stage,api,id,extra){let c=base();stage.append(c);attachClick(c,api);const paint=()=>paintCanvas(c.getContext('2d'),api,id,extra);return {paint}}
function matterProbe(){
 const e=Matter.Engine.create({gravity:{x:0,y:0}}),moving=Matter.Bodies.circle(20,70,8,{frictionAir:0}),gate=Matter.Bodies.rectangle(170,70,18,60,{isStatic:true,isSensor:true});Matter.Composite.add(e.world,[moving,gate]);Matter.Body.setVelocity(moving,{x:5,y:0});let hit=false,steps=0;Matter.Events.on(e,'collisionStart',ev=>{if(ev.pairs.some(p=>[p.bodyA,p.bodyB].includes(gate)&&[p.bodyA,p.bodyB].includes(moving)))hit=true});while(!hit&&steps<100){Matter.Engine.update(e,1000/60);steps++}return{hit,steps,x:moving.position.x,kind:'Matter.js collisionStart'}
}
function planckProbe(){
 const w=new planck.World(planck.Vec2(0,0)),body=w.createDynamicBody(planck.Vec2(0,0)),gate=w.createBody(planck.Vec2(5,0));body.createFixture(planck.Circle(.35),{density:1});gate.createFixture(planck.Box(.3,1),{isSensor:true});body.setLinearVelocity(planck.Vec2(9,0));let hit=false,steps=0;w.on('begin-contact',()=>{hit=true});while(!hit&&steps<100){w.step(1/60);steps++}return{hit,steps,x:body.getPosition().x,kind:'Planck.js begin-contact'}
}
async function create(id,stage,api){
 if(id==='phaser'){
  await LensPhysics.init();let f=LensPhysics.flight(),r;while(!(r=f.tick()).done){}api.receipt({kind:'Rapier fixed-step sensor',hit:r.hit,steps:r.steps});
  return await new Promise(resolve=>{new Phaser.Game({type:Phaser.CANVAS,width:W,height:H,parent:stage,backgroundColor:C.bg,audio:{noAudio:true},scene:{create(){let b=this.add.rectangle(W/2,H/2,310,126,0x2e5158).setStrokeStyle(2,0xefc581).setInteractive({useHandCursor:true}),t=this.add.text(W/2,H/2,'',{fontSize:15,color:C.ink,fontFamily:'Arial'}).setOrigin(.5);this.add.text(12,12,'PHASER / RAPIER',{fontSize:13,color:C.mute});this.add.text(W/2,146,'CLICK TO CROSS',{fontSize:13,color:C.accent}).setOrigin(.5);b.on('pointerdown',api.commit);resolve({paint(){t.setText((api.view()?.label||'Expedition complete').slice(0,36))}})}}})})
 }
 if(id==='kaplay'){
  const k=kaplay({width:W,height:H,root:stage,background:[18,40,47],global:false,focus:false,debug:false,logMax:0,stretch:false});
  let b=k.add([k.rect(310,126,{radius:8}),k.pos(17,45),k.color(46,81,88),k.outline(2,k.rgb(239,197,129)),k.area()]);
  b.onClick(api.commit);k.onDraw(()=>{k.drawText({text:'KAPLAY',size:14,pos:k.vec2(12,12),color:k.rgb(156,186,190)});k.drawText({text:(api.view()?.label||'Expedition complete').slice(0,35),size:15,pos:k.vec2(W/2,104),anchor:'center',color:k.rgb(231,240,230)});k.drawText({text:'CLICK TO CROSS',size:12,pos:k.vec2(W/2,147),anchor:'center',color:k.rgb(239,197,129)})});return {paint(){}}
 }
 if(id==='boardgame')return canvasAdapter(stage,api,'BOARDGAME.IO · NATIVE MOVES');
 if(id==='pixi'){
  let app=new PIXI.Application({width:W,height:H,backgroundColor:0x12282f,antialias:true,autoStart:false});stage.append(app.view);
  let box=new PIXI.Graphics().beginFill(0x2e5158).lineStyle(2,0xefc581).drawRoundedRect(16,44,312,126,8).endFill();box.eventMode='static';box.cursor='pointer';box.on('pointerdown',api.commit);app.stage.addChild(box);
  let t=new PIXI.Text('',{fill:0xe7f0e6,fontSize:15,fontWeight:'bold'});t.anchor.set(.5);t.position.set(W/2,104);app.stage.addChild(t);
  let l=new PIXI.Text('PIXIJS · CLICK TO CROSS',{fill:0xefc581,fontSize:12});l.position.set(12,12);app.stage.addChild(l);
  return {paint(){t.text=(api.view()?.label||'Expedition complete').slice(0,36);app.render()}}
 }
 if(id==='three'){
  const T=ForgeVendor,renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(W,H);stage.append(renderer.domElement);
  const scene=new T.Scene();scene.background=new T.Color(0x12282f);const camera=new T.PerspectiveCamera(45,W/H,.1,100);camera.position.set(0,0,7);
  const portal=new T.Mesh(new T.TorusGeometry(1.25,.16,12,40),new T.MeshStandardMaterial({color:0xeac27e,metalness:.35,roughness:.4}));scene.add(portal);
  const crystal=new T.Mesh(new T.IcosahedronGeometry(.8,0),new T.MeshStandardMaterial({color:0x75b0a6,roughness:.5}));scene.add(crystal);
  scene.add(new T.AmbientLight(0xffffff,2));let light=new T.DirectionalLight(0xffdfac,3);light.position.set(2,3,3);scene.add(light);
  const ray=new T.Raycaster();renderer.domElement.addEventListener('click',e=>{let b=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),camera);if(ray.intersectObjects([crystal,portal]).length)api.commit()});
  return {paint(){crystal.rotation.y=api.count()*.7;portal.rotation.z=api.count()*.3;renderer.render(scene,camera)}}
 }
 if(id==='matter'||id==='planck'){
  const run=id==='matter'?matterProbe:planckProbe;let r=run();if(!r.hit)throw Error('Physics probe missed');api.receipt(r);
  return canvasAdapter(stage,api,r.kind,(c)=>{c.strokeStyle=C.mute;c.beginPath();c.moveTo(30,70);c.lineTo(310,70);c.stroke();c.fillStyle=C.accent;c.beginPath();c.arc(170,70,8,0,Math.PI*2);c.fill()})
 }
 if(id==='rot'){
  let d=new ROT.Display({width:32,height:12,fontSize:14,bg:C.bg,fg:C.ink});stage.append(d.getContainer());attachClick(d.getContainer(),api);
  return {paint(){d.clear();d.drawText(2,1,'%c{#efc581}ROT.JS / ROGUE TERMINAL');for(let y=3;y<10;y++)for(let x=1;x<31;x++)d.draw(x,y,x===1||x===30||y===3||y===9?'#':'.','#557b80');d.drawText(3,5,(api.view()?.label||'Expedition complete').slice(0,26));d.drawText(7,7,'%c{#efc581}Click to cross')}} 
 }
 if(id==='kontra'){
  let c=base();stage.append(c);const {context}=kontra.init(c);kontra.initPointer();let tile=kontra.Sprite({x:17,y:45,width:310,height:126,color:C.panel,onDown:api.commit});kontra.track(tile);let caption=kontra.Text({text:'KONTRA · ACTION TILE',x:12,y:12,color:C.accent,font:'13px monospace'});
  let text=kontra.Text({text:'',x:W/2,y:102,color:C.ink,font:'15px Arial',textAlign:'center'});let loop=kontra.GameLoop({update(){},render(){context.fillStyle=C.bg;context.fillRect(0,0,W,H);tile.render();caption.render();text.text=(api.view()?.label||'Expedition complete').slice(0,36);text.render()}});loop.start();return {paint(){}}
 }
 if(id==='littlejs'){
  const L=ForgeVendor;L.setGLEnable(false);L.setSoundEnable(false);L.setTouchGamepadEnable(false);L.setCanvasFixedSize(L.vec2(W,H));L.setCanvasMaxSize(L.vec2(W,H));L.setCanvasPixelated(false);
  await L.engineInit(()=>{},()=>{},()=>{},()=>{},()=>{L.drawRect(L.vec2(W/2,H/2),L.vec2(W-30,126),L.rgb(.18,.32,.35),0,false,true);L.drawTextScreen('LITTLEJS · CLICK TO CROSS',L.vec2(W/2,23),14,L.rgb(.94,.77,.5));L.drawTextScreen((api.view()?.label||'Expedition complete').slice(0,36),L.vec2(W/2,104),15,L.WHITE)},[],stage);
  let c=stage.querySelector('canvas');if(!c)throw Error('LittleJS surface unavailable');stage.addEventListener('click',api.commit);return {paint(){}}
 }
 if(id==='ink'){
  let prompt=document.createElement('div');prompt.style.cssText='padding:12px;overflow:auto;height:216px';stage.append(prompt);
  let previous='';
  return {paint(){
   const actions=api.actions();prompt.replaceChildren();
   const title=document.createElement('p');title.style.color=C.accent;title.textContent=previous||'INK · A passage in the story';prompt.append(title);if(!actions.length){prompt.append('The story reaches its end.');return}
   // A fixed, generated Ink program; project labels are DOM text, never Ink syntax.
   const source='Choose a passage.\n'+actions.map((_,i)=>'* [Passage '+(i+1)+'] -> passage_'+i).join('\n')+'\n'+actions.map((_,i)=>'=== passage_'+i+' ===\nCrossed '+(i+1)+'.\n-> END').join('\n');
   const story=new inkjs.Compiler(source).Compile();story.ContinueMaximally();
   story.currentChoices.forEach((choice,i)=>{let button=document.createElement('button');button.style.cssText='display:block;width:100%;margin:4px 0';button.textContent=actions[i].label;button.dataset.inkChoice=String(i);button.onclick=()=>{story.ChooseChoiceIndex(i);previous=story.ContinueMaximally().trim();if(previous!=='Crossed '+(i+1)+'.')throw Error('Ink branch mismatch');api.commitKey(actions[i].key||actions[i].id)};prompt.append(button)});
  }}
 }
 if(id==='excalibur'){
  const E=ForgeVendor,canvas=base();stage.append(canvas);
  const game=new E.Engine({canvasElement:canvas,width:W,height:H,displayMode:E.DisplayMode.Fixed,backgroundColor:E.Color.fromHex(C.bg),suppressPlayButton:true,suppressConsoleBootMessage:true});
  let actor=new E.Actor({pos:E.vec(W/2,H/2),width:310,height:126,color:E.Color.fromHex(C.panel)});actor.on('pointerdown',api.commit);game.add(actor);
  let label=new E.Label({text:'',pos:E.vec(W/2,104),font:new E.Font({size:15,family:'Arial',textAlign:E.TextAlign.Center,color:E.Color.fromHex(C.ink)})});game.add(label);
  let head=new E.Label({text:'EXCALIBUR · CLICK TO CROSS',pos:E.vec(W/2,22),font:new E.Font({size:13,textAlign:E.TextAlign.Center,color:E.Color.fromHex(C.accent)})});game.add(head);
  await game.start();return {paint(){label.text=(api.view()?.label||'Expedition complete').slice(0,36)}}
 }
 if(id==='melon'){
  const E=ForgeVendor,app=new E.Application(W,H,{parent:'stage',scale:1,renderer:E.CANVAS,backgroundColor:C.bg});await app.init();
  app.world.backgroundColor.parseCSS(C.bg);
  let text=new E.Text(W/2,H/2,{font:'Arial',size:16,fillStyle:C.ink,textAlign:'center',textBaseline:'middle',text:''});
  let head=new E.Text(W/2,20,{font:'Arial',size:13,fillStyle:C.accent,textAlign:'center',textBaseline:'middle',text:'MELONJS · CLICK TO CROSS'});
  app.world.addChild(text);app.world.addChild(head);attachClick(app.canvas,api);return {paint(){text.setText((api.view()?.label||'Expedition complete').slice(0,36));app.world.isDirty=true}}
 }
 throw Error('Unsupported target '+id)
}
root.ForgeRenderers={create,matterProbe,planckProbe};
})(globalThis);
