// GRADUATION 004: exact source portable instrument runner. Local input only.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const root=dirname(fileURLToPath(import.meta.url));
const pin='8709332b6d8154e364f573b998f380278c8142b9';
const source=readFileSync(join(root,'instrument.ts'));
const gitBlob=createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex');
if(gitBlob!==pin)throw Error('SOURCE_PIN_MISMATCH');
const manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
if(manifest.schema!=='metabolism.instrument/v0'||manifest.instrument!=='local-receipt-digest'||manifest.sourceCommit!=='23383c60cdb194ebb210fe538a2709e9f2a38c07'||manifest.sourceBlob!==pin||manifest.sourceSha256!==createHash('sha256').update(source).digest('hex')||manifest.authority!=='none')throw Error('MANIFEST_MISMATCH');
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|');
const string=(x,max)=>typeof x==='string'&&x.length>0&&x.length<=max;
const raw=readFileSync(0,{encoding:'utf8'});
if(Buffer.byteLength(raw)>65536)throw Error('INPUT_TOO_LARGE');
const input=JSON.parse(raw);
if(!exact(input,['schema','changes'])||input.schema!=='metabolism.receipt-projection/v0'||!Array.isArray(input.changes)||input.changes.length>128)throw Error('INVALID_INPUT');
for(const item of input.changes){
 if(!exact(item,['id','sequence','title','actorName','details','sourceRef'])||!string(item.id,128)||!Number.isSafeInteger(item.sequence)||item.sequence<0||!string(item.title,512)||!string(item.actorName,128)||typeof item.details!=='string'||item.details.length>2048||!exact(item.sourceRef,['eventId','openable','display'])||!string(item.sourceRef.eventId,128)||typeof item.sourceRef.openable!=='boolean'||!['available','redacted','unavailable'].includes(item.sourceRef.display))throw Error('INVALID_PROJECTED_RECEIPT');
}
const {localReceiptDigest}=await import('./instrument.ts');
const result=localReceiptDigest(input.changes);
process.stdout.write(JSON.stringify({schema:'metabolism.instrument-result/v0',sourceBlob:pin,classification:'LOCAL_PROJECTION_NOT_AUTHORITY',result})+'\n');
