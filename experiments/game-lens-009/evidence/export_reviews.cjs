const fs=require('node:fs'),path=require('node:path'),W=require('../src/witness');
(async()=>{
 const dir=process.argv[2],load=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8')),out=(n,x)=>fs.writeFileSync(path.join(dir,n),JSON.stringify(x,null,2)+'\n');
 const ctx=await W.verify(load('FRUIT-WITNESS-CAPSULE.json'),load('WITNESS-PIN.json'));
 for(const x of ctx.bundle.report.result.candidates.slice(1))out(x.kind.toUpperCase()+'-CUSTODY-REVIEW.json',await W.proposal(ctx,x.id));
 out('FRUIT-WITNESS-GUILD.json',W.guildWorld(ctx));
 console.log('Two held review proposals and an unclaimed native Guild board exported');
})().catch(e=>{console.error(e);process.exit(1)});
