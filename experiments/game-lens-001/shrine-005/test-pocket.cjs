const fs=require('fs'),assert=require('node:assert/strict'),test=require('node:test');
const {JSDOM,VirtualConsole}=require(process.env.JSDOM_PATH||'jsdom');
const crypto=require('node:crypto').webcrypto;
const {execFileSync}=require('node:child_process');
const tmp=fs.mkdtempSync(require('node:os').tmpdir()+'/pocket-test-');
function boot(html){
 let errors=[],downloads=[],entries=new Map(),vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
 let d=new JSDOM(html,{url:'https://offline.local/',runScripts:'dangerously',virtualConsole:vc,beforeParse(w){Object.defineProperty(w.crypto,'subtle',{value:crypto.subtle});w.TextEncoder=TextEncoder;w.Blob=Blob;w.URL.createObjectURL=b=>{let url='blob:local/'+entries.size;entries.set(url,b);return url};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=function(){downloads.push({name:this.download,blob:entries.get(this.href)})}}});
 return {d,w:d.window,doc:d.window.document,errors,downloads};
}
async function until(a,s){for(let i=0;i<100;i++){if(a.doc.querySelector('#shrine-app').textContent.includes(s))return;await new Promise(r=>setTimeout(r,30))}throw Error('Missing '+s+' '+a.doc.querySelector('#shrine-app').textContent.slice(0,500)+' '+a.errors.join(' '))}
function click(a,s){let b=[...a.doc.querySelectorAll('#shrine-app button')].find(n=>n.textContent===s);assert.ok(b,s);b.click()}
async function waitDownload(a,n){for(let i=0;i<100;i++){if(a.downloads.length>=n)return a.downloads[n-1];await new Promise(r=>setTimeout(r,30))}throw Error('Missing download')}
test('browser generation, actual HTML descendant, independent browser profile then native receipt',async()=>{
 let a=boot(fs.readFileSync('POCKET-SHRINE-005.html','utf8'));await until(a,'GENERATION 0');click(a,'Grow descendant');await until(a,'GENERATION 1');click(a,'Download descendant HTML');let first=await waitDownload(a,1);let html=await first.blob.text();assert.ok(html.includes('reclaimed-timber'));a.d.window.close();
 let b=boot(html);await until(b,'GENERATION 1');let selects=b.doc.querySelectorAll('#shrine-app select');selects[0].value='cedar-offcut';selects[1].value='windows';click(b,'Grow descendant');await until(b,'GENERATION 2');click(b,'Download lineage JSON');let f=await waitDownload(b,1),s=JSON.parse(await f.blob.text());
 assert.equal(s.chain.length,2);assert.equal(s.chain[1].target,'windows');fs.writeFileSync(tmp+'/browser.json',JSON.stringify(s));
 execFileSync(process.execPath,['shrine.mjs','verify',tmp+'/browser.json',tmp+'/verified.json']);let v=JSON.parse(fs.readFileSync(tmp+'/verified.json'));assert.equal(v.native.length,2);assert.equal(v.native[1].descendantId,s.chain[1].id);assert.equal(v.actualPhysicalOutput,0);
 // Native-generated 2nd generation enters independent browser context, then grows third.
 let c=boot(fs.readFileSync('G2.html','utf8'));await until(c,'GENERATION 2');click(c,'Grow descendant');await until(c,'GENERATION 3');click(c,'Download descendant HTML');let g=await waitDownload(c,1);let d=boot(await g.blob.text());await until(d,'GENERATION 3');
 assert.deepEqual(b.errors,[]);assert.deepEqual(c.errors,[]);assert.deepEqual(d.errors,[]);for(let x of [b,c,d])x.d.window.close();
});
test('altered chain refused before controls, embedded multiverse launcher exports portable shrine instead of whole multiverse',async()=>{
 let seed=JSON.parse(fs.readFileSync('G2.json'));seed.chain[0].planDigest='sha256:'+'0'.repeat(64);
 let html=fs.readFileSync('POCKET-SHRINE-005.html','utf8').replace(/(<script id="shrine-seed" type="application\/json">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+JSON.stringify(seed)+b);
 let a=boot(html);await until(a,'SHRINE REFUSED');assert.equal(a.doc.querySelectorAll('#shrine-app button').length,0);a.d.window.close();
 let b=boot(fs.readFileSync('GAME-LENS-005.html','utf8'));await until(b,'GENERATION 0');click(b,'Grow descendant');await until(b,'GENERATION 1');click(b,'Download descendant HTML');let f=await waitDownload(b,1);let c=boot(await f.blob.text());await until(c,'GENERATION 1');assert.equal(c.doc.querySelector('#lens'),null);b.d.window.close();c.d.window.close();
});
