const G=require('../source/genesis'),C=require('../source/collective'),S=require('../source/seasons'),F=require('../parent/WORLD-FORGE-010/src/core');
(async()=>{let rows=[],graphs=new Set(),gameIds=new Set(),agentTrials=0,allConserved=true;for(let i=0;i<144;i++){
 let spec={...G.defaults,seed:(Math.imul(i+1,2654435761)>>>0),siteCount:5+i%4,climate:['dry','temperate','wet'][i%3],mission:['water','shelter','signal'][Math.floor(i/3)%3],abundance:['scarce','balanced','abundant'][Math.floor(i/9)%3],roads:i%2?'sparse':'woven',tone:['practical','wonder','folklore'][Math.floor(i/12)%3]};
 let cap=await G.generate(spec),ctx=await G.admit(cap),s=G.fresh(ctx);for(let a of cap.route)s=G.step(ctx,s,a);
 if(!G.complete(ctx,s)||!G.ledger(ctx,s).conserved)throw Error('Failed generated route '+i);
 let seasonal=await S.simulate(ctx,12);if(!seasonal.resources.every(r=>r.initial===r.cache+r.sourceReserve+r.consumed))throw Error('Failed seasonal conservation');
 if(i%12===0){let coop=await C.simulate(ctx,G.fresh(ctx));if(coop.status!=='COMPLETE'||!coop.ledger.conserved)throw Error('Agent rehearsal failed '+i);agentTrials++}
 gameIds.add(cap.worldId);graphs.add(F.canonical(cap.geography.roads.map(e=>[e.a,e.b,e.weight])));
 rows.push({seed:spec.seed,mission:spec.mission,climate:spec.climate,abundance:spec.abundance,sites:spec.siteCount,roads:cap.geography.roads.length,nodes:cap.project.game.nodes.length,route:cap.route.length,healthySeasons:seasonal.healthySeasons,id:cap.id});
 }
 const result={schema:'genesis.sweep/v1',worlds:rows.length,distinctGeographies:graphs.size,distinctGames:gameIds.size,constructiveRoutes:rows.length,conservedCompiledJourneys:rows.length,conservedSeasonTrials:rows.length,agentTrials,routeRange:[Math.min(...rows.map(x=>x.route)),Math.max(...rows.map(x=>x.route))],rows};
 console.log(JSON.stringify(result,null,2))})().catch(e=>{console.error(e);process.exitCode=1})
