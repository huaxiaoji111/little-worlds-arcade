'use strict';
// Paired synthetic policy with unchanged seeds, sampling cadence and lag.
// Optional assist changes vertical thrust only; the player must still steer.
const fs=require('node:fs'),A=require('node:assert/strict'),H=require('../test-horizon.cjs');
require('../dist/quality-contracts.js');const Q=QualityContracts;
const N=32,dt=.025,modes=['casual','normal','expert'],profiles=[{name:'precise',sample:.05,lag:.025},{name:'moderate',sample:.15,lag:.075},{name:'coarse',sample:.30,lag:.15}];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),rows=[];
for(let s=1;s<=6;s++)for(let mode of modes)for(let p of profiles)for(let assisted of [false,true]){
 let wins=0,both=0,gate=0,timeout=0,meanFuel=0,reasons={};
 for(let z=0;z<N;z++){
  let x=H.run('lander',s-1,mode,71603+z*65537+s*811),g=x.g,R=rng(8341+z*317+s*81),next=0,pending=null;
  if(assisted)g.action('assist');
  for(let step=0;step<8000&&!g.done;step++){
   let t=step*dt;if(pending&&pending.t<=t+1e-8){g.key('ArrowLeft',pending.axis<0);g.key('ArrowRight',pending.axis>0);g.key('ArrowDown',pending.axis===0);if(!assisted)g.key(' ',pending.fire);pending=null}
   if(t>=next-1e-8){next=t+p.sample*(.85+.3*R());let dx=g.padX-g.x,err=clamp(dx*1.35,-85,85)-g.vx,axis=Math.abs(dx)<5&&Math.abs(g.vx)<7?0:Math.abs(err)>7?Math.sign(err):0,remain=g.floor-24-g.y,goal=Math.min(!g.cleared&&Math.abs(dx)>g.gateW*.32?18:remain<25?16:88,Math.sqrt(Math.max(0,remain)*2*45)*.8);pending={t:t+p.lag,axis,fire:g.vy>Math.max(9,goal)}}
   g.update(dt)
  }
  if(x.result?.ok){wins++;both+=Number(Q.inspect('lander',s,g).every(q=>q.met));meanFuel+=g.fuel/g.startFuel}
  else{if(!g.done)timeout++;const k=x.result?.copy||'timeout';reasons[k]=(reasons[k]||0)+1}
  if(g.cleared)gate++;
 }
 rows.push({stage:s,mode,profile:p.name,assisted,runs:N,wins,both,gate,timeout,meanFuelPct:wins?Math.round(meanFuel/wins*1000)/10:null,reasons})
}
const baseline=[32,32,32,32,32,31,32,32,31,32,32,32,32,32,32,32,32,32,32,32,32,32,32,32,32,32,30,32,32,32,32,32,29,32,32,27,32,32,31,32,32,31,32,32,30,32,32,31,32,32,28,32,32,26];
const manualDigest=require('node:crypto').createHash('sha256').update(JSON.stringify(rows.filter(r=>!r.assisted).map(r=>[r.wins,r.both,r.gate,r.timeout]))).digest('hex');
const report={baselineRevision:'22fa552b80ae8301eecc3e7f2a2d445105a1b1ead2ec6b7e45bc13f2fc4b88f9',baselineAssistedWins:baseline.reduce((a,b)=>a+b,0),baselineAssistedBoth:1679,assistedWins:rows.filter(r=>r.assisted).reduce((a,b)=>a+b.wins,0),assistedBoth:rows.filter(r=>r.assisted).reduce((a,b)=>a+b.both,0),manualRowsUnchanged:manualDigest==='aa300515d285c0c23d8c67fdb4673a56d71bfef1300ef1e2564bade78f64cd53',scope:'Paired deterministic simulation, 25ms physics, sampled horizontal/manual-thrust policy with artificial scheduling delay; assist never supplies horizontal input. Not human win rates or hardware latency.',runs:rows.reduce((a,b)=>a+b.runs,0),profiles,rows};
fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync(process.env.LANDER_REPORT||'build-output/lander-control-v16.json',JSON.stringify(report,null,2)+'\n');
for(let r of rows.filter(r=>r.mode==='expert'&&r.stage===6))console.log(r.assisted?'assist':'manual',r.profile,r.wins+'/'+N,'both',r.both,'gate',r.gate,'fuel',r.meanFuelPct,r.reasons);
if(!process.env.LANDER_BASELINE){A.ok(report.manualRowsUnchanged,'manual flight results changed');A.ok(rows.filter(r=>r.assisted).every((r,i)=>r.wins>=baseline[i]),'assisted cell regressed');let final=(p,a)=>rows.find(r=>r.stage===6&&r.mode==='expert'&&r.profile===p&&r.assisted===a);A.equal(final('precise',true).wins,N);A.ok(final('moderate',true).wins>=Math.ceil(N*.9));A.equal(final('coarse',true).wins,N);A.ok(rows.every(r=>r.timeout===0));}
