'use strict';
const D=require('../test-dream.cjs'),A=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),modes=['casual','normal','expert'],dt=.025;
function point(g,x){g.pointer('down',Math.max(42,Math.min(438,x)),270,2);g.pointer('up',0,0,2)}
function one(stage,mode,seed,hold){
 let x=D.build('rescue',stage,mode,seed),g=x.g,b=g.buddy,phase='setup',sign=b.x>240?-1:1,initialHealth=g.health,later=false,firstCatch=false;
 // Start from a deliberately displaced position, rather than perfect tracking.
 for(let i=0;i<Math.ceil(g.maxTime/dt)&&!g.done;i++){
  b=g.buddy;
  if(phase==='setup'){point(g,b.x+sign*145);if(Math.abs(g.x-g.targetX)<12){g.action('rope');phase='drop'}}
  else if(phase==='drop'){point(g,b.x+sign*145);if(g.rope>=b.y-157-8){if(hold)g.action('hold');phase='recover'}}
  else if(phase==='recover'){point(g,b.x+b.v*.3);if(g.carrying){firstCatch=true;phase='normal'}else if(g.health<initialHealth||!g.lower){phase='normal'}}
  else{
   if(!g.lower&&!g.carrying&&!!g.powerRope!==!!b.heavy)g.action('power');
   point(g,b.x+b.v*.3);if(!g.carrying&&!g.lower&&g.rope<1&&Math.abs(g.x-b.x)<12)g.action('rope')
  }
  g.update(dt);
 }
 return {firstCatch,won:!!x.result?.[0]?.[4]?.campaignQualified,health:g.health,score:x.result?.[0]?.[0],time:g.time};
}
// Exact pre-prototype primary route baseline (manual controls, no hold).
let manual=[];
for(let stage=1;stage<=6;stage++)for(let mode of modes)for(let z=-1;z<32;z++){let x=D.build('rescue',stage,mode,z<0?undefined:51381+z*65537+stage*811),g=x.g;D.solvers.rescue(g);manual.push([x.result[0][4].campaignQualified,x.result[0][0],g.health,g.saved,g.time])}
const digest=crypto.createHash('sha256').update(JSON.stringify(manual)).digest('hex');A.equal(digest,'bf6107cef10ea93df45ebf729efb770d036280fec71fdf17664a913e674e9bf6');
let rows=[];for(let stage=3;stage<=6;stage++)for(let mode of modes)for(let z=0;z<32;z++){let seed=51381+z*65537+stage*811,p=one(stage,mode,seed,false),q=one(stage,mode,seed,true);rows.push({stage,mode,z,p,q})}
A.ok(rows.every(r=>r.p.won&&r.q.won&&!r.p.firstCatch&&r.q.firstCatch));
let g=D.build('rescue',6,'expert').g;g.action('hold');A.equal(g.holdActive,false);g.action('rope');for(let i=0;i<20;i++)g.update(dt);let rope=g.rope,refresh=[];g.api.refreshGameplay=()=>refresh.push([g.holdActive,g.holdLeft]);g.action('hold');A.ok(g.holdActive);A.deepEqual(refresh.at(-1),[true,1.2]);
for(let i=0;i<12;i++){g.update(.1);A.ok(Math.abs(g.rope-rope)<1e-8)}
A.equal(g.holdLeft,0);A.equal(g.holdActive,false);A.deepEqual(refresh.at(-1),[false,0]);g.action('hold');A.equal(g.holdActive,false);g.update(.1);A.ok(g.rope>rope);g.action('rope');A.equal(g.holdLeft,0);g.action('rope');A.equal(g.canHold,false);
let early=D.build('rescue',2,'expert').g;early.action('rope');early.update(.1);early.action('hold');A.equal(early.holdMax,0);A.equal(early.holdActive,false);
let input=D.build('rescue',6,'expert').g;input.pointer('down',100,270,3);input.pointer('down',420,270,4);input.pointer('down',240,570,4);A.equal(input.lower,false);A.equal(input.touchId,3);A.equal(input.targetX,100);input.pointer('cancel',0,0,4);A.equal(input.touchId,3);input.pointer('cancel',0,0,3);A.equal(input.touchId,null);
// Independent small-step drift prediction; no model state changes or steering.
let forecasts=0,maxError=0;
for(let stage=1;stage<=6;stage++)for(let mode of modes)for(let z=0;z<24;z++){
 let g=D.build('rescue',stage,mode,8139+z*65537+stage*811).g,b=g.buddy;let before=[g.x,g.targetX,g.rope,g.lower,g.holdLeft,b.x,b.v,g.health],pred=g.interceptPreview();A.deepEqual(before,[g.x,g.targetX,g.rope,g.lower,g.holdLeft,b.x,b.v,g.health]);let x=b.x,v=b.v;
 for(let t=0;t<pred.t-1e-9;){let d=Math.min(.002,pred.t-t);x+=v*d;if(x<53){x=53;v=Math.abs(v)}if(x>427){x=427;v=-Math.abs(v)}t+=d}
 let error=Math.abs(x-pred.x);A.ok(error<.2);maxError=Math.max(maxError,error);forecasts++;
}
require('../dist/quality-contracts.js');
const profiles=[{name:'precise',interval:.1,jitter:5,threshold:12},{name:'moderate',interval:.25,jitter:17,threshold:21},{name:'coarse',interval:.45,jitter:33,threshold:32}];
function cadenceRun(stage,mode,seed,p,assist){
 let x=D.build('rescue',stage,mode,seed),g=x.g,next=0,taps=0,uses=0,misses=0,lastHealth=g.health;
 for(let i=0;i<Math.ceil(g.maxTime/dt)&&!g.done;i++){
  let b=g.buddy;
  if(g.time+1e-8>=next){next+=p.interval;taps++;let jitter=Math.sin((seed%131)*.41+taps*1.39)*p.jitter;point(g,b.x+b.v*.30+jitter);
   if(!g.lower&&!g.carrying&&!!g.powerRope!==!!b.heavy)g.action('power');
   if(!g.carrying&&!g.lower&&g.rope<1&&Math.abs(g.x-b.x)<p.threshold)g.action('rope');
   if(assist&&g.lower&&!g.carrying){let dy=b.y-(157+g.rope),dx=Math.abs(g.x-b.x),tolerance=[34,28,23][g.diff];if(!g.holdActive&&g.canHold&&dy>-12&&dy<37&&dx>tolerance+4){g.action('hold');if(g.holdActive)uses++}else if(g.holdActive&&dx<tolerance*.63)g.action('hold')}
  }
  g.update(dt);if(g.health<lastHealth)misses+=lastHealth-g.health;lastHealth=g.health;
 }
 return {won:!!x.result?.[0]?.[4]?.campaignQualified,both:QualityContracts.inspect('rescue',stage,g).every(q=>q.met),misses,time:g.time,score:x.result?.[0]?.[0]||0,uses};
}
let cadenceRows=[];for(let p of profiles){for(let stage=3;stage<=6;stage++)for(let mode of modes)for(let z=0;z<32;z++){let seed=41729+65537*z+stage*811,old=cadenceRun(stage,mode,seed,p,false),now=cadenceRun(stage,mode,seed,p,true);cadenceRows.push({profile:p.name,stage,mode,z,old,now})}
 const q=cadenceRows.filter(r=>r.profile===p.name);for(let k of ['old','now'])console.log(p.name,k,{wins:q.filter(x=>x[k].won).length,both:q.filter(x=>x[k].both).length,misses:q.reduce((n,x)=>n+x[k].misses,0),meanTime:Math.round(q.reduce((n,x)=>n+x[k].time,0)/q.length*10)/10,uses:q.reduce((n,x)=>n+x[k].uses,0)});console.log('paired regressions',q.filter(x=>x.old.won&&!x.now.won).length,q.filter(x=>x.old.both&&!x.now.both).length)
}

const cadence=profiles.map(p=>{let q=cadenceRows.filter(r=>r.profile===p.name),summary={profile:p.name,runs:q.length*2,winRegressions:q.filter(x=>x.old.won&&!x.now.won).length,masteryRegressions:q.filter(x=>x.old.both&&!x.now.both).length};for(let k of ['old','now'])summary[k]={wins:q.filter(x=>x[k].won).length,both:q.filter(x=>x[k].both).length,misses:q.reduce((n,x)=>n+x[k].misses,0),meanTime:Math.round(q.reduce((n,x)=>n+x[k].time,0)/q.length*10)/10,uses:q.reduce((n,x)=>n+x[k].uses,0)};return summary});A.equal(cadenceRows.length,1152);A.ok(cadence.every(q=>q.winRegressions===0));A.ok(cadence[2].now.wins>cadence[2].old.wins&&cadence[2].now.misses<cadence[2].old.misses);

let report={cadenceDiagnostics:cadence,cadenceRows,scope:'Deliberately late alignment diagnostic; not user win rates or hardware timing.',manualRoutes:manual.length,manualDigest:digest,pairedAttempts:rows.length,totalRuns:rows.length*2,baselineFirstCatch:rows.filter(r=>r.p.firstCatch).length,holdFirstCatch:rows.filter(r=>r.q.firstCatch).length,baselineWins:rows.filter(r=>r.p.won).length,holdWins:rows.filter(r=>r.q.won).length,forecasts,maxError,rows};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/rescue-hold-v16.json',JSON.stringify(report,null,2)+'\n');console.log('PASS',manual.length,'unchanged main routes;',rows.length,'late-alignment pairs;',forecasts,'independent forecast checks; max error',maxError.toFixed(4),'px');
