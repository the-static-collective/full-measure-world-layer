(function(root){'use strict';
const node=typeof module==='object'&&module.exports,G=node?require('./genesis'):root.Genesis,C=node?require('../parent/WORLD-FORGE-010/src/compiler'):root.ForgeCompiler;
async function compile(cap,target,pack,profile){
 let c=await G.admit(cap),r=await C.compile(c.capsule.project,target,pack,profile||{physics:'none',seed:c.capsule.spec.seed});
 const markup='<section style="padding:12px 0"><h2 style="font-size:18px;margin:0 0 8px">Generated geography</h2><canvas id="genesis-map" aria-label="Map of the generated world" style="width:100%;height:auto;display:block;border-radius:8px"></canvas><p id="genesis-proof" class="muted">Admitting seed capsule…</p><div id="genesis-eco" style="overflow-x:auto"></div><button id="genesis-export" type="button">Export exact Genesis capsule</button></section><style>#genesis-eco table{border-collapse:collapse;width:100%;font-size:12px;margin:0 0 10px}#genesis-eco td,#genesis-eco th{padding:5px 3px;text-align:left;border-bottom:1px solid #39555c}</style>';
 if(r.html.split('<div id="stage"></div>').length!==2||r.html.split('</body></html>').length!==2)throw Error('Exact parent compiler shell changed');
 const scripts=['vendor/instruments.js','source/genesis.js','source/cartography.js'].map(x=>C.script(pack.genesis[x])).join('')+C.script('window.GENESIS_CAPSULE='+JSON.stringify(c.capsule)+';')+C.script(pack.genesis['source/cartridge-overlay.js']);
 return {...r,html:r.html.replace('<div id="stage"></div>','<div id="stage"></div>'+markup).replace('</body></html>',()=>scripts+'</body></html>'),capsule:c.capsule.id}
}
const api={compile};if(node)module.exports=api;else root.GenesisCompiler=api
})(globalThis);
