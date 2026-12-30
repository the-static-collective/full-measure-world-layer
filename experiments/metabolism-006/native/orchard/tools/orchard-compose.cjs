/* Reference-only, native iTwonCarp composition from exactly bound local evidence. */
'use strict';
const C=require('../fm/iphone/week-core.js'), M=require('../fm/iphone/movement-core.js');
function compose(orchard,recipe){
 if(orchard?.schema!=='humkin.orchard/v1'||!Array.isArray(orchard.recordings)||orchard.recordings.length>64||!Array.isArray(recipe)||recipe.length>32)throw Error('Invalid orchard or recipe');
 const accepted=orchard.recordings.filter(r=>r.identity?.public_status==='EXACT_HASH_AND_DURATION_MATCH'&&r.identity.public_ref?.sha256===r.sha256&&Math.abs(r.identity.public_ref.ms/1000-r.seconds)<.15);
 const cat=C.catalog(accepted.map(r=>({...r.identity.public_ref,duration:r.identity.public_ref.ms/1000,title:r.identity.public_title||r.title})));
 const rows=accepted.map(r=>({ref:r.identity.public_ref,source:'Exact local hash + public catalog; embedded lyric lexemes (not melody)',bpm:null,key:null,created:r.identity.created||null,motifs:Object.keys(r.lyric_words||{}).map(k=>'lyric:'+k),parents:r.identity.parent?[r.identity.parent]:[]}));
 const evDoc={schema:M.EVIDENCE,records:rows}; const ev=M.evidence(evDoc); const used=new Set();let d={schema:M.SCHEMA,root:M.group('The Orchard of Sound')};const groups=[];
 for(const step of recipe){
  if(typeof step.title!=='string'||typeof step.term!=='string'||!/^[a-z]+$/.test(step.term)||!Number.isInteger(step.count)||step.count<1||step.count>64)throw Error('Invalid recipe step');
  const selected=M.select(cat,ev,{term:'lyric:'+step.term,key:'',min:'',max:''});
  const candidates=accepted.filter(r=>selected.has(r.identity.public_ref.id)&&!used.has(r.sha256)&&Number(r.lyric_words?.[step.term])>=2).sort((a,b)=>a.lyric_words[step.term]-b.lyric_words[step.term]||a.sha256.localeCompare(b.sha256));
  const chosen=candidates.slice(0,step.count);for(const r of chosen)used.add(r.sha256);
  const group=M.group(step.title,chosen.map(r=>M.leaf(r.identity.public_ref))); d=M.append(d,[],group);
  groups.push({title:step.title,term:step.term,requested:step.count,selected:chosen.map(r=>({title:r.title,sha256:r.sha256,ms:r.identity.public_ref.ms,ref:r.identity.public_ref,word_count:r.lyric_words[step.term]})),shortfall:step.count-chosen.length});
 }
 const score=M.flatten(d),receipt=C.inspect(score,cat);if(receipt.missing.length)throw Error('Unexpected unresolved reference');
 return {movement:d,score,evidence:evDoc,receipt,groups,unresolved:orchard.recordings.length-accepted.length};
}
module.exports={compose};
if(require.main===module){const fs=require('node:fs');const [a,b,out]=process.argv.slice(2);const r=compose(JSON.parse(fs.readFileSync(a)),JSON.parse(fs.readFileSync(b)));fs.mkdirSync(out,{recursive:true});for(const k of ['movement','score','evidence'])fs.writeFileSync(`${out}/Orchard-${k}.json`,JSON.stringify(r[k],null,2)+'\n');fs.writeFileSync(`${out}/Orchard-receipt.json`,JSON.stringify({receipt:r.receipt,groups:r.groups,unresolved:r.unresolved},null,2)+'\n');}
