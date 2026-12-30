const fs=require('node:fs'), {compose}=require('./tools/orchard-compose.cjs');
const M=require('./fm/iphone/movement-core.js'), C=require('./fm/iphone/week-core.js');
const data=JSON.parse(fs.readFileSync(0,'utf8'));
const result=compose(data.orchard,data.recipe);
if(result.groups.some(g=>g.shortfall)) { console.log(JSON.stringify({status:"HOLD_INSUFFICIENT_BOUND_EVIDENCE",groups:result.groups})); }
else {
 const edit=M.change(result.movement,[],0,1);
 const restored=M.flatten(result.movement);
 if(JSON.stringify(restored)!==JSON.stringify(result.score)) throw Error('movement flatten changed');
 console.log(JSON.stringify({status:"RETURN",movement:result.movement,score:result.score,groups:result.groups,receipt:result.receipt,editableReplay:M.inspect(edit).refs.length===result.score.items.length}));
}
