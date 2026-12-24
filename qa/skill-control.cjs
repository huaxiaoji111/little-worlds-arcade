'use strict';
// Control-sensitivity probes using same seeds and fixed physics between policies.
// Synthetic observation/actuation error; not human difficulty, hardware, or reaction-time data.
const fs=require('node:fs'),A=require('node:assert/strict'),F=require('../test-frontier.cjs');require('../dist/quality-contracts.js');const Q=QualityContracts;
const modes=['casual','normal','expert'],keys=['crane','photo'],N=40,dt=.025,profiles=[{name:'precise',sample:.05,noise:1,lag:.025},{name:'moderate',sample:.15,noise:9,lag:.075},{name:'coarse',sample:.30,noise:20,lag:.15}],rows=[];
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),tap=(g,x,y)=>{g.pointer('down',x,y,1);g.pointer('up',x,y,1)},clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
for(let k of keys)for(let s=1;s<=6;s++)for(let mode of modes)for(let p of profiles){
 let wins=0,both=0,any=0,timeout=0,failure={},t=0,quality=0,losses=0;
 for(let z=0;z<N;z++){
  let x=F.run(k,s-1,mode,39213+z*65537+s*811),g=x.game,R=rng(12791+z*317+s*81),sample=0,pending=null,id=-1;
  const noise=()=>((R()-.5)*2*p.noise);
  for(let i=0;i<Math.ceil(180/dt)&&!g.done;i++){
   let now=i*dt;if(pending&&now>=pending.at-1e-8){g.action(pending.a);pending=null}
   if(now>=sample-1e-8){sample=now+p.sample*(.8+.4*R());
    if(k==='crane'&&!g.fall&&!pending){if(g.braceCharges>0&&g.brace<=0&&g.level>=2&&Math.abs(g.socket()-(g.hook().x-g.center)-240)<140&&(g.cargoWeight()>1||Math.abs(g.hook().vx)>80||g.misses>0||g.level>=4))g.action('brace');let d=g.landing()-g.center;tap(g,g.socket()-d+noise(),130);if(Math.abs(g.landing()-g.socket())<Math.max(4,g.socketTolerance()*.7)&&g.support(g.landing(),g.width))pending={at:now+p.lag,a:'drop'}}
    if(k==='photo'){let q=g.subjects[id];if(!q||q.got){let need=g.quotaLeft().findIndex(n=>n>0);q=g.subjects.find(a=>!a.got&&(need===-1||a.kind===need));id=q?.id??-1}if(q){if(g.level>=2&&!g.apertureOK(q))g.action('lens');tap(g,q.x+noise(),q.y+noise())}if(!pending&&g.ready(g.subjects[g.track])&&(g.level<4||g.filmEarned||g.focus>=.965))pending={at:now+p.lag,a:'shutter'}}
   }
   g.update(dt)
  }
  if(g.done&&x.result?.ok){wins++;let q=Q.inspect(k,s,g);both+=Number(q.every(a=>a.met));any+=Number(q.some(a=>a.met));t+=g.time}else if(!g.done)timeout++;else failure[x.result?.reason||'failed']=(failure[x.result?.reason||'failed']||0)+1;
  if(k==='crane'){quality+=g.placed?g.precision/g.placed*100:0;losses+=g.misses}
  if(k==='photo'){quality+=g.snaps.length?g.snaps.reduce((a,b)=>a+b.quality,0)/g.snaps.length:0;losses+=g.used-g.snaps.length}
 }
 rows.push({game:k,stage:s,mode,profile:p.name,runs:N,wins,bothMedals:both,anyMedals:any,timeouts:timeout,failure,meanQuality:Math.round(quality/N*10)/10,losses,meanWinTime:wins?Math.round(t/wins*10)/10:null})
}
let summary={};for(let a of rows){let k=[a.game,a.mode,a.profile].join(':'),b=summary[k]||{runs:0,wins:0,bothMedals:0,timeouts:0};for(let f of Object.keys(b))b[f]+=a[f];summary[k]=b}
const final=(game,profile)=>rows.find(r=>r.game===game&&r.stage===6&&r.mode==='expert'&&r.profile===profile);A.equal(final('crane','precise').wins,N);A.ok(final('crane','moderate').wins>=Math.ceil(N*.85));A.ok(final('crane','coarse').wins>=Math.ceil(N*.5));A.equal(final('photo','precise').bothMedals,N);A.ok(final('photo','moderate').bothMedals>=Math.ceil(N*.75));fs.mkdirSync('build-output',{recursive:true});fs.writeFileSync('build-output/skill-control-v16.json',JSON.stringify({scope:'Two improved action worlds, adapted policy uses stabilization and portfolio wait; 3 synthetic input profiles, same procedural seeds and 25ms physics. Uses exact exposed data with artificial jitter/latency; not human difficulty or hardware.',runs:rows.reduce((a,b)=>a+b.runs,0),profiles,summary,rows},null,2)+'\n');console.log(JSON.stringify(summary))
