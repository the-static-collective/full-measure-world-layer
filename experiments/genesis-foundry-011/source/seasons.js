/* Separate bounded fiction laboratory, not the compiled game ledger. */
(function(root){'use strict';
const node=typeof module==='object'&&module.exports,P=node?require('../vendor/instruments.cjs'):root.GenesisPackages,G=node?require('./genesis'):root.Genesis,F=node?require('../parent/WORLD-FORGE-010/src/core'):root.ForgeCore;
const need=(v,m)=>{if(!v)throw Error(m)};
async function simulate(ctx,turns=8){
 G.fresh(ctx);need(Number.isInteger(turns)&&turns>=1&&turns<=12,'Choose 1–12 seasons');
 let cap=ctx.capsule,g=new P.UndirectedGraph();cap.geography.sites.forEach(s=>g.addNode(s.id));cap.geography.roads.forEach(e=>g.addEdge(e.a,e.b,{weight:e.weight}));
 const r=G.random(cap.spec.seed,'seasons'),state=cap.ecology.stocks.map(st=>({resource:st.resource,site:st.site,cache:st.initial,sourceReserve:st.reserve+st.cost*3,consumed:0,unmet:0,initial:st.initial+st.reserve+st.cost*3}));
 let history=[],healthy=0;
 for(let i=0;i<turns;i++){
  let flows=[],served=true;
  for(const s of state){
   const cap0=cap.ecology.stocks.find(x=>x.resource===s.resource),path=P.shortestPath(g,s.site,cap.ecology.repairSite,'weight')||[s.site];
   let dist=0;for(let k=1;k<path.length;k++)dist+=g.getEdgeAttribute(path[k-1],path[k],'weight');
   const input=Math.min(s.sourceReserve,Math.floor(r()*3)+(cap.spec.climate==='wet'?1:0)),demand=1+Math.floor(r()*Math.max(1,cap0.cost)),transportCapacity=Math.max(1,4-Math.floor(dist/160)),delivery=Math.min(s.cache+input,demand,transportCapacity);
   s.sourceReserve-=input;s.cache+=input-delivery;s.consumed+=delivery;s.unmet+=demand-delivery;
   need(s.initial===s.sourceReserve+s.cache+s.consumed,'Season material accounting failure');if(delivery<demand)served=false;
   flows.push({resource:s.resource,input,demand,delivered:delivery,unmet:demand-delivery,path,transportCapacity,cache:s.cache,sourceReserve:s.sourceReserve,consumed:s.consumed})
  }
  if(served)healthy++;history.push({season:i+1,flows,allNeedsMet:served})
 }
 const b={schema:'genesis.seasons/v1',world:cap.id,turns,history,resources:state,healthySeasons:healthy,scope:'Independent fictional seasonal transport rehearsal. Explicit finite outside reserve; no creation of material, no change to journey.'};return{...b,id:'seasons:sha256:'+await F.digest(b)}
}
const api={simulate};if(node)module.exports=api;else root.GenesisSeasons=api
})(globalThis);
