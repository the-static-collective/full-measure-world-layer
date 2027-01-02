const assert=require('node:assert/strict'),test=require('node:test');
const C=require('./campaign'),X=require('./genome'),G=require('./lens');
const p=require('../data/collective-world.json'),w=require('../data/workbench-world.json');
test('parallel roots unlock a dependent expedition and keep source bytes unchanged',async()=>{
 await G.validate(p);let before=JSON.stringify(p),r=await C.starter(),s=C.fresh(p,r);await C.validate(r);
 assert.equal(C.summary(p,r,s)[2].status,'LOCKED');assert.throws(()=>C.step(p,r,s,'s3',p.nodes[1].id),/locked/);
 for(let k of ['s1','s2'])for(let i=0;i<2;i++){let stage=r.stages.find(q=>q.key===k),n=C.targets(p,stage,s)[0];s=C.step(p,r,s,k,n.id);}
 assert.equal(C.summary(p,r,s)[2].status,'READY');
 for(let i=0;i<3;i++){let n=C.targets(p,r.stages[2],s)[0];s=C.step(p,r,s,'s3',n.id)}
 assert.ok(C.summary(p,r,s).every(q=>q.status==='COMPLETE'));assert.equal(s.trail.length,7);
 assert.deepEqual(C.restore(p,r,s),s);assert.equal(JSON.stringify(p),before);
});
test('campaign export carries parent identities and no journey or source packet',async()=>{
 const parents=await X.starters(),c=await C.compose(parents,false,'The braided world');assert.deepEqual(c.parents,parents.map(x=>x.id));assert.deepEqual(c.stages[1].after,['s1']);assert.deepEqual(c.stages[2].after,['s2']);await C.validate(JSON.parse(JSON.stringify(c)));
 let s=C.fresh(w,c);assert.equal(s.trail.length,0);assert.equal(JSON.stringify(c).includes(p.packet_id),false);
 assert.notEqual(C.plan(w,c).status,'PLAYABLE_WITNESS');
});
test('cyclic, unsupported, forged and duplicate actions refused',async()=>{
 let c=await C.starter();await assert.rejects(C.validate({...c,name:'Tamper'}),/digest/);
 await assert.rejects(C.validate({...c,authority:'owner'}),/identity/);
 const fields={name:c.name,premise:c.premise,theme:c.theme,stages:c.stages.map(q=>({...q,after:q.key==='s1'?['s3']:q.after}))};await assert.rejects(C.forge(fields),/Cyclic/);
 fields.stages=c.stages.map(q=>({...q,goal:99}));await assert.rejects(C.forge(fields),/Invalid stage rules/);
 let s=C.fresh(p,c),n=C.targets(p,c.stages[0],s)[0];s=C.step(p,c,s,'s1',n.id);
 assert.throws(()=>C.step(p,c,s,'s1',n.id),/eligible/);
 assert.throws(()=>C.restore(p,c,{...s,marks:{...s.marks,s3:[n.id]}}),/replay mismatch/);
 assert.throws(()=>C.restore(w,c,s),/another world/);
});
test('bounded search produces deterministic independent child, constructive replay and zero real progress',async()=>{
 let p0=JSON.stringify(p),parent=await C.starter(),a=await C.search(p,parent,220100,48),b=await C.search(p,parent,220100,48);
 assert.deepEqual(a,b);assert.equal(a.witness.status,'PLAYABLE_WITNESS');assert.deepEqual(a.recipe.parents,[parent.id]);await C.validate(a.recipe);
 assert.ok(C.summary(p,a.recipe,C.replay(p,a.recipe,a.witness.events)).every(q=>q.status==='COMPLETE'));
 assert.equal(C.fresh(p,a.recipe).trail.length,0);assert.equal(a.budget,48);assert.equal(JSON.stringify(p),p0);
});
