/* The Reclamation 001 - local campaign, not project authority. */
(function(root){
'use strict';
const stages=['Discovered','Understood','Prepared','Installed','Operational','Productive','Regenerative'];
const fields=['Habitation','Provision','Formation','Mobility','Engineering','Culture','Institutions','Land','Restoration'];
const quests=[
['dogs','Feed the pack','Provision','daily',5,'Feed according to their established schedule; check fresh water.','Set out the next feeding supplies safely.'],
['dogs-later','Pack care / later check','Provision','daily',5,'Check water and provide any later feeding due under the animals’ established schedule. Avoid duplicate feeding.','Leave clean bowls and supplies ready.'],
['litter','Tend the litter','Provision','daily',5,'Scoop the litter and dispose of waste.','Return scoop and supplies to their place.'],
['floor','Five-minute floor','Habitation','daily',5,'Vacuum one small area for five minutes.','Empty if needed; return the usable vacuum to its station.'],
['water','Check water reserve','Provision','daily',3,'Check safe drinking water for yourself and animals; plan replenishment if needed.','Keep containers clean and accessible.'],
['warm','Check the warm zone','Habitation','daily',3,'Check actual warmth, drafts and safe electrical setup. If shelter is unsafe, prioritize a safer place.','Keep exits clear; portable heaters off while asleep or unattended.'],
['rest','A moment of recovery','Formation','daily',5,'Choose rest, prayer, quiet or a short walk as appropriate.','No performance requirement.'],
['mail','One correspondence','Restoration','repeat',10,'Choose one call or letter. Prepare the next concrete step.','Keep a private return point; do not store sensitive sensitive details here.'],
['window','Seal one draft','Habitation','repeat',15,'Identify one draft and make a safe reversible improvement. Preserve ventilation and exits.','Return tools and note what changed.'],
['pantry','Supply run / pantry','Provision','repeat',15,'Inventory available food or prepare for a food shelf visit.','Make the next meal easier.'],
['yard','Survey the yard','Land','repeat',10,'Identify one usable material or enclosure improvement. Check hazards and permission.','Keep a safe candidate inventory.'],
['bus','Plan a journey','Mobility','once',10,'Review a possible route and safe transport options.','Preserve the next planning question.'],
['land','Tend one place','Land','repeat',10,'Identify one lawful and reversible stewardship task. Verify permission before acting.','Keep a safe next step.'],
['node','Wake one computer','Engineering','repeat',15,'Inventory or safely test one computer; verify power and environment first.','Record what actually works.'],
['radio','Send a signal','Culture','repeat',15,'Choose one creative programming, music or distribution action.','Leave a usable next production step.'],
['video','Forge a video','Culture','repeat',15,'Use an available video tool for one bounded production step.','Preserve output and review status.'],
['coop','Common table','Institutions','repeat',10,'Make one agreed contribution or prepare a membership-related question.','Respect other organizations and commitments.'],
['charter','Institution crafting','Institutions','repeat',15,'Recover or review one cooperative formation question.','Distinguish proposal from adopted instrument.'],
['archive','Archive of witness','Restoration','repeat',10,'Preserve or organize one record privately, or identify a question for qualified review.','Keep original records separate; no sensitive details in this game.']
].map(([id,title,field,repeat,minutes,action,ready])=>({id,title,field,repeat,minutes,action,ready}));
const tech=[["toaster", "Video workshop", "Culture", 0, "Unverified example; record an observation to advance.", ""], ["humkin", "Audio workshop", "Culture", 0, "Unverified example; record an observation to advance.", ""], ["fileport", "File archive", "Engineering", 0, "Unverified example; record an observation to advance.", ""], ["library", "Reading room", "Engineering", 0, "Unverified example; record an observation to advance.", ""], ["workbench", "Local workshop", "Engineering", 0, "Unverified example; record an observation to advance.", ""], ["gro", "Field observation", "Land", 0, "Unverified example; record an observation to advance.", ""], ["dvote", "Daily reflection", "Formation", 0, "Unverified example; record an observation to advance.", ""], ["full", "World journal", "Formation", 0, "Unverified example; record an observation to advance.", ""], ["mirage", "Stewardship plot", "Land", 0, "Unverified example; record an observation to advance.", ""], ["common", "Shared table", "Institutions", 0, "Unverified example; record an observation to advance.", ""], ["jubilee", "Resource exchange", "Provision", 0, "Unverified example; record an observation to advance.", ""], ["cooptech", "Cooperative learning", "Institutions", 0, "Unverified example; record an observation to advance.", ""], ["vacuum", "Cleaning station", "Habitation", 0, "Unverified example; record an observation to advance.", ""], ["busrepair", "Journey planning", "Mobility", 0, "Unverified example; record an observation to advance.", ""]].map(([id,title,field,stage,evidence,url])=>({id,title,field,stage,evidence,url}));
const resources=[['water','Drinking water','gal'],['food','Food reserve','days (estimate)'],['cash','Available cash','USD'],['temp','Occupied-space temperature','°F'],['time','Available time','min'],['energy','Available energy','self-described'],['power','Electricity','status'],['heat','Heating','status'],['animals','Animal supplies','status']].map(([id,title,unit])=>({id,title,unit}));
const places=[['Home','Habitation'],['Workshop','Engineering'],['Garden','Land'],['Community','Provisioning'],['Studio','Culture']];
const recipes=[{title:'Ready floor',needs:['Accessible usable vacuum','Five minutes'],out:'A cleaner area and a prepared next run',quest:'floor'},{title:'Pantry to meal',needs:['Available food','Safe cooking and water'],out:'One meal; reusable recipe',quest:'pantry'},{title:'Draft to warmth',needs:['Safe materials','Identified draft','Ventilation and exits preserved'],out:'A bounded shelter improvement',quest:'window'},{title:'Song to video',needs:['Rights-cleared song','Working video tool','Review and release decision'],out:'One reviewed cultural artifact',quest:'video'},{title:'Dormant computer to node',needs:['Safe power','Hardware','Operating environment'],out:'One verified service',quest:'node'},{title:'Participation to institution',needs:['Voluntary agreement','Defined contribution','Consent'],out:'One useful contribution, not automatic membership',quest:'coop'},{title:'Records to next action',needs:['Private originals','Specific question','Appropriate review'],out:'One bounded administrative step',quest:'mail'}];
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s));
const str=(v,max=500)=>typeof v==='string'&&v.length<=max;
const newState=()=>({schema:1,events:[]});
function project(s,today=day()){
 const p={quests:Object.fromEntries(quests.map(q=>[q.id,{...q}])),tech:Object.fromEntries(tech.map(t=>[t.id,{...t}])),resources:{},focus:null,held:{},done:{},receipts:[],ready:{},orientation:null};
 for(const e of s.events){const d=e.data;switch(e.type){
 case 'add':p.quests[d.id]={...d};break;
 case 'focus':p.focus=d.id;delete p.held[d.id];break;
 case 'hold':p.held[d.id]=d.note;p.focus=null;break;
 case 'release':p.focus=null;break;
 case 'complete':p.done[d.id]=e.day;p.ready[d.id]=d.ready;p.focus=null;delete p.held[d.id];p.receipts.push(e);break;
 case 'resource':p.resources[d.id]={value:d.value,day:e.day,at:e.at};break;
 case 'advance':p.tech[d.id]={...p.tech[d.id],stage:d.stage,evidence:d.note};p.receipts.push(e);break;
 case 'orient':p.orientation={...d,day:e.day};break;
 }}
 p.available=Object.values(p.quests).filter(q=>q.repeat==='repeat'||(q.repeat==='daily'?p.done[q.id]!==today:!p.done[q.id]));p.doors=[];
 if(p.ready.floor===true)p.doors.push({title:'Prepared floor circuit',note:'The last floor run was reported ready. Re-enter without a setup quest.',quest:'floor'});
 if(p.tech.toaster.stage>=4)p.doors.push({title:'Video forge available',note:'Video workshop is reported operational. Check prerequisites before producing.',quest:'video'});
 if(p.tech.humkin.stage>=4)p.doors.push({title:'Broadcast workshop available',note:'Audio workshop is reported operational. Choose a bounded programming or distribution step.',quest:'radio'});
 if(p.tech.workbench.stage>=4)p.doors.push({title:'Node workshop available',note:'Local workshop is reported operational. Use it to inspect a safely powered node.',quest:'node'});
 if(p.done.coop)p.doors.push({title:'Institutional learning',note:'A contribution was reported. Review what may lawfully inform your own cooperative.',quest:'charter'});
 return p;
}
function check(s,type,d,today){const p=project(s,today);if(!d||typeof d!=='object')throw Error('Invalid event data');const q=p.quests[d.id];const available=q&&p.available.some(x=>x.id===d.id);const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 switch(type){case 'add':need(str(d.id,100)&&!Object.hasOwn(p.quests,d.id)&&/^custom-[a-z0-9-]+$/.test(d.id)&&str(d.title,100)&&d.title.trim()&&fields.includes(d.field)&&['daily','once','repeat'].includes(d.repeat)&&Number.isInteger(d.minutes)&&d.minutes>=1&&d.minutes<=180&&str(d.action,500)&&d.action.trim()&&str(d.ready,500),'Invalid quest');break;
 case 'focus':need(available&&!p.focus,'Choose an available quest; hold or release the current one first.');break;
 case 'hold':need(q&&p.focus===d.id&&str(d.note,500),'No matching focus or invalid return note');break;
 case 'release':need(q&&p.focus===d.id,'No matching focus');break;
 case 'complete':need(available&&p.focus===d.id&&str(d.note,500)&&d.note.trim()&&typeof d.ready==='boolean','Record an actual result for the focused quest.');break;
 case 'resource':need(resources.some(r=>r.id===d.id)&&str(d.value,100)&&d.value.trim(),'Invalid observation');break;
 case 'advance':need(Object.hasOwn(p.tech,d.id)&&Number.isInteger(d.stage)&&d.stage>=0&&d.stage<stages.length&&d.stage!==p.tech[d.id].stage&&str(d.note,500)&&d.note.trim(),'A changed stage and evidence are required.');break;
 case 'orient':need(['low','steady','ample','unknown'].includes(d.capacity)&&str(d.note,500),'Invalid orientation');break;
 default:throw Error('Unknown event');}
}
function append(s,type,data,today=day(),at=new Date().toISOString()){if(!validDay(today)||!str(at,50)||isNaN(Date.parse(at)))throw Error('Invalid date');check(s,type,data,today);return {schema:1,events:[...s.events,{seq:s.events.length+1,type,day:today,at,data:{...data}}]};}
function validate(raw){if(!raw||raw.schema!==1||!Array.isArray(raw.events)||raw.events.length>20000)throw Error('Invalid save format');let s=newState();for(const e of raw.events){if(!e||e.seq!==s.events.length+1)throw Error('Invalid sequence');s=append(s,e.type,e.data,e.day,e.at);}return s;}
const api={stages,fields,quests,tech,resources,places,recipes,day,newState,project,append,validate};if(typeof module!=='undefined')module.exports=api;else root.Reclamation=api;
})(typeof globalThis!=='undefined'?globalThis:this);
