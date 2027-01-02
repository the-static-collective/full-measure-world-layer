const fs=require('node:fs'),path=require('node:path'),G=require('../src/lens'),C=require('../src/campaign'),M=require('../src/multiverse');
(async()=>{
 const b=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),out=process.argv[3];
 const forge=(name,premise,theme,stages)=>C.forge({name,premise,theme,stages});
 const w=await forge('Trace the migrating jig','Inspect the signed synthetic workshop ancestry; do not claim real stock.','amber',[{key:'s1',name:'Find the reusable instrument',mode:'collect',kind:'tool',status:'tested',goal:1,after:[]},{key:'s2',name:'Trace two certified outputs',mode:'chart',kind:'file',status:'tested',goal:2,after:['s1']}]);
 const t=await forge('The receiving desk','Review the two held proposals and native nonissuance receipt.','verdant',[{key:'s1',name:'Inspect two held children',mode:'collect',kind:'file',status:'proposed',goal:2,after:[]},{key:'s2',name:'Confirm the nonissuance boundary',mode:'collect',kind:'ability',status:'tested',goal:1,after:['s1']}]);
 const recipe=await M.forge({name:'The Migrating Jig',premise:'Cross from a verified synthetic workshop into a held receiving desk. Six marks are inspection only, never material production.',slots:[{key:'w1',name:'The workshop',after:[],campaign:w},{key:'w2',name:'The receiving desk',after:['w1'],campaign:t}]});
 const ctx=await M.admit(recipe,b.worlds),plan=M.plan(ctx);if(plan.status!=='PLAYABLE_WITNESS'||plan.events.length!==6)throw Error('Six-mark witness not available');
 const body={...b,recipe},capsule={...body,id:'witness:sha256:'+await G.digest(body)};
 const pin={schema:'game-lens.witness-pin/v1',profile:body.profile,capsule:capsule.id,receiptSha256:b.provenance.receiptSha256,proofSha256:b.provenance.proofSha256,nativeResult:b.provenance.nativeResult,recordId:b.provenance.recordId,worlds:{w1:b.worlds.w1.packet_id,w2:b.worlds.w2.packet_id},recipe:recipe.id};
 for(const [n,v] of [['FRUIT-WITNESS-CAPSULE.json',capsule],['WITNESS-PIN.json',pin],['WORKSHOP-RECIPE.json',recipe],['WORKSHOP-PLAN.json',plan]])fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n');
 console.log(capsule.id,plan.events.length,'inspect-only marks');
})().catch(e=>{console.error(e);process.exit(1)});
