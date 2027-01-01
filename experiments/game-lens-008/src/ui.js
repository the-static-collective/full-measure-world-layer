(function(){
const E=Hunt, data=JSON.parse(document.getElementById('hunt-data').textContent), root=document.getElementById('hunt-root');
let policy=E.copy(data.policy), phase=0, imported=null, notice='';
try{let p=localStorage.getItem('hunt-policy-v1');if(p)policy=E.validate(JSON.parse(p))}catch{}
const el=(tag,txt,cls)=>{let x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;return x};
const b=(t,fn,cls)=>{let x=el('button',t,cls);x.onclick=fn;return x};
const append=(p,...xs)=>{p.append(...xs.filter(Boolean));return p};
function save(){try{localStorage.setItem('hunt-policy-v1',JSON.stringify(policy))}catch{}render()}
function exportPolicy(){let s=JSON.stringify(policy,null,2);if(window.AndroidHome&&typeof AndroidHome.exportNamed==='function'){AndroidHome.exportNamed('HUNT-PARTY.json',s);return}let a=el('a');a.href=URL.createObjectURL(new Blob([s],{type:'application/json'}));a.download='HUNT-PARTY.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function render(){
 let qs=imported||data.history[phase].board, moves=E.plan(policy,qs), accept=qs.filter(q=>q.state==='ACCEPTED');
 root.replaceChildren();
 append(root,append(el('header',undefined,'banner'),el('small','RECLAMATION / THE GUILD / 008'),el('h1','The Deep Archive'),el('p','Hunt the missing capability. Equip what you recover. Descend again.'),el('p',imported?'IMPORTED BOARD · read-only, unverified snapshot':'OFFLINE REHEARSAL · actual executed fixture history','badge')));
 const toolbar=el('div',undefined,'bar');append(toolbar,b('‹ Dawn',()=>location.href=window.AndroidHome?'home.html':'RECLAMATION-HOME.html'),b('Start of expedition',()=>{imported=null;phase=0;notice='';render()}),b('Open field proposals',()=>{imported=E.copy(data.field);notice='Proposed research and real-life gates; none dispatched or completed.';render()}),b('Next witnessed stage ›',()=>{if(!imported&&phase<data.history.length-1)phase++;render()}));
 const input=el('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{let f=input.files[0];if(f.size>1000000)throw Error('Snapshot too large');imported=E.board(JSON.parse(await f.text()));notice='Snapshot loaded as a read-only proposal source.'}catch(e){notice=e.message}render()};
 window.acceptNativeImport=text=>{try{if(text.length>1000000)throw Error('Snapshot too large');imported=E.board(JSON.parse(text));notice='Snapshot loaded as a read-only proposal source.'}catch(e){notice=e.message}render()};append(toolbar,window.AndroidHome?b('Import Guild snapshot / world',()=>AndroidHome.importBook()):append(el('label','Import Guild snapshot / world '),input),b('Export party',exportPolicy));append(root,toolbar,el('p',notice,'notice'));
 const meter=el('div',undefined,'meter');append(meter,el('strong',accept.length+' accepted / '+qs.length+' marks'),el('span',imported?'Imported status, not independently verified':'Stage '+(phase+1)+' / '+data.history.length));append(root,meter);
 const grid=el('div',undefined,'layout'), cards=el('section'), side=el('section');
 append(cards,el('h2','Hunt board'),el('p','Accepted predecessors unlock the next mark. Human and review gates never dispatch.'));
 for(const q of qs){const c=el('article',undefined,'mark '+q.state.toLowerCase());append(c,el('small',q.state+' · '+q.skill+' · tier '+q.effort),el('h3',q.title),el('p',q.goal),el('small','Witness: '+q.acceptance),q.blocked_by.length?el('p','Sealed by '+q.blocked_by.join(', '),'muted'):null,q.receipt&&q.state==='ACCEPTED'?el('p',q.receipt.finding,'receipt'):null);append(cards,c)}
 append(side,el('h2','Party tactics'),el('p','Each member takes the first matching rule, top to bottom. Only local proposals; no agent calls.'));
 const presets=el('div',undefined,'bar');for(const [name,n] of [['Careful',2],['Expedition',3],['Endgame',5]])append(presets,b(name,()=>{policy.max_effort=n;save()},policy.max_effort===n?'on':''));append(side,presets,el('p','Maximum effort '+policy.max_effort));
 policy.party.forEach((a,i)=>{const c=el('article',undefined,'member');const m=moves[i];append(c,el('h3',a.id),el('small',a.skill+' · '+(m.quest?m.rule+' → '+m.quest:'HOLD')));
 a.rules.forEach((r,k)=>{const row=el('div',undefined,'rule');append(row,el('span',(k+1)+'. '+({boss:'Endgame mark',unlock:'Unlocks a future mark',cheap:'Low effort mark',any:'Any available mark'}[r])),b('↑',()=>{if(k>0)[a.rules[k-1],a.rules[k]]=[a.rules[k],a.rules[k-1]];save()}),b('↓',()=>{if(k<a.rules.length-1)[a.rules[k],a.rules[k+1]]=[a.rules[k+1],a.rules[k]];save()}),b('×',()=>{if(a.rules.length>1)a.rules.splice(k,1);save()}));append(c,row)});
 const sel=el('select');for(const r of E.RULES.filter(r=>!a.rules.includes(r))){let o=el('option',r);o.value=r;sel.append(o)}append(c,sel,b('+ Gambit',()=>{if(sel.value&&!a.rules.includes(sel.value))a.rules.push(sel.value);save()}));const skill=el('input');skill.value=a.skill;skill.maxLength=64;skill.onchange=()=>{if(skill.value.trim()){a.skill=skill.value.trim();save()}};append(c,append(el('label','Skill filter '),skill));append(side,c)});
 append(side,b('Reset tactics',()=>{policy=E.copy(data.policy);save()}));
 if(!imported){append(side,el('h2','Relics earned'),el('p','Actual instrument stages, not XP.'));data.earned.forEach((r,i)=>append(side,el('div',(accept.some(q=>q.id===data.accepted[i])?'✦ ':'◇ ')+r,'relic')))}
 append(grid,cards,side);append(root,grid,el('footer','The rehearsal records local assertions only. No real-world hunt completed by this page. A Guild snapshot can produce suggestions, never authority.'));
}
render();
})();
