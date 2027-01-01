#!/usr/bin/env node
/* Deterministic, offline campaign compiler. stdout JSON only. */
const fs=require('node:fs'),G=require('./src/lens'),C=require('./src/campaign');
async function main(){const [packetPath,recipePath,seed,budget]=process.argv.slice(2);if(!packetPath)throw Error('Usage: node campaign_cli.cjs WORLD [RECIPE|-] [SEED BUDGET]');let p=JSON.parse(fs.readFileSync(packetPath,'utf8'));await G.validate(p);let r=recipePath&&recipePath!=='-'?JSON.parse(fs.readFileSync(recipePath,'utf8')):await C.starter();await C.validate(r);
let search=seed!==undefined?await C.search(p,r,Number(seed),Number(budget||48)):null;if(search)r=search.recipe;
let witness=C.plan(p,r);process.stdout.write(JSON.stringify({recipe:r,witness,expected:C.replay(p,r,witness.events),search:search?{budget:search.budget,witnesses:search.witnesses,unique:search.unique,seed:search.seed}:null},null,2)+'\n')}
main().catch(e=>{console.error(e.message);process.exit(2)});
