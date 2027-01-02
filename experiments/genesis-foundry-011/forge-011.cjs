#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),child=require('node:child_process'),G=require('./source/genesis'),C=require('./source/collective'),S=require('./source/seasons'),K=require('./source/compiler');
const R=__dirname,P=path.join(R,'parent/WORLD-FORGE-010'),FC=require('./parent/WORLD-FORGE-010/src/compiler'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=f=>fs.readFileSync(path.join(R,f),'utf8'),readP=f=>fs.readFileSync(path.join(P,f),'utf8'),json=f=>JSON.parse(read(f)),load=f=>{let b=fs.readFileSync(f);if(b.length>2000000)throw Error('Input too large');return JSON.parse(b)},write=(f,s)=>fs.writeFileSync(f,typeof s==='string'?s:JSON.stringify(s,null,2)+'\n',{flag:'wx'});
function pack(){
 const parent=json('PARENT-LOCK.json');for(const [f,h] of Object.entries(parent.files))if(sha(fs.readFileSync(path.join(P,f)))!==h)throw Error('Exact 010 parent modified: '+f);
 child.execFileSync(process.execPath,[path.join(P,'forge.cjs'),'doctor'],{maxBuffer:1000000});
 const lock=json('vendor/LOCK.json');for(let [f,h] of Object.entries(lock.files))if(sha(fs.readFileSync(path.join(R,'vendor',f)))!==h)throw Error('Generator bundle pin mismatch: '+f);
 let registry=JSON.parse(readP('registry.json')),assets={},genesis={},rows=JSON.parse(readP('vendor/INHERITED-LOCK.json'));
 for(const f of new Set([...FC.core,'src/renderers.js','src/runtime.js','vendor/wfc.js',...registry.targets.flatMap(x=>x.files)]))assets[f]=readP(f);
 for(const f of ['vendor/instruments.js','source/genesis.js','source/cartography.js','source/cartridge-overlay.js'])genesis[f]=read(f);
 return {registry,assets,genesis,notices:readP('vendor/THIRD-PARTY-NOTICES.txt')+'\n'+readP('vendor/NEW-THIRD-PARTY-NOTICES.txt')+'\n'+rows.map(r=>readP('vendor/'+r.license)).join('\n'),genesisNotices:read('vendor/LOCK.json')+'\n'+read('vendor/NOTICES.txt')}
}
async function main(){
 const [cmd,...args]=process.argv.slice(2);
 if(cmd==='doctor'){let p=pack();console.log(JSON.stringify({status:'VERIFIED',targets:p.registry.targets.map(x=>x.id),instruments:json('vendor/LOCK.json')},null,2));return}
 if(cmd==='workbench'){
  let p=pack(),html=read('source/workbench.html');
  for(let f of [...FC.core,'src/compiler.js'])html+=FC.script(p.assets[f]||readP(f));
  for(let f of ['vendor/instruments.js','source/genesis.js','source/collective.js','source/seasons.js','source/cartography.js','source/compiler.js'])html+=FC.script(read(f));
  html+=FC.script('window.GENESIS_PACK='+JSON.stringify(p)+';')+FC.script(read('source/workbench.js'))+'</body></html>';write(args[0],html);return
 }
 if(cmd==='generate'){let cap=await G.generate(load(args[0]));write(args[1],cap);if(args[2])write(args[2],cap.project);console.log(cap.id);return}
 let cap=load(args[0]),ctx=await G.admit(cap);
 if(cmd==='compile'){let p=pack(),profile={physics:'none',seed:cap.spec.seed};for(let i=3;i<args.length;i+=2){if(args[i]==='--physics')profile.physics=args[i+1];else if(args[i]==='--seed')profile.seed=Number(args[i+1]);else throw Error('Unknown option')}let r=await K.compile(cap,args[1],p,profile);write(args[2],r.html);console.log(JSON.stringify({target:r.target,capsule:r.capsule,identity:r.identity,sha256:sha(r.html),plan:r.plan.status}));return}
 if(cmd==='rehearse'){let r=await C.simulate(ctx,G.fresh(ctx));write(args[1],r);return}
 if(cmd==='seasons'){let r=await S.simulate(ctx,Number(args[1]));write(args[2],r);return}
 if(cmd==='godot'){const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'genesis-godot-'));try{let f=path.join(tmp,'project.json');fs.writeFileSync(f,JSON.stringify(cap.project));child.execFileSync(process.execPath,[path.join(P,'forge.cjs'),'godot',f,path.resolve(args[1])],{stdio:'inherit'})}finally{fs.rmSync(tmp,{recursive:true,force:true})}return}
 throw Error('Use doctor | workbench OUT | generate SEED CAPSULE [PROJECT] | compile CAPSULE TARGET OUT [--physics NAME] | rehearse CAPSULE OUT | seasons CAPSULE COUNT OUT | godot CAPSULE NEW_DIR')
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
