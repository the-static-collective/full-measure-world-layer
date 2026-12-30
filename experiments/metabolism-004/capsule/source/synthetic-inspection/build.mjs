// Fixed local build step; byte-preserving packing, not arbitrary synthesis.
import {readFileSync,writeFileSync} from 'node:fs';
const spec=JSON.parse(readFileSync('package-input.json','utf8'));
const allowed=new Map([['local-receipt-digest',['run.mjs','instrument.ts','manifest.json','TEACHME.json','USEME.md']],['synthetic-inspection',['run.mjs','inspected.mjs','TEACHME.json','USEME.md','review.json']]]);
const names=allowed.get(spec.app);
if(!names||JSON.stringify(names)!==JSON.stringify(spec.files))throw Error('INVALID_FIXED_PACKAGE');
const files=Object.fromEntries(names.map(n=>[n,readFileSync(n).toString('base64')]));
writeFileSync('INSTRUMENT.json',JSON.stringify({schema:'metabolism.checked-instrument/v0',app:spec.app,files})+'\n');
