(async function(){'use strict';
const $=id=>document.getElementById(id),P=window.FORGE_PACK,examples=window.FORGE_EXAMPLES,C=ForgeCompiler;
let current=null,busy=false;
function msg(t){$('status').textContent=t}
function save(name,text,type){let u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function project(){if($('editor').value.length>2000000)throw Error('Project too large');return JSON.parse($('editor').value)}
function set(t){$('editor').value=JSON.stringify(t,null,2);check()}
async function check(){
 try{const p=project(),d=await ForgeDriver.open(p),plan=d.plan(),s=d.fresh();current={p,d};
 $('world-title').textContent=d.title;$('world-premise').textContent=d.premise;$('identity').textContent=d.id;
 $('plan').textContent=plan.status+' · '+(plan.actions?.length||plan.events?.length||0)+' route actions';
 $('parts').replaceChildren(...d.summary(s).parts.map(x=>{let e=document.createElement('div');e.className='node '+x.status.toLowerCase();let b=document.createElement('b');b.textContent=x.label;let q=document.createElement('small');q.textContent=x.status;e.append(b,q);return e}));
 msg('Project admitted. Choose a target and compile.');$('compile').disabled=false
 }catch(e){current=null;$('world-title').textContent='Project not admitted';$('world-premise').textContent='';$('parts').replaceChildren();$('identity').textContent='';$('plan').textContent='';msg('Refused: '+e.message);$('compile').disabled=true}
}
$("editor").addEventListener('input',()=>{$('compile').disabled=true;msg('Validate the edited project before compiling.')});
$('check').onclick=check;$('garden').onclick=()=>set(examples.garden);$('jig').onclick=()=>set(examples.jig);
$('file').onchange=async()=>{try{let f=$('file').files[0];if(!f||f.size>2000000)throw Error('Project absent or too large');$('editor').value=await f.text();await check()}catch(e){msg('Import refused: '+e.message)}finally{$('file').value=''}};
$('save').onclick=async()=>{try{let p=project();await ForgeDriver.open(p);save('FORGE-PROJECT.json',JSON.stringify(p,null,2)+'\n','application/json')}catch(e){msg('Refused: '+e.message)}};
$('compile').onclick=async()=>{if(busy)return;busy=true;$('compile').disabled=true;try{let p=project(),target=$('target').value,r=await C.compile(p,target,P,{physics:$('sidecar').value,seed:Number($('terrain-seed').value)});save('WORLD-FORGE-'+target.toUpperCase()+'.html',r.html,'text/html');msg('Compiled '+target+'. Open the downloaded HTML offline.')}catch(e){msg('Compilation refused: '+e.message)}finally{busy=false;$('compile').disabled=false}};
let pendingRecipe=null;
async function readJSON(f){if(!f||f.size>2000000)throw Error('Missing or oversized source file');return JSON.parse(await f.text())}
$('lens-recipe').onchange=async()=>{try{pendingRecipe=await readJSON($('lens-recipe').files[0]);await LensMultiverse.validate(pendingRecipe);$('lens-seats').replaceChildren(...pendingRecipe.slots.map(s=>{let l=document.createElement('label');l.textContent=s.key+' · '+s.name+' ';let i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.dataset.seat=s.key;l.append(i);return l}));$('bind-lens').disabled=false;msg('Select one exact packet for each recipe seat.')}catch(e){pendingRecipe=null;$('lens-seats').replaceChildren();$('bind-lens').disabled=true;msg('Recipe refused: '+e.message)}};
$('bind-lens').onclick=async()=>{try{let worlds={};for(let input of $('lens-seats').querySelectorAll('input'))worlds[input.dataset.seat]=await readJSON(input.files[0]);let p={schema:'world-forge.project/v1',kind:'lens',recipe:pendingRecipe,worlds};await ForgeDriver.open(p);set(p)}catch(e){msg('Binding refused: '+e.message)}};
for(const r of P.registry.targets){const item=document.createElement('option');item.value=r.id;item.textContent=r.name+' · '+r.role;if(r.kind==='html')$('target').append(item);const x=document.createElement('div');x.className='engine';let b=document.createElement('b');b.textContent=r.name;let s=document.createElement('small');s.textContent=r.version+' · '+r.role;let y=document.createElement('small');y.textContent=r.kind==='html'?'Available offline': 'Native CLI export';x.append(b,s,y);$('registry').append(x)}
set(examples.garden)
})()
