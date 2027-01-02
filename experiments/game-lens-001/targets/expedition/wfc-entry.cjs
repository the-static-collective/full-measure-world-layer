// Runtime-only bridge to the published WFC port. Original pattern, not evidence.
const {OverlappingModel}=require('wavefunctioncollapse');
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function generate(seed,width=18,height=10){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||width<4||height<4||width>32||height>32)throw Error('Invalid bounded terrain request');
 const palette=[[12,28,42,255],[28,58,71,255],[36,91,96,255],[195,145,73,255]], grid=[[0,0,1,0],[0,2,1,0],[1,1,3,1],[0,0,1,0]],data=Uint8Array.from(grid.flatMap(row=>row.flatMap(i=>palette[i])));
 for(let i=0;i<4;i++){let m=new OverlappingModel(data,4,4,2,width,height,true,false,8);if(m.iterate(width*height+1,rng((seed+i)>>>0))&&m.isGenerationComplete())return {width,height,seed,attempt:i,pixels:Array.from(m.graphics())}}
 return {width,height,seed,pixels:null,attempt:4}
}
module.exports={generate};
