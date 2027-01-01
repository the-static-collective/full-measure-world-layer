const X=require('./genome'),G=require('./lens'),assert=require('node:assert/strict'),test=require('node:test');
const p=require('../data/collective-world.json'),w=require('../data/workbench-world.json');
test('same native world, three mechanics and distinct journeys',async()=>{
 await G.validate(p);let before=JSON.stringify(p),[a,b,c]=await X.starters();
 for(let r of [a,b,c])await X.validate(r);
 let sa=X.fresh(p,a),sb=X.fresh(p,b),sc=X.fresh(p,c);
 let relic=X.targets(p,a)[0],repo=X.targets(p,b).find(n=>G.path(p,sb.at,n.id)?.links.length),q=X.targets(p,c)[0];
 sa=X.step(p,a,sa,relic.id);sb=X.step(p,b,sb,repo.id);sc=X.step(p,c,sc,q.id);
 assert.equal(sa.at,p.nodes[0].id);assert.equal(sb.at,repo.id);assert.equal(sc.marks[0],q.id);
 assert.throws(()=>X.step(p,a,sa,relic.id),/Already recovered/);sc=X.step(p,c,sc,q.id);assert.equal(sc.marks.length,0);
 assert.equal(JSON.stringify(p),before);assert.notEqual(a.id,b.id);assert.throws(()=>X.restore(p,b,sa),/another world or genome/);
});
test('mutations and crossover are independent recipes, no source or state travels',async()=>{
 let [a,b]=await X.starters(),c=await X.evolve(a,{name:'Relic Keeper 2',goal:5}),d=await X.cross(c,b,{name:'Star Relics'});
 assert.deepEqual(c.parents,[a.id]);assert.deepEqual(d.parents,[c.id,b.id]);assert.equal(d.mode,c.mode);assert.equal(d.theme,b.theme);assert.equal(d.goal,b.goal);
 let port=JSON.parse(JSON.stringify(d));await X.validate(port);assert.equal(X.fresh(w,port).marks.length,0);
 assert.equal(JSON.stringify(port).includes(p.packet_id),false);assert.equal(a.goal,3);
});
test('tampered, script-bearing, extra fields and unknown modes refused',async()=>{
 let [a]=await X.starters();await assert.rejects(X.validate({...a,goal:6}),/digest/);await assert.rejects(X.validate({...a,js:'alert(1)'}),/field/);await assert.rejects(X.evolve(a,{mode:'exec'}),/Unsupported/);await assert.rejects(X.evolve(a,{goal:100}),/Goal/);await assert.rejects(X.evolve(a,{mode:'tend',kind:'tool'}),/Tending/);await assert.rejects(X.cross(a,a),/distinct/);
});
test('missing targets and saved false progress refuse',async()=>{
 let [a,b]=await X.starters(),r=await X.evolve(a,{kind:'dependency',status:'refused',goal:12});let s=X.fresh(p,r);
 assert.equal(X.summary(p,r,s).status,'NOT ENOUGH WITNESSED TARGETS');assert.throws(()=>X.step(p,r,s,p.nodes[0].id),/outside/);
 assert.throws(()=>X.restore(p,r,{...s,marks:[p.nodes[0].id]}),/replay mismatch/);
 assert.throws(()=>X.restore(w,r,s),/another world/);assert.throws(()=>X.restore(p,b,s),/another world/);
});
test('cold transfer to independent world refuses incompatible target rather than inventing a relic',async()=>{
 let [a]=await X.starters();let port=JSON.parse(JSON.stringify(a));await X.validate(port);let s=X.fresh(w,port);assert.equal(X.summary(w,port,s).status,'NOT ENOUGH WITNESSED TARGETS');
});
