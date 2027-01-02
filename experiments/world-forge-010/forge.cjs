#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),F=require('./src/core'),D=require('./src/driver'),C=require('./src/compiler');
const R=__dirname,read=f=>fs.readFileSync(path.join(R,f),'utf8'),json=f=>JSON.parse(read(f)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function pack(){
 let reg=json('registry.json'),assets={};const ns=json('vendor/NEW-LOCK.json'),os=json('vendor/INHERITED-LOCK.json');
 for(const r of [...Object.values(ns),...os]){if(sha(fs.readFileSync(path.join(R,'vendor',r.file)))!==r.sha256)throw Error('Runtime hash mismatch: '+r.file);if(r.license_sha256&&sha(fs.readFileSync(path.join(R,'vendor',r.license)))!==r.license_sha256)throw Error('License hash mismatch: '+r.file)}
 for(const f of new Set([...C.core,'src/renderers.js','src/runtime.js','vendor/wfc.js',...reg.targets.flatMap(x=>x.files)]))assets[f]=read(f);
 return {registry:reg,assets,notices:read('vendor/THIRD-PARTY-NOTICES.txt')+'\n'+read('vendor/NEW-THIRD-PARTY-NOTICES.txt')+'\n'+os.map(r=>read('vendor/'+r.license)).join('\n')};
}
const load=f=>{let b=fs.readFileSync(f);if(b.length>2000000)throw Error('Project too large');return JSON.parse(b)};
const write=(f,s)=>fs.writeFileSync(f,s,{flag:'wx'});
async function go(){
 const [cmd,...args]=process.argv.slice(2);
 if(cmd==='doctor'){let p=pack();console.log(JSON.stringify({status:'VERIFIED',targets:p.registry.targets,assets:Object.keys(p.assets).length},null,2));return}
 if(cmd==='workbench'){
  let p=pack(),h=read('src/workbench.html');
  for(const f of [...C.core,'src/compiler.js'])h+=C.script(p.assets[f]||read(f));
  h+=C.script('window.FORGE_PACK='+JSON.stringify(p)+';window.FORGE_EXAMPLES='+JSON.stringify({garden:json('examples/garden.json'),jig:json('examples/migrating-jig.json')})+';')+C.script(read('src/workbench.js'))+'</body></html>';write(args[0],h);return
 }
 if(cmd==='lens-project'){
  const recipe=load(args[0]);if(args.length!==recipe.slots.length+2)throw Error('recipe, worlds in seat order, output required');
  let worlds=Object.fromEntries(recipe.slots.map((s,i)=>[s.key,load(args[i+1])])),p={schema:'world-forge.project/v1',kind:'lens',recipe,worlds};await D.open(p);write(args.at(-1),JSON.stringify(p,null,2)+'\n');return
 }
 let p=load(args[0]),d=await D.open(p);
 if(cmd==='plan'){console.log(JSON.stringify({identity:d.id,plan:d.plan()},null,2));return}
 if(cmd==='compile'){let profile={physics:'none',seed:220100};for(let i=3;i<args.length;i+=2){if(args[i]==='--physics')profile.physics=args[i+1];else if(args[i]==='--seed')profile.seed=Number(args[i+1]);else throw Error('Unknown compiler option')}let result=await C.compile(p,args[1],pack(),profile);write(args[2],result.html);console.log(JSON.stringify({target:result.target,identity:result.identity,sha256:sha(result.html),plan:result.plan.status}));return}
 if(cmd==='godot'){
  if(p.kind!=='forge')throw Error('Godot 010 supports general Forge grammar only, not native Lens journeys');
  let route=d.plan();if(route.status!=='PLAYABLE')throw Error('Godot test export needs a playable route');
  let s=d.fresh();for(const id of route.actions)s=d.step(s,d.actions(s).find(a=>a.id===id));
  let dest=args[1];fs.mkdirSync(dest);for(const f of fs.readdirSync(path.join(R,'native/godot')))fs.copyFileSync(path.join(R,'native/godot',f),path.join(dest,f),fs.constants.COPYFILE_EXCL);
  write(path.join(dest,'project-data.json'),JSON.stringify({identity:d.id,game:p.game},null,2));write(path.join(dest,'expected.json'),JSON.stringify(s,null,2));console.log(JSON.stringify({target:'godot',identity:d.id,plan:route.status}));return
 }
 throw Error('Commands: doctor | workbench OUT | plan PROJECT | compile PROJECT TARGET OUT | lens-project RECIPE WORLD... OUT | godot PROJECT NEW_DIR')
}
go().catch(e=>{console.error(e.message);process.exitCode=1});
