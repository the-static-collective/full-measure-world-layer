(function(root){'use strict';
const palette={river:'#366f84',marsh:'#507c70',forest:'#456950',meadow:'#8c9866',scrub:'#a79c76',ridge:'#8f8a87'};
function map(canvas,cap,state,action){
 const g=cap.geography,ctx=canvas.getContext('2d'),size=20;canvas.width=g.width*size;canvas.height=g.height*size;
 g.terrain.forEach((t,i)=>{ctx.fillStyle=palette[t.biome];ctx.fillRect(i%g.width*size,Math.floor(i/g.width)*size,size,size);if(t.elevation>65){ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(i%g.width*size,Math.floor(i/g.width)*size,size,size)}});
 const xy=s=>[s.x*size+size/2,s.y*size+size/2],site=id=>g.sites.find(x=>x.id===id);ctx.lineCap='round';
 for(let e of g.roads){let [x,y]=xy(site(e.a)),[u,v]=xy(site(e.b));ctx.strokeStyle='rgba(17,32,36,.7)';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.strokeStyle=e.kind==='spine'?'#e2cf9c':'#c0c2ad';ctx.lineWidth=e.kind==='spine'?3.4:2.5;ctx.setLineDash(e.kind==='spine'?[]:[7,6]);ctx.stroke()}
 ctx.setLineDash([]);
 let selected=cap.locations[action];
 if(selected){let path=g.paths.find(p=>p.site===selected)?.path||[];ctx.strokeStyle='#fff0aa';ctx.lineWidth=5;ctx.setLineDash([5,5]);ctx.beginPath();path.forEach((id,i)=>{let [x,y]=xy(site(id));if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.stroke();ctx.setLineDash([])}
 for(let s of g.sites){let [x,y]=xy(s),done=state?.completed?.includes(s.id==='s0'?'survey':'visit-'+s.id);
  if(s.id===cap.ecology.repairSite||s.id===selected){ctx.strokeStyle=s.id===selected?'#fff0aa':'#f2a867';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,17,0,2*Math.PI);ctx.stroke()}
  ctx.fillStyle=done?'#d2e7b2':'#152e34';ctx.beginPath();ctx.arc(x,y,11,0,2*Math.PI);ctx.fill();ctx.strokeStyle='#e7e3c9';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=done?'#142e34':'#e7eee2';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.id==='s0'?'H':s.id.slice(1),x,y);
 }
}
function table(host,rows,columns){host.replaceChildren();const t=document.createElement('table'),head=document.createElement('thead'),tr=document.createElement('tr');columns.forEach(([_,label])=>{let th=document.createElement('th');th.textContent=label;tr.append(th)});head.append(tr);t.append(head);const body=document.createElement('tbody');for(const r of rows){let line=document.createElement('tr');for(const [key] of columns){let cell=document.createElement('td');cell.textContent=String(r[key]);line.append(cell)}body.append(line)}t.append(body);host.append(t)}
const api={map,table,palette};if(typeof module==='object'&&module.exports)module.exports=api;else root.GenesisMap=api
})(globalThis);
