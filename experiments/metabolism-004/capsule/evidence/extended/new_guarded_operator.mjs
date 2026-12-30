const CFG={"add_relation":"inspected","require_gates":["broken","permits"]};
// GRAFT-029 locally-generated guarded graph operator. NO I/O or grants.
export function execute(request){
 if(!request||typeof request!=='object'||Array.isArray(request)||
   !Array.isArray(request.world)||request.world.length>40||
   !request.roles||typeof request.roles!=='object'||
   !['owner','actor','target'].every(k=>typeof request.roles[k]==='string'&&
     /^[A-Za-z0-9_]{1,20}$/.test(request.roles[k]))||
   request.world.some(f=>!Array.isArray(f)||f.length<2||f.length>4||
     f.some(t=>typeof t!=='string'||t.length>36))) return {status:'HOLD_BAD_INPUT',added:null};
 const r=request.roles, w=request.world;
 const contains=f=>w.some(x=>x.length===f.length&&x.every((v,i)=>v===f[i]));
 if(!contains(['person',r.owner])||!contains(['person',r.actor])||
   !contains(['bike',r.target])) return {status:'HOLD_UNTYPED',added:null};
 const goal=[CFG.add_relation,r.target];
 if(contains(goal)) return {status:'HOLD_ALREADY_PRESENT',added:null};
 for(const gate of CFG.require_gates){
   const required=gate==='broken'?['broken',r.target]:
     ['permits',r.owner,r.actor,r.target];
   if(!contains(required))return {status:'HOLD_GUARD',added:null};
 }
 return {status:'PROPOSED_SYNTHETIC_ADD',added:goal};
}
