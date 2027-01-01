const MODE="move";
// Pure GRAFT-030 generated visual operator: finite pixel-grammar program.
export function execute(request){
 const fail=(status)=>({status,frame:null});
 if(!request||typeof request!=='object'||!Array.isArray(request.rows)||
    request.rows.length<3||request.rows.length>16||
    request.rows.some(r=>typeof r!=='string'||r.length!==request.rows[0].length||
      r.length<3||r.length>16||/[^.R#]/.test(r))||
    !Array.isArray(request.delta)||request.delta.length!==2||
    request.delta.some(n=>!Number.isInteger(n))||
    Math.abs(request.delta[0])+Math.abs(request.delta[1])!==1)
   return fail('HOLD_BAD_FRAME_OR_ACTION');
 const rows=request.rows, width=rows[0].length,height=rows.length;
 const red=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)
   if(rows[y][x]==='R')red.push([x,y]);
 if(red.length!==4)return fail('HOLD_NOT_ONE_2X2_OBJECT');
 const left=Math.min(...red.map(x=>x[0])), top=Math.min(...red.map(x=>x[1]));
 if(!red.every(([x,y])=>x>=left&&x<=left+1&&y>=top&&y<=top+1))
   return fail('HOLD_NOT_ONE_2X2_OBJECT');
 const [dx,dy]=request.delta;
 const destination=red.map(([x,y])=>[x+dx,y+dy]);
 if(destination.some(([x,y])=>x<0||y<0||x>=width||y>=height))
   return fail('HOLD_OUTSIDE_IMAGE');
 if(destination.some(([x,y])=>rows[y][x]==='#'))
   return fail('HOLD_OBSTACLE');
 let cells=rows.map(r=>r.split(''));
 if(MODE==='move'){
   for(const [x,y] of red)cells[y][x]='.';
   for(const [x,y] of destination)cells[y][x]='R';
 }else if(MODE==='copy'){
   for(const [x,y] of destination)cells[y][x]='R';
 }else if(MODE==='recolor'){
   for(const [x,y] of red)cells[y][x]='.';
   for(const [x,y] of destination)cells[y][x]='#';
 }else return fail('HOLD_UNKNOWN_GENERATED_MODE');
 return {status:'PROPOSED_FRAME',frame:cells.map(r=>r.join(''))};
}
