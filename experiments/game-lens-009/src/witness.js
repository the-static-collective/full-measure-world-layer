/* Witness Foundry 009: exact pinned synthetic evidence, not stock or authority. */
(function(root){'use strict';
const N=typeof module==='object'&&module.exports,G=N?require('./lens'):root.GameLens,M=N?require('./multiverse'):root.LensMultiverse;
const need=(v,m)=>{if(!v)throw Error(m)},clone=x=>JSON.parse(JSON.stringify(x));
const exact=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===ks.slice().sort().join('|');
const freeze=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v};
const admitted=new WeakSet();
async function verify(incoming,pin){
 const b=clone(incoming);need(exact(b,['schema','profile','verification','provenance','report','worlds','recipe','id'])&&b.schema==='game-lens.evidence-capsule/v1'&&b.profile==='fruit011-jubilee001'&&b.verification==='NATIVE_REPLAY_SYNTHETIC','Only exact synthetic witness capsule');
 need(pin?.schema==='game-lens.witness-pin/v1'&&pin.profile===b.profile&&b.id===pin.capsule,'Unrecognized witness pin (not independently replayed)');
 const body={...b};delete body.id;need(b.id==='witness:sha256:'+await G.digest(body),'Witness capsule digest mismatch');
 const r=b.report.result,p=b.provenance,mat=r.materials,c=r.candidates;
 need(exact(b.report,['checks','result','recordId'])&&b.report.checks===18&&b.report.recordId===pin.recordId,'Native SOLE record pin');
 need(p.receiptSha256===pin.receiptSha256&&p.proofSha256===pin.proofSha256&&p.nativeResult===pin.nativeResult&&p.recordId===pin.recordId&&r.proof===pin.proofSha256&&r.nativeResult===pin.nativeResult,'Native receipt / proof mismatch');
 need(r.mode==='SYNTHETIC_RESEARCH'&&r.authority==='none'&&r.disposition==='HOLD_PROPOSAL_ONLY'&&r.verifiedFixture===true,'Not permitted as a real-world receipt');
 need(mat.incoming===9600&&mat.stock===9000&&mat.residual===600&&mat.released===0&&mat.incoming===mat.stock+mat.residual+mat.released,'Mass gate mismatch');
 need(c.length===3&&new Set(c.map(x=>x.id)).size===3&&c[0].id===r.sourceBirth&&c[0].role==='reusable-instrument'&&c[0].grams===4200&&c[0].status==='HELD_FIXTURE'&&c.slice(1).every(x=>x.role==='productive-output'&&x.status==='HOLD_CUSTODY_ADMISSION'&&x.parents.length===1&&x.parents[0]===c[0].id&&/^[0-9a-f]{64}$/.test(x.certificate))&&c.reduce((n,x)=>n+x.grams,0)===mat.stock,'Ancestry or held state mismatch');
 need(['actualInventoryAdded','actualSettlementCents','actualPeopleFed'].every(k=>r[k]===0)&&r.holon.claims===0&&r.holon.lots===0&&r.holon.obligations===0&&r.holon.realSettlement===false,'No real issuance');
 need(exact(b.worlds,['w1','w2'])&&b.worlds.w1.packet_id===pin.worlds.w1&&b.worlds.w2.packet_id===pin.worlds.w2&&b.recipe.id===pin.recipe,'World or recipe binding mismatch');
 for(const [seat,packet] of Object.entries(b.worlds)){await G.validate(packet);need(packet.extensions.evidence_profile===b.profile&&packet.extensions.scope==='SYNTHETIC_RESEARCH'&&packet.extensions.authority==='none'&&packet.extensions.proof_sha256===r.proof&&packet.extensions.disposition==='HOLD_PROPOSAL_ONLY','Unsafe projection')}
 const play=await M.admit(b.recipe,b.worlds),plan=M.plan(play);need(plan.status==='PLAYABLE_WITNESS'&&plan.events.length===6,'Invalid six-mark expedition');
 const ctx=freeze({bundle:b,play,plan});admitted.add(ctx);return ctx;
}
function context(ctx){need(admitted.has(ctx),'Verify the exact witness before review');return ctx}
const gates=['Recover and independently verify the exact birth certificate and original source identity.','Specify a distinct destination custody constitution and its consent / independent witness requirements.','Do not infer a held child is admitted; use a separately qualified, succession-aware native custody admission proof.','For actual materials, obtain a willing steward, physical inspection, consent, and separately confirmed field receipt.'];
async function proposal(ctx,id){
 const r=context(ctx).bundle.report.result,x=r.candidates.find(c=>c.id===id&&c.status==='HOLD_CUSTODY_ADMISSION');
 need(x,'Only held newborn products may receive this proposal');
 const b={schema:'game-lens.custody-review-proposal/v1',mode:'SYNTHETIC_REVIEW',authority:'none',disposition:'PROPOSAL_ONLY',capsule:ctx.bundle.id,proof:r.proof,nativeRecord:ctx.bundle.report.recordId,candidate:{id:x.id,kind:x.kind,grams:x.grams,certificate:x.certificate,parents:clone(x.parents),status:x.status},requires:gates.slice(),actualInventoryAdded:0,actualSettlementCents:0,actualPeopleFed:0};
 return {...b,id:'review:sha256:'+await G.digest(b)}
}
async function verifyProposal(ctx,p){need(p?.candidate?.id,'Missing candidate');let expected=await proposal(ctx,p.candidate.id);need(JSON.stringify(expected)===JSON.stringify(p),'Review proposal differs from its exact source; no authority granted');return p}
function guildWorld(ctx){
 const b=context(ctx).bundle,r=b.report.result;
 const q=(id,title,kind,skill,requires,goal,acceptance,effort)=>({id,district:'fruit',title,kind,skill,requires,goal,acceptance,effort});
 return {schema:'reclamation.guild-world/v1',title:'Fruit Crossing · witness hunt',mission:'Synthetic local replay and proposal review only. Human field evidence never follows automatically.',districts:[{id:'fruit',title:'The Migrating Jig',place:'Synthetic native fixture',description:'Read-only review of the original evidence.'}],context:[{kind:'PROPOSAL',claim:'Pinned synthetic native proof; no live stock, custody, financial rights or delivery.',source:b.id},{kind:'PROPOSAL',claim:'Exact source receipt: '+b.report.recordId,source:'sha256:'+r.proof}],quests:[
 q('fruit-replay','The Traveling Jig','compute','smith',[],'Reconstruct original native Fruit 011 and Jubilee crossing in an isolated directory.','Exact source archive/proof pins; native output reproduces the archived receipt.',3),
 q('fruit-refusal','The False Harvest','compute','warden',['fruit-replay'],'Verify projected worlds and refuse a forged witness capsule.','Six inspection marks remain separate; changed claims and recomputed unpinned capsule refused.',3),
 ...r.candidates.slice(1).map(x=>q(x.kind+'-review','Review held '+x.kind,'research','scout',['fruit-refusal'],'Prepare an independent custody admission review for '+x.id+'.','Exact birth certificate and parent, PROPOSAL_ONLY; no new custody or stock.',2)),
 q('fruit-field','The Living Workshop','human','steward',['pouch-review','pad-review'],'Optional field acceptance: seek a willing workshop and a real independently observed sample.','Actual observation, consent and qualified independent confirmation; never infer from fixture.',1)
 ]};
}
const api={verify,proposal,verifyProposal,guildWorld};if(N)module.exports=api;else root.LensWitness=api;
})(globalThis);
