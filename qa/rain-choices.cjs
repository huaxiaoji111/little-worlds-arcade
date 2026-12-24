'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),H=require('../test-horizon.cjs');
require('../dist/quality-contracts.js');
const modes=['casual','normal','expert'],dt=.025,rows=[];
function base(g){
 const r=Frontier.rng((g.scenario?17237+g.id.length*127:g.freeSeed)+g.level*10309);
 return Array.from({length:g.total},(_,j)=>({id:j,at:.5+j*(1.14-g.level*.02-g.diff*.02),x:55+Math.floor(r()*370),color:j>1&&j%5===4?-1:Math.floor(r()*3),speed:132+g.level*10+g.diff*7}));
}
function verifySchedule(g){
 const primary=g.events.filter(d=>d.branch===0),expected=base(g);A.equal(primary.length,g.total);
 A.deepEqual(primary.map(({id,at,x,color,speed})=>({id,at,x,color,speed})),expected);
 A.deepEqual(g.quota,[0,1,2].map(k=>g.level>=2?Math.min(g.level>=4?3:2,expected.filter(d=>d.color===k).length):0));
 A.equal(new Set(g.events.map(d=>d.id)).size,g.events.length);
 A.equal(g.events.length,g.total+g.forkCount);if(g.level<2)A.equal(g.forkCount,0);else A.ok(g.forkCount>0&&g.forkCount<=g.level+1);
 const pairs=primary.filter(d=>d.fork);A.equal(pairs.length,g.forkCount);
 for(let i=0;i<pairs.length;i++){let p=pairs[i],t=g.events.find(d=>d.slot===p.slot&&d.branch===1);A.ok(t&&p.color>=0&&t.color>=0&&p.color!==t.color);A.equal(p.at,t.at);A.equal(p.speed,t.speed);A.equal(Math.abs(p.x-t.x),165);A.ok(t.x>=55&&t.x<=424);if(i)A.ok(p.slot-pairs[i-1].slot>=3)}
 for(let k=0;k<3;k++)A.ok(primary.filter(d=>!d.fork&&d.color===k).length>=g.quota[k]);
}
// All input occurs through the actual command/pointer/key APIs. Independent
// policies follow either original drops, alternate flowers or outstanding orders.
function pilot(g,policy,step){
 let first=g.drops[0];if(!first)return;
 let options=g.drops.filter(d=>d.slot===first.slot),d=options[0];
 if(options.length===2){
  if(policy==='flowers')d=options[1];
  else if(policy==='orders')d=options.slice().sort((a,b)=>(Math.max(0,g.quota[b.color]-g.colorsGot[b.color])-Math.max(0,g.quota[a.color]-g.colorsGot[a.color]))||Math.abs(a.x-g.x)-Math.abs(b.x-g.x))[0];
 }
 let x=d.color===-1?(d.x>240?75:405):d.x;
 if(d.color>=0){if(policy==='orders'){g.key(String(d.color+1),true);g.key(String(d.color+1),false)}else g.action('c'+d.color)}
 g.pointer('down',x,500,2);g.pointer('up',x,500,2);
}
for(let level=0;level<6;level++)for(let mode of modes)for(let seed=-1;seed<64;seed++)for(let policy of ['primary','flowers','orders']){
 let x=H.run('rain',level,mode,seed<0?undefined:61721+seed*8929+level*113),g=x.g;verifySchedule(g);
 let total=0,prev=0,maxFlower=0;
 for(let n=0;n<4000&&!g.done;n++){
  pilot(g,policy,n);let h=g.hit,m=g.miss,f=g.flower,c=g.colorsGot.slice();g.update(dt);
  A.ok(g.hit-h<=1&&g.miss-m<=2&&g.flower-f<=1);A.equal(g.colorsGot.reduce((a,b)=>a+b,0),g.hit);A.equal(g.colorsGot.reduce((t,z,i)=>t+z-c[i],0),g.hit-h);
  if(g.flower>f)A.equal(g.hit-h,1);if(g.hit>h)A.equal(g.miss,m);
 }
 A.ok(x.result?.ok,JSON.stringify({level,mode,seed,policy,result:x.result,hit:g.hit,colors:g.colorsGot,quota:g.quota}));
 A.equal(g.miss,0);A.ok(g.colorsGot.every((n,k)=>n>=g.quota[k]));A.equal(g.bestCombo,g.hit);
 A.ok(QualityContracts.inspect('rain',level+1,g).every(q=>q.met));
 A.ok(g.flower<=g.forksCaught&&g.forksCaught<=g.forkCount);
 if(policy==='primary')A.equal(g.flower,0);if(policy==='flowers'&&level>=2)A.ok(g.flower>0);
 A.equal(x.result.score,g.goal+Math.min(1000,890+g.bestCombo*10+g.flower*25));rows.push({stage:level+1,mode,seed,policy,hit:g.hit,flower:g.flower,score:x.result.score});
}
// Exercise a real pair in the first late-stage slots: both choices, neither,
// and wrong color are exactly one logical settlement without double counting.
function pairCase(kind){
 let x=H.run('rain',5,'expert'),g=x.g,p=g.events.find(d=>d.fork&&!d.branch);
 let t=g.events.find(d=>d.slot===p.slot&&d.branch),chosen=kind==='alt'?t:p;
 for(let i=0;i<4000&&!g.done;i++){
  let first=g.drops[0];
  if(first?.slot===p.slot){
   let xx=kind==='neither'?(p.x+t.x)/2:chosen.x;
   g.action('c'+(kind==='wrong'?(chosen.color+1)%3:chosen.color));g.pointer('down',xx,500,2);g.pointer('up',xx,500,2);
  }else pilot(g,'primary',i);
  let had=g.drops.some(d=>d.slot===p.slot),h=g.hit,m=g.miss,f=g.flower,s=g.forksCaught,c=g.colorsGot.slice(),combo=g.combo;
  g.update(dt);
  if(had&&!g.drops.some(d=>d.slot===p.slot)){
   let good=kind==='alt'||kind==='primary';A.equal(g.hit-h,+good);A.equal(g.miss-m,+!good);A.equal(g.flower-f,+(kind==='alt'));A.equal(g.forksCaught-s,+good);A.equal(g.combo,good?combo+1:0);
   A.deepEqual(g.colorsGot.map((n,k)=>n-c[k]),[0,1,2].map(k=>+(good&&k===chosen.color)));return;
  }
 }A.fail('pair not resolved');
}
for(let c of ['primary','alt','neither','wrong'])pairCase(c);
const x=H.run('rain',5,'expert'),g=x.g;g.pointer('down',90,300,4);g.pointer('down',380,300,9);A.equal(g.moveId,4);A.equal(g.targetX,90);g.pointer('move',400,300,9);A.equal(g.targetX,90);g.pointer('cancel',380,300,9);A.equal(g.moveId,4);g.pointer('move',150,300,4);A.equal(g.targetX,150);g.pointer('cancel',150,300,4);A.equal(g.moveId,null);g.pointer('down',300,300,9);A.equal(g.targetX,300);g.pointer('up',300,300,9);
// Idle is not an auto-win.
let idle=H.run('rain',5,'expert');for(let n=0;n<4000&&!idle.g.done;n++)idle.g.update(dt);A.ok(idle.result&&!idle.result.ok);
// On a known legal run with one missed drop and remaining score headroom,
// three flower catches earn exactly 75 extra points without extra hits.
let scoreCases=[];
for(let alt of [false,true]){
 const r=H.run('rain',2,'normal',2),g=r.g;
 for(let n=0;n<4000&&!g.done;n++){
  const p=g.drops[0];
  if(p){let d=alt&&p.fork?g.drops.find(d=>d.slot===p.slot&&d.branch)||p:p,xx=d.color<0?(d.x>240?75:405):d.x;
   if(d.slot===0)xx=d.x<240?430:50;else if(d.color>=0)g.action('c'+d.color);
   g.pointer('down',xx,500,2);g.pointer('up',xx,500,2)}
  g.update(dt)
 }
 A.ok(r.result?.ok);A.equal(g.hit,10);A.equal(g.miss,1);A.equal(g.bestCombo,10);scoreCases.push({flower:g.flower,score:r.result.score});
}
A.deepEqual(scoreCases,[{flower:0,score:1750},{flower:3,score:1825}]);
let report={scope:'Deterministic actual input policies and seeds, not human or Android trials.',routes:rows.length,policies:['primary','flowers','orders'],masteryBoth:rows.length,pairedSettlementCases:4,scoreCases,sourceSchedulePreserved:true,allChoiceQuotaFeasible:true,rows};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/rain-choices-v16.json',JSON.stringify(report,null,2)+'\n');console.log('PASS',rows.length,'rain legal routes, original schedule and quotas, four singular pair settlements, pointer ownership and idle rejection');
