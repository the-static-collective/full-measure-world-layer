// METABOLISM 002 — one synthetic native donor crossing, not a production scheduler.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {encounter,dispose,assessReturn,scatter} from './kernel.mjs';
import catalog from './catalog.mjs';

const pins={
  plenty:'fa44f99ea82137808c248fe0747e599142d5429f',
  treasury:'e3783ed8a9a0c5ac731b9b560aea662bacd75bd9',
  staticOs:'0d460524d0db129a8cccb0661cb9f533f3e6793b',
  ghot:'cf2c1302a196a4b33d654971b9c45a7e80de9ed8'
};
const sha=x=>createHash('sha256').update(x).digest('hex');
const run=(program,args,opts={})=>execFileSync(program,args,{encoding:'utf8',timeout:90000,maxBuffer:4*1024*1024,...opts});
const root=resolve(process.argv[2]||'donors');
const donor=Object.fromEntries(Object.keys(pins).map(k=>[k,join(root,k)]));
for(const k of Object.keys(pins)){
  assert.equal(run('git',['-C',donor[k],'rev-parse','HEAD']).trim(),pins[k],k+' revision');
  assert.equal(run('git',['-C',donor[k],'status','--porcelain','--untracked-files=all']).trim(),'',k+' dirty checkout');
}
const scratch=mkdtempSync(join(tmpdir(),'metabolism-native-'));
try {
  const p=await import(pathToFileURL(join(donor.plenty,'src/lib/plentySpecimen/index.ts')).href);
  const f=await import(pathToFileURL(join(donor.plenty,'src/lib/plentySpecimen/fixtures.ts')).href);
  const input=f.createPowerCutSpecimen();
  const before=p.evaluatePlenty(input);
  assert.equal(before.viablePathCount,0);
  assert.equal(before.structurallyCompletePathCount,7);
  // Add a hypothetical separate body and communication surface, not new observed facts.
  const alt=JSON.parse(JSON.stringify(input));
  alt.particulars.push({particularRef:'particular:fixture:backup',kind:'power-source',sourceRefs:['synthetic:backup']},{particularRef:'particular:fixture:radio',kind:'communication-surface',sourceRefs:['synthetic:radio']});
  alt.capabilities.push({...input.capabilities[0],capabilityRef:'capability:fixture:backup',particularRef:'particular:fixture:backup',availability:'available',dependencyRefs:['dependency:fixture:backup'],sourceRefs:['synthetic:backup']},{...input.capabilities[1],capabilityRef:'capability:fixture:radio',particularRef:'particular:fixture:radio',dependencyRefs:['dependency:fixture:backup'],requiresCapabilityRefs:['capability:fixture:backup'],sourceRefs:['synthetic:radio']});
  alt.candidatePaths.push({pathRef:'path:fixture:backup',needRef:input.need.needRef,capabilityRefs:['capability:fixture:backup','capability:fixture:radio'],dependencyRefs:[],satisfiesCapabilityRequirement:true,constraintResults:[]});
  const after=p.evaluatePlenty(alt);
  assert.equal(after.viablePathCount,1);
  const denied=JSON.parse(JSON.stringify(alt));denied.capabilities.find(x=>x.capabilityRef==='capability:fixture:backup').authority='unauthorized';
  assert.equal(p.evaluatePlenty(denied).viablePathCount,0);

  // Explicit local fixture opt-in; decline cannot create a workspace.
  const session={enabled:true,adult:true,boundary:'natural-break',tags:['storage','recovery'],minutes:45,seen:[],sessionId:'native-fixture-002'};
  const offer=encounter(catalog,session);
  assert.equal(offer.questId,'portable-artifact');
  assert.equal(dispose(catalog,session,offer,'dismiss').receipt.workspace,null);
  const selected=dispose(catalog,session,offer,'explore');
  assert.equal(selected.receipt.workspace.execution,'NOT_GRANTED');
  // The operator starting this synthetic runner grants this fixed local action only.
  const proof=join(scratch,'proof.json');
  const native=JSON.parse(run('python3',[join(donor.treasury,'scripts/generate-native-crank-proof-009.py'),'--source-root',donor.staticOs,'--out',proof],{cwd:scratch,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}}));
  assert.equal(native.turn_count,1);
  assert.equal(native.source_commit,pins.staticOs);
  const bundle=JSON.parse(readFileSync(proof,'utf8'));
  const artifact=bundle.bundle.result.output.text;
  assert.equal(typeof artifact,'string');
  assert.equal(artifact,bundle.request.payload.text.toUpperCase());
  const expected=sha(artifact);
  const ghot=JSON.parse(run('python3',[join(donor.ghot,'ghot/reference_node.py'),'hash',artifact],{cwd:scratch,env:{...process.env,GHOT_HOME:join(scratch,'ghot'),PYTHONDONTWRITEBYTECODE:'1'}}));
  assert.equal(ghot.status,'ok');
  assert.equal(ghot.capability,'system.hash');
  assert.equal(ghot.output.sha256,expected);

  // Reuse native Treasury 009 rather than recreate its signed journal logic.
  const treasury=JSON.parse(run(process.execPath,[join(donor.treasury,'src/regenerative-demo-009.mjs'),proof],{cwd:scratch}));
  assert.equal(treasury.history.length,5);
  assert.deepEqual(treasury.history.map(x=>x.availableArtifactUnits),[0,0,0,0,1]);
  assert.deepEqual(treasury.history.map(x=>x.recipeCandidates),[0,0,0,0,1]);
  assert(treasury.history.every(x=>x.cashAvailable===false));
  assert.equal(treasury.financialReturnEstablished,false);

  // Portable artifact only; verify it after copying bytes into a fresh directory.
  const sourceDir=join(scratch,'source'), freshDir=join(scratch,'fresh');
  mkdirSync(sourceDir);mkdirSync(freshDir);
  const capsule={schema:'metabolism.artifact/v0',text:artifact,sha256:expected,authority:'none',sourceCommit:pins.staticOs};
  writeFileSync(join(sourceDir,'artifact.json'),JSON.stringify(capsule));
  const bytes=readFileSync(join(sourceDir,'artifact.json'));
  writeFileSync(join(freshDir,'artifact.json'),bytes,{flag:'wx'});
  rmSync(sourceDir,{recursive:true});
  const restored=JSON.parse(readFileSync(join(freshDir,'artifact.json'),'utf8'));
  assert.equal(sha(restored.text),restored.sha256);
  assert.equal(restored.sha256,expected);
  // No actual bills: a failed quality comparison must not turn into savings.
  const audit=assessReturn({dependency:'artifact-storage',baselineCents:100,afterCents:0,transitionCents:0,baselineDays:30,afterDays:30,serviceUnit:'artifact',baselineUnits:1,afterUnits:1,baselineQualityPass:true,afterQualityPass:false,evidenceRefs:['sha256:'+expected,'sha256:'+sha('synthetic-control')],reporter:'fixture-a',reviewer:'fixture-b',reviewDisposition:'reported-review',evidenceClass:'synthetic'});
  assert.equal(audit.state,'NOT_COMPARABLE');assert.equal(audit.verifiedSavings,null);
  const recruitment=scatter(catalog,offer.questId);
  assert.equal(recruitment.spendCents,0);assert.equal(recruitment.publication,'NOT_SENT');
  console.log(JSON.stringify({schema:'metabolism.native-crossing/v0',evidence:'SYNTHETIC_NATIVE_EXECUTION',pins,plenty:{before:before.viablePathCount,after:after.viablePathCount,denied:0},quest:offer.questId,staticOsTurns:1,ghotHashMatched:true,treasuryPhases:treasury.history.map(x=>({phase:x.phase,availableArtifactUnits:x.availableArtifactUnits,recipeCandidates:x.recipeCandidates})),restoredArtifactSha256:expected,audit,recruitment:{publication:recruitment.publication,spendCents:0},authority:'none',realSavingsEstablished:false},null,2));
}finally{rmSync(scratch,{recursive:true,force:true})}
