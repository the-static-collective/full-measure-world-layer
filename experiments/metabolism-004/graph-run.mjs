import {readFileSync} from 'node:fs';
import {execute} from './inspected.mjs';
const raw=readFileSync(0);
if(raw.length>65536) throw Error('INPUT_TOO_LARGE');
const inpt=JSON.parse(raw);
const exact=(v,keys)=>v && typeof v==='object' && !Array.isArray(v) && Object.keys(v).sort().join('|')===keys.sort().join('|');
if(!exact(inpt,['schema','world','roles'])||inpt.schema!=='metabolism.synthetic-graph/v0'||!exact(inpt.roles,['owner','actor','target'])) throw Error('UNKNOWN_INPUT_GRAMMAR');
const result=execute({world:inpt.world,roles:inpt.roles});
console.log(JSON.stringify({schema:'metabolism.synthetic-graph-result/v0',classification:'SYNTHETIC_PROPOSAL_NOT_AUTHORITY',result}));
