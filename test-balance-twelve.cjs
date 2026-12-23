'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),C=require('./test-constellation.cjs'),CA=ConstellationAction;
const modes=['casual','normal','expert'],rows=[];
function play(k,s,mode){return C.run(k,s-1,mode)}
function click(g,x,y){g.pointer('down',x,y,1);g.pointer('up',x,y,1)}
function advance(g,n=20000,fn=()=>{},dt=.02){for(let i=0;i<n&&!g.done;i++){fn(g);g.update(dt)}}
function shoot(g,open=true){let wait=0;while(g.target.ward&&((g.wardOpen(g.time+1)!==open)||g.wardRemaining(g.time+1)<.045)&&wait++<300)g.update(.02);A.ok(wait<300);if(g.arrowType!==g.target.seal)g.action('arrow');let p=g.targetAt(g.time+1);click(g,p.x,p.y);g.action('fire');for(let i=0;i<90&&g.shot;i++)g.update(.02)}
for(let s=4;s<=6;s++)for(let mode of modes){
 let x=play('archery',s,mode),g=x.g;while(!g.target.ward){shoot(g,true);A.ok(!g.done)}
 const before=g.hits;shoot(g,false);A.equal(g.hits,before);A.equal(g.wardBlocks,1);A.equal(g.missed,1);
 C.solve.archery(g);A.ok(x.result.ok);A.ok(g.wardHits>0);rows.push({game:'archery',stage:s,mode,blockedByWard:g.wardBlocks,wardHits:g.wardHits,bulls:g.bull,won:x.result.ok});
}
for(let s=4;s<=6;s++)for(let mode of modes){
 let x=play('shield',s,mode),g=x.g,deliberate=false,repair=false;advance(g,20000,g=>{
  let m=g.meteors.filter(m=>!m.processed).sort((a,b)=>(a.r-CA.RS)/a.v-(b.r-CA.RS)/b.v)[0];
  if(g.canRepair&&!repair){let hp=g.hp,f=g.focus;g.key('r',true);A.equal(g.hp,hp+1);A.equal(g.focus,f-2);g.key('r',true);A.equal(g.repairs,1);repair=true}
  if(m){if(m.kind!==g.polarity)g.action('phase');let angle=m.a;if(m.heavy&&!deliberate){angle+=Math.min(g.width*.95,g.preciseWidth+.07);if((m.r-CA.RS)/m.v<=.02)deliberate=true}click(g,CA.CENTER.x+Math.cos(angle)*80,CA.CENTER.y+Math.sin(angle)*80)}
 });A.ok(x.result.ok);A.ok(deliberate&&repair);A.equal(g.heavyMisses,1);A.ok(g.heavyBlocks>0);A.equal(g.hp,g.maxHP);rows.push({game:'shield',stage:s,mode,heavyBlocks:g.heavyBlocks,heavyMisses:g.heavyMisses,repair:g.repairs,core:g.hp,won:x.result.ok});
}
function curlShot(g,p){C.curlLaunch(g,p);for(let i=0;i<500&&g.stone;i++){C.curlSweep(g,p.style);g.update(.025)}A.ok(!g.stone)}
let badGates=0,realSweep=0;
for(let s=4;s<=6;s++)for(let mode of modes){
 let x=play('curl',s,mode),g=x.g;
 // Search on clone only; actual engine receives aim, power, sweep and launch commands.
 while(!g.done){if(g.stoneType!==g.laneType)g.action('stone');curlShot(g,C.curlPlan(g));}
 A.ok(x.result.ok);if(s>=5)A.equal(g.gatePasses,g.shots);let swept=g.finished.reduce((a,b)=>a+b.swept,0);if(swept>.1)realSweep++;rows.push({game:'curl',stage:s,mode,gatePasses:g.gatePasses,points:g.scorePoints,swept,won:x.result.ok});
 if(s>=5){x=play('curl',s,mode);g=x.g;curlShot(g,C.curlPlan(g));if(g.stoneType!==g.laneType)g.action('stone');let pre={...g.target};let fake=Object.create(Object.getPrototypeOf(g));Object.assign(fake,g,{gate:null});let p=C.curlPlan(fake);curlShot(g,p);let end=g.finished.at(-1);if(!end.gatePass&&Math.hypot(end.x-pre.x,end.y-pre.y)<20*g.ringScale){A.equal(end.points,1);badGates++}}
}
A.ok(badGates>=3,'actual center landings limited by failed speed gates');A.ok(realSweep>=3,'real sweeps needed by route policy');
function independent(g){
 let states=new Map([[JSON.stringify([g.water,0,...g.quota]),0]]);
 for(let day of g.days){let next=new Map();for(let [key,val]of states){let [water,wet,...quota]=JSON.parse(key);for(let mask=0;mask<8;mask++){let cost=0,score=val,q=quota.slice();for(let k=0;k<3;k++)if(mask>>k&1){let prev=!!(wet>>k&1);cost+=Math.max(1,day.needs[k]-(g.moisture&&prev?1:0));score+=day.values[k]+(g.moisture>=2&&prev?1:0);q[k]=Math.max(0,q[k]-1)}
 if(cost>water)continue;let j=g.days.indexOf(day),w=Math.min(g.cap,water-cost+(g.days[j+1]?.rain||0)),k=JSON.stringify([w,g.moisture?mask:0,...q]);next.set(k,Math.max(score,next.get(k)??-Infinity));}}
 states=next;
 }return Math.max(...[...states].filter(([key])=>{let [w,wet,...q]=JSON.parse(key);return w>=g.reserve&&q.every(v=>!v)}).map(x=>x[1]))
}
let dpChecked=0;
for(let s=4;s<=6;s++)for(let mode of modes)for(let seed=0;seed<8;seed++){
 let x=C.run('aqueduct',s-1,mode,seed?12385+seed*32719:undefined),g=x.g;
 A.equal(g.maximum,independent(g));A.ok(g.moisture>0);let actual=0,save=0,continuity=0;
 for(let mask of g.plan.path){let prev=g.wet,d=g.data;for(let j=0;j<3;j++)if(mask>>j&1){let wet=!!(prev>>j&1);A.equal(g.cost(j),d.needs[j]-Number(wet));save+=+wet;let extra=+(wet&&g.moisture>=2);A.equal(g.value(j),d.values[j]+extra);actual+=d.values[j]+extra;continuity+=extra;g.action('p'+j)}
  g.action('advance');
 }
 A.ok(x.result.ok&&g.yield===actual&&g.yield===g.maximum);A.equal(g.savedWater,save);A.equal(g.continuity,continuity);A.ok(save>0);if(s>=5)A.ok(continuity>0);dpChecked++;if(!seed)rows.push({game:'aqueduct',stage:s,mode,independentMax:g.maximum,waterSaved:save,carryHarvest:continuity,won:x.result.ok});
}
let bookingRejects=0,bookingWarnings=0;
for(let s=4;s<=6;s++)for(let mode of modes){
 let x=play('inn',s,mode),g=x.g,tested=false;
 while(!g.done){let j=g.guestPlan[g.turn],r=g.rooms[j];if(g.guest.reserved!==null&&!tested){let wrong=g.rooms.findIndex((q,i)=>i!==j&&g.open(q));if(wrong>=0){let t=g.turn;g.sel=wrong;g.action('assign');A.equal(g.turn,t); // button may be disabled but direct action also rejects
 A.match(g.message,/预约/);bookingRejects++;tested=true}}
 if(g.rooms.some((q,i)=>g.open(q)&&g.conflicts(i)))bookingWarnings++;
 if(g.cleaning&&r.dirty)click(g,g.roomPos(j).x,g.roomPos(j).y);click(g,g.roomPos(j).x,g.roomPos(j).y);
 }A.ok(x.result.ok);A.ok(g.bookingIn>=g.bookingGoal&&g.bookingIn>0);rows.push({game:'inn',stage:s,mode,bookings:g.bookingIn,goal:g.bookingGoal,lost:g.bookingLost,won:x.result.ok});
}
A.ok(bookingRejects>=3&&bookingWarnings>0);
for(let s=5;s<=6;s++)for(let mode of modes){let x=play('museum',s,mode),g=x.g,start=g.repairKits;C.solve.museum(g);A.ok(x.result.ok);A.ok(g.restorations>0);A.equal(g.repairKits+g.restorations,start);rows.push({game:'museum',stage:s,mode,kits:start,restored:g.restorations,won:x.result.ok})}
// Exhaust an actual expert kit, then click another damaged exhibit: no cash, turn or rating change.
let m=play('museum',5,'expert').g;let first=m.choices.findIndex(q=>q.restored);A.ok(first>=0);click(m,93+first*147,250);click(m,125,445);A.equal(m.repairKits,0);m.action('skip');m.action('skip');let j=m.choices.findIndex(q=>q.restored);A.ok(j>=0);let before=[m.turn,m.cash,m.rating];click(m,93+j*147,250);click(m,355,445);A.deepEqual([m.turn,m.cash,m.rating],before);A.match(m.message,/修复工具/);
let report={scope:'Actual public inputs; negative mechanic trials, independent irrigation forward DP, no state injection on scored routes. Solver assisted, not human playtest.',qualifiedRoutes:rows.length,wardRejects:9,heavyMissAndRepair:9,invalidGateCenterLandings:badGates,actualSweptRouteCells:realSweep,irrigationIndependentDP:dpChecked,bookingRejects,bookingWarnings,restorationNegative:1,rows};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/balance-twelve-audit.json',JSON.stringify(report,null,2)+'\n');console.log('PASS',JSON.stringify({...report,rows:undefined}));
