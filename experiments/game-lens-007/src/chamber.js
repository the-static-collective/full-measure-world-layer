/* TESSERA 007 — original finite chamber grammar. No imported code, asset or live effect. */
(function(root){'use strict';
const I=typeof module==='object'&&module.exports?require('../donors/idgaf.js'):root.IDGAF,S='tessera.chamber/v1';
const T=['floor','wall','pit','start','exit','crate','plate','switch','gate','rift-a','rift-b'],D=['up','down','left','right','toggle'];
const need=(x,m)=>{if(!x)throw Error(m)},clone=x=>JSON.parse(JSON.stringify(x)),exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k.sort().join(',');
const coord=(l,i)=>[i%l.w,Math.floor(i/l.w)],idx=(l,x,y)=>x<0||y<0||x>=l.w||y>=l.h?-1:y*l.w+x;
const validIndex=(l,i)=>Number.isInteger(i)&&i>=0&&i<l.cells.length;
const on=(l,t)=>l.cells.flatMap((v,i)=>v===t?[i]:[]);
const sayings=['begin','blocked','signal','rift','win'];
function validate(l,play=true){
 need(exact(l,['schema','name','w','h','cells','wires','voice'])&&l.schema===S&&typeof l.name==='string'&&l.name.length>0&&l.name.length<=70,'Malformed chamber');
 need(Number.isInteger(l.w)&&Number.isInteger(l.h)&&l.w>=4&&l.h>=4&&l.w<=12&&l.h<=12&&Array.isArray(l.cells)&&l.cells.length===l.w*l.h&&l.cells.every(x=>T.includes(x)),'Bad geometry');
 need(Array.isArray(l.wires)&&l.wires.length<=24&&exact(l.voice,sayings.slice())&&sayings.every(k=>typeof l.voice[k]==='string'&&l.voice[k].length<=150),'Invalid wires or director text');
 let seen=new Set();for(let x of l.wires){need(exact(x,['from','to'])&&validIndex(l,x.from)&&validIndex(l,x.to)&&['plate','switch'].includes(l.cells[x.from])&&l.cells[x.to]==='gate','Wire must connect a controller to a gate');let k=x.from+':'+x.to;need(!seen.has(k),'Duplicate wire');seen.add(k)}
 need(on(l,'crate').length<=4&&on(l,'switch').length<=5&&on(l,'gate').length<=6&&on(l,'plate').length<=6,'Component limit');
 for(let x of ['start','exit','rift-a','rift-b'])need(on(l,x).length<=1,'Only one '+x);
 if(play){need(on(l,'start').length===1&&on(l,'exit').length===1,'Place exactly one entry and exit');need(on(l,'rift-a').length===on(l,'rift-b').length,'Rifts must be paired');for(let i of on(l,'gate'))need(l.wires.some(w=>w.to===i),'Unwired gate');}
 return l;
}
function blank(w=9,h=7){return {schema:S,name:'Untitled chamber',w,h,cells:Array(w*h).fill('floor'),wires:[],voice:{begin:'A quiet room. Make the connections visible.',blocked:'That route is closed. Try a different relation.',signal:'There it is. The chamber has changed.',rift:'A passage need not be a corridor.',win:'You left a possibility intact. Carry it onward.'}}}
function paint(l,i,t){validate(l,false);need(validIndex(l,i)&&T.includes(t),'Invalid placement');let n=clone(l);if(['start','exit','rift-a','rift-b'].includes(t))on(n,t).forEach(j=>n.cells[j]='floor');n.cells[i]=t;n.wires=n.wires.filter(w=>['plate','switch'].includes(n.cells[w.from])&&n.cells[w.to]==='gate');return validate(n,false)}
function wire(l,from,to){let n=clone(l);let old=n.wires.findIndex(w=>w.from===from&&w.to===to);if(old>=0)n.wires.splice(old,1);else n.wires.push({from,to});return validate(n,false)}
function resize(l,w,h){validate(l,false);let n=blank(w,h);n.name=l.name;n.voice=clone(l.voice);let map=new Map();for(let i=0;i<l.cells.length;i++){let [x,y]=coord(l,i),j=idx(n,x,y);if(j>=0){n.cells[j]=l.cells[i];map.set(i,j)}}n.wires=l.wires.filter(z=>map.has(z.from)&&map.has(z.to)).map(z=>({from:map.get(z.from),to:map.get(z.to)}));return validate(n,false)}
function initial(l){validate(l);return {player:on(l,'start')[0],crates:on(l,'crate'),toggles:[],won:false}}
function power(l,s,i){const w=l.wires.filter(x=>x.to===i);return w.length>0&&w.every(x=>l.cells[x.from]==='plate'?(s.player===x.from||s.crates.includes(x.from)):s.toggles.includes(x.from))}
const sorted=a=>[...a].sort((x,y)=>x-y);
function stateKey(s){return [s.player,sorted(s.crates).join(','),sorted(s.toggles).join(',')].join('|')}
function step(l,s,action){
 need(D.includes(action),'Unknown action');if(s.won)return {ok:false,state:s,event:'win',reason:'Chamber already finished'};
 const fail=reason=>({ok:false,state:s,event:'blocked',reason});
 if(action==='toggle'){if(l.cells[s.player]!=='switch')return fail('Stand on a switch');let n={...s,toggles:s.toggles.includes(s.player)?s.toggles.filter(x=>x!==s.player):sorted([...s.toggles,s.player])};return {ok:true,state:n,event:'signal'}}
 let [x,y]=coord(l,s.player),[dx,dy]={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[action],j=idx(l,x+dx,y+dy);
 if(j<0||['wall','pit'].includes(l.cells[j])||l.cells[j]==='gate'&&!power(l,s,j))return fail('Boundary or closed gate');
 let crates=[...s.crates];if(crates.includes(j)){let q=idx(l,x+2*dx,y+2*dy);if(q<0||crates.includes(q)||!['floor','plate','crate','start'].includes(l.cells[q]))return fail('The carrier cannot move there');crates=sorted(crates.map(i=>i===j?q:i))}
 let event='move';if(['rift-a','rift-b'].includes(l.cells[j])){let q=on(l,l.cells[j]==='rift-a'?'rift-b':'rift-a')[0];if(q===undefined||crates.includes(q))return fail('Rift blocked');j=q;event='rift'}
 let n={player:j,crates,toggles:[...s.toggles],won:l.cells[j]==='exit'};
 if(n.won)event='win';else if(on(l,'gate').some(i=>power(l,n,i)!==power(l,s,i)))event='signal';
 return {ok:true,state:n,event}
}
function replay(l,actions){validate(l);need(Array.isArray(actions)&&actions.length<=10000,'Journey bound');let s=initial(l);for(let a of actions){let r=step(l,s,a);need(r.ok,'Illegal replay: '+r.reason);s=r.state}return s}
function solve(l,limit=30000){validate(l);need(Number.isInteger(limit)&&limit>=1&&limit<=60000,'Search budget');let s=initial(l),first=stateKey(s),parents=new Map([[first,null]]),states=[s],at=0;
 while(at<states.length){if(at>=limit)return {status:'HOLD_BUDGET',examined:at,actions:null};let cur=states[at++],id=stateKey(cur);if(cur.won){let actions=[];while(parents.get(id)){let r=parents.get(id);actions.unshift(r.action);id=r.from}return {status:'SOLVED',examined:at,actions}}
 for(let a of D){let r=step(l,cur,a);if(!r.ok)continue;let k=stateKey(r.state);if(parents.has(k))continue;parents.set(k,{from:id,action:a});states.push(r.state);if(states.length>limit*5)return {status:'HOLD_BUDGET',examined:at,actions:null}}}
 return {status:'NO_ROUTE_IN_MODEL',examined:at,actions:null}}
async function hash(v){let t=I.canonical(v);if(root.crypto?.subtle&&root.TextEncoder){let h=await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')}if(typeof AndroidHome!=='undefined'&&AndroidHome.hashLibrarian){let h=AndroidHome.hashLibrarian(t);need(/^[a-f0-9]{64}$/.test(h),'Hash unavailable');return h}throw Error('SHA-256 unavailable')}
async function pack(l,actions=null){validate(l,false);if(actions){need(replay(l,actions).won,'Unfinished playtest');}let b={schema:'tessera.cartridge/v1',level:clone(l),verifiedPath:actions?.slice()??null,authority:'none',actualWorkCompleted:0};return {...b,id:'chamber:sha256:'+await hash(b)}}
async function unpack(p){need(exact(p,['schema','level','verifiedPath','authority','actualWorkCompleted','id'])&&p.schema==='tessera.cartridge/v1'&&p.authority==='none'&&p.actualWorkCompleted===0,'Unsafe cartridge');let expected=await pack(p.level,p.verifiedPath);need(I.canonical(expected)===I.canonical(p),'Cartridge digest mismatch');return clone(p)}
function example(kind='plate'){let l=blank();l.name=kind==='rift'?'The Far Bank':kind==='switch'?'The Lantern':'The Quiet Gate';let put=(x,y,t)=>{l=paint(l,idx(l,x,y),t)};
 for(let y=0;y<l.h;y++){put(4,y,'wall')}put(1,3,'start');put(7,3,'exit');
 if(kind==='rift'){put(3,1,'rift-a');put(5,5,'rift-b')}
 else{put(4,3,'gate');put(3,2,kind==='switch'?'switch':'plate');if(kind==='plate')put(2,2,'crate');l=wire(l,idx(l,3,2),idx(l,4,3))}
 validate(l);return l}
function shiftBlock(l,i,d,execute){validate(l,false);need(typeof execute==='function','No validated stamp organ');let [x,y]=coord(l,i);let ids=[idx(l,x,y),idx(l,x+1,y),idx(l,x,y+1),idx(l,x+1,y+1)];need(ids.every(q=>q>=0&&l.cells[q]==='wall'),'Select top-left of a 2×2 wall stamp');let delta={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[d];need(delta,'Invalid shift');let rows=Array.from({length:l.h},(_,y)=>Array.from({length:l.w},(_,x)=>{let q=idx(l,x,y);return ids.includes(q)?'R':l.cells[q]==='floor'?'.':'#'}).join(''));let r=execute({rows,delta});need(r.status==='PROPOSED_FRAME','Stamp refused: '+r.status);let n=clone(l);for(let q of ids)n.cells[q]='floor';for(let y=0;y<l.h;y++)for(let x=0;x<l.w;x++)if(r.frame[y][x]==='R')n.cells[idx(l,x,y)]='wall';need(on(n,'wall').length===on(l,'wall').length,'Stamp mass changed');return validate(n,false)}
const api={shiftBlock,T,D,S,coord,idx,on,validate,blank,paint,wire,resize,initial,power,step,replay,solve,pack,unpack,example};if(typeof module==='object'&&module.exports)module.exports=api;else root.Tessera=api;
})(globalThis);
