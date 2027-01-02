const assert=require('node:assert/strict'),test=require('node:test'),M=require('./multiverse'),C=require('./campaign'),G=require('./lens');
const p=require('../data/collective-world.json'),w=require('../data/beacon-world.json');
async function start(){let r=await M.starter(),ctx=await M.admit(r,{w1:p,w2:w});return {r,ctx,s:M.fresh(ctx)}}
test('Two separate worlds, portal gating, four witnessed marks, no source mutation',async()=>{
 let {r,ctx,s}=await start(),baseline=JSON.stringify([p,w]);
 assert.deepEqual(M.summary(ctx,s).map(x=>x.status),['OPEN','LOCKED']);
 assert.throws(()=>M.step(ctx,s,'w2','s1',w.nodes[1].id),/locked/);
 let plan=M.plan(ctx);assert.equal(plan.status,'PLAYABLE_WITNESS');assert.equal(plan.events.length,4);assert.equal(s.trail.length,0);
 let done=M.replay(ctx,plan.events);assert.equal(done.worlds.w1.trail.length,2);assert.equal(done.worlds.w2.trail.length,2);assert.ok(M.summary(ctx,done).every(x=>x.status==='COMPLETE'));assert.equal(JSON.stringify([p,w]),baseline);
 assert.deepEqual(M.restore(ctx,done),done);assert.equal(JSON.stringify(r).includes(p.packet_id),false);assert.equal(JSON.stringify(r).includes(w.packet_id),false);
});
test('Rebinding and fresh transfer, wrong world mark and injected progress refused',async()=>{
 let {r,ctx,s}=await start(),a=M.plan(ctx).events[0];assert.throws(()=>M.replay(ctx,[{...a,world:w.packet_id}]),/Wrong world/);
 assert.throws(()=>M.step(ctx,s,'w1','s1',w.nodes[1].id),/eligible/);
 let now=M.replay(ctx,[a]);let fake=JSON.parse(JSON.stringify(now));fake.worlds.w2.marks.s1.push(w.nodes[1].id);assert.throws(()=>M.restore(ctx,fake),/progress mismatch/);
 let recipient=await M.admit(JSON.parse(JSON.stringify(r)),{w1:w,w2:p});assert.equal(M.fresh(recipient).trail.length,0);assert.notEqual(M.storageKey(ctx),M.storageKey(recipient));assert.throws(()=>M.restore(recipient,now),/binding/);
 assert.equal(M.plan(recipient).status,'PLAYABLE_WITNESS');
});
test('Duplicate admission, tampered world, fabricated context and recipe fields refused',async()=>{
 let {r,ctx,s}=await start();await assert.rejects(M.admit(r,{w1:p,w2:p}),/distinct/);await assert.rejects(M.admit(r,{w1:p,w2:{...w,purpose:'fake'}}),/digest/);
 assert.throws(()=>M.fresh({...ctx}),/Admit/);await assert.rejects(M.validate({...r,name:'Fake'}),/digest/);await assert.rejects(M.validate({...r,script:'eval'}),/Invalid expedition/);
 await assert.rejects(M.forge({name:r.name,premise:r.premise,slots:r.slots.map(q=>q.key==='w1'?{...q,after:['w2']}:q)}),/Cyclic/);
});
test('Parallel three seats and no-witness result do not fabricate completion',async()=>{
 let {r}=await start(),third=JSON.parse(JSON.stringify(w));third.purpose+=' second separately identified edition';delete third.packet_id;third.packet_id='fgp:sha256:'+await G.digest(third);
 let no=await C.forge({name:'No tool in tutorial',premise:'A deliberately insufficient aperture.',theme:'amber',stages:[{key:'s1',name:'Tools only',mode:'collect',kind:'tool',status:'any',goal:2,after:[]}]});
 let child=await M.forge({name:'Three seats',premise:'Independent roots',slots:[r.slots[0],{...r.slots[1],after:[]},{key:'w3',name:'Third',after:['w2'],campaign:no}]},[r.id]),ctx=await M.admit(child,{w1:p,w2:w,w3:third});
 assert.deepEqual(M.summary(ctx,M.fresh(ctx)).map(x=>x.status),['OPEN','OPEN','LOCKED']);assert.equal(M.plan(ctx).status,'NO_WITNESS_FOUND');assert.equal(M.plan(ctx).summary[2].stages[0].status,'INSUFFICIENT');
});
